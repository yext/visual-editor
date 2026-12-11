import {
  resolveAllData,
  walkTree,
  type ComponentData,
  type Config,
  type Data,
} from "@puckeditor/core";
import { v4 as uuidv4, v5 as uuidv5 } from "uuid";
import { mainContentDisallowedComponents } from "../../components/helpers/MainContent.tsx";
import type { StreamDocument } from "../../utils/types/StreamDocument.ts";
import {
  walkAuthored,
  type SavedComponent,
} from "../layoutGeneration/shared/authoredValues.ts";
import { getGenerationCatalog } from "../layoutGeneration/shared/catalogRegistry.ts";
import {
  finalizeSlottedSource,
  isLinkedSource,
} from "../layoutGeneration/shared/slottedItemSource.ts";
import { clonePuckResolveData } from "../utils/clonePuckResolveData.ts";
import { isPlainObject } from "../utils/isPlainObject.ts";

export type SavedSection = {
  id: string;
  name: string;
  sourceLayoutId?: string;
  component: ComponentData;
};

export const generatedSavedSectionId = (runId: string, componentId: string) =>
  uuidv5(JSON.stringify([runId, componentId]), uuidv5.URL);

export const intentSavedSectionId = (componentId: string): string =>
  generatedSavedSectionId("intent", componentId);

type SavedSectionDestination = {
  zone: string;
  items: ComponentData[];
  parentId?: string;
  startIndex: number;
  endIndex: number;
  role?: "header" | "footer";
  occupiedIndex?: number;
};

const rootZone = "root:default-zone";
const savedSectionStructures = new WeakMap<
  Data,
  { config: Config; fixedIds: Set<string>; descendantIds: Set<string> }
>();
const excludedTypes = new Set([
  ...mainContentDisallowedComponents.filter(
    (type): boolean =>
      !["Header", "ExpandedHeader", "Footer", "ExpandedFooter"].includes(type)
  ),
  "AdvancedSettings",
  "PageSettings",
  "Directory",
  "Locator",
  "CustomCodeSection",
]);

/** Find fixed saved sections and generated landmarks, and protect their children. */
export function getSavedSectionStructure(
  data: Data,
  config: Config
): { fixedIds: Set<string>; descendantIds: Set<string> } {
  const cached = savedSectionStructures.get(data);
  if (cached?.config === config) {
    return cached;
  }

  const rootProps = data.root.props;
  const brandLayout =
    rootProps &&
    "brandLayoutRunId" in rootProps &&
    typeof rootProps.brandLayoutRunId === "string";
  const rootIds = new Set(
    data.content
      .filter(
        (item): boolean =>
          !!getSavedSectionRole(item) &&
          (brandLayout || !!item.props.generatedSectionName)
      )
      .map(({ props }) => props.id)
  );
  const parentIdToChildIds = new Map<string, string[]>();
  walkTree(data, config, (items, { parentId }): void => {
    const childIds = parentIdToChildIds.get(parentId) ?? [];
    for (const { props } of items) {
      childIds.push(props.id);
      // The drawer adds this name to a copy when it inserts it into the page.
      if (
        typeof props.savedSectionName === "string" &&
        props.savedSectionName
      ) {
        rootIds.add(props.id);
      }
    }
    parentIdToChildIds.set(parentId, childIds);
  });

  const descendantIds = new Set<string>();
  const remaining = [...rootIds].flatMap(
    (id) => parentIdToChildIds.get(id) ?? []
  );
  for (const id of remaining) {
    if (!descendantIds.has(id)) {
      descendantIds.add(id);
      remaining.push(...(parentIdToChildIds.get(id) ?? []));
    }
  }
  const structure = {
    config,
    fixedIds: new Set([...rootIds, ...descendantIds]),
    descendantIds,
  };
  savedSectionStructures.set(data, structure);
  return structure;
}

/** Recognize dedicated components and authored layout containers with landmark tags. */
export function getSavedSectionRole(
  item: ComponentData
): SavedSectionDestination["role"] {
  if (
    ["Header", "ExpandedHeader"].includes(item.type) ||
    ["header", "nav"].includes(item.props.as)
  ) {
    return "header";
  }
  if (
    ["Footer", "ExpandedFooter"].includes(item.type) ||
    item.props.as === "footer"
  ) {
    return "footer";
  }
}

/** Find the root position for a landmark or the insertion range for a body section. */
export function getSavedSectionDestination(
  data: Data,
  config: Config,
  component?: ComponentData
): SavedSectionDestination | undefined {
  const role = component && getSavedSectionRole(component);
  if (role) {
    const index = role === "header" ? 0 : data.content.length;
    const occupiedIndex = data.content.findIndex(
      (item) => getSavedSectionRole(item) === role
    );
    return {
      zone: rootZone,
      items: data.content,
      startIndex: index,
      endIndex: index,
      role,
      occupiedIndex: occupiedIndex === -1 ? undefined : occupiedIndex,
    };
  }

  const main = data.content.find((item) => item.type === "MainContent");
  if (main) {
    const items = main.props.content ?? [];
    if (
      config.components.MainContent?.fields?.content?.type !== "slot" ||
      !Array.isArray(items)
    ) {
      return undefined;
    }
    return {
      zone: `${main.props.id}:content`,
      items,
      parentId: main.props.id,
      startIndex: 0,
      endIndex: items.length,
    };
  }

  let startIndex = 0;
  let endIndex = data.content.length;
  while (
    startIndex < endIndex &&
    getSavedSectionRole(data.content[startIndex]) === "header"
  ) {
    startIndex++;
  }
  while (
    endIndex > startIndex &&
    getSavedSectionRole(data.content[endIndex - 1]) === "footer"
  ) {
    endIndex--;
  }
  return { zone: rootZone, items: data.content, startIndex, endIndex };
}

function slotAllows(
  type: string,
  field?: { allow?: string[]; disallow?: string[] }
): boolean {
  // Puck treats an allow list as exceptions when disallow is also present.
  if (field?.disallow) {
    return !field.disallow.includes(type) || !!field.allow?.includes(type);
  }
  return field?.allow?.includes(type) ?? true;
}

function isSectionComponent(
  item: ComponentData,
  config: Config,
  atRoot: boolean
): boolean {
  const role = getSavedSectionRole(item);
  if (
    excludedTypes.has(item.type) ||
    (role && !atRoot) ||
    !Object.hasOwn(config.components, item.type) ||
    getGenerationCatalog(config).data.components[item.type]?.nestedOnly
  ) {
    return false;
  }
  if (atRoot && item.props.as === "main") {
    return false;
  }
  const rootMetadata = config.root?.metadata;
  const allowed = atRoot
    ? rootMetadata?.rootAllowedComponentIds
    : rootMetadata?.pageContentAllowedComponentIds;
  if (Array.isArray(allowed) && !allowed.includes(item.type)) {
    return false;
  }
  if (!atRoot) {
    const field = config.components.MainContent?.fields?.content;
    return (
      field?.type === "slot" &&
      slotAllows(item.type, {
        allow: "allow" in field ? field.allow : undefined,
        disallow: "disallow" in field ? field.disallow : undefined,
      })
    );
  }
  return true;
}

/** Determine whether the selection is a section in a page-level slot. */
export function canSaveSection(
  data: Data,
  config: Config,
  selector: { zone?: string; index: number },
  component: ComponentData
): boolean {
  if (!selector.zone || selector.zone === rootZone) {
    return (
      data.content[selector.index]?.props.id === component.props.id &&
      isSectionComponent(component, config, true)
    );
  }
  const destination = getSavedSectionDestination(data, config);
  return (
    !!destination &&
    destination.zone === selector.zone &&
    destination.items[selector.index]?.props.id === component.props.id &&
    isSectionComponent(component, config, false)
  );
}

/** Copy authored JSON and retain the inactive manual cards of a linked source. */
export function snapshotSavedSection(
  component: ComponentData,
  config: Config
): ComponentData {
  const catalog = getGenerationCatalog(config);
  const snapshot = clonePuckResolveData(component);
  const cardSources: SavedComponent[] = [];
  walkAuthored(
    catalog,
    { content: [snapshot] },
    ({ component: node }) => {
      delete node.props.parentData;
      delete node.props.conditionalRender;
      delete node.props.mappedContentEmpty;
      delete node.readOnly;
      if (catalog.data.components[node.type]?.generation?.slottedItemSource) {
        if (isLinkedSource(node.props)) {
          node.props.slots = { ...node.props.slots, CardSlot: [] };
          node.props.manualSlots ??= { CardSlot: [] };
        }
        cardSources.push(node);
      }
    },
    { identityOnly: true }
  );
  for (const node of cardSources.reverse()) {
    finalizeSlottedSource(node, catalog.data.components[node.type], true);
  }
  return JSON.parse(JSON.stringify(snapshot)) as ComponentData;
}

/** Check all authored descendants, including inactive manual cards, against the destination config. */
export function isSavedSectionCompatible(
  component: ComponentData,
  config: Config,
  destination: SavedSectionDestination
): boolean {
  try {
    if (
      getSavedSectionRole(component) !== destination.role ||
      !isSectionComponent(component, config, !destination.parentId)
    ) {
      return false;
    }
    let compatible = true;
    const catalog = getGenerationCatalog(config);
    const visited = new WeakSet<object>();
    const mirroredBackups = new WeakSet<object>();
    walkAuthored(
      catalog,
      { content: [component] },
      ({ component: node, collection }) => {
        visited.add(node);
        if (
          catalog.data.components[node.type]?.generation?.slottedItemSource &&
          !isLinkedSource(node.props) &&
          node.props.manualSlots
        ) {
          mirroredBackups.add(node.props.manualSlots);
        }
        compatible &&=
          Object.hasOwn(config.components, node.type) &&
          slotAllows(node.type, collection.field);
      },
      { identityOnly: true }
    );
    // A component in an old slot could remain in props but have no slot in this layout.
    const hasUnavailableSlot = (value: unknown): boolean => {
      if (Array.isArray(value)) {
        return value.some(hasUnavailableSlot);
      }
      if (!isPlainObject(value) || mirroredBackups.has(value)) {
        return false;
      }
      return (
        (typeof value.type === "string" &&
          isPlainObject(value.props) &&
          typeof value.props.id === "string" &&
          !visited.has(value)) ||
        Object.values(value).some(hasUnavailableSlot)
      );
    };
    return compatible && !hasUnavailableSlot(component);
  } catch {
    return false;
  }
}

/** Collect authored HTML Ids from registered component slots. */
function collectHtmlIds(data: Data, config: Config): Set<string> {
  const ids = new Set<string>();
  walkAuthored(
    getGenerationCatalog(config),
    { content: data.content },
    ({ component }) => {
      if (typeof component.props.attributes?.htmlId === "string") {
        ids.add(component.props.attributes.htmlId);
      }
    },
    { identityOnly: true }
  );
  if (data.content.some((component) => component.type === "MainContent")) {
    ids.add("main-content");
  }
  return ids;
}

/** Update fragment-only links in structured props. Keep full URLs and visible text intact. */
function updateFragmentLinks(
  value: unknown,
  anchorToNewAnchor: Map<string, string>,
  inLink = false
): void {
  if (Array.isArray(value)) {
    value.forEach((item: unknown): void =>
      updateFragmentLinks(item, anchorToNewAnchor, inLink)
    );
  } else if (isPlainObject(value)) {
    for (const [key, child] of Object.entries(value)) {
      const isLink = inLink || key === "href" || key === "link";
      if (isLink && typeof child === "string" && child.startsWith("#")) {
        const anchor = anchorToNewAnchor.get(child.slice(1));
        if (anchor) {
          value[key] = `#${anchor}`;
        }
      } else {
        updateFragmentLinks(child, anchorToNewAnchor, isLink);
      }
    }
  }
}

/** Copy a saved tree with independent identities and page-unique HTML anchors. */
export function copySavedSection(
  data: Data,
  config: Config,
  component: ComponentData
): ComponentData {
  const copy = clonePuckResolveData(component);
  const usedHtmlIds = collectHtmlIds(data, config);
  const originalHtmlIds = collectHtmlIds({ root: {}, content: [copy] }, config);
  const anchorToNewAnchor = new Map<string, string>();
  const catalog = getGenerationCatalog(config);
  const cardSources: SavedComponent[] = [];
  walkAuthored(
    catalog,
    { content: [copy] },
    ({ component: node }) => {
      node.props.id = `${node.type}-${uuidv4()}`;
      const htmlId = node.props.attributes?.htmlId;
      if (typeof htmlId === "string" && htmlId) {
        let newHtmlId = htmlId;
        for (
          let suffix = 2;
          usedHtmlIds.has(newHtmlId) ||
          (newHtmlId !== htmlId && originalHtmlIds.has(newHtmlId));
          suffix++
        ) {
          newHtmlId = `${htmlId}-${suffix}`;
        }
        usedHtmlIds.add(newHtmlId);
        node.props.attributes.htmlId = newHtmlId;
        if (!anchorToNewAnchor.has(htmlId)) {
          anchorToNewAnchor.set(htmlId, newHtmlId);
        }
      }
      if (catalog.data.components[node.type]?.generation?.slottedItemSource) {
        cardSources.push(node);
      }
    },
    { identityOnly: true }
  );
  updateFragmentLinks(copy.props, anchorToNewAnchor);
  for (const node of cardSources.reverse()) {
    finalizeSlottedSource(node, catalog.data.components[node.type]);
  }

  return copy;
}

/**
 * Prepare an independent section copy for the active page.
 *
 * 1. Check the target and clone the authored component tree.
 * 2. Assign component Ids, update HTML anchors, and rebuild card references.
 * 3. Put the copy in the page and resolve it with the destination data.
 */
export function prepareSavedSectionInsert(
  data: Data,
  config: Config,
  destination: SavedSectionDestination,
  index: number,
  component: ComponentData,
  streamDocument: StreamDocument
): { data: Data; copy: ComponentData; resolved: Promise<ComponentData> } {
  if (
    !Number.isInteger(index) ||
    destination.occupiedIndex !== undefined ||
    index < destination.startIndex ||
    index > destination.endIndex ||
    !isSavedSectionCompatible(component, config, destination) ||
    config.components[component.type].permissions?.insert === false
  ) {
    throw new Error("Cannot insert this section here.");
  }

  const copy = copySavedSection(data, config, component);
  const parent = data.content.find(
    (item) => item.props.id === destination.parentId
  );
  if (destination.parentId && !parent) {
    throw new Error("The section destination is unavailable.");
  }
  const unresolvedCopy = clonePuckResolveData(copy);
  const resolved = resolveAllData(
    {
      root: clonePuckResolveData(data.root),
      content: parent
        ? [
            {
              ...parent,
              props: {
                ...clonePuckResolveData(parent.props),
                content: [unresolvedCopy],
              },
            },
          ]
        : [unresolvedCopy],
    },
    config,
    { streamDocument }
  ).then((data): ComponentData => {
    const inserted = parent
      ? data.content[0]?.props.content?.[0]
      : data.content[0];
    if (inserted?.props.id !== copy.props.id) {
      throw new Error("The section could not be resolved.");
    }
    return inserted;
  });
  const items = destination.items.slice();
  items.splice(index, 0, copy);
  return {
    data: {
      ...data,
      content: parent
        ? data.content.map((item): ComponentData =>
            item === parent
              ? { ...item, props: { ...item.props, content: items } }
              : item
          )
        : items,
    },
    copy,
    resolved,
  };
}
