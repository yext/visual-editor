import { z } from "zod";
import { compileEditPlanningSchema } from "../workflows/edits/sectionEditPlanningSchema.ts";
import {
  sectionEditPlanSchema,
  sectionEditResultSchema,
} from "../workflows/edits/sectionEditTaskSchema.ts";
import { compileSectionEditSchema } from "../workflows/edits/compileSectionEditSchema.ts";
import { StrictOutputLimitError } from "../schema/strictSchema.ts";
import { compileFullPageUpdateSchema } from "../workflows/fullPageUpdate/pageSchema.ts";
import {
  fullPageUpdateResultSchema,
  type FullPageUpdateStep,
} from "../workflows/fullPageUpdate/contracts.ts";
import { compileGenerationSchema } from "../workflows/fullPageGeneration/pageSchema.ts";
import { compileGenerationPreparation } from "../workflows/fullPageGeneration/preparation.ts";
import { generationPreparationSchema } from "../workflows/fullPageGeneration/preparationContracts.ts";
import type { Content } from "../shared/authoredValues.ts";
import { compileSavedSectionPage } from "../workflows/savedSectionPageSchema.ts";
import type {
  GenerationEnvironment,
  GenerationResult,
  LayoutGenerationRequest,
} from "../shared/contracts.ts";
import type { ValidatedGenerationRequest } from "./requestValidation.ts";

export type CompiledGenerationRequest = {
  jsonSchema: Record<string, any>;
  context: unknown;
  availableComponentNames: string[];
  isBlankPage: boolean;
  localResult?: object;
  parseResponse: (text: string) => object;
  streamFullPageUpdate?: (
    onStep: (step: FullPageUpdateStep, index: number) => Promise<void>,
    onSection?: (sectionId: string) => Promise<void>
  ) => {
    write: (delta: string) => Promise<void>;
    finish: () => void;
  };
  stream?: (onContent: (content: Content) => Promise<void>) => {
    write: (delta: string) => Promise<void>;
    finish: () => void;
  };
};

export const compileGenerationRequest = (
  { mode, context, currentData }: ValidatedGenerationRequest,
  catalog: GenerationEnvironment["catalog"],
  locales: string[],
  savedSections?: GenerationEnvironment["savedSections"],
  entityFields?: NonNullable<GenerationEnvironment["entity"]>["fields"]
): CompiledGenerationRequest => {
  if (savedSections && (mode === "create" || mode === "fullPageUpdate")) {
    return compileSavedSectionPage(
      mode,
      savedSections,
      catalog,
      mode === "create"
        ? ((currentData as Content | undefined) ?? { content: [] })
        : (currentData as Content),
      locales,
      entityFields
    );
  }
  if (mode === "fullPageUpdate") {
    return compileFullPageUpdateSchema(
      catalog,
      locales,
      currentData as Content,
      context.selectedComponentId
    );
  } else if (mode === "plan") {
    const planner = compileEditPlanningSchema(
      catalog,
      locales,
      currentData as Content,
      context.selectedComponentId
    );
    return {
      ...planner,
      isBlankPage: false,
      parseResponse: (text) => {
        const plan = planner.parseResponse(text);
        if (context.validationFeedback) {
          // The repair attempt is spent. Let the section runner isolate any
          // remaining compilation failures and apply independent tasks.
          return { plan };
        }
        for (const task of plan.tasks) {
          const insertions = task.structuralOperations.filter(
            (operation) => operation.kind === "insert"
          );
          if (!insertions.length) {
            continue;
          }
          try {
            compileSectionEditSchema(
              catalog,
              locales,
              currentData as Content,
              task,
              plan.sharedIntent
            );
          } catch (error) {
            if (!(error instanceof StrictOutputLimitError)) {
              // Other task compilation failures are reported by the section runner.
              continue;
            }
            const componentTypes = [
              ...new Set(
                insertions.map((operation) => operation.componentType)
              ),
            ].join(", ");
            const replanFeedback = `Task "${task.taskId}" cannot generate the planned insertion types (${componentTypes}) within the structured-output schema limits. ${error.message} Replan the same user request using fewer edited components and narrower insertion types. Prefer styling an existing component, inserting a text component that can carry the requested formatting, or inserting specific leaf components directly into an existing container when they can achieve the same result. Preserve the requested content and behavior.`;
            return { plan, replanFeedback };
          }
        }
        return { plan };
      },
    };
  } else if (mode === "section") {
    const section = compileSectionEditSchema(
      catalog,
      locales,
      currentData as Content,
      context.task!,
      context.sharedIntent
    );
    return {
      ...section,
      isBlankPage: false,
      localResult: section.localResult
        ? { result: section.localResult }
        : undefined,
      parseResponse: (text) => ({ result: section.parseResponse(text) }),
    };
  } else {
    const compiled =
      mode === "prepare"
        ? compileGenerationPreparation(catalog, locales)
        : compileGenerationSchema(
            catalog,
            locales,
            currentData as Content | undefined,
            context.preparation
          );
    // A blank page can only have the MainContent scaffold available for selection.
    const selected = context.selectedComponentId
      ? (currentData as Content | undefined)?.content.find(
          (item) => item?.props?.id === context.selectedComponentId
        )
      : undefined;
    return selected
      ? {
          ...compiled,
          context: {
            ...compiled.context,
            editorSelection: {
              componentId: selected.props.id,
              componentType: selected.type,
            },
          },
        }
      : compiled;
  }
};
const acceptedSchema = z.strictObject({
  type: z.literal("accepted"),
  text: z.string(),
  spec: z.strictObject({ content: z.array(z.any()) }).nullable(),
});
const preparedSchema = z.strictObject({
  type: z.literal("prepared"),
  preparation: generationPreparationSchema,
});
const planSchema = z.strictObject({
  type: z.literal("planned"),
  plan: sectionEditPlanSchema,
  replanFeedback: z.string().optional(),
});
const resultSchema = z.strictObject({
  type: z.literal("section-result"),
  result: sectionEditResultSchema,
});
export const parseGenerationResult = (
  event: unknown,
  mode: LayoutGenerationRequest["mode"]
): GenerationResult =>
  (mode === "fullPageUpdate"
    ? z.strictObject({
        type: z.literal("fullPageUpdated"),
        text: z.string(),
        result: fullPageUpdateResultSchema,
      })
    : mode === "prepare"
      ? preparedSchema
      : mode === "plan"
        ? planSchema
        : mode === "section"
          ? resultSchema
          : acceptedSchema
  ).parse(event);
