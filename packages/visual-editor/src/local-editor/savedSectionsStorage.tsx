import type { ComponentData, Config, Data } from "@puckeditor/core";
import React from "react";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";
import { isDeepEqual } from "../utils/deepEqual.ts";
import type { LocalEditorLayoutDefaults } from "../vite-plugin/local-editor/types.ts";
import {
  canSaveSection,
  generatedSavedSectionId,
  getSavedSectionDestination,
  intentSavedSectionId,
  snapshotSavedSection,
  type SavedSection,
} from "../internal/components/savedSectionData.ts";

export type { SavedSection } from "../internal/components/savedSectionData.ts";

export class SavedSectionConflictError extends Error {
  constructor(readonly reason: "changed" | "deleted") {
    super(`Saved section ${reason}.`);
  }
}

export const SavedSectionsContext = React.createContext<{
  sections: SavedSection[];
  layoutId: string;
  layoutDisplayNames?: Record<string, string>;
  frozen?: boolean;
  saveSection: (name: string, component: ComponentData) => void;
  updateSection: (
    original: SavedSection,
    component: ComponentData
  ) => Promise<void>;
  deleteSection: (sectionId: string) => Promise<void>;
} | null>(null);

const savedSectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  sourceLayoutId: z.string().min(1).optional(),
  component: z.looseObject({
    type: z.string().min(1),
    props: z.looseObject({ id: z.string().min(1) }),
  }),
});

function readSavedSection(key: string): SavedSection | undefined {
  try {
    const record = savedSectionSchema.safeParse(
      JSON.parse(window.localStorage.getItem(key) ?? "null")
    );
    return record.success ? record.data : undefined;
  } catch {
    return undefined;
  }
}

/** Read records for this route. Skip invalid records. */
function readSavedSections(prefix: string): SavedSection[] {
  try {
    const { localStorage } = window;
    return Object.keys(localStorage).flatMap((key): SavedSection[] => {
      if (!key.startsWith(prefix)) {
        return [];
      }
      const record = readSavedSection(key);
      return record && key === `${prefix}${record.id}` ? [record] : [];
    });
  } catch {
    return [];
  }
}

function getBrandLayoutRunId(data: unknown): string | undefined {
  const runId = (
    data as { root?: { props?: { brandLayoutRunId?: unknown } } } | undefined
  )?.root?.props?.brandLayoutRunId;
  return typeof runId === "string" && runId ? runId : undefined;
}

/**
 * 1. Find the sections to save from the default layout.
 * 2. Import new records until the completion receipt exists.
 * 3. Return stored records that can recover their source layout.
 */
function importGeneratedSections(
  prefix: string,
  runId: string,
  layoutId: string,
  data: Data,
  config: Config,
  recoverSource: boolean
): string[] {
  const { localStorage } = window;
  const receiptKey = `${prefix}brand:${encodeURIComponent(runId)}:complete`;
  const completed = !!localStorage.getItem(receiptKey);
  const recordsToRecover: string[] = [];
  if (completed && !recoverSource) {
    return recordsToRecover;
  }

  const entries = data.content.map((component, index) => ({
    component,
    index,
    zone: "root:default-zone",
  }));
  const destination = getSavedSectionDestination(data, config);
  if (destination?.parentId) {
    destination.items.forEach((component, index): void => {
      entries.push({ component, index, zone: destination.zone });
    });
  }
  for (const { component, index, zone } of entries) {
    const name = component.props.generatedSectionName;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      !canSaveSection(data, config, { index, zone }, component)
    ) {
      continue;
    }
    const id = generatedSavedSectionId(runId, component.props.id);
    const key = `${prefix}${id}`;
    if (!completed && localStorage.getItem(key) === null) {
      const record = savedSectionSchema.parse({
        id,
        name,
        sourceLayoutId: layoutId,
        component: snapshotSavedSection(component, config),
      });
      localStorage.setItem(key, JSON.stringify(record));
    } else if (recoverSource) {
      const record = readSavedSection(key);
      if (record?.id === id && !record.sourceLayoutId) {
        recordsToRecover.push(id);
      }
    }
  }
  if (!completed) {
    localStorage.setItem(receiptKey, "1");
  }
  return recordsToRecover;
}

/** Share a saved section list across page groups and browser tabs on this route. */
export function useSavedSections({
  routePath,
  layoutId,
  layoutDisplayNames,
  layoutDefaults,
  config,
}: {
  routePath: string;
  layoutId: string;
  layoutDisplayNames?: Record<string, string>;
  layoutDefaults?: Record<string, LocalEditorLayoutDefaults>;
  config?: Config;
}) {
  const prefix = `visual-editor.local-editor.saved-sections.v1:${encodeURIComponent(routePath)}:`;
  const [sections, setSections] = React.useState<SavedSection[]>([]);
  const [frozen, setFrozen] = React.useState(false);
  const freezeToken = React.useRef<symbol | null>(null);

  // Serialize changes to the same record across tabs when Web Locks are available.
  const changeSection = React.useCallback(
    async (sectionId: string, change: (key: string) => void): Promise<void> => {
      const key = `${prefix}${sectionId}`;
      const applyChange = (): void => {
        // A browser lock can become available after generation starts.
        if (freezeToken.current) {
          throw new DOMException(
            "Saved sections are frozen.",
            "InvalidStateError"
          );
        }
        change(key);
        setSections(readSavedSections(prefix));
      };
      if (window.navigator.locks && !freezeToken.current) {
        await window.navigator.locks.request(key, applyChange);
      } else {
        applyChange();
      }
    },
    [prefix]
  );

  const freeze = React.useCallback(() => {
    const token = Symbol();
    freezeToken.current = token;
    const snapshot = readSavedSections(prefix);
    setSections(snapshot);
    setFrozen(true);
    return {
      sections: snapshot,
      release: () => {
        if (freezeToken.current === token) {
          freezeToken.current = null;
          setFrozen(false);
        }
      },
    };
  }, [prefix]);

  React.useEffect((): (() => void) | undefined => {
    if (frozen) {
      return;
    }
    setSections(readSavedSections(prefix));
    const onStorage = (event: StorageEvent): void => {
      if (
        !freezeToken.current &&
        (event.key === null || event.key.startsWith(prefix))
      ) {
        setSections(readSavedSections(prefix));
      }
    };
    window.addEventListener("storage", onStorage);
    return (): void => window.removeEventListener("storage", onStorage);
  }, [prefix, frozen]);

  React.useEffect((): void => {
    if (freezeToken.current || !layoutDefaults || !config || !layoutId) {
      return;
    }
    const data = layoutDefaults[layoutId]?.defaultLayoutData as
      Data | undefined;
    const runId = getBrandLayoutRunId(data);
    if (!data || !runId || !Array.isArray(data.content)) {
      return;
    }
    try {
      const recoverSource =
        Object.values(layoutDefaults).filter(
          ({ defaultLayoutData }): boolean =>
            getBrandLayoutRunId(defaultLayoutData) === runId
        ).length === 1;
      const recordsToRecover = importGeneratedSections(
        prefix,
        runId,
        layoutId,
        data,
        config,
        recoverSource
      );
      for (const id of recordsToRecover) {
        void changeSection(id, (key): void => {
          const record = readSavedSection(key);
          if (record?.id === id && !record.sourceLayoutId) {
            window.localStorage.setItem(
              key,
              JSON.stringify({ ...record, sourceLayoutId: layoutId })
            );
          }
        }).catch((error: unknown): void => {
          if (!(
            error instanceof DOMException && error.name === "InvalidStateError"
          )) {
            console.error("Cannot recover the saved section source.", error);
          }
        });
      }
    } catch (error) {
      console.error("Cannot save generated sections.", error);
      toast.error("Cannot save generated sections.");
    }
    setSections(readSavedSections(prefix));
  }, [prefix, layoutId, layoutDefaults, config, frozen, changeSection]);

  const saveSection = React.useCallback(
    (name: string, component: ComponentData): void => {
      if (freezeToken.current) {
        return;
      }
      const id = uuidv4();
      const serialized = JSON.stringify({
        id,
        name: name.trim(),
        sourceLayoutId: layoutId,
        component,
      });
      const record = savedSectionSchema.parse(JSON.parse(serialized));
      window.localStorage.setItem(`${prefix}${id}`, serialized);
      setSections((current): SavedSection[] => [...current, record]);
    },
    [prefix, layoutId]
  );

  /** Save the new sections from a completed intent update under stable drawer Ids. */
  const saveGeneratedSections = React.useCallback(
    (components: ComponentData[]): string[] => {
      const failed: string[] = [];
      for (const component of components) {
        const name = component.props.savedSectionName as string;
        try {
          if (!config || freezeToken.current) {
            failed.push(name);
            continue;
          }
          const id = intentSavedSectionId(component.props.id);
          const key = `${prefix}${id}`;
          if (window.localStorage.getItem(key) === null) {
            const record = savedSectionSchema.parse({
              id,
              name,
              sourceLayoutId: layoutId,
              component: snapshotSavedSection(component, config),
            });
            window.localStorage.setItem(key, JSON.stringify(record));
          }
        } catch (error) {
          console.error("Cannot save generated section.", error);
          failed.push(name);
        }
      }
      setSections(readSavedSections(prefix));
      return failed;
    },
    [config, prefix, layoutId]
  );

  const updateSection = React.useCallback(
    (original: SavedSection, component: ComponentData): Promise<void> =>
      changeSection(original.id, (key): void => {
        const stored = window.localStorage.getItem(key);
        if (stored === null) {
          throw new SavedSectionConflictError("deleted");
        }
        const current = savedSectionSchema.safeParse(JSON.parse(stored));
        if (
          !current.success ||
          !isDeepEqual(current.data, {
            ...original,
            ...(current.data.sourceLayoutId && {
              sourceLayoutId: current.data.sourceLayoutId,
            }),
          })
        ) {
          throw new SavedSectionConflictError("changed");
        }
        const serialized = JSON.stringify({ ...current.data, component });
        savedSectionSchema.parse(JSON.parse(serialized));
        window.localStorage.setItem(key, serialized);
      }),
    [changeSection]
  );
  const deleteSection = React.useCallback(
    (sectionId: string): Promise<void> =>
      changeSection(sectionId, (key): void =>
        window.localStorage.removeItem(key)
      ),
    [changeSection]
  );

  const value = React.useMemo(
    (): NonNullable<React.ContextType<typeof SavedSectionsContext>> => ({
      sections,
      layoutId,
      layoutDisplayNames,
      frozen,
      saveSection,
      updateSection,
      deleteSection,
    }),
    [
      sections,
      layoutId,
      layoutDisplayNames,
      frozen,
      saveSection,
      updateSection,
      deleteSection,
    ]
  );
  return { value, freeze, saveGeneratedSections };
}

export function SavedSectionsProvider({
  children,
  ...options
}: Parameters<typeof useSavedSections>[0] & { children: React.ReactNode }) {
  const { value } = useSavedSections(options);
  return (
    <SavedSectionsContext.Provider value={value}>
      {children}
    </SavedSectionsContext.Provider>
  );
}
