import { z } from "zod";
import type { StreamFields } from "../../../../types/entityFields.ts";

const id = z.string().trim().min(1);
const component = z.strictObject({
  type: id,
  props: z.record(z.string(), z.any()),
});
export const fullPageUpdateAnchorSchema = z.union([
  z.strictObject({ position: z.enum(["start", "end"]) }),
  z.strictObject({ position: z.enum(["before", "after"]), componentId: id }),
]);
export const fullPageUpdateCollectionSchema = z.strictObject({
  ownerId: id.nullable(),
  slotPath: z.string().nullable(),
});

/** Materialized internal values. The model-facing component schemas are stricter. */
export const fullPageUpdateStepSchema = z.union([
  z.strictObject({ kind: z.literal("keep"), sectionId: id }),
  z.strictObject({ kind: z.literal("remove"), sectionId: id }),
  z.strictObject({
    kind: z.literal("update"),
    sectionId: id,
    edits: z.array(
      z.strictObject({
        componentId: id,
        componentType: id,
        path: z.string(),
        value: z.union([z.string(), z.number(), z.boolean()]),
        bindingOptions: z.array(z.string().nullable()).optional(),
      })
    ),
    entityFields: z.custom<StreamFields>().optional(),
  }),
  z.strictObject({
    kind: z.literal("reorder"),
    sectionId: id,
    anchor: fullPageUpdateAnchorSchema,
  }),
  z.strictObject({
    kind: z.literal("replace"),
    sectionId: id,
    sections: z.array(component).min(1),
  }),
  z.strictObject({
    kind: z.literal("insert"),
    collection: fullPageUpdateCollectionSchema,
    anchor: fullPageUpdateAnchorSchema,
    sections: z.array(component).min(1),
  }),
]);
export type FullPageUpdateStep = z.infer<typeof fullPageUpdateStepSchema>;

export const fullPageUpdateResultSchema = z.union([
  z.strictObject({ action: z.literal("clarification"), question: id }),
  z.strictObject({
    action: z.literal("fullPageUpdate"),
    steps: z.array(fullPageUpdateStepSchema),
  }),
]);
export type FullPageUpdateResult = z.infer<typeof fullPageUpdateResultSchema>;
