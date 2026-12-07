import { Content, Portal, Root, Title } from "@radix-ui/react-dialog";
import {
  DropZone,
  Puck,
  createUsePuck,
  resolveAllData,
  useGetPuck,
  type Config,
  type Data,
  type FieldTransforms,
  type IframeConfig,
  type Metadata,
  type Overrides,
  type UiState,
} from "@puckeditor/core";
import { RotateCcw, RotateCw, X } from "lucide-react";
import React from "react";
import { InspectorSession } from "../../editor/inspectorSessionPlugin.tsx";
import { YextPuckFieldOverrides } from "../../fields/fieldOverrides.ts";
import { translatedPuckFieldOverrides } from "../../fields/translatedPuckFieldOverrides.tsx";
import {
  SavedSectionConflictError,
  SavedSectionsContext,
  type SavedSection,
} from "../../local-editor/savedSectionsStorage.tsx";
import { withGenerationCatalog } from "../../utils/createPuckGenerationCatalog.ts";
import { pt } from "../../utils/i18n/platform.ts";
import type { StreamDocument } from "../../utils/types/StreamDocument.ts";
import { getGenerationCatalog } from "../layoutGeneration/shared/catalogRegistry.ts";
import { synchronizeManualCardSlots } from "../layoutGeneration/shared/synchronizeManualCardSlots.ts";
import { fieldsOverride } from "../puck/components/FieldsOverride.tsx";
import { TransformedFieldTooltip } from "../puck/components/TransformedFieldTooltip.tsx";
import { Button } from "../puck/ui/button.tsx";
import { clonePuckResolveData } from "../utils/clonePuckResolveData.ts";
import { loadMapboxIntoIframe } from "../utils/loadMapboxIntoIframe.tsx";
import {
  getSavedSectionDestination,
  getSavedSectionRole,
  isSavedSectionCompatible,
  snapshotSavedSection,
} from "./savedSectionData.ts";
import { SavedSectionEditorContext } from "./savedSectionEditorContext.ts";

const usePuck = createUsePuck();
const rootZone = "root:default-zone";

export type SavedSectionEditOptions = {
  config: Config;
  host: React.RefObject<HTMLDivElement>;
  fieldTransforms?: FieldTransforms<Config>;
  metadata?: Metadata;
  iframe?: IframeConfig;
};

type EditSessionProps = {
  options: SavedSectionEditOptions;
  section: SavedSection;
  page: Data;
  streamDocument: StreamDocument;
  viewports: UiState["viewports"];
  trigger: HTMLButtonElement;
  sessionRef: React.MutableRefObject<ReturnType<typeof useGetPuck> | undefined>;
  onClose: () => void;
};

/** Keep manual card backups current inside the draft while Puck edits their visible slots. */
function DraftEditor({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const getPuck = useGetPuck();
  const data = usePuck((state) => state.appState.data);
  React.useEffect((): void => {
    const { config, dispatch } = getPuck();
    const synchronized = synchronizeManualCardSlots(data, config);
    if (synchronized !== data) {
      dispatch({ type: "setData", data: synchronized, recordHistory: false });
    }
  }, [data, getPuck]);
  return <InspectorSession>{children}</InspectorSession>;
}

function DraftPreview({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const preventNavigation = (event: React.MouseEvent): void => {
    if ((event.target as Element).closest?.("a[href], area[href]")) {
      event.preventDefault();
    }
  };
  return (
    <div
      style={{ display: "contents" }}
      onClickCapture={preventNavigation}
      onAuxClickCapture={preventNavigation}
    >
      {children}
    </div>
  );
}

/**
 * 1. Resolve a copy of the saved section with the active page group's data.
 * 2. Expose the section's child slots in a separate Puck session.
 * 3. Save an authored snapshot to the catalog, or discard the session.
 */
export function SavedSectionEditSession({
  options,
  section,
  page,
  streamDocument,
  viewports,
  trigger,
  sessionRef,
  onClose,
}: EditSessionProps): React.ReactElement {
  const storage = React.useContext(SavedSectionsContext);
  const [data, setData] = React.useState<Data>();
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const savingRef = React.useRef(false);
  const { config, fieldTransforms, iframe, host } = options;
  const draftId = section.component.props.id;
  const draftConfig = React.useMemo((): Config => {
    const component = config.components[section.component.type];
    const draft: Config = {
      ...config,
      components: {
        ...config.components,
        [section.component.type]: {
          ...component,
          resolvePermissions: async (item, params) => {
            const permissions =
              (await component.resolvePermissions?.(item, params)) ??
              params.permissions;
            return item.props.id === draftId
              ? { ...permissions, drag: false, delete: false, duplicate: false }
              : permissions;
          },
        },
      },
      root: {
        ...config.root,
        fields: {},
        render: (): React.ReactElement => (
          <DropZone zone="default-zone" allow={[]} />
        ),
      },
    };
    return withGenerationCatalog(draft, getGenerationCatalog(config));
  }, [config, draftId, section.component.type]);

  const metadata = React.useMemo(
    () => ({ ...options.metadata, streamDocument }),
    [options.metadata, streamDocument]
  );
  const destination = React.useMemo(
    () => getSavedSectionDestination(page, config, section.component),
    [page, config, section.component]
  );
  React.useEffect((): (() => void) => {
    let active = true;
    if (
      destination &&
      isSavedSectionCompatible(section.component, config, destination)
    ) {
      void resolveAllData(
        clonePuckResolveData({ root: page.root, content: [section.component] }),
        draftConfig,
        metadata
      )
        .then((resolved): void => {
          if (active) {
            setData(resolved);
          }
        })
        .catch((): void => {
          if (active) {
            setError(
              pt("failedToOpenSavedSection", "Cannot open this saved section.")
            );
          }
        });
    } else {
      setError(
        pt("failedToOpenSavedSection", "Cannot open this saved section.")
      );
    }
    return (): void => {
      active = false;
      sessionRef.current = undefined;
    };
  }, [
    config,
    destination,
    draftConfig,
    metadata,
    page.root,
    section.component,
    sessionRef,
  ]);

  const saveChanges = async (): Promise<void> => {
    const session = sessionRef.current?.();
    if (!session || savingRef.current || !storage) {
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      const [item, extra] = session.appState.data.content;
      if (
        !item ||
        extra ||
        item.props.id !== draftId ||
        item.type !== section.component.type ||
        getSavedSectionRole(item) !== getSavedSectionRole(section.component) ||
        !destination
      ) {
        throw new Error(pt("failedToSaveSection", "Cannot save this section."));
      }
      const snapshot = snapshotSavedSection(item, config);
      if (!isSavedSectionCompatible(snapshot, config, destination)) {
        throw new Error(pt("failedToSaveSection", "Cannot save this section."));
      }
      await storage.updateSection(section, snapshot);
      onClose();
    } catch (failure) {
      setError(
        failure instanceof SavedSectionConflictError
          ? pt(
              "savedSectionEditConflict",
              "This saved section changed or was deleted. Cancel and open it again."
            )
          : pt("failedToSaveSection", "Cannot save this section.")
      );
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Root
      open
      onOpenChange={(open): void => {
        if (!open && !savingRef.current) {
          onClose();
        }
      }}
    >
      <Portal container={host.current}>
        <Content
          data-saved-section-edit=""
          className="ve-fixed ve-inset-0 ve-z-50 ve-bg-white ve-outline-none"
          aria-describedby={undefined}
          onInteractOutside={(event): void => event.preventDefault()}
          onCloseAutoFocus={(event): void => {
            event.preventDefault();
            const pencil = trigger.isConnected
              ? trigger
              : Array.from(
                  document.querySelectorAll<HTMLButtonElement>(
                    "[data-saved-section-edit-id]"
                  )
                ).find(
                  (button) => button.dataset.savedSectionEditId === section.id
                );
            pencil?.focus();
          }}
        >
          <Title className="ve-sr-only">
            {pt("editSavedSection", "Edit {{name}}", { name: section.name })}
          </Title>
          {data ? (
            <SavedSectionEditorContext.Provider value={null}>
              <Puck<Config>
                config={draftConfig}
                data={data}
                ui={{
                  itemSelector: { zone: rootZone, index: 0 },
                  plugin: { current: "blocks" },
                  viewports,
                }}
                metadata={metadata}
                fieldTransforms={fieldTransforms}
                iframe={iframe}
                dnd={{ enableDragHandle: true, disableOutlineDrag: true }}
                overrides={{
                  puck: DraftEditor,
                  iframe: loadMapboxIntoIframe,
                  preview: DraftPreview,
                  fields: fieldsOverride,
                  fieldTypes: {
                    ...translatedPuckFieldOverrides,
                    ...YextPuckFieldOverrides,
                  } as unknown as Overrides["fieldTypes"],
                  componentOverlay: TransformedFieldTooltip,
                  header: (): React.ReactElement => (
                    <DraftToolbar
                      name={section.name}
                      error={error}
                      saving={saving}
                      sessionRef={sessionRef}
                      onClose={onClose}
                      onSave={saveChanges}
                    />
                  ),
                }}
              />
            </SavedSectionEditorContext.Provider>
          ) : (
            <div className="puck-header ve-flex ve-items-center ve-gap-3">
              <strong>{section.name}</strong>
              {error && <span role="alert">{error}</span>}
              <Button
                variant="ghost"
                aria-label={pt("cancel", "Cancel")}
                onClick={onClose}
              >
                <X size={16} aria-hidden="true" />
              </Button>
            </div>
          )}
        </Content>
      </Portal>
    </Root>
  );
}

function DraftToolbar({
  name,
  error,
  saving,
  sessionRef,
  onClose,
  onSave,
}: {
  name: string;
  error: string;
  saving: boolean;
  sessionRef: EditSessionProps["sessionRef"];
  onClose: () => void;
  onSave: () => Promise<void>;
}): React.ReactElement {
  const getPuck = useGetPuck();
  sessionRef.current = getPuck;
  const hasPast = usePuck((state) => state.history.hasPast);
  const hasFuture = usePuck((state) => state.history.hasFuture);
  const dragging = usePuck((state) => state.appState.ui.isDragging);
  return (
    <header className="puck-header ve-flex ve-flex-wrap ve-items-center ve-gap-3 ve-px-3 ve-py-2">
      <strong>{name}</strong>
      {error && (
        <span role="alert" className="ve-text-red-700">
          {error}
        </span>
      )}
      <div className="ve-ml-auto ve-flex ve-items-center ve-gap-2">
        <Button
          variant="ghost"
          aria-label={pt("undo", "Undo")}
          disabled={saving || !hasPast}
          onClick={(): void => getPuck().history.back()}
        >
          <RotateCcw size={16} aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          aria-label={pt("redo", "Redo")}
          disabled={saving || !hasFuture}
          onClick={(): void => getPuck().history.forward()}
        >
          <RotateCw size={16} aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          aria-label={pt("cancel", "Cancel")}
          disabled={saving}
          onClick={onClose}
        >
          <X size={16} aria-hidden="true" />
        </Button>
        <Button
          disabled={saving || dragging}
          onClick={(): void => {
            void onSave();
          }}
        >
          {pt("savedSectionSaveChanges", "Save changes")}
        </Button>
      </div>
    </header>
  );
}
