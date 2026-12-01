import {
  walkTree,
  type Config,
  type Data,
  type PuckApi,
} from "@puckeditor/core";
import { pt } from "../../../utils/i18n/platform.ts";
import { previewSections } from "./previewScroll.ts";

type DataSelection = PuckApi["appState"]["ui"]["itemSelector"];

/** Puck selectors address positions, so resolve the stable Id against the new data. */
export const selectionForData = (
  data: Data,
  config: Config,
  componentId: string | undefined
): DataSelection => {
  let selector: DataSelection = null;
  if (componentId) {
    walkTree(data, config, (items, { parentId, propName }) => {
      const index = items.findIndex((item) => item.props.id === componentId);
      if (index !== -1) {
        selector = { index, zone: `${parentId}:${propName}` };
      }
    });
  }
  return selector;
};

export const selectionLabel = (puck: PuckApi, dismissedId: string | null) => {
  const item = puck.selectedItem;
  if (!item || item.props.id === dismissedId) {
    return null;
  }
  const label = puck.config.components[item.type]?.label ?? item.type;
  const sections = previewSections(puck.appState.data);
  let componentId: string | undefined = item.props.id;
  while (componentId && componentId !== "root") {
    const sectionIndex = sections.findIndex(
      (section) => section.props.id === componentId
    );
    if (sectionIndex !== -1) {
      return pt(
        "layoutGenerationChat.selectedSection",
        "Selected: Section {{number}} > {{label}}",
        { number: sectionIndex + 1, label }
      );
    }
    componentId = puck.getParentById(componentId)?.props.id;
  }
  return pt("layoutGenerationChat.selectedComponent", "Selected: {{label}}", {
    label,
  });
};
