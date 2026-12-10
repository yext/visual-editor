import type { ComponentData, Config, Data } from "@puckeditor/core";
import React from "react";
import { toast } from "sonner";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";
import { isDeepEqual } from "../utils/deepEqual.ts";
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
  component: z.looseObject({
    type: z.string().min(1),
    props: z.looseObject({ id: z.string().min(1) }),
  }),
});

/** Read records for this route. Skip invalid records. */
function readSavedSections(prefix: string): SavedSection[] {
  try {
    const { localStorage } = window;
    return Object.keys(localStorage).flatMap((key): SavedSection[] => {
      if (!key.startsWith(prefix)) {
        return [];
      }
      try {
        const record = savedSectionSchema.safeParse(
          JSON.parse(localStorage.getItem(key) ?? "null")
        );
        return record.success && key === `${prefix}${record.data.id}`
          ? [record.data]
          : [];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

/** Import a finished brand layout once. Use the same keys if a write fails and the user reopens the layout. */
function importGeneratedSections(
  prefix: string,
  runId: string,
  data: Data,
  config: Config
): void {
  const { localStorage } = window;
  const receiptKey = `${prefix}brand:${encodeURIComponent(runId)}:complete`;
  if (localStorage.getItem(receiptKey)) {
    return;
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
    if (localStorage.getItem(key) === null) {
      const record = savedSectionSchema.parse({
        id,
        name,
        component: snapshotSavedSection(component, config),
      });
      localStorage.setItem(key, JSON.stringify(record));
    }
  }
  localStorage.setItem(receiptKey, "1");
}

/** Share a saved section list across page groups and browser tabs on this route. */
export function useSavedSections({
  routePath,
  defaultLayout,
  config,
}: {
  routePath: string;
  defaultLayout?: unknown;
  config?: Config;
}) {
  const prefix = `visual-editor.local-editor.saved-sections.v1:${encodeURIComponent(routePath)}:`;
  const [sections, setSections] = React.useState<SavedSection[]>([]);
  const [frozen, setFrozen] = React.useState(false);
  const freezeToken = React.useRef<symbol | null>(null);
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
    if (freezeToken.current) {
      return;
    }
    const data = defaultLayout as
      (Data & { root: { props?: { brandLayoutRunId?: unknown } } }) | undefined;
    const runId = data?.root?.props?.brandLayoutRunId;
    if (
      !data ||
      typeof runId !== "string" ||
      !runId ||
      !Array.isArray(data.content) ||
      !config
    ) {
      return;
    }
    try {
      importGeneratedSections(prefix, runId, data, config);
    } catch (error) {
      console.error("Cannot save generated sections.", error);
      toast.error("Cannot save generated sections.");
    }
    setSections(readSavedSections(prefix));
  }, [prefix, defaultLayout, config, frozen]);

  const saveSection = React.useCallback(
    (name: string, component: ComponentData): void => {
      if (freezeToken.current) {
        return;
      }
      const id = uuidv4();
      const serialized = JSON.stringify({ id, name: name.trim(), component });
      const record = savedSectionSchema.parse(JSON.parse(serialized));
      window.localStorage.setItem(`${prefix}${id}`, serialized);
      setSections((current): SavedSection[] => [...current, record]);
    },
    [prefix]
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
    [config, prefix]
  );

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
  const updateSection = React.useCallback(
    (original: SavedSection, component: ComponentData): Promise<void> =>
      changeSection(original.id, (key): void => {
        const stored = window.localStorage.getItem(key);
        if (stored === null) {
          throw new SavedSectionConflictError("deleted");
        }
        const current = savedSectionSchema.safeParse(JSON.parse(stored));
        if (!current.success || !isDeepEqual(current.data, original)) {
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
      frozen,
      saveSection,
      updateSection,
      deleteSection,
    }),
    [sections, frozen, saveSection, updateSection, deleteSection]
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
