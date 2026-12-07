import { z } from "zod";
import { GENERATION_REPAIR_FEEDBACK_MAX_CHARACTERS } from "../limits.ts";
import {
  buildGenerationPrompt,
  recommendedGenerationSectionIds,
} from "../prompts.ts";
import type { Content } from "../shared/authoredValues.ts";
import type {
  GenerationEnvironment,
  GenerationResult,
  LayoutGenerationRequest,
} from "../shared/contracts.ts";
import type { FullPageUpdateStep } from "../workflows/fullPageUpdate/contracts.ts";
import { GenerationError } from "../shared/generationErrors.ts";
import { componentDiagnostics, summarizeSchema } from "./diagnostics.ts";
import { GenerationGatewayError, requestGenerationOutput } from "./gateway.ts";
import {
  compileGenerationRequest,
  parseGenerationResult,
  type CompiledGenerationRequest,
} from "./modes.ts";
import { validateGenerationRequest } from "./requestValidation.ts";
import type {
  StreamFields,
  YextSchemaField,
} from "../../../types/entityFields.ts";
import type { YextFieldDefinition } from "../../../fields/fields.ts";
import { getFieldsForSelector } from "../../../editor/yextEntityFieldUtils.ts";
import { resolveField } from "../../../utils/resolveYextEntityField.ts";
import { DEFAULT_DISALLOWED_ENTITY_FIELDS } from "../../utils/getFilteredEntityFields.ts";

// For these known types, the model needs the parent field and type,
// but not the internal child fields.
const ENTITY_TYPES_WITHOUT_MODEL_CHILDREN = [
  "hours",
  "image",
  "price",
  "rich_text",
  "rich_text_v2",
  "option",
];

// Runtime configuration and generated metadata are not content for the model.
// This includes layout/theme data, page-set settings, API configuration,
// and the signed certified facts payload.
const ENTITY_FIELDS_EXCLUDED_FROM_MODEL = [
  "__",
  "_pageset",
  "_env",
  "_yext",
  "__certified_facts",
];

/**
 * Create a smaller field schema for the model without changing the full schema
 * used by editor selectors. Sample values are handled separately.
 *
 * Keep field names, type names, list status, and nested custom fields. Keep useful
 * labels once in `displayNames`, keyed by full field path. Omit labels that only
 * repeat the field name or path.
 *
 * Omit registry identifiers, full type definitions, option tables, and option
 * formatting details. For known types such as hours, images, prices, rich text,
 * and options, keep the parent field and type but omit their internal children.
 */
const compactEntityFields = (
  entityFields: StreamFields,
  parentPath = ""
): {
  fields: Record<string, unknown>[];
  displayNames: Record<string, string>;
} => {
  const displayNames: Record<string, string> = {};
  const fields = entityFields.fields.map((field) => {
    const path = parentPath ? `${parentPath}.${field.name}` : field.name;
    const displayName = entityFields.displayNames?.[path] ?? field.displayName;
    if (displayName && displayName !== field.name && displayName !== path) {
      displayNames[path] = displayName;
    }
    const typeName =
      field.definition.typeName ||
      field.definition.typeRegistryId ||
      Object.values(field.definition.type ?? {})[0];
    const children =
      field.children?.fields.length &&
      !ENTITY_TYPES_WITHOUT_MODEL_CHILDREN.includes(
        typeName?.replace(/^type\./, "") ?? ""
      )
        ? compactEntityFields(
            {
              fields: field.children.fields,
              displayNames: entityFields.displayNames,
            },
            path
          )
        : undefined;
    if (children) {
      Object.assign(displayNames, children.displayNames);
    }
    return {
      name: field.name,
      definition: { typeName, isList: field.definition.isList },
      ...(children ? { children: { fields: children.fields } } : {}),
    };
  });
  return { fields, displayNames };
};

/** Select schema-listed sample values, including nested objects and list items. */
const selectEntityValues = (
  value: unknown,
  fields: YextSchemaField[]
): unknown => {
  if (Array.isArray(value)) {
    return value.map((item) => selectEntityValues(item, fields));
  }
  if (!value || typeof value !== "object") {
    return value;
  }
  const values: Record<string, unknown> = {};
  for (const field of fields) {
    const fieldValue = (value as Record<string, unknown>)[field.name];
    if (
      ENTITY_FIELDS_EXCLUDED_FROM_MODEL.includes(field.name) ||
      fieldValue === undefined
    ) {
      continue;
    }
    values[field.name] = field.children?.fields?.length
      ? selectEntityValues(fieldValue, field.children.fields)
      : fieldValue;
  }
  return values;
};

const utf8Bytes = (text: string): number =>
  new TextEncoder().encode(text).byteLength;

const jsonBytes = (value: unknown): number => utf8Bytes(JSON.stringify(value));

const savedSectionInstructions = (intent: boolean) =>
  [
    "Work with the saved Sections in the request context. Use their template IDs to insert complete copies. Preserve component structure, styling, and manually authored item order.",
    "Use each Section's own editable field IDs and emit at most one assignment per field. For a binding field, use the zero-based index in bindingOptions. A null entry switches to manual content. Edit constantValue to author literal content. Fields marked plainText accept plain prose and preserve the rich text component. For ordinary bound text and assets, a literal edit switches to manual content unless the same edit explicitly sets a binding. Clear a text binding only if you also supply the intended literal copy. When repurposing an FAQ, use componentPath to match each question with its answer, and rewrite both. Replace template placeholders with useful copy or leave the field empty. Use the entity sample and existing links as source material. Never invent business facts or destinations.",
    ...(intent
      ? [
          "Build the page for the visitor intent expressed in the latest request. Before emitting steps, write coverage for every distinct requirement, named option, constraint, deadline, and requested visitor action. State the concrete section and content that will deliver each need, or mark it missing and explain what is needed. Ask one focused clarification when you cannot produce a useful draft without it.",
          "Build a substantial intent-specific body. Think through the visitor's decisions from first arriving to taking action. Cover practical questions such as why this option suits them, how alternatives compare, which constraints matter, and what to do next when relevant to the request. Use the supported facts to write informative, distinct copy for each major topic.",
          "Use multiple intent-specific Sections when the request has several substantial topics. Add or repurpose compatible saved Sections for distinct jobs such as introducing the offer, explaining or comparing options, answering practical questions, and helping the visitor act. Reuse a suitable Section for different content if it helps. A single paragraph that mentions every requested item is an incomplete treatment when the saved structure supports clearer sections or separate items.",
          "Put the intent-specific answer and its primary action early. Give each requested option its own scannable treatment with a name and practical explanatory copy. For a card, populate its description as well as its title. If the card has no editable description, use another compatible Section or supply the explanation in a companion Section. Ground every detail in the available source material.",
          "Rewrite generic headings, descriptions, and calls to action in Sections repurposed for this intent. Choose a relevant known destination for the primary action. Give buttons grouped together distinct destinations or just one primary action. On an ordinary link Button in the standard library, clear its link to hide it on the published page while preserving the saved structure. Choose a different saved Section if surplus actions would compete with the goal.",
          "Evaluate the page as a whole, including the shell. Give each retained body section a distinct job. Use repeatedContent to find exact copy and links repeated across body sections, then check for equivalent information phrased differently. Consolidate duplicated copy, facts, and calls to action across substantive body Sections. A location label in the navigation breadcrumb serves a separate purpose. Reuse a primary action only where repeating it gives visitors a useful next step. Remove optional default sections that add no task-specific value, even when they already exist. Preserve essential location and navigation context, and prioritize the intent-specific body content over utility content. Replace a section when its fixed structure leaves too much irrelevant or repetitive content.",
          "Before returning the page, check the actual steps against coverage. Confirm each promised detail appears in a visible field, each new option explains something distinct, and each retained Section serves the request. Address any gaps you can fill with the available Sections and facts. Report remaining gaps in the final text. Use body section IDs for operations and anchors. Each editable Section permits one update. An empty library still allows keep, remove, and reorder.",
        ]
      : [
          "Create the page from saved Sections in the order they should appear. Give each section a distinct purpose and consolidate repeated copy. Ask a focused clarification if information essential to the request is missing.",
        ]),
    "Write the response in the user's language.",
  ].join("\n\n");

const GENERATION_MODES = {
  fullPageUpdate: {
    schemaName: "puck_full_page_update",
    eventType: "fullPageUpdated",
    responseLabel: "Full-page update",
    resultLabel: "page update",
  },
  prepare: {
    schemaName: "puck_generation_preparation",
    eventType: "prepared",
    responseLabel: "Preparation",
    resultLabel: "preparation",
  },
  create: {
    schemaName: "puck_generation",
    eventType: "accepted",
    responseLabel: "Creation",
    resultLabel: "layout",
  },
  plan: {
    schemaName: "puck_edit_plan",
    eventType: "planned",
    responseLabel: "Planning",
    resultLabel: "edit",
  },
  section: {
    schemaName: "puck_section_edit",
    eventType: "section-result",
    responseLabel: "Section",
    resultLabel: "edit",
  },
};

/**
 * 1. Validate the request and compile the mode-specific response schema.
 * 2. Build the model request with layout context and entity sample values.
 * 3. Read the response stream and validate the complete result.
 * 4. Report errors and release request resources.
 */
export const executeGeneration = async (
  payload: LayoutGenerationRequest,
  {
    model,
    catalog,
    savedSections,
    locales,
    entity,
    prompts,
    generationSettings,
    transport,
    diagnostics,
  }: GenerationEnvironment,
  signal: AbortSignal,
  correlationId: string,
  onCreationContent?: (content: Content) => Promise<void>,
  onFullPageUpdateStep?: (
    step: FullPageUpdateStep,
    index: number
  ) => Promise<void>,
  onFullPageUpdateSection?: (sectionId: string) => Promise<void>
): Promise<GenerationResult> => {
  if (!model?.trim()) {
    throw new GenerationError(
      "AI page generation requires a configured model."
    );
  }
  if (!prompts) {
    throw new GenerationError(
      "AI page generation requires a compatible prompt bundle."
    );
  }
  if (!generationSettings) {
    throw new GenerationError(
      "AI page generation requires configured generation settings."
    );
  }
  signal.throwIfAborted();
  if (catalog.fieldOmissions.length) {
    diagnostics.schemaOmissions?.({
      correlationId,
      fields: catalog.fieldOmissions,
    });
  }
  const log = diagnostics.log;
  const bodyBytes = jsonBytes(payload);
  const requestDetails = {
    correlationId,
    promptContractVersion: prompts.contractVersion,
  };
  const rejectRequest = (
    message: string,
    status: number,
    details = {}
  ): never => {
    log("[layout generation] Request rejected", {
      correlationId,
      status,
      message,
      ...details,
    });
    throw new GenerationError(message, false, false, message, status);
  };
  const validated = validateGenerationRequest(
    payload,
    bodyBytes,
    rejectRequest
  );
  const { messages, layoutId, currentData, mode, context } = validated;
  const modeConfig = GENERATION_MODES[mode];
  const maxOutputTokens =
    generationSettings.maxOutputTokens[
      mode === "create" || mode === "fullPageUpdate" ? "page" : mode
    ];
  Object.assign(requestDetails, {
    mode,
    taskId: context.task?.taskId,
    sectionId: context.task?.sectionId,
  });
  const conversationHistory = messages.slice(0, -1);
  log("[layout generation] Request payload measured", {
    ...requestDetails,
    mode,
    taskId: context.task?.taskId,
    layoutId,
    bodyBytes,
    messageCount: messages.length,
    historyMessageCount: conversationHistory.length,
    historyContentBytes: conversationHistory.reduce(
      (total, message) => total + utf8Bytes(message.content),
      0
    ),
    latestPromptBytes: utf8Bytes(messages.at(-1)!.content),
    currentDataBytes: currentData === undefined ? 0 : jsonBytes(currentData),
    locales,
  });

  if (mode === "plan" || mode === "section") {
    log("[layout generation] Submitted layout", {
      correlationId,
      mode,
      taskId: context.task?.taskId,
      sectionId: context.task?.sectionId,
      currentData,
    });
  }

  const useSavedSections =
    !!savedSections && (mode === "create" || mode === "fullPageUpdate");
  const modelEntityFields = entity
    ? {
        ...entity.fields,
        fields: entity.fields.fields.filter(
          (field) =>
            !DEFAULT_DISALLOWED_ENTITY_FIELDS.includes(field.name) &&
            !ENTITY_FIELDS_EXCLUDED_FROM_MODEL.includes(field.name)
        ),
      }
    : undefined;
  let compiled: CompiledGenerationRequest;
  const compileStartedAt = Date.now();
  try {
    compiled = compileGenerationRequest(
      validated,
      catalog,
      locales,
      savedSections,
      modelEntityFields
    );
    log("[layout generation] Schema compiled", {
      correlationId,
      mode,
      taskId: context.task?.taskId,
      layoutId,
      compilationDurationMs: Date.now() - compileStartedAt,
      isBlankPage: compiled.isBlankPage,
      availableComponentCount: compiled.availableComponentNames.length,
      availableComponentNames: compiled.availableComponentNames,
      schema: summarizeSchema(compiled.jsonSchema, jsonBytes),
    });
  } catch (error) {
    return rejectRequest(
      error instanceof Error ? error.message : String(error),
      422,
      {
        schemaCompilationDurationMs: Date.now() - compileStartedAt,
        componentCount: Object.keys(catalog.data.components).length,
        locales,
      }
    );
  }
  const controller = new AbortController();
  const abort = () => controller.abort(signal.reason);
  signal.addEventListener("abort", abort, { once: true });
  if (signal.aborted) {
    abort();
  }
  const deadline = setTimeout(
    () =>
      controller.abort(
        new Error(
          "Generation exceeded its configured deadline. Try a smaller request."
        )
      ),
    generationSettings.attemptTimeoutMs
  );
  let phase = "prepare";
  let outputBytes = 0;
  let streamFailure = false;
  try {
    if (compiled.localResult) {
      return parseGenerationResult(
        { type: modeConfig.eventType, ...compiled.localResult },
        mode
      );
    }
    phase = "build-prompt";
    const instructions = useSavedSections
      ? savedSectionInstructions(mode === "fullPageUpdate")
      : mode === "prepare"
        ? prompts.prompts.prepare
        : mode === "plan"
          ? prompts.prompts.plan
          : mode === "section"
            ? prompts.prompts.section
            : buildGenerationPrompt(
                prompts,
                catalog,
                compiled.availableComponentNames,
                locales,
                mode === "fullPageUpdate" ? "fullPageUpdate" : "create"
              );
    const componentStats =
      mode === "prepare"
        ? []
        : componentDiagnostics(catalog, { jsonBytes, utf8Bytes });
    const schemaStats = summarizeSchema(compiled.jsonSchema, jsonBytes);
    phase = "build-request";
    const recommendedSectionIds =
      !useSavedSections && (mode === "create" || mode === "fullPageUpdate")
        ? recommendedGenerationSectionIds(
            catalog,
            compiled.availableComponentNames
          )
        : [];
    // Use the editor's source and mapping options without filtering on one sample's values.
    const listSources: Record<string, unknown> = {};
    if (entity && modelEntityFields) {
      for (const componentType of compiled.availableComponentNames) {
        const component = catalog.data.components[componentType];
        const sourceField = component.fields?.data as
          YextFieldDefinition | undefined;
        if (
          !component.generation?.slottedItemSource ||
          sourceField?.type !== "entityField" ||
          !sourceField.repeated
        ) {
          continue;
        }
        listSources[componentType] = {
          cardType: component.generation.slottedItemSource.cardType,
          sources: getFieldsForSelector(modelEntityFields, sourceField.filter)
            .filter(
              (source) =>
                !sourceField.fixedRepeatedField ||
                source.name === sourceField.fixedRepeatedField
            )
            .map((source) => {
              const sampleValue = resolveField<unknown>(
                entity.streamDocument,
                source.name
              ).value;
              return {
                field: source.name,
                displayName: source.displayName,
                ...(Array.isArray(sampleValue)
                  ? { sampleItemCount: sampleValue.length }
                  : {}),
                mappings: Object.fromEntries(
                  Object.entries(sourceField.repeated!.mappingFields).flatMap(
                    ([name, mapping]) =>
                      mapping.type === "entityField"
                        ? [
                            [
                              name,
                              getFieldsForSelector(
                                modelEntityFields,
                                mapping.filter,
                                undefined,
                                source.name
                              ).map((field) => field.name),
                            ],
                          ]
                        : []
                  )
                ),
              };
            }),
        };
      }
    }
    const latestUserContent = JSON.stringify({
      request: messages.at(-1)!.content,
      context: {
        ...(compiled.context as object),
        ...(recommendedSectionIds.length ? { recommendedSectionIds } : {}),
        ...(entity && modelEntityFields
          ? {
              entity: {
                fields: compactEntityFields(modelEntityFields),
                listSources,
                previewSample: {
                  locale:
                    entity.locale ??
                    entity.streamDocument.locale ??
                    entity.streamDocument.meta?.locale,
                  values: selectEntityValues(
                    entity.streamDocument,
                    modelEntityFields.fields
                  ),
                },
              },
            }
          : {}),
      },
      ...(mode === "create" && context.preparation
        ? { preparation: context.preparation }
        : {}),
      ...(context.validationFeedback
        ? { validationFeedback: context.validationFeedback }
        : {}),
    });
    const input = [
      ...conversationHistory,
      { role: "user" as const, content: latestUserContent },
    ];
    const requestBody = {
      model,
      stream: true,
      max_output_tokens: maxOutputTokens,
      instructions,
      input,
      text: {
        format: {
          type: "json_schema",
          name: modeConfig.schemaName,
          strict: true,
          schema: compiled.jsonSchema,
        },
      },
    };
    if (mode === "section") {
      log("[layout generation] Section prompt", {
        correlationId,
        mode,
        taskId: context.task?.taskId,
        sectionId: context.task?.sectionId,
        instructions,
        userPrompt: messages.at(-1)!.content,
        task: context.task,
        sharedIntent: context.sharedIntent,
        validationFeedback: context.validationFeedback,
      });
    }
    const serializedRequestBody = JSON.stringify(requestBody);
    const historyBytes = jsonBytes(conversationHistory);
    log("[layout generation] Gateway request", {
      correlationId,
      mode,
      ...(mode === "create" ? { preparation: context.preparation } : {}),
      taskId: context.task?.taskId,
      model,
      promptContractVersion: prompts.contractVersion,
      requestBodyBytes: utf8Bytes(serializedRequestBody),
      requestBodyCharacters: serializedRequestBody.length,
      instructionsBytes: utf8Bytes(instructions),
      historyMessageCount: conversationHistory.length,
      historyBytes,
      latestUserContentBytes: utf8Bytes(latestUserContent),
      currentLayoutBytes: jsonBytes(compiled.context),
      inputBytes: jsonBytes(input),
      schema: schemaStats,
      componentCount: componentStats.length,
      components: componentStats,
      maxOutputTokens: requestBody.max_output_tokens,
      isBlankPage: compiled.isBlankPage,
    });
    phase = "gateway-fetch";
    const outputStream = onFullPageUpdateStep
      ? compiled.streamFullPageUpdate?.(
          onFullPageUpdateStep,
          onFullPageUpdateSection
        )
      : onCreationContent
        ? compiled.stream?.(onCreationContent)
        : undefined;
    let streamed = false;
    const outputText = await requestGenerationOutput({
      utf8Bytes,
      serializedRequestBody,
      transport,
      model,
      maxOutputTokens,
      signal: controller.signal,
      correlationId,
      log: (message, details) =>
        log(message, {
          correlationId,
          mode,
          taskId: context.task?.taskId,
          sectionId: context.task?.sectionId,
          ...details,
        }),
      onDelta: outputStream
        ? async (delta) => {
            streamed = true;
            phase = "parse-and-validate";
            try {
              await outputStream.write(delta);
            } catch (cause) {
              streamFailure = true;
              throw cause;
            }
          }
        : undefined,
    });
    outputBytes = utf8Bytes(outputText);
    log(`[layout generation] ${modeConfig.responseLabel} response`, {
      correlationId,
      mode,
      taskId: context.task?.taskId,
      sectionId: context.task?.sectionId,
      outputText,
    });
    // Revealed sections do not imply full-page acceptance. Check the entire response.
    try {
      phase = "parse-and-validate";
      if (streamed) {
        outputStream?.finish();
      }
      const accepted = compiled.parseResponse(outputText);
      log("[layout generation] Validation outcome", {
        correlationId,
        mode,
        taskId: context.task?.taskId,
        sectionId: context.task?.sectionId,
        validationOutcome: "accepted",
        outputCharacters: outputText.length,
      });
      controller.signal.throwIfAborted();
      return parseGenerationResult(
        { type: modeConfig.eventType, ...accepted },
        mode
      );
    } catch (error) {
      const message =
        mode !== "create" && error instanceof z.ZodError
          ? error.issues
              .slice(0, 12)
              .map((issue) => `${issue.code} at ${issue.path.join("/")}`)
              .join("; ")
          : error instanceof Error
            ? error.message
            : String(error);
      log("[layout generation] Validation outcome", {
        correlationId,
        mode,
        taskId: context.task?.taskId,
        sectionId: context.task?.sectionId,
        validationOutcome: "rejected",
        error: message,
      });
      throw new Error(
        `Generated ${modeConfig.resultLabel} failed validation: ${message}`
      );
    }
  } catch (error) {
    if (streamFailure) {
      phase = "parse-and-validate";
    } else if (error instanceof GenerationGatewayError) {
      phase = error.phase;
      outputBytes = error.outputBytes;
    }
    const failure = controller.signal.aborted
      ? controller.signal.reason
      : error;
    const message =
      failure instanceof Error ? failure.message : String(failure);
    log("[layout generation] Generation failed", {
      correlationId,
      model,
      phase,
      isBlankPage: compiled.isBlankPage,
      outputBytes,
      aborted: controller.signal.aborted,
      error: message,
      stack: failure instanceof Error ? failure.stack : undefined,
    });
    throw new GenerationError(
      message,
      phase === "parse-and-validate" && !controller.signal.aborted,
      (error instanceof GenerationGatewayError && error.transport) ||
        controller.signal.aborted,
      message.slice(0, GENERATION_REPAIR_FEEDBACK_MAX_CHARACTERS)
    );
  } finally {
    clearTimeout(deadline);
    signal.removeEventListener("abort", abort);
    controller.abort();
  }
};
