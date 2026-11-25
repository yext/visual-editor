import type { ComponentData } from "@puckeditor/core";
import React from "react";
import { v4 as uuidv4 } from "uuid";
import { z } from "zod";

export type SavedSection = {
  id: string;
  name: string;
  component: ComponentData;
};

export const SavedSectionsContext = React.createContext<{
  sections: SavedSection[];
  saveSection: (name: string, component: ComponentData) => void;
  deleteSection: (sectionId: string) => void;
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

/** Share a saved section list across page groups and browser tabs on this route. */
export function SavedSectionsProvider({
  routePath,
  children,
}: {
  routePath: string;
  children: React.ReactNode;
}): React.ReactElement {
  const prefix = `visual-editor.local-editor.saved-sections.v1:${encodeURIComponent(routePath)}:`;
  const [sections, setSections] = React.useState<SavedSection[]>([]);

  React.useEffect((): (() => void) => {
    setSections(readSavedSections(prefix));
    const onStorage = (event: StorageEvent): void => {
      if (event.key === null || event.key.startsWith(prefix)) {
        setSections(readSavedSections(prefix));
      }
    };
    window.addEventListener("storage", onStorage);
    return (): void => window.removeEventListener("storage", onStorage);
  }, [prefix]);

  const saveSection = React.useCallback(
    (name: string, component: ComponentData): void => {
      const id = uuidv4();
      const serialized = JSON.stringify({ id, name: name.trim(), component });
      const record = savedSectionSchema.parse(JSON.parse(serialized));
      window.localStorage.setItem(`${prefix}${id}`, serialized);
      setSections((current): SavedSection[] => [...current, record]);
    },
    [prefix]
  );

  const deleteSection = React.useCallback(
    (sectionId: string): void => {
      window.localStorage.removeItem(`${prefix}${sectionId}`);
      setSections((current): SavedSection[] =>
        current.filter((section): boolean => section.id !== sectionId)
      );
    },
    [prefix]
  );

  const value = React.useMemo(
    (): NonNullable<React.ContextType<typeof SavedSectionsContext>> => ({
      sections,
      saveSection,
      deleteSection,
    }),
    [sections, saveSection, deleteSection]
  );
  return (
    <SavedSectionsContext.Provider value={value}>
      {children}
    </SavedSectionsContext.Provider>
  );
}
