import { createContext } from "react";
import type { SavedSection } from "../../local-editor/savedSectionsStorage.tsx";

const savedSectionDrawerPrefix = "SavedSection-";

export const getSavedSectionDrawerType = (section: SavedSection): string =>
  `${savedSectionDrawerPrefix}${section.id}`;
export const isSavedSectionDrawerType = (type: string): boolean =>
  type.startsWith(savedSectionDrawerPrefix);

export const SavedSectionEditorContext = createContext<{
  getSavedSectionType: (section: SavedSection) => string | undefined;
  canEditSection: (section: SavedSection) => boolean;
  editSection?: (section: SavedSection, trigger: HTMLButtonElement) => void;
  isStructureFixed: (componentId: string) => boolean;
  advancedOptions: boolean;
  setAdvancedOptions: (show: boolean) => void;
} | null>(null);
