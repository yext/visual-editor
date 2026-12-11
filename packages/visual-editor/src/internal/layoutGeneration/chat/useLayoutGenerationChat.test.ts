import type { Data } from "@puckeditor/core";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createPuckGenerationCatalog } from "../../../utils/createPuckGenerationCatalog.ts";
import { intentSavedSectionId } from "../../components/savedSectionData.ts";
import {
  materializeSectionEdit,
  preserveSectionEditResolution,
} from "../workflows/edits/applyEditsToLayout.ts";
import type {
  SectionEditPlan,
  SectionEditTask,
} from "../workflows/edits/types.ts";
import type { GenerationResult } from "../shared/contracts.ts";
import { GenerationError } from "../shared/generationErrors.ts";
import {
  chatConfig,
  generatedContent,
  layout,
} from "../testing/chatFixtures.tsx";
import {
  stubGenerationExecutor,
  testGenerationEnvironment,
  type ExecutorReply,
} from "../testing/executorFixtures.ts";
import { executeGeneration } from "../transport/executeGeneration.ts";
import { applyFullPageUpdateStep } from "../workflows/fullPageUpdate/applyFullPageUpdateStep.ts";
import { useLayoutGenerationChat } from "./useLayoutGenerationChat.ts";

vi.mock("../transport/executeGeneration.ts", () => ({
  executeGeneration: vi.fn(),
}));
const task = (taskId: string, dependsOn: string[] = []): SectionEditTask => ({
  taskId,
  sectionId: taskId,
  targetComponentIds: [taskId],
  instructions: "Change heading",
  structuralOperations: [],
  dependsOn,
  generateContent: true,
});
const plan = (tasks = [task("heading")]): SectionEditPlan => ({
  intent: "content",
  text: "Updating headings.",
  clarification: null,
  globalStyleGuidance: null,
  limitations: null,
  sharedIntent: "Use welcoming copy",
  tasks,
});
const section = (id: string, value = "Updated"): GenerationResult =>
  ({
    type: "section-result",
    result: {
      taskId: id,
      sectionId: id,
      operations: [
        {
          kind: "update",
          componentId: id,
          changes: [{ kind: "set", path: "/text", value }],
        },
      ],
    },
  }) satisfies GenerationResult;
const setup = (
  resolve: (candidate: Data) => Promise<Data> = async (candidate) => candidate,
  blank = false,
  savedSection = false,
  source?: Parameters<typeof useLayoutGenerationChat>[4]
) => {
  let data = layout();
  if (blank) {
    data.content = [];
  }
  if (savedSection) {
    data.content[0].type = "Box";
  }
  const catalog = createPuckGenerationCatalog({
    ...chatConfig.components,
    Box: chatConfig.components.MainContent,
  });
  const environment = testGenerationEnvironment("/generate");
  const hook = renderHook(
    (source): ReturnType<typeof useLayoutGenerationChat> =>
      useLayoutGenerationChat(
        environment,
        "layout",
        "layout",
        savedSection ? data.content[0] : undefined,
        source
      ),
    { initialProps: source }
  );
  const commit = vi.fn((next: Data) => {
    data = next;
  });
  act(() => {
    hook.result.current.canvas.attach({
      read: () => data,
      readSelection: () => (savedSection ? null : "heading"),
      resolve,
      validate: () => {},
      commit,
      materializeSection: (baseline, task, result) =>
        materializeSectionEdit(catalog, baseline, task, result),
      preserveSectionResolution: (resolved, candidate) =>
        preserveSectionEditResolution(catalog, resolved, candidate),
    });
  });
  return {
    ...hook,
    commit,
    data: () => data,
  };
};
afterEach(() => vi.unstubAllGlobals());

it("asks the translation question after preparation without generating or committing a page", async () => {
  const current = setup(undefined, true);
  const executeMock = vi.fn(
    async (_body: any): Promise<ExecutorReply> =>
      ({
        type: "prepared",
        preparation: {
          question: "Would you like Spanish translations?",
          translationMode: null,
          cardCounts: [],
        },
      }) satisfies GenerationResult
  );
  stubGenerationExecutor(executeMock);
  await act(async () => {
    await current.result.current.send(
      "Create a page with three cards per section"
    );
  });
  expect(executeMock).toHaveBeenCalledOnce();
  expect(executeMock.mock.calls[0][0].mode).toBe("prepare");
  expect(current.commit).not.toHaveBeenCalled();
  expect(current.result.current.messages.at(-1)?.text).toBe(
    "Would you like Spanish translations?"
  );
});

it.each([
  { answer: "Yes, translate it", translationMode: "translate" },
  { answer: "No, keep fallback text only", translationMode: "defaultOnly" },
] as const)(
  "carries the original card requirements into generation after answering: $answer",
  async ({ answer, translationMode }) => {
    const current = setup(undefined, true);
    const prompt = "Create a page with three cards per section";
    const question = "Would you like Spanish translations?";
    const preparation = {
      question: null,
      translationMode,
      cardCounts: [{ componentType: "Cards", instanceIndex: null, count: 3 }],
    };
    const executeMock = vi.fn(async (body: any): Promise<ExecutorReply> => {
      if (body.mode === "prepare") {
        return {
          type: "prepared",
          preparation:
            body.messages.length === 1
              ? { ...preparation, question, translationMode: null }
              : preparation,
        } satisfies GenerationResult;
      }
      return {
        type: "accepted",
        text: "Created",
        spec: generatedContent("Created"),
      } satisfies GenerationResult;
    });
    stubGenerationExecutor(executeMock);
    await act(async () => {
      await current.result.current.send(prompt);
    });
    expect(executeMock).toHaveBeenCalledOnce();
    expect(current.commit).not.toHaveBeenCalled();
    expect(current.result.current.messages.at(-1)?.text).toBe(question);
    await act(async () => {
      await current.result.current.send(answer);
    });
    expect(executeMock).toHaveBeenCalledTimes(3);
    const bodies = executeMock.mock.calls.map(([body]) => body);
    expect(bodies.map((body) => body.mode)).toEqual([
      "prepare",
      "prepare",
      "create",
    ]);
    const messages = [
      { role: "user", content: prompt },
      { role: "assistant", content: question },
      { role: "user", content: answer },
    ];
    expect(bodies[1].messages).toEqual(messages);
    expect(bodies[2]).toMatchObject({ mode: "create", preparation, messages });
    expect(current.commit).toHaveBeenCalledOnce();
    expect(current.data().content).toEqual(generatedContent("Created").content);
  }
);

it("plans with selection and sends latest committed data to dependent sections", async () => {
  const current = setup();
  const data = current.data();
  (data.content[0].props as any).content.push({
    type: "Heading",
    props: { id: "second", text: "Second" },
  });
  const executeMock = vi.fn(async (body: any): Promise<ExecutorReply> => {
    return body.mode === "plan"
      ? ({
          type: "planned",
          plan: plan([task("heading"), task("second", ["heading"])]),
        } satisfies GenerationResult)
      : section(body.task.taskId);
  });
  stubGenerationExecutor(executeMock);
  await act(async () => {
    await current.result.current.send("Welcome visitors");
  });
  const bodies = executeMock.mock.calls.map(([body]) => body);
  expect(bodies[0]).toMatchObject({
    mode: "plan",
    selectedComponentId: "heading",
  });
  expect(bodies[2].currentData.content[0].props.content[0].props.text).toBe(
    "Updated"
  );
  expect(current.commit).toHaveBeenCalledTimes(2);
  expect(
    current.result.current.messages
      .at(-1)
      ?.sections?.map((section) => section.status)
  ).toEqual(["applied", "applied"]);
});

it("retries planning and section output once", async () => {
  const current = setup();
  const executeMock = vi
    .fn()
    .mockResolvedValueOnce(
      new GenerationError("Invalid plan", true, false, "Fix plan")
    )
    .mockResolvedValueOnce({
      type: "planned",
      plan: plan(),
    } satisfies GenerationResult)
    .mockResolvedValueOnce(
      new GenerationError("Invalid copy", true, false, "Fix copy")
    )
    .mockResolvedValueOnce(section("heading"));
  stubGenerationExecutor(executeMock);
  await act(async () => {
    await current.result.current.send("Update");
  });
  expect(executeMock.mock.calls[1][0].validationFeedback).toBe("Fix plan");
  expect(executeMock.mock.calls[3][0].validationFeedback).toBe("Fix copy");
  expect(current.commit).toHaveBeenCalledOnce();
});

it.each(["clarification", "globalStyle", "conversation"] as const)(
  "completes a %s plan without section generation",
  async (intent) => {
    const current = setup();
    const noEdits = {
      ...plan([]),
      intent,
      text: "Response",
      clarification: intent === "clarification" ? "Which heading?" : null,
      globalStyleGuidance:
        intent === "globalStyle" ? "Use the global style editor." : null,
    };
    const executeMock = vi.fn(
      async () =>
        ({ type: "planned", plan: noEdits }) satisfies GenerationResult
    );
    stubGenerationExecutor(executeMock);
    await act(async () => {
      await current.result.current.send("Help");
    });
    expect(executeMock).toHaveBeenCalledOnce();
    expect(current.commit).not.toHaveBeenCalled();
    expect(current.result.current.messages.at(-1)?.text).toBe(
      intent === "clarification"
        ? "Which heading?"
        : intent === "globalStyle"
          ? "Response\n\nUse the global style editor."
          : "Response"
    );
  }
);

it.each([false, true])(
  "retains batch limitations with actual outcomes and in history (failure %s)",
  async (fail) => {
    const current = setup(async (candidate) => {
      if (fail) {
        throw new Error("Resolver failed");
      }
      return candidate;
    });
    const limitations =
      "I cannot change the card grid; that setting is unavailable.";
    const executeMock = vi.fn(async (body: any): Promise<ExecutorReply> => {
      return body.mode === "plan"
        ? ({
            type: "planned",
            plan: { ...plan(), text: "Everything was updated.", limitations },
          } satisfies GenerationResult)
        : section("heading");
    });
    stubGenerationExecutor(executeMock);
    await act(async () => {
      await current.result.current.send("Update the heading and card grid");
    });
    const final = current.result.current.messages.at(-1)!;
    expect(final.text).toBe(
      `Section changes: 1 ${fail ? "failed" : "applied"}.\n\n${limitations}`
    );
    expect(final.text).not.toContain("Everything was updated");
    expect(final.sections?.[0].status).toBe(fail ? "failed" : "applied");
    executeMock.mockImplementation(
      async () =>
        ({
          type: "planned",
          plan: { ...plan([]), intent: "conversation", text: "Done" },
        }) satisfies GenerationResult
    );
    await act(async () => {
      await current.result.current.send("What could not change?");
    });
    const next = executeMock.mock.calls.at(-1)![0];
    expect(next.messages[1].content).toContain(limitations);
    expect(next.messages[1].content).not.toContain("Everything was updated");
  }
);

it("retains applied work and actual history on cancellation, ignoring late responses", async () => {
  const current = setup();
  (current.data().content[0].props as any).content.push({
    type: "Heading",
    props: { id: "second", text: "Second" },
  });
  let late!: (value: ExecutorReply) => void;
  const executeMock = vi.fn(async (body: any): Promise<ExecutorReply> => {
    if (body.mode === "plan") {
      return {
        type: "planned",
        plan: {
          ...plan([task("heading"), task("second")]),
          limitations: "Moving cards between sections is unavailable.",
        },
      } satisfies GenerationResult;
    }
    if (body.task.taskId === "second") {
      return new Promise<ExecutorReply>((resolve) => {
        late = resolve;
      });
    }
    return section("heading");
  });
  stubGenerationExecutor(executeMock);
  let pending!: Promise<void>;
  act(() => {
    pending = current.result.current.send("Update both");
  });
  await waitFor(() => expect(current.commit).toHaveBeenCalledOnce());
  act(() => current.result.current.cancel());
  expect(
    current.result.current.messages
      .at(-1)
      ?.sections?.map((section) => section.status)
  ).toEqual(["applied", "cancelled"]);
  expect(current.result.current.messages.at(-1)?.text).toContain(
    "Section changes: 1 applied, 1 cancelled."
  );
  await act(async () => {
    late(section("second", "Late"));
    await pending;
  });
  expect(current.commit).toHaveBeenCalledOnce();
  executeMock.mockImplementation(
    async () =>
      ({
        type: "planned",
        plan: { ...plan([]), intent: "conversation", text: "Done" },
      }) satisfies GenerationResult
  );
  await act(async () => {
    await current.result.current.send("What changed?");
  });
  const last = executeMock.mock.calls.at(-1)![0];
  expect(last.messages[1].content).toContain("Section 2: cancelled");
  expect(last.messages[1].content).toContain(
    "Moving cards between sections is unavailable."
  );
  expect(last.currentData.content[0].props.content[0].props.text).toBe(
    "Updated"
  );
});

it("keeps an earlier application after a later resolver fails twice", async () => {
  const current = setup(async (next) => {
    if ((next.content[0].props as any).content[1].props.text === "Updated") {
      throw new Error("Resolver failed");
    }
    return next;
  });
  (current.data().content[0].props as any).content.push({
    type: "Heading",
    props: { id: "second", text: "Second" },
  });
  const executeMock = vi.fn(async (body: any): Promise<ExecutorReply> => {
    return body.mode === "plan"
      ? ({
          type: "planned",
          plan: plan([task("heading"), task("second", ["heading"])]),
        } satisfies GenerationResult)
      : section(body.task.taskId);
  });
  stubGenerationExecutor(executeMock);
  await act(async () => {
    await current.result.current.send("Update both");
  });
  expect(
    current.result.current.messages
      .at(-1)
      ?.sections?.map((section) => section.status)
  ).toEqual(["applied", "failed"]);
  expect(
    (current.data().content[0].props as any).content.map(
      (item: any) => item.props.text
    )
  ).toEqual(["Updated", "Second"]);
  expect(executeMock).toHaveBeenCalledTimes(4);
});

vi.mock(
  "../../../local-editor/generationDiagnostics.ts",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("../../../local-editor/generationDiagnostics.ts")
    >()),
    reportChatDiagnostic: vi.fn(),
  })
);

it.each([true, false])(
  "when an intent request needs clarification then it reuses only the active layout group (matching section: %s)",
  async (hasMatchingSection): Promise<void> => {
    const environment = testGenerationEnvironment("/local-intent", chatConfig);
    const template = {
      id: "saved",
      name: "Saved heading",
      sourceLayoutId: "layout",
      component: { type: "Heading", props: { id: "template", text: "Saved" } },
    };
    const matchingSections = hasMatchingSection ? [template] : [];
    const sections = [
      ...matchingSections,
      {
        id: "other",
        name: "Other layout heading",
        sourceLayoutId: "other-layout",
        component: {
          type: "Heading",
          props: { id: "other-template", text: "Other" },
        },
      },
      {
        id: "legacy",
        name: "Ungrouped heading",
        component: {
          type: "Heading",
          props: { id: "legacy-template", text: "Legacy" },
        },
      },
    ];
    const release = vi.fn();
    const freeze = vi.fn(() => ({ sections, release }));
    const saveGeneratedSections = vi.fn((): string[] => []);
    const { result } = renderHook(() =>
      useLayoutGenerationChat(environment, "layout", "layout", undefined, {
        config: chatConfig,
        sections,
        scopeKey: "scope",
        freeze,
        saveGeneratedSections,
      })
    );
    let data = layout();
    const commit = vi.fn((next: Data) => {
      data = next;
    });
    act(() => {
      result.current.canvas.attach({
        read: () => data,
        resolve: async (candidate) => candidate,
        preview: (next) => {
          data = next;
        },
        validate: () => {},
        commit,
        materializeFullPageUpdate: (baseline, step) =>
          applyFullPageUpdateStep(environment.catalog, baseline, step),
        preserveSectionResolution: (resolved) => resolved,
      });
    });
    const execute = vi.mocked(executeGeneration);
    execute.mockReset();
    execute
      .mockResolvedValueOnce({
        type: "fullPageUpdated",
        text: "",
        result: {
          action: "clarification",
          question: "What should the headline say?",
        },
      })
      .mockResolvedValueOnce({
        type: "fullPageUpdated",
        text: "Added the heading.",
        result: {
          action: "fullPageUpdate",
          steps: [
            {
              kind: "insert",
              collection: { ownerId: "main", slotPath: "/content" },
              anchor: { position: "end" },
              sections: [
                ...(hasMatchingSection
                  ? [
                      {
                        type: "Heading",
                        props: {
                          id: "copy",
                          text: "Welcome",
                          savedSectionId: template.id,
                        },
                      },
                    ]
                  : []),
                {
                  type: "Heading",
                  props: {
                    id: "generated-guide",
                    text: "Welcome. Prepare for your visit.",
                    savedSectionName: "Visit Guide",
                    savedSectionId: intentSavedSectionId("generated-guide"),
                  },
                },
              ],
            },
          ],
        },
      });
    await act(async () => {
      await result.current.generateIntent("Create a welcome page");
    });
    expect(result.current.isAwaitingPageClarification).toBe(true);
    expect(release).not.toHaveBeenCalled();
    expect(commit).not.toHaveBeenCalled();
    expect(saveGeneratedSections).not.toHaveBeenCalled();
    await act(async () => {
      await result.current.send("Welcome");
    });
    expect(freeze).toHaveBeenCalledOnce();
    expect(release).toHaveBeenCalledOnce();
    expect(result.current.isAwaitingPageClarification).toBe(false);
    expect(
      execute.mock.calls.map(([request, context]) => [
        request.mode,
        context.savedSections?.sections,
      ])
    ).toEqual([
      ["fullPageUpdate", matchingSections],
      ["fullPageUpdate", matchingSections],
    ]);
    expect(
      execute.mock.calls[1][0].messages.map(({ content }) => content)
    ).toEqual([
      "Create a welcome page",
      "What should the headline say?",
      "Welcome",
    ]);
    expect(commit).toHaveBeenCalledOnce();
    const updatedSections = data.content[0].props.content as Data["content"];
    expect(updatedSections).toHaveLength(hasMatchingSection ? 3 : 2);
    expect(saveGeneratedSections).toHaveBeenCalledExactlyOnceWith([
      updatedSections.at(-1),
    ]);
    expect(commit.mock.invocationCallOrder[0]).toBeLessThan(
      saveGeneratedSections.mock.invocationCallOrder[0]
    );
    expect(release.mock.invocationCallOrder[0]).toBeLessThan(
      saveGeneratedSections.mock.invocationCallOrder[0]
    );
    expect(updatedSections[1].props.text).toBe(
      hasMatchingSection ? "Welcome" : "Welcome. Prepare for your visit."
    );
  }
);

it("when the saved-section assistant has no selection then it edits the draft root's children", async () => {
  const current = setup(undefined, false, true);
  const executeMock = vi.fn(async (request): Promise<ExecutorReply> =>
    request.mode === "plan"
      ? {
          type: "planned",
          plan: plan([{ ...task("heading"), sectionId: "main" }]),
        }
      : {
          type: "section-result",
          result: {
            taskId: "heading",
            sectionId: "main",
            operations: [
              {
                kind: "update",
                componentId: "heading",
                changes: [{ kind: "set", path: "/text", value: "Edited" }],
              },
            ],
          },
        }
  );
  stubGenerationExecutor(executeMock);
  await act(async () => {
    await current.result.current.send("Update the heading");
  });
  expect(executeMock.mock.calls.map(([request]) => request.mode)).toEqual([
    "plan",
    "section",
  ]);
  expect(executeMock.mock.calls[0][0]).toMatchObject({
    selectedComponentId: "main",
    messages: [
      { content: expect.stringContaining("Edit only the saved section") },
    ],
  });
  expect(current.commit).toHaveBeenCalledOnce();
  expect(current.data().content).toMatchObject([
    {
      type: "Box",
      props: { id: "main", content: [{ props: { text: "Edited" } }] },
    },
  ]);
});

it.each<SectionEditPlan>([
  { ...plan([]), globalStyleGuidance: "Change the page colors" },
  plan([{ ...task("outside"), sectionId: "outside" }]),
  plan([
    {
      ...task("main"),
      structuralOperations: [{ kind: "remove", componentId: "main" }],
    },
  ]),
  plan([
    {
      ...task("main"),
      structuralOperations: [
        { kind: "reorder", componentId: "main", anchor: { position: "end" } },
      ],
    },
  ]),
  plan([
    {
      ...task("main"),
      structuralOperations: [
        {
          kind: "insert",
          insertionKey: "second-root",
          componentType: "Box",
          collection: { ownerId: null, slotPath: null },
          anchor: { position: "end" },
        },
      ],
    },
  ]),
])(
  "when a plan exceeds the saved-section scope then no task runs (%#)",
  async (outsidePlan) => {
    const current = setup(undefined, false, true);
    const executeMock = vi.fn(async (_request): Promise<ExecutorReply> => ({
      type: "planned",
      plan: outsidePlan,
    }));
    stubGenerationExecutor(executeMock);
    await act(async () => {
      await current.result.current.send("Change the page");
    });
    expect(executeMock.mock.calls.map(([request]) => request.mode)).toEqual([
      "plan",
      "plan",
    ]);
    expect(executeMock.mock.calls[1][0].validationFeedback).toContain(
      "Keep the section root"
    );
    expect(current.commit).not.toHaveBeenCalled();
  }
);

it.each([
  { drawer: "empty", sections: [] },
  {
    drawer: "incompatible",
    sections: [
      {
        id: "saved",
        name: "Unavailable heading",
        component: { type: "Unavailable", props: { id: "template" } },
      },
    ],
  },
])(
  "when a blank page has an $drawer drawer then ordinary creation continues after clarification",
  async ({ sections }): Promise<void> => {
    const template = {
      id: "heading-section",
      name: "Saved heading",
      component: { type: "Heading", props: { id: "template", text: "Saved" } },
    };
    const freeze = vi.fn(() => ({ sections: [template], release: vi.fn() }));
    const { result, rerender, commit, data } = setup(undefined, true, false, {
      config: chatConfig,
      sections,
      scopeKey: "layout",
      freeze,
    });
    const execute = vi.mocked(executeGeneration);
    execute.mockReset();
    execute
      .mockResolvedValueOnce({
        type: "prepared",
        preparation: {
          question: "Should I add a Spanish translation?",
          translationMode: null,
          cardCounts: [],
        },
      })
      .mockResolvedValueOnce({
        type: "prepared",
        preparation: {
          question: null,
          translationMode: "defaultOnly",
          cardCounts: [],
        },
      })
      .mockResolvedValueOnce({
        type: "accepted",
        text: "Created",
        spec: generatedContent("Welcome"),
      });

    await act(async (): Promise<void> => {
      await result.current.send("Create a welcome page");
    });
    expect(commit).not.toHaveBeenCalled();
    expect(result.current.messages.at(-1)?.text).toBe(
      "Should I add a Spanish translation?"
    );

    // A section saved in another tab must not change the flow of this reply.
    rerender({
      config: chatConfig,
      sections: [template],
      scopeKey: "layout",
      freeze,
    });
    await act(async (): Promise<void> => {
      await result.current.send("English only");
    });
    expect(execute.mock.calls.map(([request]): string => request.mode)).toEqual(
      ["prepare", "prepare", "create"]
    );
    expect(
      execute.mock.calls.every(([, context]): boolean => !context.savedSections)
    ).toBe(true);
    expect(freeze).not.toHaveBeenCalled();
    expect(result.current.error).toBeNull();
    expect(commit).toHaveBeenCalledOnce();
    expect(data().content).toEqual(generatedContent("Welcome").content);
  }
);

it("when the entity changes on the same layout then chat clears the pending creation question", async (): Promise<void> => {
  const current = setup(undefined, true, false, {
    config: chatConfig,
    sections: [],
    scopeKey: "first location",
    freeze: vi.fn(),
  });
  stubGenerationExecutor(async (): Promise<ExecutorReply> => ({
    type: "prepared",
    preparation: {
      question: "Should I add a Spanish translation?",
      translationMode: null,
      cardCounts: [],
    },
  }));

  await act(async (): Promise<void> => {
    await current.result.current.send("Create the first location page");
  });
  expect(current.result.current.isAwaitingPageClarification).toBe(true);

  current.rerender({
    config: chatConfig,
    sections: [],
    scopeKey: "second location",
    freeze: vi.fn(),
  });
  expect(current.result.current.isAwaitingPageClarification).toBe(false);
  expect(current.result.current.messages).toEqual([]);
  expect(current.commit).not.toHaveBeenCalled();
});

it.each(["cancel", "transport"] as const)(
  "when an intent update stops then only retained generated sections are saved (%s)",
  async (reason): Promise<void> => {
    const environment = testGenerationEnvironment("/local-intent", chatConfig);
    const release = vi.fn();
    const saveGeneratedSections = vi.fn((): string[] => []);
    const { result } = renderHook(() =>
      useLayoutGenerationChat(environment, "layout", "layout", undefined, {
        config: chatConfig,
        sections: [],
        scopeKey: "scope",
        freeze: () => ({ sections: [], release }),
        saveGeneratedSections,
      })
    );
    let data = layout();
    const commit = vi.fn();
    act((): void => {
      result.current.canvas.attach({
        read: () => data,
        resolve: async (candidate) => candidate,
        preview: (next) => {
          data = next;
        },
        validate: () => {},
        commit,
        materializeFullPageUpdate: (baseline, step) =>
          applyFullPageUpdateStep(environment.catalog, baseline, step),
        preserveSectionResolution: (resolved) => resolved,
      });
    });
    const retained = {
      type: "Heading",
      props: {
        id: "retained",
        text: "Retained",
        savedSectionName: "Retained",
        savedSectionId: intentSavedSectionId("retained"),
      },
    };
    let signalApplied!: () => void;
    const applied = new Promise<void>((resolve): void => {
      signalApplied = resolve;
    });
    vi.mocked(executeGeneration).mockImplementationOnce(
      async (_request, _environment, signal, _id, _reveal, onStep) => {
        await onStep!(
          {
            kind: "insert",
            collection: { ownerId: "main", slotPath: "/content" },
            anchor: { position: "end" },
            sections: [
              retained,
              {
                type: "Heading",
                props: {
                  id: "discarded",
                  text: "Discarded",
                  savedSectionName: "Discarded",
                  savedSectionId: intentSavedSectionId("discarded"),
                },
              },
            ],
          },
          0
        );
        await onStep!({ kind: "remove", sectionId: "discarded" }, 1);
        signalApplied();
        if (reason === "cancel") {
          await new Promise<void>((resolve) =>
            signal.addEventListener("abort", () => resolve(), { once: true })
          );
        }
        throw new GenerationError("Connection closed", false, true);
      }
    );
    await act(async (): Promise<void> => {
      const turn = result.current.generateIntent("Add a guide");
      await applied;
      if (reason === "cancel") {
        result.current.cancel();
      }
      await turn;
    });
    expect(commit).toHaveBeenCalledOnce();
    expect(saveGeneratedSections).toHaveBeenCalledExactlyOnceWith([retained]);
    expect(release.mock.invocationCallOrder[0]).toBeLessThan(
      saveGeneratedSections.mock.invocationCallOrder[0]
    );
  }
);
