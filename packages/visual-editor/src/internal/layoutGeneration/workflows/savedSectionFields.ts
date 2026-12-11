import { z } from "zod";
import { getDefaultRTF } from "../../../editor/TranslatableRichTextField.tsx";
import { richTextHtmlToPlainText } from "../../../utils/plainText.ts";
import { getFieldsForSelector } from "../../../editor/yextEntityFieldUtils.ts";
import type { YextFieldDefinition } from "../../../fields/fields.ts";
import type { StreamFields } from "../../../types/entityFields.ts";
import type { PuckGenerationCatalog } from "../../../utils/createPuckGenerationCatalog.ts";
import { isPlainObject } from "../../utils/isPlainObject.ts";
import { walkAuthored, type SavedComponent } from "../shared/authoredValues.ts";
import {
  finalizeSlottedSource,
  isLinkedSource,
  manualBackup,
} from "../shared/slottedItemSource.ts";

export const sectionContentEdits = z.array(
  z.strictObject({
    fieldId: z.number().int().min(1),
    value: z.union([z.string(), z.number(), z.boolean()]),
  })
);
type Edit = z.infer<typeof sectionContentEdits>[number];
type Fields = Record<string, YextFieldDefinition>;
type FieldTarget = {
  componentId: string;
  componentType: string;
  componentPath: string;
  path: string;
  value: Edit["value"] | null;
  bindingOptions?: (string | null)[];
  format?: "plainText";
  inactiveUntilManual?: true;
};
type Target = FieldTarget & {
  apply: (value: Edit["value"]) => void;
  entityField?: Record<string, unknown>;
};

const copyKeys = new Set([
  "alt",
  "altText",
  "body",
  "buttonText",
  "description",
  "heading",
  "href",
  "label",
  "link",
  "src",
  "subtitle",
  "summary",
  "text",
  "title",
  "url",
]);
const identityKeys = new Set([
  "__proto__",
  "constructor",
  "prototype",
  "id",
  "index",
  "hasLocalizedValue",
]);
const contentFields = new Set([
  "translatableString",
  "image",
  "video",
  "ctaSelector",
]);
const assetFields = new Set(["image", "video", "ctaSelector"]);
const placeholders = new Set([
  "Add your text here.",
  "Your heading",
  "Tell your story here.",
]);

/**
 * Expose content leaves, binding choices, and inactive manual card fields.
 * Arrays have fixed indexes.
 */
export function getSavedSectionFields(
  catalog: PuckGenerationCatalog,
  section: SavedComponent,
  entityFields?: StreamFields,
  mode: "existing" | "copy" | "create" = "existing"
) {
  const targets: Target[] = [];
  const clearPlaceholders: (() => string | undefined)[] = [];
  const cardSources: {
    component: SavedComponent;
    path: string;
    linked: boolean;
  }[] = [];

  walkAuthored(
    catalog,
    { content: [section] },
    ({ component, collection }) => {
      const componentPath = `${collection.path}/${collection.items.indexOf(component)}`;
      const inactiveUntilManual = componentPath.includes(
        "/props/manualSlots/CardSlot/"
      );
      const config = catalog.data.components[component.type];
      if (!config?.generation || config.permissions?.edit === false) {
        return;
      }
      if (config.generation.slottedItemSource) {
        cardSources.push({
          component,
          path: componentPath,
          linked: isLinkedSource(component.props),
        });
      }
      const add = (
        path: string,
        value: FieldTarget["value"],
        apply: Target["apply"],
        bindingOptions?: FieldTarget["bindingOptions"],
        entityField?: Target["entityField"],
        format?: FieldTarget["format"]
      ) => {
        targets.push({
          componentId: component.props.id,
          componentType: component.type,
          componentPath,
          path,
          value,
          apply,
          entityField,
          ...(inactiveUntilManual ? { inactiveUntilManual: true } : {}),
          ...(format ? { format } : {}),
          ...(bindingOptions ? { bindingOptions } : {}),
        });
      };
      const content = (
        owner: Record<string, unknown> | unknown[],
        key: string | number,
        path: string,
        allowScalar: boolean,
        entityField?: Target["entityField"]
      ) => {
        const record = owner as Record<string, unknown>;
        const value = record[key];
        if (Array.isArray(value)) {
          value.forEach((_, index) =>
            content(value, index, `${path}/${index}`, allowScalar, entityField)
          );
        } else if (isPlainObject(value) && typeof value.html === "string") {
          // Plain-prose edits cannot reproduce inline formatting or links.
          if (!/^(?:<p>[^<>]*<\/p>|[^<>]*)$/.test(value.html.trim())) {
            return;
          }
          const prose = richTextHtmlToPlainText(value.html);
          add(
            `${path}/html`,
            prose,
            (next) => {
              if (typeof next !== "string") {
                throw new Error(`Invalid rich text at ${path}.`);
              }
              if (next !== prose) {
                record[key] = { ...value, ...getDefaultRTF(next) };
              }
            },
            undefined,
            entityField,
            "plainText"
          );
        } else if (isPlainObject(value)) {
          const localized =
            Object.hasOwn(value, "hasLocalizedValue") ||
            Object.hasOwn(value, "defaultValue");
          for (const child of Object.keys(value)) {
            if (
              !identityKeys.has(child) &&
              (mode !== "create" || !localized || child === "defaultValue")
            ) {
              content(
                value,
                child,
                `${path}/${child}`,
                (localized &&
                  (child === "defaultValue" ||
                    /^[a-z]{2,3}(?:[-_][a-zA-Z0-9]+)*$/.test(child))) ||
                  copyKeys.has(child),
                entityField
              );
            }
          }
        } else if (
          allowScalar &&
          (typeof value === "string" ||
            typeof value === "number" ||
            typeof value === "boolean")
        ) {
          if (mode !== "existing" && typeof value === "string") {
            clearPlaceholders.push(() => {
              if (!entityField || entityField.constantValueEnabled) {
                const text = record[key];
                if (typeof text === "string" && placeholders.has(text.trim())) {
                  record[key] = "";
                  return component.props.id;
                }
              }
            });
          }
          add(
            path,
            value,
            (next) => {
              if (
                typeof next !== typeof value ||
                (typeof next === "string" &&
                  /\/(url|src|href|link)$/i.test(path) &&
                  /^(?:javascript|vbscript|data):/i.test(next.trim()))
              ) {
                throw new Error(`Invalid content value at ${path}.`);
              }
              record[key] = next;
            },
            undefined,
            entityField
          );
        }
      };
      const fields = (
        definitions: Fields,
        props: Record<string, unknown>,
        path: string,
        source?: Record<string, unknown>,
        sourceOptions?: () => string[]
      ) => {
        for (const [key, field] of Object.entries(definitions)) {
          if (identityKeys.has(key) || (!path && component.readOnly?.[key])) {
            continue;
          }
          const value = props[key];
          const next = `${path}/${key}`;
          if (field.type === "object" && isPlainObject(value)) {
            fields(field.objectFields, value, next, source, sourceOptions);
          } else if (field.type === "array" && Array.isArray(value)) {
            value.forEach((item, index) => {
              if (isPlainObject(item)) {
                fields(
                  field.arrayFields,
                  item,
                  `${next}/${index}`,
                  source,
                  sourceOptions
                );
              }
            });
          } else if (field.type === "entityField" && isPlainObject(value)) {
            const options = (sourceField?: string): string[] => {
              if (!entityFields || (source && !sourceField)) {
                return [];
              }
              return [
                ...new Set(
                  getFieldsForSelector(
                    entityFields,
                    field.filter,
                    undefined,
                    sourceField
                  ).map((item) => item.name)
                ),
              ].sort();
            };
            if (!field.fixedRepeatedField) {
              const bindingOptions: (string | null)[] = source
                ? [
                    ...new Set((sourceOptions?.() ?? []).flatMap(options)),
                  ].sort()
                : options();
              if (!field.disableConstantValueToggle) {
                bindingOptions.unshift(null);
              }
              if (bindingOptions.length) {
                add(
                  `${next}/field`,
                  typeof value.field === "string" && !value.constantValueEnabled
                    ? value.field || null
                    : null,
                  (index) => {
                    const binding =
                      typeof index === "number"
                        ? bindingOptions[index]
                        : undefined;
                    if (binding === null) {
                      value.field = "";
                      value.constantValueEnabled = true;
                    } else if (
                      binding !== undefined &&
                      (!source ||
                        (!source.constantValueEnabled &&
                          options(source.field as string | undefined).includes(
                            binding
                          )))
                    ) {
                      value.field = binding;
                      value.constantValueEnabled = false;
                    } else {
                      throw new Error(
                        `Invalid entity binding at ${next} on ${component.type} (${component.props.id}): choice ${JSON.stringify(index)} resolves to ${JSON.stringify(binding) ?? "no binding"}.`
                      );
                    }
                  },
                  bindingOptions,
                  value
                );
              }
            }
            // A text or asset edit must reach the rendered value. Repeated sources
            // keep their explicit source choice and authored item structure.
            if (
              !field.disableConstantValueToggle ||
              value.constantValueEnabled
            ) {
              content(
                value,
                "constantValue",
                `${next}/constantValue`,
                true,
                !field.repeated && !field.disableConstantValueToggle
                  ? value
                  : undefined
              );
            }
            if (field.repeated && isPlainObject(value.mappings)) {
              fields(
                field.repeated.mappingFields,
                value.mappings,
                `${next}/mappings`,
                value,
                (): string[] =>
                  field.fixedRepeatedField
                    ? typeof value.field === "string"
                      ? [value.field]
                      : []
                    : [
                        ...new Set([
                          ...options(),
                          ...(typeof value.field === "string"
                            ? [value.field]
                            : []),
                        ]),
                      ]
              );
            }
          } else if (
            contentFields.has(field.type) ||
            (field.type === "text" && copyKeys.has(key))
          ) {
            content(props, key, next, !assetFields.has(field.type));
          }
        }
      };
      fields((config.fields as Fields) ?? {}, component.props, "");
    },
    { identityOnly: true }
  );

  // Field Ids are contiguous within each value contract. Ranges avoid repeating
  // entity-path enums for every text atom and keep large drawers within schema limits.
  const groups = new Map<string, { value: z.ZodType; targets: Target[] }>();
  for (const target of targets) {
    const count = target.bindingOptions?.length;
    const key = count ? `binding-${count}` : typeof target.value;
    let group = groups.get(key);
    if (!group) {
      const value = count
        ? z
            .number()
            .int()
            .min(0)
            .max(count - 1)
        : typeof target.value === "number"
          ? z.number()
          : typeof target.value === "boolean"
            ? z.boolean()
            : z.string();
      group = { value, targets: [] };
      groups.set(key, group);
    }
    group.targets.push(target);
  }
  const ordered: Target[] = [];
  const editSchemas = [...groups.values()].map(({ value, targets }) => {
    const first = ordered.length + 1;
    ordered.push(...targets);
    return z.strictObject({
      fieldId: z.number().int().min(first).max(ordered.length),
      value,
    });
  });
  const schema = editSchemas.length
    ? z.array(editSchemas.length === 1 ? editSchemas[0] : z.union(editSchemas))
    : sectionContentEdits.max(0);

  return {
    schema,
    context: ordered.map(
      ({ apply: _apply, entityField, ...target }, index) => ({
        fieldId: index + 1,
        ...target,
        ...(entityField &&
        !target.bindingOptions &&
        !entityField.constantValueEnabled &&
        typeof entityField.field === "string" &&
        entityField.field
          ? { currentBinding: entityField.field }
          : {}),
      })
    ),
    apply(edits: Edit[]) {
      const seen = new Map<number, Edit["value"]>();
      const affected = new Set<string>();
      const checked = edits.flatMap(({ fieldId, value }) => {
        const target = ordered[fieldId - 1];
        if (!target) {
          throw new Error(`Unknown saved Section field: ${fieldId}.`);
        }
        if (seen.has(fieldId)) {
          if (seen.get(fieldId) !== value) {
            throw new Error(
              `Conflicting edits for saved Section field ${fieldId} (${target.componentType} ${target.path}).`
            );
          }
          return [];
        }
        seen.set(fieldId, value);
        affected.add(target.componentId);
        return [{ target, value }];
      });
      const explicitBindings = new Set(
        checked.flatMap(({ target }) =>
          target.bindingOptions && target.entityField
            ? [target.entityField]
            : []
        )
      );
      // Parent source bindings precede their mappings even if the model lists them later.
      checked.sort(
        (a, b) =>
          Number(!!a.target.inactiveUntilManual) -
            Number(!!b.target.inactiveUntilManual) ||
          Number(!!b.target.bindingOptions) -
            Number(!!a.target.bindingOptions) ||
          a.target.path.length - b.target.path.length
      );
      for (const { target, value } of checked) {
        if (
          target.inactiveUntilManual &&
          cardSources.some(
            ({ component, path }): boolean =>
              target.componentPath.startsWith(
                `${path}/props/manualSlots/CardSlot/`
              ) && isLinkedSource(component.props)
          )
        ) {
          throw new Error(
            "Select a manual list source before editing its backup cards."
          );
        }
        target.apply(value);
        const field = target.entityField;
        if (
          field &&
          !explicitBindings.has(field) &&
          !field.constantValueEnabled &&
          field.field
        ) {
          field.field = "";
          field.constantValueEnabled = true;
        }
      }
      for (const clear of clearPlaceholders) {
        const componentId = clear();
        if (componentId) {
          affected.add(componentId);
        }
      }
      if (!edits.length) {
        return [...affected];
      }
      for (const { component, linked } of cardSources.reverse()) {
        if (!affected.has(component.props.id)) {
          continue;
        }
        const { props } = component;
        const nextLinked = isLinkedSource(props);
        if (linked !== nextLinked) {
          if (nextLinked) {
            props.manualSlots = {
              ...props.manualSlots,
              CardSlot: props.slots.CardSlot,
            };
            props.slots.CardSlot = [];
          } else {
            props.slots.CardSlot = manualBackup(component);
          }
        }
        finalizeSlottedSource(
          component,
          catalog.data.components[component.type],
          true
        );
      }
      return [...affected];
    },
  };
}
