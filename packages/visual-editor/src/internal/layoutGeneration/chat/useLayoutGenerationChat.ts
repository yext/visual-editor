import type { ComponentData, Config, Data } from "@puckeditor/core";
import React from "react";
import { pt } from "../../../utils/i18n/platform.ts";
import {
  getSavedSectionDestination,
  intentSavedSectionId,
  type SavedSection,
} from "../../components/savedSectionData.ts";
import type { IntentGenerationResult } from "../workflows/intentPageGeneration/IntentPageGenerationWorkflow.ts";
import { runEdits } from "../workflows/edits/runEdits.ts";
import type {
  SectionEditPlan,
  SectionEditTask,
  SectionTaskOutcome,
} from "../workflows/edits/types.ts";
import { isBlankGenerationPage } from "../workflows/fullPageGeneration/isBlankGenerationPage.ts";
import { runFullPageUpdate } from "../workflows/fullPageUpdate/runFullPageUpdate.ts";
import { runFullGeneration } from "../workflows/fullPageGeneration/runFullGeneration.ts";
import { getCompatibleSavedSections } from "../workflows/savedSectionPageSchema.ts";
import {
  GENERATION_CANDIDATE_MAX_CHARACTERS,
  GENERATION_ERROR_MAX_CHARACTERS,
  GENERATION_STACK_MAX_CHARACTERS,
  PUCK_HISTORY_SETTLE_DELAY_MS,
} from "../limits.ts";
import type {
  ConversationMessage,
  GenerationEnvironment,
  GenerationRequestExecutor,
} from "../shared/contracts.ts";
import { executeGeneration as requestChatGeneration } from "../transport/executeGeneration.ts";
import { LayoutGenerationChatCanvas } from "./LayoutGenerationChatCanvas.ts";
import type { SectionTaskProgress } from "./chatProgress.ts";
import { summarizeSectionOutcomes } from "./chatProgress.ts";

type ChatMessage = {
  role: "user" | "assistant";
  text: string;
  editorSelectionLabel?: string;
  pending?: boolean;
  /** Distinguishes the generation prompt from a subsequent user chat turn. */
  intent?: boolean;
  sections?: SectionTaskProgress[];
};

/** Keep conversation prose separate from the generated canvas data.
 * scopeKey controls chat lifetime; layoutId identifies requests and diagnostics. */
export const useLayoutGenerationChat = (
  environment: GenerationEnvironment | null,
  layoutId: string,
  scopeKey = layoutId,
  savedSection?: ComponentData,
  savedSectionSource?: {
    config: Config;
    sections: readonly SavedSection[];
    scopeKey: string;
    freeze: () => { sections: readonly SavedSection[]; release: () => void };
    saveGeneratedSections?: (components: ComponentData[]) => string[];
  }
) => {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [isAwaitingPageClarification, setAwaitingPageClarification] =
    React.useState(false);
  const localPageRequest = React.useRef<{
    snapshot?: ReturnType<NonNullable<typeof savedSectionSource>["freeze"]>;
  } | null>(null);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [isGeneratingPage, setIsGeneratingPage] = React.useState(false);
  const [isPlanningIntentPage, setIsPlanningIntentPage] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);
  const [canvas] = React.useState(
    () => new LayoutGenerationChatCanvas(savedSection)
  );
  canvas.catalog = environment?.catalog;

  const ready = React.useSyncExternalStore(
    canvas.subscribe,
    canvas.getReady,
    () => false
  );

  const previousMessagesRef = React.useRef<ChatMessage[]>([]);
  const history = React.useRef<ConversationMessage[]>([]);
  const fullPageUpdatePending = React.useRef(false);
  const activeRequest = React.useRef<AbortController | null>(null);
  const finalizeCancelled = React.useRef<(() => void) | null>(null);
  const diagnostics = React.useRef<Record<string, unknown>>({});
  const diagnosticSequence = React.useRef(0);

  canvas.onDiagnostic = (phase, details) => {
    if (typeof diagnostics.current.correlationId !== "string") {
      return;
    }
    environment?.diagnostics.report("diagnostics", {
      layoutId,
      correlationId: diagnostics.current.correlationId,
      sequence: diagnosticSequence.current++,
      phase,
      details,
    });
  };

  const reportError = (cause: unknown) => {
    const error = cause instanceof Error ? cause : new Error(String(cause));
    const details: Record<string, unknown> = {
      ...diagnostics.current,
      layoutId,
      error: error.message.slice(0, GENERATION_ERROR_MAX_CHARACTERS),
      stack: error.stack?.slice(0, GENERATION_STACK_MAX_CHARACTERS),
    };
    const candidateJson = JSON.stringify(details.candidate);
    if (
      candidateJson &&
      candidateJson.length > GENERATION_CANDIDATE_MAX_CHARACTERS
    ) {
      details.candidate = { omitted: true, characters: candidateJson.length };
    }
    console.error("[layout generation] Chat failed", details);
    setError(error);
    environment?.diagnostics.report("error", details);
  };

  const releaseLocalPageRequest = React.useCallback(() => {
    localPageRequest.current?.snapshot?.release();
    localPageRequest.current = null;
    setAwaitingPageClarification(false);
  }, []);

  const cancel = React.useCallback(() => {
    releaseLocalPageRequest();
    fullPageUpdatePending.current = false;
    activeRequest.current?.abort();
    canvas.finish();
    if (finalizeCancelled.current) {
      finalizeCancelled.current();
    } else {
      setMessages(previousMessagesRef.current);
    }
    finalizeCancelled.current = null;
    activeRequest.current = null;
    setIsStreaming(false);
    setIsGeneratingPage(false);
    setIsPlanningIntentPage(false);
  }, [canvas, releaseLocalPageRequest]);
  canvas.onError = (cause) => {
    cancel();
    reportError(cause);
  };

  const clear = React.useCallback(() => {
    cancel();
    history.current = [];
    previousMessagesRef.current = [];
    setMessages([]);
    setError(null);
  }, [cancel]);

  React.useLayoutEffect(() => {
    canvas.restoreSelectionContext();
    clear();
    return () => cancel();
  }, [
    environment?.model,
    environment?.transport,
    layoutId,
    scopeKey,
    canvas,
    clear,
    cancel,
  ]);

  const localPageScope = savedSectionSource?.scopeKey;
  React.useLayoutEffect(
    () => (): void => {
      if (localPageRequest.current) {
        clear();
      }
    },
    [localPageScope, clear]
  );

  const run = async (
    prompt: string,
    mode: "chat" | "intent" | "intent-continuation"
  ): Promise<IntentGenerationResult> => {
    if (
      !environment ||
      (savedSection && mode !== "chat") ||
      !prompt.trim() ||
      activeRequest.current ||
      !canvas.ready
    ) {
      return false;
    }

    const isIntent = mode !== "chat";
    // Intent continuations are typed in the composer. The initial intent is automatic.
    const selectedComponentId =
      mode === "intent"
        ? null
        : (canvas.chatSelectedComponentId ?? savedSection?.props.id ?? null);
    const editorSelectionLabel = selectedComponentId
      ? canvas.selectedComponentLabel
      : null;
    let updatingFullPage = !savedSection && fullPageUpdatePending.current;
    fullPageUpdatePending.current = false;
    const correlationId = crypto.randomUUID();
    diagnostics.current = {
      correlationId,
      phase: "read-layout",
      historyMessageCount: history.current.length,
    };

    const controller = new AbortController();
    activeRequest.current = controller;

    const active = () =>
      activeRequest.current === controller && !controller.signal.aborted;

    const user: ConversationMessage = { role: "user", content: prompt.trim() };
    const previousMessages = previousMessagesRef.current;
    const nextMessages: ChatMessage[] = [
      ...previousMessages,
      {
        role: "user",
        text: user.content,
        ...(editorSelectionLabel ? { editorSelectionLabel } : {}),
        ...(isIntent ? { intent: true } : {}),
      },
    ];
    const requestMessages =
      mode === "intent" ? [user] : [...history.current, user];

    let plan: SectionEditPlan | undefined;
    let createdSections = 0;
    let fullPageUpdatedSteps = 0;
    const taskOutcomes = new Map<string, SectionTaskOutcome>();
    let completed = false;

    const progress = new Map<string, SectionTaskProgress>();

    const showProgress = (text: string) => {
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          text: isIntent
            ? pt(
                "layoutGenerationChat.creatingIntentPage",
                "Creating intent page..."
              )
            : text,
          pending: true,
          sections: [...progress.values()],
        },
      ]);
    };

    const updateProgress = (
      task: SectionEditTask,
      status: SectionTaskProgress["status"],
      message?: string
    ) => {
      if (!active()) {
        return;
      }

      const previous = progress.get(task.taskId);
      if (!previous) {
        return;
      }

      progress.set(task.taskId, { ...previous, status, message });
      const building = [...progress.values()].some(
        (section) =>
          section.sectionId === task.sectionId &&
          ["generating", "retrying", "readyToApply", "applying"].includes(
            section.status
          )
      );
      if (building) {
        canvas.buildingSection(task.sectionId);
      } else {
        canvas.clearBuildingSection(task.sectionId);
      }

      const applied = [...progress.values()].filter(
        (item) => item.status === "applied"
      ).length;

      showProgress(
        pt(
          "layoutGenerationChat.sectionsApplied",
          "{{applied}} of {{total}} sections applied.",
          { applied, total: progress.size }
        )
      );
    };
    const complete = (
      text: string,
      sections?: SectionTaskProgress[],
      historyText = text
    ) => {
      if (completed) {
        return;
      }

      completed = true;
      const result: ChatMessage[] = [
        ...nextMessages,
        { role: "assistant", text, sections },
      ];
      setMessages(result);
      previousMessagesRef.current = result;
      history.current = [
        ...requestMessages,
        { role: "assistant", content: historyText },
      ];
    };

    const completeEdits = (reason?: string) => {
      if (!plan) {
        return;
      }

      const actual = plan.tasks.map(
        (task): SectionTaskOutcome =>
          taskOutcomes.get(task.taskId) ?? {
            taskId: task.taskId,
            sectionId: task.sectionId,
            status: "cancelled",
            message: pt(
              "layoutGenerationChat.applicationStopped",
              "Cancelled before any changes were applied"
            ),
          }
      );

      const sections = actual.map((outcome): SectionTaskProgress => ({
        ...progress.get(outcome.taskId)!,
        status: outcome.status,
        message: outcome.message,
      }));

      const text = [
        actual.length
          ? summarizeSectionOutcomes(actual)
          : plan.intent === "clarification"
            ? plan.clarification
            : plan.text,
        actual.length ? plan.limitations : null,
        plan.globalStyleGuidance,
        reason,
      ]
        .filter(Boolean)
        .join("\n\n");
      const details = sections
        .map(
          (section) =>
            `${section.label}: ${section.status}. ${section.description} ${section.message}`
        )
        .join("\n");
      complete(text, sections, [text, details].filter(Boolean).join("\n\n"));
    };

    const finishFullPageUpdateProgress = (status: "cancelled" | "skipped") => {
      for (const [key, section] of progress) {
        if (section.status !== "applied") {
          progress.set(key, {
            ...section,
            status,
            description:
              status === "skipped"
                ? pt(
                    "layoutGenerationChat.noSectionChange",
                    "No change applied to this section."
                  )
                : section.description,
          });
        }
      }
      return [...progress.values()];
    };

    finalizeCancelled.current = () => {
      if (updatingFullPage) {
        complete(
          pt(
            "layoutGenerationChat.fullPageUpdateCancelled",
            "Page update cancelled. Steps completed: {{count}}. Remaining sections kept.",
            {
              count: fullPageUpdatedSteps,
            }
          ),
          finishFullPageUpdateProgress("cancelled")
        );
      } else if (plan) {
        completeEdits(
          pt("layoutGenerationChat.requestCancelled", "Request cancelled.")
        );
      } else {
        canvas.onDiagnostic("creation-stopped", {
          outcome: "cancelled",
          sectionCount: createdSections,
        });
        complete(
          pt(
            "layoutGenerationChat.cancelledBeforeChanges",
            "Request cancelled before any changes were applied."
          )
        );
      }
    };

    setMessages([
      ...nextMessages,
      {
        role: "assistant",
        text: isIntent
          ? pt(
              "layoutGenerationChat.creatingIntentPage",
              "Creating intent page..."
            )
          : pt("layoutGenerationChat.generatingLayout", "Generating layout…"),
        pending: true,
      },
    ]);
    setIsStreaming(true);
    setIsPlanningIntentPage(isIntent);
    setError(null);

    let requestEnvironment = environment;
    let awaitingPageClarification = false;
    const request: GenerationRequestExecutor = (
      body,
      signal = controller.signal,
      onCreationContent,
      onFullPageUpdateStep,
      onFullPageUpdateSection
    ) =>
      requestChatGeneration(
        selectedComponentId &&
          (body.mode === "prepare" ||
            body.mode === "create" ||
            body.mode === "fullPageUpdate")
          ? { ...body, selectedComponentId }
          : body,
        requestEnvironment,
        signal,
        correlationId,
        onCreationContent,
        onFullPageUpdateStep,
        onFullPageUpdateSection &&
          (async (sectionId) => {
            const taskId = `section-${sectionId}`;
            const section = progress.get(taskId);
            if (active() && section && section.status !== "applied") {
              progress.set(taskId, {
                ...section,
                action: "updated",
                status: "generating",
                description: pt(
                  "layoutGenerationChat.updateSection",
                  "Update this section."
                ),
              });
              showProgress(
                pt(
                  "layoutGenerationChat.fullPageUpdateInProgress",
                  "Updating page…"
                )
              );
            }
            await onFullPageUpdateSection(sectionId);
          })
      );
    try {
      const currentData = canvas.begin();
      if (isIntent) {
        updatingFullPage = true;
      }
      const fresh =
        !savedSection &&
        !updatingFullPage &&
        isBlankGenerationPage(currentData);
      if (localPageRequest.current && !fresh && !updatingFullPage) {
        complete(
          "The page changed while generation was waiting for a reply. Start a new request."
        );
        return false;
      }
      setIsGeneratingPage(fresh || updatingFullPage);
      if (savedSectionSource && (fresh || updatingFullPage)) {
        const snapshot = localPageRequest.current?.snapshot;
        if (
          updatingFullPage ||
          snapshot ||
          (!localPageRequest.current &&
            getCompatibleSavedSections(savedSectionSource, currentData).length)
        ) {
          const frozen = snapshot ?? savedSectionSource.freeze();
          const savedSections = {
            config: savedSectionSource.config,
            sections: isIntent
              ? frozen.sections.filter(
                  ({ sourceLayoutId }): boolean => sourceLayoutId === layoutId
                )
              : frozen.sections,
            brandLayoutRunId: canvas.brandLayoutRunId,
          };
          if (
            fresh &&
            !getCompatibleSavedSections(savedSections, currentData).length
          ) {
            // Live storage can differ from the last drawer render.
            frozen.release();
            localPageRequest.current = null;
          } else {
            localPageRequest.current = { snapshot: frozen };
            requestEnvironment = { ...environment, savedSections };
          }
        }
        // Keep ordinary creation on the same flow through clarification.
        localPageRequest.current ??= {};
      }
      const sectionLabels = fresh ? {} : canvas.sectionLabels;
      if (updatingFullPage) {
        for (const [sectionId, label] of Object.entries(sectionLabels)) {
          progress.set(`section-${sectionId}`, {
            taskId: `section-${sectionId}`,
            sectionId,
            label,
            action: "unchanged",
            description: pt(
              "layoutGenerationChat.waitingForDecision",
              "Awaiting section plan"
            ),
            status: "waiting",
          });
        }
      }
      showProgress(
        fresh
          ? pt("layoutGenerationChat.generatingLayout", "Generating layout…")
          : pt("layoutGenerationChat.planningChanges", "Planning changes…")
      );
      // Puck records manual changes after 250ms; let pending history settle.
      await new Promise<void>((resolve) =>
        setTimeout(resolve, PUCK_HISTORY_SETTLE_DELAY_MS)
      );
      if (!active()) {
        return false;
      }
      diagnostics.current.phase = fresh ? "request" : "planning";
      const turn = {
        layoutId,
        currentData,
        messages: savedSection
          ? [
              ...requestMessages.slice(0, -1),
              {
                ...user,
                content:
                  "Edit only the saved section in this draft. Edit its fields or add, remove, or reorder children in allowed slots. Keep the section root, its type and placement role, and the page theme. For requests outside this scope, explain the limit without planning those changes.\n\n" +
                  user.content,
              },
            ]
          : requestMessages,
        signal: controller.signal,
        active,
        request,
      };
      if (updatingFullPage) {
        showProgress(
          pt("layoutGenerationChat.fullPageUpdateInProgress", "Updating page…")
        );
        diagnostics.current.phase = "fullPageUpdate";
        const generatedIds = new Set<string>();
        const result = await runFullPageUpdate({
          ...turn,
          canvas,
          onPreviewReveal: () => {
            if (active()) {
              setIsPlanningIntentPage(false);
            }
          },
          onProgress: (step, count) => {
            if (!active()) {
              return;
            }
            if (step.kind === "insert" || step.kind === "replace") {
              for (const { props } of step.sections) {
                if (props.savedSectionId === intentSavedSectionId(props.id)) {
                  generatedIds.add(props.id);
                }
              }
            }
            fullPageUpdatedSteps = count;
            const sectionId =
              step.kind === "insert" ? `insert-${count}` : step.sectionId;
            const label =
              step.kind === "insert"
                ? pt(
                    "layoutGenerationChat.newSection",
                    "New section · {{label}}",
                    {
                      label: step.sections
                        .map(
                          (section) =>
                            section.props.savedSectionName ??
                            canvas.componentLabel(section.type)
                        )
                        .join(", "),
                    }
                  )
                : (sectionLabels[sectionId] ?? sectionId);
            const descriptions = {
              keep: pt(
                "layoutGenerationChat.sectionKept",
                "Kept this section."
              ),
              remove: pt(
                "layoutGenerationChat.sectionRemoved",
                "Removed this section."
              ),
              reorder: pt(
                "layoutGenerationChat.sectionMoved",
                "Moved this section."
              ),
              update: pt(
                "layoutGenerationChat.sectionUpdated",
                "Updated this section."
              ),
              replace: pt(
                "layoutGenerationChat.sectionUpdated",
                "Updated this section."
              ),
              insert: pt(
                "layoutGenerationChat.sectionAdded",
                "Added this section."
              ),
            };
            const waitingKey = `section-${sectionId}`;
            const taskId =
              progress.has(waitingKey) &&
              progress.get(waitingKey)?.status !== "applied"
                ? waitingKey
                : `fullPageUpdate-${count}`;
            progress.set(taskId, {
              taskId,
              sectionId,
              label,
              description: descriptions[step.kind],
              action:
                step.kind === "remove"
                  ? "removed"
                  : step.kind === "keep"
                    ? "unchanged"
                    : "updated",
              status: "applied",
            });
            diagnostics.current.phase = "streaming-fullPageUpdate";
            canvas.onDiagnostic("fullPageUpdate-step", {
              kind: step.kind,
              completedSteps: count,
            });
            showProgress(
              pt(
                "layoutGenerationChat.fullPageUpdateProgress",
                "Steps completed: {{count}}...",
                {
                  count,
                }
              )
            );
          },
        });
        if (result && active()) {
          fullPageUpdatePending.current = result.clarification;
          awaitingPageClarification =
            result.clarification && !!localPageRequest.current;
          let text = result.text;
          if (
            !result.clarification &&
            generatedIds.size &&
            savedSectionSource?.saveGeneratedSections
          ) {
            const data = { root: {}, ...canvas.read() } as Data;
            const destination = getSavedSectionDestination(
              data,
              savedSectionSource.config
            );
            const generated =
              destination?.items.filter(({ props }): boolean =>
                generatedIds.has(props.id)
              ) ?? [];
            releaseLocalPageRequest();
            const failed = savedSectionSource.saveGeneratedSections(generated);
            if (failed.length) {
              text = [
                text,
                ...failed.map(
                  (name): string =>
                    `${pt("failedToSaveSection", "Cannot save this section.")} ${name}`
                ),
              ]
                .filter(Boolean)
                .join("\n\n");
            }
          }
          complete(
            text,
            result.clarification ? [] : finishFullPageUpdateProgress("skipped")
          );
          return result.clarification ? "clarification" : true;
        }
      } else if (fresh) {
        const result = await runFullGeneration({
          ...turn,
          canvas,
          useSavedSections: !!requestEnvironment.savedSections,
          onProgress: (event) => {
            switch (event.phase) {
              case "preparing":
                showProgress(
                  pt(
                    "layoutGenerationChat.checkingRequirements",
                    "Checking page requirements…"
                  )
                );
                break;
              case "generating":
                showProgress(
                  pt(
                    "layoutGenerationChat.generatingLayout",
                    "Generating layout…"
                  )
                );
                break;
              case "revealed":
                createdSections = event.sectionCount;
                diagnostics.current.phase = "streaming-creation";
                showProgress(
                  pt(
                    "layoutGenerationChat.sectionsAppliedGenerating",
                    "{{count}} sections applied. Generating layout…",
                    {
                      count: createdSections,
                      defaultValue_one:
                        "{{count}} section applied. Generating layout…",
                    }
                  )
                );
                break;
              case "applying":
                diagnostics.current.phase = "resolve-and-commit";
                diagnostics.current.candidate = event.candidate;
                showProgress(
                  pt("layoutGenerationChat.applyingLayout", "Applying layout…")
                );
                break;
              case "resolved":
                createdSections = event.sectionCount;
                break;
              case "complete":
                createdSections = event.sectionCount;
                canvas.onDiagnostic("creation-stopped", {
                  outcome: "complete",
                  sectionCount: createdSections,
                });
                break;
            }
          },
        });
        if (result && active()) {
          awaitingPageClarification =
            result.clarification && !!localPageRequest.current;
          complete(result.text);
          return result.clarification ? "clarification" : createdSections > 0;
        }
      } else {
        const result = await runEdits({
          ...turn,
          canvas,
          selectedComponentId,
          onProgress: (event) => {
            if (event.phase === "planning") {
              showProgress(
                event.retrying
                  ? pt("layoutGenerationChat.retryingPlan", "Retrying plan…")
                  : pt(
                      "layoutGenerationChat.planningChanges",
                      "Planning changes…"
                    )
              );
            } else if (event.phase === "section") {
              updateProgress(event.task, event.status);
            } else {
              plan = event.plan;
              plan.tasks.forEach((task, index) => {
                const insertion = task.structuralOperations.find(
                  (operation) => operation.kind === "insert"
                );
                progress.set(task.taskId, {
                  taskId: task.taskId,
                  sectionId: task.sectionId,
                  action: task.structuralOperations.some(
                    (operation) =>
                      operation.kind === "remove" &&
                      operation.componentId === task.sectionId
                  )
                    ? "removed"
                    : "updated",
                  label:
                    sectionLabels[task.sectionId] ??
                    (insertion?.kind === "insert"
                      ? pt(
                          "layoutGenerationChat.newSection",
                          "New section · {{label}}",
                          {
                            label: canvas.componentLabel(
                              insertion.componentType
                            ),
                          }
                        )
                      : pt(
                          "layoutGenerationChat.sectionNumber",
                          "Section {{number}}",
                          { number: index + 1 }
                        )),
                  description:
                    task.description ??
                    pt(
                      "layoutGenerationChat.updateSection",
                      "Update this section."
                    ),
                  status: task.dependsOn.length ? "waiting" : "queued",
                });
              });
              showProgress(
                pt(
                  "layoutGenerationChat.sectionsApplied",
                  "{{applied}} of {{total}} sections applied.",
                  { applied: 0, total: plan.tasks.length }
                )
              );
              diagnostics.current.phase = "section-execution";
            }
          },
          onOutcome: (outcome) => {
            canvas.onDiagnostic("task-outcome", { ...outcome });
            if (active()) {
              taskOutcomes.set(outcome.taskId, outcome);
              const task = plan!.tasks.find(
                (task) => task.taskId === outcome.taskId
              )!;
              updateProgress(task, outcome.status, outcome.message);
            }
          },
        });
        if (!active()) {
          return false;
        }
        completeEdits();
        if (result?.error) {
          reportError(result.error);
        }
      }
    } catch (cause) {
      if (!active()) {
        return false;
      }

      if (updatingFullPage) {
        complete(
          pt(
            "layoutGenerationChat.fullPageUpdateCancelled",
            "Page update cancelled. Steps completed: {{count}}. Remaining sections kept.",
            {
              count: fullPageUpdatedSteps,
            }
          ),
          finishFullPageUpdateProgress("cancelled")
        );
      } else if (plan) {
        completeEdits(
          pt("layoutGenerationChat.requestCancelled", "Request cancelled.")
        );
      } else {
        canvas.onDiagnostic("creation-stopped", {
          outcome: "failed",
          sectionCount: createdSections,
        });
        complete(
          pt(
            "layoutGenerationChat.failedBeforeChanges",
            "Request failed before any changes were applied."
          )
        );
      }
      reportError(cause);
    } finally {
      if (activeRequest.current === controller) {
        canvas.finish();
        activeRequest.current = null;
        finalizeCancelled.current = null;
        if (awaitingPageClarification) {
          setAwaitingPageClarification(true);
        } else {
          releaseLocalPageRequest();
        }
        setIsStreaming(false);
        setIsGeneratingPage(false);
        setIsPlanningIntentPage(false);
      }
    }
    return false;
  };
  return {
    messages,
    isStreaming,
    isGeneratingPage,
    isPlanningIntentPage,
    isAwaitingPageClarification,
    send: async (prompt: string) => {
      await run(
        prompt,
        fullPageUpdatePending.current && localPageRequest.current
          ? "intent-continuation"
          : "chat"
      );
    },
    clear,
    generateIntent: (prompt: string, continuation = false) =>
      run(prompt, continuation ? "intent-continuation" : "intent"),
    error,
    canvas,
    ready,
    cancel,
  };
};
