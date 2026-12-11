import type { Config, Data } from "@puckeditor/core";
import { z } from "zod";
import {
  copySavedSection,
  generatedSavedSectionId,
  getSavedSectionDestination,
  intentSavedSectionId,
  isSavedSectionCompatible,
  type SavedSection,
} from "../../components/savedSectionData.ts";
import type { StreamFields } from "../../../types/entityFields.ts";
import type { PuckGenerationCatalog } from "../../../utils/createPuckGenerationCatalog.ts";
import { createGenerationSchemaCompiler } from "../schema/compiler.ts";
import { exportGenerationSchema } from "../schema/strictSchema.ts";
import { isPlainObject } from "../../utils/isPlainObject.ts";
import {
  clone,
  type Content,
  type SavedComponent,
} from "../shared/authoredValues.ts";
import { finalizeGeneratedContent } from "../shared/finalizeGeneratedContent.ts";
import type { CompiledGenerationRequest } from "../transport/modes.ts";
import { buildEditInventory } from "./edits/buildEditInventory.ts";
import { CreationStream } from "./fullPageGeneration/creationStream.ts";
import {
  fullPageUpdateAnchorSchema,
  type FullPageUpdateStep,
} from "./fullPageUpdate/contracts.ts";
import {
  getSavedSectionFields,
  sectionContentEdits,
} from "./savedSectionFields.ts";

/** A host provides the drawer contents and component config for the current request. */
export type SavedSectionCatalog = {
  config: Config;
  sections: readonly SavedSection[];
  brandLayoutRunId?: string;
};

const pageData = ({ content }: Content): Data =>
  ({ root: {}, content }) as Data;

export const getCompatibleSavedSections = (
  { config, sections }: SavedSectionCatalog,
  data: Content
): SavedSection[] => {
  const destination = getSavedSectionDestination(pageData(data), config);
  return destination
    ? sections.filter(
        ({ component }): boolean =>
          isSavedSectionCompatible(component, config, destination) &&
          config.components[component.type].permissions?.insert !== false
      )
    : [];
};

const clarification = z.strictObject({
  action: z.literal("clarification"),
  question: z.string().min(1),
});

/**
 * 1. Find the saved templates and body sections available for the request.
 * 2. Compile saved-section edits and new section composition for intent updates.
 * 3. Materialize streamed sections once and preserve their Ids in the final result.
 */
export function compileSavedSectionPage(
  mode: "create" | "fullPageUpdate",
  source: SavedSectionCatalog,
  catalog: PuckGenerationCatalog,
  currentData: Content,
  locales: string[],
  entityFields?: StreamFields
): CompiledGenerationRequest {
  const data = pageData(currentData);
  const destination = getSavedSectionDestination(data, source.config);
  const ownerId = destination?.parentId ?? null;
  const owner = data.content.find(({ props }): boolean => props.id === ownerId);
  const inventory = buildEditInventory(catalog, currentData);
  const collection = inventory.collections.find(
    (entry): boolean =>
      entry.ownerId === ownerId &&
      entry.slotPath === (ownerId ? "/content" : null)
  );
  const writable =
    !!destination &&
    !owner?.readOnly?.content &&
    (!owner ||
      (catalog.data.components[owner.type]?.permissions?.edit !== false &&
        catalog.data.components[owner.type]?.permissions?.insert !== false));
  const matchingTemplates = new Map(
    (destination
      ? source.sections.filter(({ component }): boolean =>
          isSavedSectionCompatible(component, source.config, destination)
        )
      : []
    ).map((entry) => [entry.id, entry])
  );
  const eligible = getCompatibleSavedSections(source, currentData).filter(
    ({ component }): boolean =>
      mode === "create" ||
      (writable && !!collection?.allowedInsertionTypes.includes(component.type))
  );
  const templates = new Map(eligible.map((entry) => [entry.id, entry]));
  const existing = (destination?.items ?? []).slice(
    destination?.startIndex,
    destination?.endIndex
  );
  const current = new Map(
    existing.map((component) => [component.props.id as string, component])
  );
  const sectionFields = (component: Data["content"][number]) =>
    getSavedSectionFields(catalog, component, entityFields);
  const existingTemplates = new Map(
    existing.flatMap((component) => {
      const { savedSectionId, generatedSectionName, id } = component.props;
      const sourceId =
        typeof savedSectionId === "string"
          ? savedSectionId
          : generatedSectionName && source.brandLayoutRunId
            ? generatedSavedSectionId(source.brandLayoutRunId, id)
            : undefined;
      const template = sourceId ? matchingTemplates.get(sourceId) : undefined;
      return template ? [[id as string, template] as const] : [];
    })
  );
  const templateFields = new Map(
    eligible.map(({ id, component }) => [
      id,
      getSavedSectionFields(
        catalog,
        component,
        entityFields,
        mode === "create" ? "create" : "copy"
      ),
    ])
  );
  const existingFields = new Map(
    existing
      .filter(({ props }) => existingTemplates.has(props.id))
      .map((component) => [
        component.props.id as string,
        sectionFields(component),
      ])
  );
  const savedSections = eligible.map(({ id, name, component }) => ({
    id,
    name,
    type: component.type,
    description: catalog.data.components[component.type]?.description,
    fields: templateFields.get(id)!.context,
  }));
  const repeated = new Map<string, { text: string; sectionIds: Set<string> }>();
  const sectionsOnPage =
    mode === "fullPageUpdate"
      ? existing.map((component) => {
          const id = component.props.id as string;
          const template = existingTemplates.get(id);
          const item = inventory.components.find(
            (entry) => entry.componentId === id
          );
          const { context: fields } =
            existingFields.get(id) ?? sectionFields(component);
          for (const {
            value,
            bindingOptions,
            currentBinding,
            inactiveUntilManual,
          } of fields) {
            if (
              typeof value !== "string" ||
              bindingOptions ||
              currentBinding ||
              inactiveUntilManual ||
              !/[\p{L}\p{N}]/u.test(value)
            ) {
              continue;
            }
            const key = value.trim().replace(/\s+/g, " ").toLowerCase();
            let match = repeated.get(key);
            if (!match) {
              match = { text: value, sectionIds: new Set() };
              repeated.set(key, match);
            }
            match.sectionIds.add(id);
          }
          return {
            id,
            ...(template
              ? { name: template.name, fields }
              : {
                  name: component.props.generatedSectionName,
                  content: fields
                    .filter(
                      ({ inactiveUntilManual }): boolean => !inactiveUntilManual
                    )
                    .map(({ componentType, path, value, currentBinding }) => ({
                      componentType,
                      path,
                      value,
                      currentBinding,
                    })),
                }),
            type: component.type,
            style: isPlainObject(item?.authoredValues.layout)
              ? {
                  width: item.authoredValues.layout.width,
                  maxWidth: item.authoredValues.layout.maxWidth,
                }
              : undefined,
            canRemove: item?.canRemove ?? false,
            canReorder: item?.canReorder ?? false,
          };
        })
      : [];
  const repeatedContent = [...repeated.values()]
    .filter(({ sectionIds }) => sectionIds.size > 1)
    .sort((a, b) => b.sectionIds.size - a.sectionIds.size)
    .slice(0, 20)
    .map(({ text, sectionIds }) => ({ text, sectionIds: [...sectionIds] }));
  const context = {
    locales,
    savedSections,
    ...(mode === "fullPageUpdate" ? { sectionsOnPage, repeatedContent } : {}),
  };
  const common = {
    isBlankPage: mode === "create",
    context,
    availableComponentNames: [
      ...new Set(
        savedSections.flatMap(({ type, fields }) => [
          type,
          ...fields.map((field) => field.componentType),
        ])
      ),
    ],
  };
  const selection = z.strictObject({
    templateId: eligible.length
      ? z.enum(eligible.map((entry) => entry.id))
      : z.never(),
    edits: sectionContentEdits,
  });
  const templateSelections = [...templateFields].map(([id, fields]) =>
    selection.extend({ templateId: z.literal(id), edits: fields.schema })
  );
  const modelSelection =
    templateSelections.length > 1
      ? z.union(templateSelections)
      : (templateSelections[0] ?? selection);
  const copied: Data["content"] = [];
  const reserved: Data = { ...data, content: [...data.content] };
  const add = ({ templateId, edits }: z.infer<typeof selection>) => {
    const template = templates.get(templateId)!;
    const component = clone(template.component);
    getSavedSectionFields(
      catalog,
      component,
      entityFields,
      mode === "create" ? "create" : "copy"
    ).apply(edits);
    component.props.savedSectionName = template.name;
    component.props.savedSectionId = template.id;
    const copy = copySavedSection(reserved, source.config, component);
    reserved.content.push(copy);
    copied.push(copy);
    return copy;
  };

  if (mode === "create") {
    if (!eligible.length) {
      throw new Error("No compatible saved Sections are available.");
    }
    const makeCreationResponse = <T extends z.ZodType>(sections: T) =>
      z.strictObject({
        result: z.union([
          clarification,
          z.strictObject({
            action: z.literal("create"),
            sections,
          }),
        ]),
        text: z.string(),
      });
    const response = makeCreationResponse(z.array(selection).min(1));
    const accepted: string[] = [];
    const append = (input: unknown, index: number) => {
      const entry = selection.parse(input);
      const serialized = JSON.stringify(entry);
      if (index === accepted.length) {
        add(entry);
        accepted.push(serialized);
      } else if (accepted[index] !== serialized) {
        throw new Error("Generation changed an already applied Section.");
      }
    };
    const spec = () => {
      if (!destination?.parentId) {
        return { content: [...copied] };
      }
      const main = data.content.find(
        ({ props }) => props.id === destination.parentId
      )!;
      return {
        content: [{ ...main, props: { ...main.props, content: [...copied] } }],
      };
    };
    return {
      ...common,
      jsonSchema: exportGenerationSchema(
        makeCreationResponse(z.array(modelSelection).min(1))
      ),
      stream: (reveal) => {
        const stream = new CreationStream(async (path, value) => {
          if (
            path.length === 3 &&
            path[0] === "result" &&
            path[1] === "sections"
          ) {
            if (stream.value.result.action !== "create") {
              throw new Error("Expected creation action before Sections.");
            }
            append(value, path[2] as number);
            await reveal(spec());
          }
        });
        return stream;
      },
      parseResponse: (text) => {
        const parsed = response.parse(JSON.parse(text));
        if (parsed.result.action === "clarification") {
          if (accepted.length) {
            throw new Error("Clarification cannot follow applied Sections.");
          }
          return { text: parsed.result.question, spec: null };
        }
        if (accepted.length > parsed.result.sections.length) {
          throw new Error("Generation omitted an already applied Section.");
        }
        parsed.result.sections.forEach(append);
        return { text: parsed.text, spec: spec() };
      },
    };
  }

  const generation = createGenerationSchemaCompiler(
    catalog,
    locales,
    "insert",
    {
      requireExplicitContent: true,
    }
  );
  const compositionTypes = writable
    ? (collection?.allowedInsertionTypes ?? []).filter(
        (type): boolean =>
          catalog.data.components[type].permissions?.insert !== false &&
          isSavedSectionCompatible(
            { type, props: { id: type } },
            source.config,
            destination
          )
      )
    : [];
  const composition = z.strictObject({
    name: z
      .string()
      .describe(
        "A short drawer name that describes what this new section does."
      ),
    styleSectionId: (current.size
      ? z.enum([...current.keys()]).nullable()
      : z.null()
    ).describe(
      "A visually similar section already in the body, or null to use the page theme and defaults."
    ),
    component: compositionTypes.length
      ? generation.union(
          compositionTypes.map((type) => generation.element(type).wire)
        )
      : z.never(),
  });
  const takenNames = new Set(
    source.sections.map(({ name }) => name.trim().toLowerCase())
  );
  const addIntentSection = (
    entry: z.infer<typeof selection> | z.infer<typeof composition>
  ): SavedComponent => {
    if ("templateId" in entry) {
      return add(entry);
    }
    const wire = entry.component as SavedComponent;
    const component: SavedComponent = generation
      .element(wire.type)
      .apply(wire, undefined);
    const reference = inventory.components.filter(
      ({ sectionId }): boolean =>
        !!sectionId && sectionId === entry.styleSectionId
    );
    finalizeGeneratedContent(
      catalog,
      { content: [component] },
      {
        locales,
        translationMode: "defaultOnly",
        explicitCardLists: generation.explicitCardLists,
        assignId: (): string => `generated-${crypto.randomUUID()}`,
        onPrepared: (node): void => {
          const donor =
            reference.find(
              ({ type, parentId }): boolean =>
                type === node.type &&
                (node !== component || parentId === ownerId)
            ) ?? (node === component ? reference[0] : undefined);
          const schema =
            catalog.data.components[node.type].generation?.props.shape;
          for (const key of [
            "layout",
            "styles",
            "spacing",
            "typography",
            "surface",
            "surfaceRole",
            "backgroundContrast",
          ]) {
            const value = donor?.authoredValues[key];
            if (
              value === undefined ||
              (key === "layout" &&
                (node !== component || !isPlainObject(value))) ||
              (key === "styles" && donor?.type !== node.type)
            ) {
              continue;
            }
            let matched = value;
            if (isPlainObject(value)) {
              // Keep the new heading level and avoid copying reference artwork.
              const { level: _level, ...style } = value;
              if (
                key === "surface" &&
                typeof style.backgroundImage === "string" &&
                /url\s*\(/i.test(style.backgroundImage)
              ) {
                delete style.backgroundImage;
              }
              if (key === "layout") {
                // Match the content width without inheriting the reference grid or height.
                const { width, maxWidth } = style;
                matched = {
                  ...node.props.layout,
                  ...(width !== undefined && { width }),
                  ...(maxWidth !== undefined && { maxWidth }),
                };
              } else {
                matched = { ...node.props[key], ...style };
              }
            }
            if (schema?.[key]?.safeParse(matched).success) {
              node.props[key] = clone(matched);
            }
          }
        },
      }
    );
    const copy = component as Data["content"][number];
    if (
      !destination ||
      !isSavedSectionCompatible(copy, source.config, destination)
    ) {
      throw new Error("The new section is not compatible with the page body.");
    }
    const heading = sectionFields(copy).context.find(
      ({
        componentType,
        value,
        bindingOptions,
        currentBinding,
        inactiveUntilManual,
      }): boolean =>
        /heading/i.test(componentType) &&
        typeof value === "string" &&
        !!value.trim() &&
        !bindingOptions &&
        !currentBinding &&
        !inactiveUntilManual
    )?.value;
    const baseName =
      entry.name.trim().replace(/\s+/g, " ") ||
      (typeof heading === "string" && heading.trim()) ||
      source.config.components[copy.type].label ||
      copy.type;
    let name = baseName;
    for (let suffix = 2; takenNames.has(name.toLowerCase()); suffix++) {
      name = `${baseName} ${suffix}`;
    }
    takenNames.add(name.toLowerCase());
    copy.props.generatedSectionName = name;
    copy.props.savedSectionName = name;
    copy.props.savedSectionId = intentSavedSectionId(copy.props.id);
    reserved.content.push(copy);
    return copy;
  };

  const anchor = fullPageUpdateAnchorSchema;
  const sectionId = z.string();
  const keep = z.strictObject({ kind: z.literal("keep"), sectionId });
  const remove = z.strictObject({ kind: z.literal("remove"), sectionId });
  const reorder = z.strictObject({
    kind: z.literal("reorder"),
    sectionId,
    anchor,
  });
  const update = z.strictObject({
    kind: z.literal("update"),
    sectionId,
    edits: sectionContentEdits,
  });
  const insert = z.strictObject({
    kind: z.literal("insert"),
    anchor,
    sections: z.array(z.union([selection, composition])).min(1),
  });
  const replace = z.strictObject({
    kind: z.literal("replace"),
    sectionId,
    sections: insert.shape.sections,
  });
  const steps = z.union([keep, remove, reorder, update, insert, replace]);
  const modelSteps: z.ZodType[] = [];
  const removable = inventory.components.filter(
    (item) =>
      current.has(item.componentId) &&
      item.canRemove &&
      catalog.data.components[item.type]?.permissions?.delete !== false
  );
  const movable = inventory.components.filter(
    (item) =>
      current.has(item.componentId) &&
      item.canReorder &&
      catalog.data.components[item.type]?.permissions?.drag !== false
  );
  if (current.size) {
    modelSteps.push(keep.extend({ sectionId: z.enum([...current.keys()]) }));
  }
  if (removable.length) {
    modelSteps.push(
      remove.extend({
        sectionId: z.enum(removable.map((item) => item.componentId)),
      })
    );
  }
  if (movable.length) {
    modelSteps.push(
      reorder.extend({
        sectionId: z.enum(movable.map((item) => item.componentId)),
      })
    );
  }
  for (const [id, fields] of existingFields) {
    if (fields.context.length) {
      modelSteps.push(
        update.extend({ sectionId: z.literal(id), edits: fields.schema })
      );
    }
  }
  if (eligible.length || compositionTypes.length) {
    const sections = z
      .array(
        generation.union([
          ...(eligible.length ? [modelSelection] : []),
          ...(compositionTypes.length ? [composition] : []),
        ])
      )
      .min(1);
    modelSteps.push(insert.extend({ sections }));
    if (removable.length) {
      modelSteps.push(
        replace.extend({
          sectionId: z.enum(removable.map((item) => item.componentId)),
          sections,
        })
      );
    }
  }
  const coverage = z
    .array(
      z.strictObject({
        need: z.string().trim().min(1),
        status: z.enum(["covered", "missing"]),
        delivery: z.string().trim().min(1),
      })
    )
    .min(1)
    .describe(
      "List every distinct user requirement before planning steps. Identify the specific visible content and action that will deliver it or what is missing."
    );
  const makeResponse = <T extends z.ZodType>(steps: T) =>
    z.strictObject({
      result: z.union([
        clarification,
        z.strictObject({
          action: z.literal("fullPageUpdate"),
          coverage,
          steps: z.array(steps),
        }),
      ]),
      text: z.string(),
    });
  const response = makeResponse(steps);
  const wireSteps =
    modelSteps.length > 1 ? z.union(modelSteps) : (modelSteps[0] ?? z.string());
  const cache: { serialized: string; step: FullPageUpdateStep }[] = [];
  const updated = new Set<string>();
  const materialize = (input: unknown, index: number): FullPageUpdateStep => {
    const wire = steps.parse(input);
    const serialized = JSON.stringify(wire);
    if (cache[index]) {
      if (cache[index].serialized !== serialized) {
        throw new Error("Intent generation changed an already applied step.");
      }
      return cache[index].step;
    }
    if ("sectionId" in wire && !current.has(wire.sectionId)) {
      throw new Error(
        "Intent generation must target an existing body section."
      );
    }
    let step: FullPageUpdateStep;
    if (wire.kind === "update") {
      if (
        !existingTemplates.has(wire.sectionId) ||
        updated.has(wire.sectionId)
      ) {
        throw new Error(
          "Only a matching saved Section may receive one content update."
        );
      }
      updated.add(wire.sectionId);
      const section = clone(current.get(wire.sectionId)!);
      const fields = sectionFields(section);
      fields.apply(wire.edits);
      step = {
        kind: "update",
        sectionId: wire.sectionId,
        entityFields,
        edits: wire.edits.map(({ fieldId, value }) => {
          const { componentId, componentType, path, bindingOptions } =
            fields.context[fieldId - 1];
          return { componentId, componentType, path, bindingOptions, value };
        }),
      };
    } else if (wire.kind === "replace") {
      step = { ...wire, sections: wire.sections.map(addIntentSection) };
    } else if (wire.kind === "insert" || wire.kind === "reorder") {
      const anchor = wire.anchor;
      if ("componentId" in anchor && !current.has(anchor.componentId)) {
        throw new Error(
          "Intent generation must use a body section as its anchor."
        );
      }
      const parentId = destination?.parentId ?? null;
      // Root-only layouts can have header and footer outside the body range.
      const before = data.content[(destination?.startIndex ?? 0) - 1];
      const after = data.content[destination?.endIndex ?? data.content.length];
      const boundedAnchor =
        !parentId && anchor.position === "start" && before
          ? { position: "after" as const, componentId: before.props.id }
          : !parentId && anchor.position === "end" && after
            ? { position: "before" as const, componentId: after.props.id }
            : anchor;
      step =
        wire.kind === "reorder"
          ? { ...wire, anchor: boundedAnchor }
          : {
              ...wire,
              anchor: boundedAnchor,
              collection: {
                ownerId: parentId,
                slotPath: parentId ? "/content" : null,
              },
              sections: wire.sections.map(addIntentSection),
            };
    } else {
      step = wire;
    }
    cache[index] = { serialized, step };
    return step;
  };
  return {
    ...common,
    context: {
      ...context,
      composableSectionTypes: compositionTypes.map((type) => ({
        type,
        description: catalog.data.components[type].description,
      })),
    },
    availableComponentNames: [
      ...new Set([
        ...common.availableComponentNames,
        ...generation.nodes.keys(),
      ]),
    ],
    jsonSchema: generation.exportSchema(makeResponse(wireSteps)),
    ...(!modelSteps.length
      ? {
          localResult: {
            text: "There are no body sections to adapt and no compatible saved Sections to add.",
            result: { action: "fullPageUpdate", steps: [] },
          },
        }
      : {}),
    streamFullPageUpdate: (apply) => {
      let planned = false;
      const stream = new CreationStream(async (path, value) => {
        if (path.length === 3 && path[0] === "result" && path[1] === "steps") {
          if (!planned) {
            coverage.parse(stream.value.result.coverage);
            planned = true;
          }
          if (stream.value.result.action !== "fullPageUpdate") {
            throw new Error("Expected full-page update action before steps.");
          }
          const index = path[2] as number;
          await apply(materialize(value, index), index);
        }
      });
      return stream;
    },
    parseResponse: (text) => {
      const parsed = response.parse(JSON.parse(text));
      if (parsed.result.action === "clarification") {
        if (cache.length) {
          throw new Error("Clarification cannot follow applied Sections.");
        }
        return parsed;
      }
      if (cache.length > parsed.result.steps.length) {
        throw new Error("Intent generation omitted an already applied step.");
      }
      return {
        text: parsed.text,
        result: {
          action: "fullPageUpdate",
          steps: parsed.result.steps.map(materialize),
        },
      };
    },
  };
}
