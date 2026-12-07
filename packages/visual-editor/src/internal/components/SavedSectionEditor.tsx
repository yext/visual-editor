import {
  ActionBar,
  createUsePuck,
  useGetPuck,
  type OnAction,
} from "@puckeditor/core";
import { SaveIcon } from "lucide-react";
import React, { useCallback, useContext, useEffect, useRef } from "react";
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
}: {
  children: React.ReactNode;
  streamDocument: StreamDocument;
  blocked: boolean;
  actionRef?: React.MutableRefObject<OnAction | undefined>;
}): React.ReactElement => {
  const getPuck = useGetPuck();
  const sections = useContext(SavedSectionsContext)?.sections;
  const [advancedOptions, setAdvancedOptions] = React.useState(false);
  const previewMode = usePuck((puck) =>
    sections?.length ? puck.appState.ui.previewMode : undefined
  );
  const enabled = !!sections?.length && !blocked && previewMode === "edit";
  const active = useRef({ enabled, sections, streamDocument });
  active.current = { enabled, sections, streamDocument };

  const getSavedSectionType = useCallback(
    (section: SavedSection): string | undefined => {
      const { appState, config, getPermissions } = getPuck();
      const destination = getSavedSectionDestination(appState.data, config);
      const type = getSavedSectionDrawerType(section);
      if (
        active.current.enabled &&
        destination &&
        Object.hasOwn(config.components, type) &&
        getPermissions({ type: section.component.type }).insert &&
        isSavedSectionCompatible(section.component, config, destination)
      ) {
        return type;
      }
    },
    [getPuck]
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
      if (
        action.type === "move" ||
        action.type === "reorder" ||
        action.type === "insert" ||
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
      if (
        action.type !== "insert" ||
        !isSavedSectionDrawerType(action.componentType)
      ) {
        return;
      }
      // Puck calls onAction before publishing the insertion and setting its selection.
      queueMicrotask((): void => {
        if (!mounted || !action.id) {
          return;
        }
        const { appState, config, dispatch, getItemById, getSelectorForId } =
          getPuck();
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
        const destination = getSavedSectionDestination(before.data, config);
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
          dispatch({
            type: "set",
            state: buildPuckHistoryState(before.data, {
              ...appState.ui,
              itemSelector: before.ui.itemSelector,
            }),
            recordHistory: true,
          });
          toast.error(
            pt("failedToInsertSavedSection", "Cannot insert this section.")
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
        isStructureFixed,
        advancedOptions,
        setAdvancedOptions,
      }}
    >
      {children}
    </SavedSectionEditorContext.Provider>
  );
};
