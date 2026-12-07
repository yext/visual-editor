import { translatedPuckFieldOverrides } from "../../fields/translatedPuckFieldOverrides.tsx";
import { withGenerationCatalog } from "../../utils/createPuckGenerationCatalog.ts";
import { getGenerationCatalog } from "../layoutGeneration/shared/catalogRegistry.ts";
import { SearchableBlocks } from "../../editor/blockSearchPlugin.tsx";
import {
  ActionBar,
  AppState,
  ComponentDataOptionalId,
  Config,
  Data,
  FieldLabel,
  InitialHistory,
  Puck,
  blocksPlugin,
  createUsePuck,
  outlinePlugin,
  useGetPuck,
  walkTree,
  type History,
  type OnAction,
} from "@puckeditor/core";
import { ClipboardCopyIcon, ClipboardPasteIcon } from "lucide-react";
import React, { useCallback, useRef } from "react";
import { v4 as uuidv4 } from "uuid";
import { useTranslation } from "react-i18next";
import { useDocument } from "../../hooks/useDocument.tsx";
import { createYextFieldTransforms } from "../../fields/fieldTransforms/index.ts";
import { TransformedFieldTooltip } from "../puck/components/TransformedFieldTooltip.tsx";
import { useErrorContext } from "../../contexts/ErrorContext.tsx";
import { Metadata } from "../../editor/Editor.tsx";
import { EntityTooltipsProvider } from "../../editor/EntityField.tsx";
import { SavedSectionsContext } from "../../local-editor/savedSectionsStorage.tsx";
import { YextPuckFieldOverrides } from "../../fields/fieldOverrides.ts";
import { cn } from "../../utils/cn.ts";
import { DevLogger } from "../../utils/devLogger.ts";
import { msg, pt, usePlatformTranslation } from "../../utils/i18n/platform.ts";
import type { MigrationRegistry } from "../../utils/migrate.ts";
import { compressLayoutHistory } from "../hooks/layout/useLocalStorage.ts";
import { IntentPageGenerationContext } from "../layoutGeneration/chat/useIntentPageGeneration.ts";
import { LayoutGenerationChatUiContext } from "../layoutGeneration/chat/contexts.tsx";
import { layoutGenerationChatPlugin } from "../layoutGeneration/chat/LayoutGenerationChatPlugin.tsx";
import { lockEditorInteraction } from "../layoutGeneration/chat/lockEditorInteraction.ts";
import { fieldsOverride } from "../puck/components/FieldsOverride.tsx";
import { LayoutHeader } from "../puck/components/LayoutHeader.tsx";
import { MetaTitleField } from "../puck/components/meta-title/MetaTitleField.tsx";
import { LayoutSaveState } from "../types/saveState.ts";
import { TemplateMetadata } from "../types/templateMetadata.ts";
import { loadMapboxIntoIframe } from "../utils/loadMapboxIntoIframe.tsx";
import { removeDuplicateActionBars } from "../utils/removeDuplicateActionBars.ts";
import { AdvancedSettings } from "./AdvancedSettings.tsx";
import {
  LayoutPuckOverride,
  LayoutPreviewOverride,
} from "./LayoutPuckOverride.tsx";
import { SaveSectionAction } from "./SavedSectionEditor.tsx";
import { withSavedSectionDrawers } from "./savedSectionDrawerConfig.ts";
import { SavedSectionEditorContext } from "./savedSectionEditorContext.ts";

const devLogger = new DevLogger();
const usePuck = createUsePuck();
const blocks = blocksPlugin();
const outline = outlinePlugin();

// Advanced Settings link configuration
const createAdvancedSettingsLink = () => ({
  type: "custom" as const,
  render: () => {
    const getPuck = useGetPuck();

    return (
      <div className="ve-p-4 ve-flex ve-justify-center ve-items-center">
        <button
          onClick={() => {
            const { dispatch } = getPuck();
            dispatch({
              type: "setUi",
              ui: {
                itemSelector: {
                  zone: "root:advanced",
                  index: 0,
                },
                rightSideBarVisible: true,
              },
            });
          }}
          className={cn(
            "ve-bg-none ve-border-none ve-text-blue-600 ve-no-underline ve-text-sm ve-font-medium ve-cursor-pointer ve-p-0"
          )}
        >
          {pt("advancedSettings", "Advanced Settings")}
        </button>
      </div>
    );
  },
});

type InternalLayoutEditorProps = {
  puckConfig: Config;
  puckInitialHistory: InitialHistory | undefined;
  clearHistory: () => void;
  templateMetadata: TemplateMetadata;
  layoutSaveState: LayoutSaveState | undefined;
  saveLayoutSaveState: (data: any) => void;
  publishLayout: (data: any) => void;
  sendLayoutForApproval: (data: any) => void;
  sendDevSaveStateData: (data: any) => void;
  buildVisualConfigLocalStorageKey: () => string;
  localDev: boolean;
  metadata?: Metadata;
  sectionLibraryMigrationRegistry?: MigrationRegistry;
};

/** Keeps field contents mounted when the editor saves state, and removes label icons. */
const LayoutFieldLabel = (
  props: React.ComponentProps<typeof FieldLabel>
): React.ReactElement => <FieldLabel {...props} icon={undefined} />;

// Render Puck editor
export const InternalLayoutEditor = ({
  puckConfig,
  puckInitialHistory,
  clearHistory,
  templateMetadata,
  layoutSaveState,
  saveLayoutSaveState,
  publishLayout,
  sendLayoutForApproval,
  sendDevSaveStateData,
  buildVisualConfigLocalStorageKey,
  localDev,
  metadata,
  sectionLibraryMigrationRegistry,
}: InternalLayoutEditorProps) => {
  const historyIndex = useRef<number>(0);
  const { i18n } = usePlatformTranslation();
  const streamDocument = useDocument();
  const { i18n: pageI18n } = useTranslation();
  const fieldTransforms = React.useMemo(
    () => createYextFieldTransforms(streamDocument, pageI18n.language),
    [streamDocument, pageI18n.language]
  );
  const { errorCount, errorSources, errorDetails } = useErrorContext();
  const chatUi = React.useContext(LayoutGenerationChatUiContext);
  const editorRef = React.useRef<HTMLDivElement>(null);
  const intent = React.useContext(IntentPageGenerationContext);
  const savedSections = React.useContext(SavedSectionsContext)?.sections;
  const sectionEditHost = useRef<HTMLDivElement>(null);
  const savedSectionActionRef = useRef<OnAction>();
  const onPuckAction = useCallback<OnAction>(
    (action, state, previous): void => {
      savedSectionActionRef.current?.(action, state, previous);
    },
    []
  );
  const layoutGenerationActive =
    (chatUi?.chat.isGeneratingPage ?? false) || (intent?.blocked ?? false);
  React.useEffect(() => {
    if (layoutGenerationActive && editorRef.current) {
      return lockEditorInteraction(editorRef.current);
    }
  }, [layoutGenerationActive]);

  // Keep plugin sidebar fields mounted when saved state changes.
  const plugins = React.useMemo(
    () => [
      { ...blocks, label: pt("sections", "Sections") },
      outline,
      ...(chatUi ? [layoutGenerationChatPlugin] : []),
    ],
    [i18n.language, chatUi]
  );

  /**
   * When the Puck history changes save it to localStorage and send a message
   * to the parent which saves the state to the VES database.
   */
  const handleHistoryChange = useCallback(
    (histories: History<Partial<AppState>>[], index: number) => {
      if (layoutGenerationActive) {
        return;
      }
      if (intent?.suppressSave(histories[index]?.id)) {
        historyIndex.current = index;
        return;
      }

      if (
        index !== 0 &&
        historyIndex.current !== index &&
        histories.length > 0
      ) {
        devLogger.logFunc("handleHistoryChange");
        devLogger.logData("PUCK_INDEX", index);
        devLogger.logData("PUCK_HISTORY", histories);
        historyIndex.current = index;

        const current = histories[index];
        if (!current?.state) {
          return;
        }

        if (localDev || templateMetadata.isDevMode) {
          devLogger.logFunc("saveLayoutToLocalStorage");
          const storageKey = buildVisualConfigLocalStorageKey();
          try {
            window.localStorage.setItem(
              storageKey,
              compressLayoutHistory(histories)
            );
          } catch {
            try {
              // Keep the active draft available on reload when the full history is too large.
              window.localStorage.setItem(
                storageKey,
                compressLayoutHistory([current])
              );
            } catch (draftError) {
              console.warn(
                "Failed to save the layout draft locally.",
                draftError
              );
            }
          }
          if (localDev) {
            return;
          }
        }

        if (layoutSaveState?.hash !== current.id) {
          if (templateMetadata.isDevMode && !templateMetadata.devOverride) {
            devLogger.logFunc("sendDevSaveStateData");
            sendDevSaveStateData({
              payload: {
                devSaveStateData: JSON.stringify(current.state.data),
              },
            });
          } else {
            devLogger.logFunc("saveLayoutSaveState");
            saveLayoutSaveState({
              payload: {
                hash: current.id,
                history: JSON.stringify({
                  data: current.state.data,
                  ui: current.state.ui,
                }),
              },
            });
          }
        }
      }
    },
    [
      layoutGenerationActive,
      intent,
      templateMetadata,
      buildVisualConfigLocalStorageKey,
      layoutSaveState,
      saveLayoutSaveState,
    ]
  );

  const handleClearLocalChanges = () => {
    clearHistory();
    historyIndex.current = 0;
  };

  const handlePublishLayout = async (data: Data) => {
    publishLayout({
      payload: { layoutData: JSON.stringify(data) },
    });
  };

  const handleSendLayoutForApproval = async (data: Data, comment: string) => {
    sendLayoutForApproval({
      payload: {
        layoutData: JSON.stringify(data),
        comment: comment,
      },
    });
  };

  const translatedPuckConfigWithRootFields = React.useMemo(() => {
    const translatedComponents: Config["components"] = {};
    Object.entries(puckConfig.components).forEach(
      ([componentKey, component]) => {
        translatedComponents[componentKey] = {
          ...component,
          label: pt(component.label ?? ""),
        };
      }
    );

    translatedComponents["AdvancedSettings"] = {
      ...AdvancedSettings,
      label: pt("advancedSettings", "Advanced Settings"),
    };

    translatedComponents["PageSettings"] = {
      label: pt("page", "Page"),
      fields: {},
      defaultProps: {
        data: { title: "Page Settings" },
      },
      render: () => <></>,
    };

    const translatedConfig = {
      categories: puckConfig.categories,
      components: translatedComponents,
      root: {
        ...puckConfig.root,
        fields: {
          title: MetaTitleField(),
          description: {
            type: "entityField",
            label: msg("fields.metaDescription", "Meta Description"),
            filter: {
              types: ["type.string"],
            },
          },
          ...puckConfig.root?.fields,
          __advancedSettingsLink: createAdvancedSettingsLink(),
        },
        defaultProps: {
          title: {
            field: "name",
            constantValue: "",
            constantValueEnabled: false,
          },
          description: {
            field: "description",
            constantValue: "",
            constantValueEnabled: false,
          },
          schemaMode: "recommended",
          schemaMarkup: "",
          ...puckConfig.root?.defaultProps,
          __advancedSettingsLink: null,
        },
      },
    };
    return Array.isArray(
      puckConfig.root?.metadata?.pageContentAllowedComponentIds
    )
      ? withGenerationCatalog(
          translatedConfig,
          getGenerationCatalog(puckConfig)
        )
      : translatedConfig;
  }, [puckConfig, i18n.language]);
  const editorConfig = React.useMemo(
    (): typeof translatedPuckConfigWithRootFields =>
      savedSections
        ? withSavedSectionDrawers(
            translatedPuckConfigWithRootFields,
            savedSections
          )
        : translatedPuckConfigWithRootFields,
    [translatedPuckConfigWithRootFields, savedSections]
  );
  const sectionEditOptions = {
    config: translatedPuckConfigWithRootFields,
    host: sectionEditHost,
    fieldTransforms,
    metadata,
  };
  const sectionEditOptionsRef = useRef(sectionEditOptions);
  sectionEditOptionsRef.current = sectionEditOptions;
  const EditableSectionPuckOverride = useCallback(
    ({ children }: { children: React.ReactNode }): React.ReactElement => (
      <LayoutPuckOverride
        savedSectionActionRef={savedSectionActionRef}
        getSectionEditOptions={(): typeof sectionEditOptions =>
          sectionEditOptionsRef.current
        }
      >
        {children}
      </LayoutPuckOverride>
    ),
    []
  );

  // Prevent setPointerCapture errors by wrapping the native method, this is a workaround for a bug in the Puck library where the pointer gets stuck in a drag state when it is no longer active.
  React.useEffect(() => {
    const originalSetPointerCapture = Element.prototype.setPointerCapture;
    let failedCaptureAttempts = new Set<number>();

    // Wrap setPointerCapture to handle cases where the pointer is no longer active
    Element.prototype.setPointerCapture = function (pointerId: number): void {
      try {
        originalSetPointerCapture.call(this, pointerId);
        failedCaptureAttempts.delete(pointerId);
      } catch (error) {
        // If it's a NotFoundError (pointer no longer active), handle it gracefully
        if (error instanceof DOMException && error.name === "NotFoundError") {
          failedCaptureAttempts.add(pointerId);

          // Reset Puck's drag state by dispatching pointer events
          setTimeout(() => {
            const cancelEvent = new PointerEvent("pointercancel", {
              bubbles: true,
              cancelable: true,
              pointerId: pointerId,
            });
            this.dispatchEvent(cancelEvent);

            const upEvent = new PointerEvent("pointerup", {
              bubbles: true,
              cancelable: true,
              pointerId: pointerId,
            });

            this.dispatchEvent(upEvent);
            document.dispatchEvent(cancelEvent);
            document.dispatchEvent(upEvent);
          }, 0);

          return;
        }
        throw error;
      }
    };

    // Global listeners to detect and reset stuck drag states
    const handleGlobalPointerUp = (event: PointerEvent) => {
      if (failedCaptureAttempts.has(event.pointerId)) {
        failedCaptureAttempts.delete(event.pointerId);
        const cancelEvent = new PointerEvent("pointercancel", {
          bubbles: true,
          cancelable: true,
          pointerId: event.pointerId,
        });
        document.dispatchEvent(cancelEvent);
      }
    };

    const handleMouseDown = () => {
      if (failedCaptureAttempts.size > 0) {
        failedCaptureAttempts.forEach((pointerId) => {
          const cancelEvent = new PointerEvent("pointercancel", {
            bubbles: true,
            cancelable: true,
            pointerId: pointerId,
          });
          document.dispatchEvent(cancelEvent);
        });
        failedCaptureAttempts.clear();
      }
    };

    document.addEventListener("pointerup", handleGlobalPointerUp, true);
    document.addEventListener("pointercancel", handleGlobalPointerUp, true);
    document.addEventListener("mousedown", handleMouseDown, true);

    return () => {
      Element.prototype.setPointerCapture = originalSetPointerCapture;
      document.removeEventListener("pointerup", handleGlobalPointerUp, true);
      document.removeEventListener(
        "pointercancel",
        handleGlobalPointerUp,
        true
      );
      document.removeEventListener("mousedown", handleMouseDown, true);
    };
  }, []);

  return (
    <EntityTooltipsProvider>
      {savedSections && <div ref={sectionEditHost} />}
      <div
        ref={editorRef}
        style={{ display: "contents" }}
        aria-busy={layoutGenerationActive || undefined}
      >
        <Puck
          config={editorConfig}
          dnd={{ enableDragHandle: true }}
          fieldTransforms={fieldTransforms}
          data={{}} // we use puckInitialHistory instead
          initialHistory={puckInitialHistory}
          plugins={plugins}
          onAction={savedSections ? onPuckAction : undefined}
          overrides={{
            drawer: SearchableBlocks,
            componentOverlay: TransformedFieldTooltip,
            fields: fieldsOverride,
            header: () => (
              <LayoutHeader
                templateMetadata={templateMetadata}
                onClearLocalChanges={handleClearLocalChanges}
                onHistoryChange={handleHistoryChange}
                onPublishLayout={handlePublishLayout}
                onSendLayoutForApproval={handleSendLayoutForApproval}
                localDev={localDev}
                hasErrors={errorCount > 0}
                errorSources={errorSources}
                errorDetails={errorDetails}
                sectionLibraryMigrationRegistry={
                  sectionLibraryMigrationRegistry
                }
              />
            ),
            iframe: loadMapboxIntoIframe,
            fieldTypes: {
              ...translatedPuckFieldOverrides,
              ...YextPuckFieldOverrides,
            },
            actionBar: ({ children, label, parentAction, dragHandle }) => {
              const getPuck = useGetPuck();
              const savedSectionEditor = React.useContext(
                SavedSectionEditorContext
              );
              const structureFixed = usePuck(
                (state): boolean =>
                  !!state.selectedItem &&
                  !!savedSectionEditor?.isStructureFixed(
                    state.selectedItem.props.id
                  )
              );
              const { appState } = getPuck();
              const itemSelectorState = usePuck(
                (s) => s.appState.ui.itemSelector
              );

              React.useEffect(removeDuplicateActionBars, [itemSelectorState]);

              const isAdvancedSettingsSelected =
                appState?.ui?.itemSelector &&
                appState.ui.itemSelector.zone === "root:advanced";

              if (isAdvancedSettingsSelected) {
                return <></>;
              }

              const copyToClipboard = () => {
                const { appState, getItemBySelector } = getPuck();

                if (!appState.ui.itemSelector) {
                  return;
                }

                const selectedComponent = getItemBySelector(
                  appState.ui.itemSelector
                );
                navigator.clipboard.writeText(
                  JSON.stringify(selectedComponent, null, 2)
                );
              };

              const pasteFromClipboard = async () => {
                const { appState, dispatch, getItemBySelector } = getPuck();

                if (
                  !appState?.ui?.itemSelector?.zone ||
                  appState?.ui?.itemSelector?.index === undefined
                ) {
                  return;
                }

                const selectedComponent = getItemBySelector({
                  index: appState.ui.itemSelector?.index,
                  zone: appState.ui.itemSelector?.zone,
                });

                if (!selectedComponent) {
                  return;
                }

                try {
                  const rawClipboardText = await navigator.clipboard.readText();
                  const pastedData = JSON.parse(rawClipboardText);
                  if (
                    !pastedData.props ||
                    !pastedData.type ||
                    pastedData.type !== selectedComponent?.type
                  ) {
                    alert(
                      pt(
                        "failedToPasteComponentInvalidData",
                        "Failed to paste: Invalid component data."
                      )
                    );
                    return;
                  }
                  if (
                    getPuck().getItemBySelector(appState.ui.itemSelector)?.props
                      .id !== selectedComponent.props.id ||
                    savedSectionEditor?.isStructureFixed(
                      selectedComponent.props.id
                    )
                  ) {
                    return;
                  }

                  // If the pasted data has children, we need to generate new ids for them
                  const newData = walkTree(pastedData, puckConfig, (contents) =>
                    contents.map((item: ComponentDataOptionalId) => {
                      const id = `${item.type}-${uuidv4()}`;
                      // oxlint-disable-next-line no-unused-vars
                      const { id: _, parentData: __, ...rest } = item.props;

                      // CardsWrappers need to have their children's ids preserved in the constantValue array
                      if (item.type.includes("CardsWrapper")) {
                        if (
                          "data" in rest &&
                          "constantValue" in rest.data &&
                          "slots" in rest &&
                          "CardSlot" in rest.slots
                        ) {
                          const constantValue = rest.data.constantValue;
                          if (
                            Array.isArray(constantValue) &&
                            constantValue.every(
                              (cv: unknown) =>
                                typeof cv === "object" && cv && "id" in cv
                            )
                          ) {
                            constantValue.forEach((cv, i) => {
                              cv.id =
                                rest?.slots?.CardSlot[i]?.props?.id || cv.id;
                            });
                          }
                        }
                      }

                      return {
                        ...item,
                        props: { ...rest, id },
                      };
                    })
                  );
                  // preserve the selected component's id and type
                  newData.props.id = selectedComponent.props.id;

                  devLogger.logData("PASTED_DATA", newData);
                  dispatch({
                    type: "replace",
                    destinationZone: appState.ui.itemSelector.zone,
                    destinationIndex: appState.ui.itemSelector.index,
                    data: newData,
                  });
                } catch (err) {
                  if (
                    err instanceof DOMException &&
                    err.name === "NotAllowedError"
                  ) {
                    alert(
                      pt(
                        "failedToPasteComponentPermissionDenied",
                        "Failed to paste: Clipboard access is blocked. Enable paste permissions and try again."
                      )
                    );
                    return;
                  }

                  alert(
                    pt(
                      "failedToPasteComponentInvalidData",
                      "Failed to paste: Invalid component data."
                    )
                  );
                }
              };

              const additionalActions = (
                <>
                  <ActionBar.Action
                    label={pt("actions.copyToClipboard", "Copy to Clipboard")}
                    onClick={copyToClipboard}
                  >
                    <ClipboardCopyIcon size={16} />
                  </ActionBar.Action>
                  {!structureFixed && (
                    <ActionBar.Action
                      label={pt(
                        "actions.pasteFromClipboard",
                        "Paste from Clipboard"
                      )}
                      onClick={pasteFromClipboard}
                    >
                      <ClipboardPasteIcon size={16} />
                    </ActionBar.Action>
                  )}
                  <SaveSectionAction disabled={layoutGenerationActive} />
                </>
              );

              return (
                <ActionBar>
                  <ActionBar.Group>
                    {parentAction}
                    {dragHandle}
                    {label && <ActionBar.Label label={label} />}
                  </ActionBar.Group>
                  <ActionBar.Group>
                    {additionalActions}
                    {children}
                  </ActionBar.Group>
                </ActionBar>
              );
            },
            fieldLabel: LayoutFieldLabel,
            puck: savedSections
              ? EditableSectionPuckOverride
              : LayoutPuckOverride,
            preview: LayoutPreviewOverride,
          }}
          metadata={metadata}
        />
      </div>
    </EntityTooltipsProvider>
  );
};
