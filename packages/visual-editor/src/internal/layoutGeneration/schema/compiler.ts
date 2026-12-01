import type { Fields } from "@puckeditor/core";
import { z } from "zod";
import { getColorGenerationSchema } from "../../../utils/layoutGenerationSchemas/colorFieldSchemas.ts";
import type { PuckGenerationCatalog } from "../../../utils/createPuckGenerationCatalog.ts";
import { isPlainObject } from "../../utils/isPlainObject.ts";
import { unwrapZodSchema as unwrap } from "../../utils/unwrapZodSchema.ts";
import {
  authoredValue,
  clone,
  permitted,
  type SavedComponent,
  walkAuthored,
} from "../shared/authoredValues.ts";
import {
  isRichTextSchema,
  localizedTextSchema,
} from "../shared/localizedText.ts";
import {
  isLinkedSource,
  prepareSlottedSource,
} from "../shared/slottedItemSource.ts";
import { exportGenerationSchema } from "./strictSchema.ts";
import { getEntityGenerationSchema } from "./inferGenerationSchema.ts";

type SchemaNode = {
  /** The strict model-facing schema. */
  wire: z.ZodType;
  /** Apply authored values to library defaults. */
  apply: (value: any, defaults: any) => any;
};

/** Share strict authored contracts while keeping fresh-generation defaults unchanged. */
export const createGenerationSchemaCompiler = (
  catalog: PuckGenerationCatalog,
  locales: string[],
  mode: "create" | "insert" = "create",
  options: {
    requireExplicitContent?: boolean;
    textOverrideLocales?: string[];
  } = {}
) => {
  const components = catalog.data.components;
  const explicitCardLists = new WeakSet<SavedComponent>();
  const fail = (path: string, message: string): never => {
    throw new Error(`Generation schema at ${path}: ${message}`);
  };
  const defaultMarker = z.strictObject({ $default: z.literal(true) });
  const unsetMarker = z.strictObject({ $unset: z.literal(true) });
  const nodes = new Map<string, SchemaNode>();
  const scopedNodes = new WeakMap<
    ReadonlySet<string>,
    Map<string, SchemaNode>
  >();
  const componentNames = new Set<string>();
  // Component boundaries must remain references even when a child occurs once.
  // Otherwise valid nested cards can exceed the provider's inline depth limit.
  const schemaMetadata = z.registry<Record<string, any>>();
  const getMetadata = schemaMetadata.get.bind(schemaMetadata);
  schemaMetadata.get = (schema) =>
    getMetadata(schema) ?? z.globalRegistry.get(schema);
  let componentSchemaId = 0;
  let usesSparseInsertions = false;
  const union = (schemas: z.ZodType[]): z.ZodType =>
    schemas.length === 1 ? schemas[0] : z.union(schemas);
  const describe = (wire: z.ZodType, original: z.ZodType) => {
    const description = original.description ?? unwrap(original).description;
    return description ? wire.describe(description) : wire;
  };
  const checks = (schema: z.ZodType, path: string) => {
    if (getEntityGenerationSchema(schema)) return;
    if (
      ((schema.def as any).checks ?? []).some(
        (check: any) => check._zod.def.check === "custom"
      )
    ) {
      fail(
        path,
        "custom refinements cannot be represented by strict JSON Schema"
      );
    }
    const def = schema.def as any;
    if (["optional", "nullable", "default", "prefault"].includes(def.type)) {
      checks(def.innerType, path);
    }
  };
  const shapeFor = (
    schema: z.ZodObject,
    path: string
  ): Record<string, z.ZodType> => {
    checks(schema, path);
    const shape: Record<string, z.ZodType> = { ...schema.shape };
    const catchall = schema.def.catchall as z.ZodType | undefined;
    if (catchall && catchall.def.type !== "never") {
      if (!shape.defaultValue || !locales.length) {
        fail(
          path,
          "open-ended objects require a localized defaultValue and layout locales"
        );
      }
      if (!localizedTextSchema(schema, locales)) {
        fail(path, "only localized catchalls are supported");
      }
      for (const locale of new Set(locales)) {
        if (
          !locale.trim() ||
          [
            "__proto__",
            "constructor",
            "prototype",
            "defaultValue",
            "hasLocalizedValue",
          ].includes(locale)
        ) {
          fail(path, `invalid locale ${locale}`);
        }
        shape[locale] ??= catchall.optional();
      }
    }
    for (const key of Object.keys(shape))
      if (["__proto__", "constructor", "prototype"].includes(key)) {
        fail(path, `reserved property ${key}`);
      }
    return shape;
  };
  const containsContent = (
    schema: z.ZodType,
    field?: Fields[string]
  ): boolean => {
    const node = unwrap(schema);
    if (
      field?.type === "slot" ||
      localizedTextSchema(schema, locales) ||
      isRichTextSchema(schema)
    )
      return true;
    if (node instanceof z.ZodString) {
      return (
        field?.type === "text" ||
        field?.type === "textarea" ||
        field?.type === "richtext"
      );
    }
    if (node instanceof z.ZodUnion)
      return node.options.some((option) =>
        containsContent(option as z.ZodType, field)
      );
    if (node instanceof z.ZodArray)
      return containsContent(
        node.element as z.ZodType,
        field?.type === "array"
          ? { type: "object", objectFields: field.arrayFields }
          : undefined
      );
    if (node instanceof z.ZodObject)
      return Object.entries(node.shape).some(([key, child]) =>
        containsContent(
          child as z.ZodType,
          field?.type === "object" ? field.objectFields[key] : undefined
        )
      );
    return false;
  };
  const allowsDefaultDescendants = (
    defaults: unknown,
    schema: z.ZodType,
    field: Fields[string] | undefined,
    path: string,
    descendantTypes: ReadonlySet<string>
  ): boolean => {
    try {
      authoredValue(defaults, schema, field, path, (items) => {
        walkAuthored(catalog, { content: clone(items) }, ({ component }) => {
          if (!descendantTypes.has(component.type)) {
            fail(
              path,
              "default contains a descendant outside the insertion scope"
            );
          }
          prepareSlottedSource(component, components[component.type], false);
        });
        return items;
      });
      return true;
    } catch {
      // Defaults outside the scope or incomplete defaults need explicit values.
      return false;
    }
  };
  const value = (
    schema: z.ZodType,
    path: string,
    field?: Fields[string],
    defaults?: any,
    markers = true,
    textContent = false,
    descendantTypes?: ReadonlySet<string>,
    explicitCardSlotsPath?: string
  ): SchemaNode => {
    checks(schema, path);
    const native = unwrap(schema);
    const parsedDefault = markers ? schema.safeParse(undefined) : undefined;
    const fallback = parsedDefault?.success ? parsedDefault.data : undefined;
    // In scoped insertions, a parent schema default also supplies the baseline
    // for child markers.
    if (descendantTypes && defaults === undefined) {
      defaults = fallback;
    }
    const requiresExplicitCards =
      explicitCardSlotsPath !== undefined &&
      (path === explicitCardSlotsPath ||
        path === `${explicitCardSlotsPath}.CardSlot`);
    const allowedDefaults =
      !requiresExplicitCards &&
      (!descendantTypes ||
        allowsDefaultDescendants(
          defaults,
          schema,
          field,
          path,
          descendantTypes
        ));
    const colorSchema = getColorGenerationSchema(native);
    const entitySchema = getEntityGenerationSchema(native);
    let child: SchemaNode;
    if (entitySchema) {
      child = value(
        entitySchema,
        path,
        field,
        defaults,
        false,
        textContent,
        descendantTypes
      );
    } else if (colorSchema) {
      const generated = value(colorSchema, path, undefined, undefined, false);
      child = {
        wire: generated.wire,
        // A new selection replaces the whole color. Never inherit flags from
        // a custom color or a legacy palette value in the baseline.
        apply: (input) => generated.apply(input, undefined),
      };
    } else if (field?.type === "slot") {
      if (!(native instanceof z.ZodArray)) {
        fail(path, "slot must have an array schema");
      }
      const array = native as z.ZodArray;
      if (
        !["unknown", "any"].includes(
          unwrap(array.element as z.ZodType).def.type
        )
      ) {
        fail(
          path,
          "slot items must defer to registered component contracts (use z.unknown())"
        );
      }
      // The parent slot authorizes these children. Independent insertion is
      // permission-checked by the planning context and application boundary.
      const alternatives = Object.keys(components)
        .filter(
          (name) =>
            components[name].generation &&
            permitted(name, field) &&
            (mode === "create" || name !== "MainContent") &&
            (!descendantTypes || descendantTypes.has(name))
        )
        .map((name) => element(name, descendantTypes));
      if (!alternatives.length && !array.safeParse([]).success) {
        fail(path, "required slot has no allowed component contracts");
      }
      child = {
        wire: alternatives.length
          ? array.clone({
              ...array.def,
              element: union(alternatives.map((node) => node.wire)),
            } as any)
          : z.array(z.string()).max(0),
        apply: (input, baseline) =>
          input.map((item: any) => {
            const templates = Array.isArray(baseline)
              ? baseline.filter(
                  (template: SavedComponent) => template.type === item.type
                )
              : [];
            return element(item.type, descendantTypes).apply(
              item,
              mode === "create" && templates.length === 1
                ? templates[0]
                : undefined
            );
          }),
      };
    } else if (native instanceof z.ZodObject) {
      const localized = localizedTextSchema(native, locales);
      const richText = isRichTextSchema(native);
      const children = Object.fromEntries(
        Object.entries(shapeFor(native, path)).map(([key, schema]) => [
          key,
          localized &&
          key !== "defaultValue" &&
          key !== "hasLocalizedValue" &&
          options.textOverrideLocales &&
          !options.textOverrideLocales.includes(key)
            ? { wire: unsetMarker, apply: () => undefined }
            : value(
                options.requireExplicitContent &&
                  localized &&
                  key === "defaultValue"
                  ? unwrap(schema)
                  : schema,
                `${path}.${key}`,
                field?.type === "object" ? field.objectFields[key] : undefined,
                defaults?.[key],
                true,
                textContent ||
                  richText ||
                  (!!localized && key !== "hasLocalizedValue"),
                descendantTypes,
                explicitCardSlotsPath
              ),
        ])
      );
      const entries = Object.entries(children);
      const sparse =
        mode === "insert" &&
        markers &&
        field?.generation?.sparseInsertion === true &&
        allowedDefaults &&
        entries.length > 0 &&
        !native.def.catchall &&
        Object.values(native.shape).every(
          (schema: z.ZodType) => schema.safeParse(undefined).success
        );
      const sparseValueGroups = new Map<
        string,
        { keys: string[]; value: z.ZodType }
      >();
      if (sparse) {
        usesSparseInsertions = true;
        for (const [key, node] of entries) {
          const signature = JSON.stringify(
            z.toJSONSchema(node.wire, { io: "output" })
          );
          const group = sparseValueGroups.get(signature);
          if (group) {
            group.keys.push(key);
          } else {
            sparseValueGroups.set(signature, { keys: [key], value: node.wire });
          }
        }
      }
      child = {
        wire: sparse
          ? z
              .array(
                union(
                  Array.from(sparseValueGroups.values(), ({ keys, value }) =>
                    z.strictObject({
                      key: union(keys.map((key) => z.literal(key))),
                      value,
                    })
                  )
                )
              )
              .max(entries.length)
              .describe(
                "List only properties you need to change. An empty list uses the existing defaults for this group. Omitted properties inherit defaults."
              )
          : z.strictObject(
              Object.fromEntries(entries.map(([key, node]) => [key, node.wire]))
            ),
        apply: (input, baseline) => {
          const result =
            baseline && typeof baseline === "object" && !Array.isArray(baseline)
              ? clone(baseline)
              : {};
          const provided = sparse
            ? (input as { key: string; value: unknown }[]).map(
                ({ key, value }) => [key, value] as const
              )
            : entries.map(([key]) => [key, input[key]] as const);
          const seen = new Set<string>();
          for (const [key, value] of provided) {
            if (sparse && seen.has(key)) {
              fail(path, `duplicate property ${key}`);
            }
            seen.add(key);
            const resultValue = children[key].apply(value, result[key]);
            if (resultValue === undefined) {
              delete result[key];
            } else {
              result[key] = resultValue;
            }
          }
          return result;
        },
      };
    } else if (native instanceof z.ZodArray) {
      const item = value(
        native.element as z.ZodType,
        `${path}[]`,
        field?.type === "array"
          ? { type: "object", objectFields: field.arrayFields }
          : undefined,
        undefined,
        mode === "create",
        textContent,
        descendantTypes
      );
      child = {
        wire: native.clone({ ...native.def, element: item.wire } as any),
        apply: (input, baseline) =>
          input.map((v: any, index: number) =>
            item.apply(v, mode === "create" ? baseline?.[index] : undefined)
          ),
      };
    } else if (native instanceof z.ZodUnion) {
      const textUnion = native.options.some((schema) =>
        localizedTextSchema(schema as z.ZodType, locales)
      );
      const alternatives = native.options.map((schema) => ({
        schema: schema as z.ZodType,
        node: value(
          schema as z.ZodType,
          path,
          field,
          defaults,
          true,
          textContent || textUnion,
          descendantTypes
        ),
      }));
      child = {
        wire: union(alternatives.map(({ node }) => node.wire)),
        apply: (input, baseline) => {
          const selected = alternatives.find(
            ({ node }) => node.wire.safeParse(input).success
          )!;
          if (textUnion) {
            // Direct rich text and localized bundles are different representations.
            // A stale defaultValue must not override newly authored html/json.
            baseline = selected.schema.safeParse(baseline).success
              ? clone(baseline)
              : undefined;
            const branch = unwrap(selected.schema);
            if (
              branch instanceof z.ZodObject &&
              baseline &&
              typeof baseline === "object"
            ) {
              for (const { schema } of alternatives) {
                const other = unwrap(schema);
                if (other instanceof z.ZodObject) {
                  for (const key of Object.keys(other.shape)) {
                    if (!Object.hasOwn(branch.shape, key)) delete baseline[key];
                  }
                }
              }
            }
          }
          return selected.node.apply(input, baseline);
        },
      };
    } else {
      if ((native.def as any).coerce) {
        fail(path, "coercion cannot be represented by a strict wire schema");
      }
      if (
        !["string", "number", "boolean", "literal", "enum", "null"].includes(
          native.def.type
        )
      ) {
        fail(path, `unsupported ${native.def.type} schema`);
      }
      child = { wire: native, apply: (input) => clone(input) };
    }
    if (schema.safeParse(null).success && native.def.type !== "null") {
      const inner = child;
      child = {
        wire: inner.wire.nullable(),
        apply: (input, baseline) =>
          input === null ? null : inner.apply(input, baseline),
      };
    }
    if (!markers) {
      return { ...child, wire: describe(child.wire, schema) };
    }
    const modes = [child.wire];
    const hasDefault =
      allowedDefaults && (defaults !== undefined || fallback !== undefined);
    const explicitContent =
      options.requireExplicitContent &&
      (textContent || containsContent(schema, field));
    if (hasDefault && !explicitContent) {
      modes.push(defaultMarker);
    }
    const canUnset = parsedDefault?.success && !requiresExplicitCards;
    if (canUnset) {
      modes.push(unsetMarker);
    }
    return {
      wire: describe(union(modes), schema),
      apply: (input, baseline) => {
        if (hasDefault && defaultMarker.safeParse(input).success) {
          const selected = baseline === undefined ? fallback : baseline;
          if (selected === undefined) {
            fail(path, "no default is available");
          }
          return clone(selected);
        }
        if (canUnset && unsetMarker.safeParse(input).success) {
          return undefined;
        }
        return child.apply(input, baseline === undefined ? fallback : baseline);
      },
    };
  };
  const element = (
    name: string,
    descendantTypes?: ReadonlySet<string>
  ): SchemaNode => {
    let cache = nodes;
    if (descendantTypes) {
      cache = scopedNodes.get(descendantTypes) ?? new Map<string, SchemaNode>();
      scopedNodes.set(descendantTypes, cache);
    }
    const cached = cache.get(name);
    if (cached) {
      return cached;
    }
    const config = components[name];
    if (!config?.generation) {
      fail(name, "missing generation.props contract");
    }
    let node: SchemaNode;
    const lazy: SchemaNode = {
      wire: z.lazy(() => node.wire),
      apply: (input, baseline) => node.apply(input, baseline),
    };
    cache.set(name, lazy);
    componentNames.add(name);
    if (
      Object.keys(config.generation!.props.shape).some((key) =>
        ["id", "puck", "readOnly"].includes(key)
      )
    ) {
      fail(name, "contract declares editor-owned metadata");
    }
    let explicitCardSlotsPath: string | undefined;
    if (descendantTypes && config.generation!.slottedItemSource) {
      // An explicit data field can switch to manual mode, where an inherited
      // empty CardSlot can seed cards from the wrapper's defaults.
      const defaults = clone(config.defaultProps ?? {});
      const data = isPlainObject(defaults.data) ? defaults.data : {};
      const slots = isPlainObject(defaults.slots) ? defaults.slots : {};
      const manualDefault = {
        type: name,
        props: {
          ...defaults,
          data: { ...data, constantValueEnabled: true },
          slots: {
            CardSlot: Array.isArray(slots.CardSlot) ? slots.CardSlot : [],
          },
        },
      };
      prepareSlottedSource(manualDefault, config, false);
      if (
        !allowsDefaultDescendants(
          manualDefault.props.slots,
          config.generation!.props.shape.slots,
          config.fields?.slots,
          `${name}.slots`,
          descendantTypes
        )
      ) {
        explicitCardSlotsPath = `${name}.slots`;
      }
    }
    const props = value(
      config.generation!.props,
      name,
      { type: "object", objectFields: config.fields ?? {} },
      config.defaultProps,
      true,
      false,
      descendantTypes,
      explicitCardSlotsPath
    );
    // Props themselves are always an authored object; markers apply to its fields.
    const propsWire =
      props.wire instanceof z.ZodUnion
        ? (props.wire.options[0] as z.ZodType)
        : props.wire;
    node = {
      wire: z.strictObject({ type: z.literal(name), props: propsWire }),
      apply: (input, template) => {
        const base = template
          ? clone(template)
          : { type: name, props: clone(config.defaultProps ?? {}) };
        base.props = props.apply(input.props, base.props);
        if (
          config.generation?.slottedItemSource &&
          !isLinkedSource(base.props) &&
          Object.values(input.props.data?.mappings ?? {}).some(
            (mapping: any) => mapping?.constantValueEnabled === true
          )
        ) {
          fail(
            name,
            "Manual card content belongs in slots.CardSlot child components, not data.mappings. Mappings configure entity-linked cards and do not create manual cards."
          );
        }
        if (Array.isArray(input.props.slots?.CardSlot)) {
          explicitCardLists.add(base);
        }
        return base;
      },
    };
    schemaMetadata.add(node.wire, { id: `component${componentSchemaId++}` });
    return lazy;
  };
  const exportSchema = (schema: z.ZodType) =>
    // Wire schemas contain closed objects and explicit required values, with
    // defaults/optionals replaced by markers and transforms/coercion rejected.
    // Input and output contracts are identical. Output export avoids Zod's
    // repeated transform scans over the entire nested component graph.
    exportGenerationSchema(
      schema,
      schemaMetadata,
      "output",
      usesSparseInsertions
    );
  return {
    element: (name: string) => element(name),
    scopedElement: element,
    value,
    shapeFor,
    checks,
    union,
    exportSchema,
    nodes,
    componentNames,
    explicitCardLists,
  };
};
