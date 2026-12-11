import {
  ActionBar,
  createUsePuck,
  useGetPuck,
  type Data,
  type OnAction,
} from "@puckeditor/core";
import { SaveIcon } from "lucide-react";
import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  SavedSectionsContext,
  type SavedSection,
} from "../../local-editor/savedSectionsStorage.tsx";
import { isDeepEqual } from "../../utils/deepEqual.ts";
import { pt } from "../../utils/i18n/platform.ts";
import type { StreamDocument } from "../../utils/types/StreamDocument.ts";
import { buildPuckHistoryState } from "../utils/buildPuckHistoryState.ts";
import {
  SavedSectionEditSession,
  type SavedSectionEditOptions,
} from "./SavedSectionEditSession.tsx";
import {
  canSaveSection,
  getSavedSectionDestination,
  getSavedSectionStructure,
  isSavedSectionCompatible,
  prepareSavedSectionInsert,
  snapshotSavedSection,
} from "./savedSectionData.ts";
import {
  getSavedSectionDrawerType,
  isSavedSectionDrawerType,
  SavedSectionEditorContext,
} from "./savedSectionEditorContext.ts";

const usePuck = createUsePuck();

export const SaveSectionAction = ({
  disabled,
}: {
  disabled: boolean;
}): React.ReactElement | null => {
  const storage = useContext(SavedSectionsContext);
  const getPuck = useGetPuck();
  const selected = usePuck((puck) => (storage ? puck.selectedItem : null));
  if (!storage || !selected || disabled || storage.frozen) {
    return null;
  }
  const { appState, config } = getPuck();
  const selector = appState.ui.itemSelector;
  if (
    appState.ui.previewMode !== "edit" ||
    !selector ||
    !canSaveSection(appState.data, config, selector, selected)
  ) {
    return null;
  }

  return (
    <ActionBar.Action
      label={pt("actions.saveSection", "Save section")}
      onClick={(): void => {
        const name = window.prompt(
          pt("savedSectionName", "Section name"),
          selected.props.savedSectionName ??
            selected.props.generatedSectionName ??
            ""
        );
        if (name === null) {
          return;
        }
        if (!name.trim()) {
          toast.error(pt("savedSectionNameRequired", "Enter a section name."));
          return;
        }
        try {
          storage.saveSection(
            name.trim(),
            snapshotSavedSection(selected, config)
          );
        } catch {
          toast.error(pt("failedToSaveSection", "Cannot save this section."));
        }
      }}
    >
      <SaveIcon size={16} />
    </ActionBar.Action>
  );
};

/**
 * 1. Make compatible saved records available to Puck's drawer.
 * 2. Replace the drawer-only item with the authored tree at Puck's drop position.
 * 3. Resolve the copy against the destination without adding an undo step.
 */
export const SavedSectionEditor = ({
  children,
  streamDocument,
  blocked,
  actionRef,
  getSectionEditOptions,
}: {
  children: React.ReactNode;
  streamDocument: StreamDocument;
  blocked: boolean;
  actionRef?: React.MutableRefObject<OnAction | undefined>;
  getSectionEditOptions?: () => SavedSectionEditOptions;
}): React.ReactElement => {
  const getPuck = useGetPuck();
  const sections = useContext(SavedSectionsContext)?.sections;
  const [advancedOptions, setAdvancedOptions] = React.useState(false);
  const previewMode = usePuck((puck) =>
    sections?.length ? puck.appState.ui.previewMode : undefined
  );
  const enabled = !!sections?.length && !blocked && previewMode === "edit";
  const [draft, setDraft] =
    useState<
      Omit<
        React.ComponentProps<typeof SavedSectionEditSession>,
        "onClose" | "sessionRef"
      >
    >();
  const draftSession = useRef<ReturnType<typeof useGetPuck>>();
  const [routeShortcuts, setRouteShortcuts] = useState(false);
  const handleShortcuts = (event: React.KeyboardEvent): void => {
    if (!routeShortcuts) {
      return;
    }
    // Puck keeps global shortcuts for the last editor it mounted. Route them
    // here so the page and the draft each use their own actions and history.
    const key = event.key.toLowerCase();
    const command = (event.metaKey || event.ctrlKey) && !event.altKey;
    const history = command && (key === "z" || key === "y");
    const preview = command && !event.shiftKey && key === "i";
    const remove =
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.shiftKey &&
      (key === "delete" || key === "backspace");
    if (!history && !preview && !remove) {
      return;
    }
    event.stopPropagation();
    const target = event.target as Element;
    if (
      event.defaultPrevented ||
      target.closest?.(
        "input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='textbox'], [role='combobox']"
      )
    ) {
      return;
    }
    const session = draft ? draftSession.current?.() : getPuck();
    if (!session) {
      return;
    }
    if (history) {
      event.preventDefault();
      if (key === "y" || event.shiftKey) {
        session.history.forward();
      } else {
        session.history.back();
      }
    } else if (preview && !draft) {
      event.preventDefault();
      session.dispatch({
        type: "setUi",
        ui: {
          previewMode:
            session.appState.ui.previewMode === "edit" ? "interactive" : "edit",
        },
      });
    } else if (remove) {
      const { selectedItem, appState, getPermissions, dispatch } = session;
      const selector = appState.ui.itemSelector;
      if (
        selector?.zone &&
        selectedItem &&
        (!draft ||
          selectedItem.props.id !== draft.section.component.props.id) &&
        !document.querySelector(
          '[role="dialog"]:not([data-saved-section-edit]), [role="alertdialog"]'
        ) &&
        getPermissions({ item: selectedItem }).delete
      ) {
        event.preventDefault();
        dispatch({
          type: "remove",
          zone: selector.zone,
          index: selector.index,
        });
      }
    }
  };
  const active = useRef({ enabled, sections, streamDocument });
  active.current = { enabled, sections, streamDocument };
  const histories = usePuck((puck) =>
    actionRef ? puck.history.histories : undefined
  );
  const rejectedDrop = useRef<{
    data: Data;
    history: ReturnType<ReturnType<typeof useGetPuck>>["history"];
  }>();

  React.useLayoutEffect((): void => {
    const rejected = rejectedDrop.current;
    if (!rejected || histories?.at(-1)?.state.data !== rejected.data) {
      return;
    }
    rejectedDrop.current = undefined;
    const { appState, dispatch, history } = getPuck();
    history.setHistories(rejected.history.histories);
    if (rejected.history.hasFuture) {
      history.setHistoryIndex(rejected.history.index);
    }
    dispatch({ type: "setUi", ui: appState.ui });
  }, [histories, getPuck]);

  const canEditSection = useCallback(
    (section: SavedSection): boolean => {
      const { appState, config } = getPuck();
      const destination = getSavedSectionDestination(
        appState.data,
        config,
        section.component
      );
      return (
        active.current.enabled &&
        !!destination &&
        isSavedSectionCompatible(section.component, config, destination)
      );
    },
    [getPuck]
  );
  const getSavedSectionType = useCallback(
    (section: SavedSection): string | undefined => {
      const { config, getPermissions } = getPuck();
      const type = getSavedSectionDrawerType(section);
      if (
        Object.hasOwn(config.components, type) &&
        getPermissions({ type: section.component.type }).insert &&
        canEditSection(section)
      ) {
        return type;
      }
    },
    [canEditSection, getPuck]
  );
  const isStructureFixed = useCallback(
    (componentId: string): boolean => {
      const { appState, config } = getPuck();
      return getSavedSectionStructure(appState.data, config).fixedIds.has(
        componentId
      );
    },
    [getPuck]
  );

  useEffect((): (() => void) | undefined => {
    if (!actionRef) {
      return;
    }
    let mounted = true;
    actionRef.current = (action, after, before): void => {
      const isDrawerInsert =
        action.type === "insert" &&
        isSavedSectionDrawerType(action.componentType);
      if (
        action.type === "move" ||
        action.type === "reorder" ||
        (action.type === "insert" && !isDrawerInsert) ||
        action.type === "remove" ||
        action.type === "duplicate"
      ) {
        const { fixedIds } = getSavedSectionStructure(
          before.data,
          getPuck().config
        );
        const zones = "sourceZone" in action ? [action.sourceZone] : [];
        if ("destinationZone" in action) {
          zones.push(action.destinationZone);
        }
        if (action.type === "remove") {
          zones.push(action.zone);
        }
        if (
          zones.some((zone): boolean => fixedIds.has(zone.split(":", 1)[0]))
        ) {
          // Puck's Outline uses static slot rules. Restore a rejected drop before it reaches history.
          queueMicrotask((): void => {
            if (!mounted) {
              return;
            }
            const { appState, dispatch } = getPuck();
            if (appState.data === after.data) {
              dispatch({
                type: "set",
                state: buildPuckHistoryState(before.data, {
                  ...before.ui,
                  isDragging: false,
                }),
                recordHistory:
                  action.recordHistory !== false || action.type === "move",
              });
            }
          });
          return;
        }
      }
      if (!isDrawerInsert || action.type !== "insert") {
        return;
      }
      // Puck calls onAction before publishing the insertion and setting its selection.
      queueMicrotask((): void => {
        if (!mounted || !action.id) {
          return;
        }
        const {
          appState,
          config,
          dispatch,
          getItemById,
          getSelectorForId,
          history,
        } = getPuck();
        const drawerItem = getSelectorForId(action.id);
        if (
          !drawerItem ||
          getItemById(action.id)?.type !== action.componentType
        ) {
          return;
        }
        dispatch({ type: "remove", ...drawerItem, recordHistory: false });
        const section = active.current.sections?.find(
          (entry): boolean =>
            getSavedSectionDrawerType(entry) === action.componentType
        );
        const destination =
          section &&
          getSavedSectionDestination(before.data, config, section.component);
        const index = action.destinationIndex;
        const targetStreamDocument = active.current.streamDocument;
        try {
          if (
            !section ||
            !destination ||
            action.destinationZone !== destination.zone ||
            !getSavedSectionType(section)
          ) {
            throw new Error("Invalid saved section destination.");
          }
          const { copy, data, resolved } = prepareSavedSectionInsert(
            before.data,
            config,
            destination,
            index,
            {
              ...section.component,
              props: {
                ...section.component.props,
                savedSectionName: section.name,
                savedSectionId: section.id,
              },
            },
            targetStreamDocument
          );
          // Puck debounces native drag history. Record the real tree in the same edit.
          dispatch({
            type: "set",
            state: buildPuckHistoryState(data, {
              ...appState.ui,
              itemSelector: { zone: destination.zone, index },
            }),
            recordHistory: true,
          });
          const copyId = copy.props.id;
          const inserted = getPuck().getItemById(copyId);
          void resolved
            .then((component): void => {
              if (
                !mounted ||
                targetStreamDocument !== active.current.streamDocument
              ) {
                return;
              }
              const latest = getPuck();
              const selector = latest.getSelectorForId(copyId);
              const item = latest.getItemById(copyId);
              if (
                !selector ||
                item !== inserted ||
                isDeepEqual(item, component)
              ) {
                return;
              }
              const { history } = latest;
              const current = history.histories[history.index];
              const recorded = isDeepEqual(
                current?.state.data,
                latest.appState.data
              );
              latest.dispatch({
                type: "replace",
                data: component,
                destinationZone: selector.zone,
                destinationIndex: selector.index,
                recordHistory: !recorded,
              });
              if (recorded && !history.hasFuture) {
                const next = getPuck().appState;
                history.setHistories([
                  ...history.histories.slice(0, history.index),
                  {
                    ...current,
                    state: buildPuckHistoryState(next.data, next.ui),
                  },
                ]);
              }
            })
            .catch((error: unknown): void => {
              console.error("Cannot resolve the saved section.", error);
            });
        } catch {
          // Replace Puck's pending drawer history with the restored page. Drop the
          // replacement entry after it records, unless it contains a pending edit.
          const skipHistory = isDeepEqual(
            history.histories[history.index]?.state.data,
            before.data
          );
          const occupiedIndex = destination?.occupiedIndex;
          dispatch({
            type: "set",
            state: buildPuckHistoryState(before.data, {
              ...appState.ui,
              ...(occupiedIndex !== undefined && destination
                ? {
                    // The outline can reveal a landmark even when its canvas content is hidden.
                    plugin: { ...appState.ui.plugin, current: "outline" },
                    leftSideBarVisible: true,
                    itemSelector: {
                      zone: destination.zone,
                      index: occupiedIndex,
                    },
                  }
                : { itemSelector: before.ui.itemSelector }),
              isDragging: false,
            }),
            recordHistory: true,
          });
          rejectedDrop.current = skipHistory
            ? { data: getPuck().appState.data, history }
            : undefined;
          toast.error(
            occupiedIndex !== undefined
              ? pt(
                  "savedSectionPositionOccupied",
                  "Remove the existing header or footer before adding another."
                )
              : pt("failedToInsertSavedSection", "Cannot insert this section.")
          );
        }
      });
    };
    return (): void => {
      mounted = false;
      actionRef.current = undefined;
    };
  }, [actionRef, getPuck, getSavedSectionType]);

  if (!actionRef) {
    return <>{children}</>;
  }
  return (
    <SavedSectionEditorContext.Provider
      value={{
        getSavedSectionType,
        canEditSection,
        editSection: getSectionEditOptions
          ? (section, trigger): void => {
              if (!canEditSection(section)) {
                return;
              }
              const { appState } = getPuck();
              setRouteShortcuts(true);
              setDraft({
                options: getSectionEditOptions(),
                section,
                trigger,
                page: appState.data,
                viewports: appState.ui.viewports,
                streamDocument,
              });
            }
          : undefined,
        isStructureFixed,
        advancedOptions,
        setAdvancedOptions,
      }}
    >
      <div style={{ display: "contents" }} onKeyDown={handleShortcuts}>
        {children}
        {draft && (
          <SavedSectionEditSession
            {...draft}
            sessionRef={draftSession}
            onClose={(): void => setDraft(undefined)}
          />
        )}
      </div>
    </SavedSectionEditorContext.Provider>
  );
};
