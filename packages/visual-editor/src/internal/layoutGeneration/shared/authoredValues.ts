import type { Fields } from "@puckeditor/core";
import { z } from "zod";
import { isDeepEqual } from "../../../utils/deepEqual.ts";
import type { PuckGenerationCatalog } from "../../../utils/createPuckGenerationCatalog.ts";
import { clonePuckResolveData } from "../../utils/clonePuckResolveData.ts";
import { unwrapZodSchema as unwrap } from "../../utils/unwrapZodSchema.ts";
import {
  isLinkedSource,
  manualBackup,
  slottedAuthoredProps,
  validateLinkedCardStructure,
  validateSlottedSource,
} from "./slottedItemSource.ts";

export type SavedComponent = {
  type: string;
  props: Record<string, any>;
  [key: string]: any;
};
export type Content = {
  content: SavedComponent[];
  zones?: Record<string, unknown[]>;
};
type Collection = {
  items: SavedComponent[];
  ownerId?: string;
  path: string;
  field?: { allow?: string[]; disallow?: string[] };
};
type InventoryItem = {
  component: SavedComponent;
  collection: Collection;
};
export const permitted = (name: string, field?: Collection["field"]) =>
  !field?.disallow?.includes(name) &&
  (!field?.allow?.length || field.allow.includes(name));
export const clone = clonePuckResolveData;
export const rejectZones = (data: Content) => {
  if (
    Object.values(data.zones ?? {}).some(
      (items) => !Array.isArray(items) || items.length
    )
  ) {
    throw new Error(
      "Populated legacy zones are unsupported. Migrate the layout before generation."
    );
  }
};

/** Identity traversal follows normalized fields even when generation omits them. */
const identitySchema = (field: Fields[string] | undefined): z.ZodType => {
  if (field?.type === "object") {
    return z.object(
      Object.fromEntries(
        Object.entries(field.objectFields).map(([key, child]) => [
          key,
          identitySchema(child),
        ])
      )
    );
  }
  if (field?.type === "array") {
    return z.array(
      identitySchema({ type: "object", objectFields: field.arrayFields })
    );
  }
  return z.unknown();
};

/** Shared value traversal used by extraction, indexing, slot handling and Id allocation. */
export const authoredValue = (
  input: any,
  schema: z.ZodType,
  field: Fields[string] | undefined,
  path: string,
  onSlot: (
    items: SavedComponent[],
    path: string,
    field: NonNullable<Collection["field"]>
  ) => SavedComponent[],
  identityOnly = false
): any => {
  if (input === undefined || input === null) {
    return input;
  }
  const node = unwrap(identityOnly ? identitySchema(field) : schema);
  if (field?.type === "slot") {
    if (!Array.isArray(input)) {
      throw new Error(`${path}: slot must be an array`);
    }
    return onSlot(input, path, field);
  }
  if (node instanceof z.ZodUnion) {
    const alternatives = node.options as z.ZodType[];
    const projected = alternatives.map((option) => {
      try {
        return {
          value: authoredValue(input, option, field, path, (items) => items),
        };
      } catch {
        return undefined;
      }
    });
    let selected = alternatives.findIndex(
      (option, index) =>
        projected[index] !== undefined &&
        option.safeParse(projected[index]!.value).success
    );
    if (selected < 0) {
      // Incomplete defaults can be filled by explicit overrides. Select their
      // structural branch without exposing undeclared properties to the model.
      selected = alternatives.findIndex((option) => {
        const candidate = unwrap(option);
        if (
          candidate instanceof z.ZodObject &&
          typeof input === "object" &&
          !Array.isArray(input)
        ) {
          return Object.entries(candidate.shape).every(([key, value]) => {
            const child = unwrap(value as z.ZodType);
            return (
              !["literal", "enum"].includes(child.def.type) ||
              !Object.hasOwn(input, key) ||
              child.safeParse(input[key]).success
            );
          });
        }
        return (
          (candidate instanceof z.ZodArray && Array.isArray(input)) ||
          candidate.def.type === typeof input
        );
      });
    }
    if (selected < 0) {
      throw new Error(
        `${path}: no authored union alternative matches the value`
      );
    }
    return authoredValue(input, alternatives[selected], field, path, onSlot);
  }
  if (node instanceof z.ZodObject) {
    if (typeof input !== "object" || Array.isArray(input)) {
      return clone(input);
    }
    const fields = field?.type === "object" ? field.objectFields : undefined;
    const catchall = node.def.catchall as z.ZodType | undefined;
    const keys =
      catchall && catchall.def.type !== "never"
        ? Object.keys(input)
        : Object.keys(node.shape);
    return Object.fromEntries(
      keys
        .filter((key) => Object.hasOwn(input, key) && input[key] !== undefined)
        .map((key) => [
          key,
          authoredValue(
            input[key],
            node.shape[key] ?? catchall!,
            fields?.[key],
            `${path}/${key.replaceAll("~", "~0").replaceAll("/", "~1")}`,
            onSlot
          ),
        ])
    );
  }
  if (node instanceof z.ZodArray) {
    if (!Array.isArray(input)) {
      return clone(input);
    }
    return input.map((item: any, index: number) =>
      authoredValue(
        item,
        node.element as z.ZodType,
        field?.type === "array"
          ? { type: "object", objectFields: field.arrayFields }
          : undefined,
        `${path}/${index}`,
        onSlot
      )
    );
  }
  return clone(input);
};

/** Undeclared slots are system-owned and cannot enter the authored inventory. */
export const walkAuthored = (
  catalog: PuckGenerationCatalog,
  data: Content,
  onComponent: (item: InventoryItem) => void,
  options: {
    /** Include system-owned slots for identity allocation and validation only. */
    identityOnly?: boolean;
    /** Generated responses project visible authored slots only. */
    skipManualBackups?: boolean;
    /** Visit each authored collection, including empty slots. */
    onCollection?: (collection: Collection) => void;
  } = {}
) => {
  rejectZones(data);
  const visitCollection = (collection: Collection) => {
    options.onCollection?.(collection);
    collection.items.forEach((component, index) => {
      if (
        !component ||
        typeof component.type !== "string" ||
        !component.props ||
        typeof component.props !== "object" ||
        Array.isArray(component.props)
      ) {
        throw new Error(`${collection.path}/${index}: invalid component`);
      }
      onComponent({ component, collection });
      const config = catalog.data.components[component.type];
      if (config && (config.generation || options.identityOnly)) {
        authoredValue(
          slottedAuthoredProps(component, config),
          config.generation?.props ?? z.object({}),
          { type: "object", objectFields: config.fields ?? {} },
          `${collection.path}/${index}/props`,
          (items, path, field) => {
            visitCollection({
              items,
              ownerId: component.props.id,
              path,
              field,
            });
            return items;
          },
          options.identityOnly
        );
      }
      if (
        !options.skipManualBackups &&
        config?.generation?.slottedItemSource &&
        isLinkedSource(component.props)
      ) {
        visitCollection({
          items: manualBackup(component),
          ownerId: component.props.id,
          path: `${collection.path}/${index}/props/manualSlots/CardSlot`,
          field: { allow: [config.generation.slottedItemSource.cardType] },
        });
      }
    });
  };
  visitCollection({ items: data.content, path: "content" });
};

/** Require targetable identities; check all existing descendant Ids for duplicates. */
export const collectAuthoredIds = (
  catalog: PuckGenerationCatalog,
  data: Content
) => {
  const required = new WeakSet<SavedComponent>();
  walkAuthored(catalog, data, ({ component }) => required.add(component));
  const ids = new Set<string>();
  walkAuthored(
    catalog,
    data,
    ({ component, collection }) => {
      const id = component.props.id;
      if (typeof id !== "string" || !id.trim()) {
        if (required.has(component)) {
          throw new Error(`${collection.path}: missing component Id`);
        }
        return;
      }
      if (ids.has(id)) {
        throw new Error(`${collection.path}: duplicate component Id ${id}`);
      }
      ids.add(id);
    },
    { identityOnly: true }
  );
  return ids;
};

/** Project only declared authored values; never strip data by property name. */
export const extractAuthored = (
  catalog: PuckGenerationCatalog,
  data: Content,
  options: { includeIds?: boolean } = {}
) => {
  const component = (input: SavedComponent): SavedComponent => {
    const config = catalog.data.components[input.type];
    return {
      type: input.type,
      props: {
        ...(options.includeIds === false ? {} : { id: input.props.id }),
        ...(config?.generation
          ? authoredValue(
              slottedAuthoredProps(input, config),
              config.generation.props,
              { type: "object", objectFields: config.fields ?? {} },
              "props",
              (items) => items.map(component)
            )
          : {}),
        ...(config?.generation?.slottedItemSource &&
        isLinkedSource(input.props) &&
        options.includeIds !== false
          ? { manualSlots: { CardSlot: manualBackup(input).map(component) } }
          : {}),
      },
    };
  };
  return { content: data.content.map(component) };
};

export const validateAuthored = (
  catalog: PuckGenerationCatalog,
  data: Content
) => {
  const seenIds = collectAuthoredIds(catalog, data);
  walkAuthored(
    catalog,
    data,
    ({ component, collection }) => {
      const config = Object.hasOwn(catalog.data.components, component.type)
        ? catalog.data.components[component.type]
        : undefined;
      if (!config) {
        throw new Error(
          `${collection.path}: unknown component ${component.type}`
        );
      }
      if (
        !permitted(component.type, collection.field) ||
        (collection.path === "content" &&
          (config.nestedOnly ||
            (catalog.puckOptions.rootAllowedComponentIds &&
              !catalog.puckOptions.rootAllowedComponentIds.includes(
                component.type
              ))))
      ) {
        throw new Error(`${collection.path}: ${component.type} is not allowed`);
      }
      validateSlottedSource(component, config);
      if (
        config.generation?.slottedItemSource &&
        isLinkedSource(component.props)
      ) {
        validateLinkedCardStructure(
          component,
          config,
          catalog,
          seenIds,
          collectAuthoredIds(catalog, { content: manualBackup(component) })
        );
      }
      if (
        config.generation?.slottedItemSource &&
        !isLinkedSource(component.props) &&
        !isDeepEqual(
          extractAuthored(catalog, { content: component.props.slots.CardSlot }),
          extractAuthored(catalog, { content: manualBackup(component) })
        )
      ) {
        throw new Error(
          `${component.type} (${component.props.id}): invalid props/manualSlots/CardSlot`
        );
      }
      if (config.generation) {
        const projected = extractAuthored(catalog, { content: [component] })
          .content[0].props;
        delete projected.id;
        const result = config.generation.props.safeParse(projected);
        if (!result.success) {
          throw new Error(
            `${collection.path} (${component.type}, ${component.props.id}): ${result.error.issues.map((issue) => `props/${issue.path.join("/")}: ${issue.code}`).join(", ")}`
          );
        }
      }
    },
    { identityOnly: true }
  );
};

/** Report a bounded location, never authored values, when resolution changes content. */
export const assertAuthoredPreserved = (
  catalog: PuckGenerationCatalog,
  resolved: Content,
  candidate: Content
) => {
  validateAuthored(catalog, resolved);
  const compare = (
    expected: any,
    actual: any,
    path: string,
    owner?: SavedComponent
  ): void => {
    if (Object.is(expected, actual)) {
      return;
    }
    const context =
      expected && typeof expected.type === "string" && expected.props
        ? expected
        : owner;
    if (
      expected &&
      actual &&
      typeof expected === "object" &&
      typeof actual === "object" &&
      Array.isArray(expected) === Array.isArray(actual)
    ) {
      const keys = new Set([...Object.keys(expected), ...Object.keys(actual)]);
      for (const key of keys) {
        if (Object.hasOwn(expected, key) !== Object.hasOwn(actual, key)) {
          throw new Error(
            `Resolution changed authored state at ${context?.type ?? "page"} (${context?.props.id ?? "root"}): ${path}/${key}`
          );
        }
        compare(expected[key], actual[key], `${path}/${key}`, context);
      }
      if (!Array.isArray(expected) || expected.length === actual.length) {
        return;
      }
    }
    throw new Error(
      `Resolution changed authored state at ${context?.type ?? "page"} (${context?.props.id ?? "root"}): ${path}`
    );
  };
  compare(
    extractAuthored(catalog, candidate),
    extractAuthored(catalog, resolved),
    ""
  );
};
