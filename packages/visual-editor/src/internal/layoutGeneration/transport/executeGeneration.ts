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

const savedSectionInstructions = (intent: boolean): string =>
  [
    "Work with the saved Sections in the request context. Use their template IDs to insert complete copies. Preserve component structure, styling, and manually authored item order.",
    "Plan the visible copy for each distinct requirement, option, constraint, deadline, and requested action. Choose the specific Section and field that will show each answer. Put the main answer and action early. Give each retained Section a distinct purpose and cover practical details that help the visitor decide or act.",
    "Give each named option its own explanation. State what the option offers and any supported details that distinguish it or help the visitor choose. For a card, populate its description as well as its title. Match FAQ questions and answers by componentPath. If the chosen Section has too few editable items, use another compatible Section or write separate paragraphs in a rich text field marked plainText. A list of option names alone leaves the comparison incomplete.",
    "Use facts supplied by the user, the target entity sample, and relevant content on the current page. Check that details in saved copies also apply to the target page. Use known destinations for actions and give grouped buttons distinct jobs. In the standard library, clear an ordinary link Button's link to hide an unused action. Replace template placeholders with useful copy or leave the field empty. Ask one focused clarification if missing information prevents a useful draft. Otherwise write the parts you can support and name the gaps in the final response. Never invent facts or links.",
    "Use each Section's own field IDs. Emit at most one assignment for each field you change. Edit ordinary text and links directly. Fields marked plainText accept plain prose. A binding choice is the zero-based index in bindingOptions. It selects an entity value or, for a null option, the existing manual value. When currentBinding is present, use the target entity sample to check the displayed value. Write new copy as a literal string edit, using the constantValue field ID for bound text. For ordinary bound text and assets, a literal edit switches to manual content unless the same edit sets a binding.",
    "Fields marked inactiveUntilManual are hidden while their card list uses a linked source. Use those fields only if the same Section edit switches their list to manual content through a permitted binding choice.",
    ...(intent
      ? [
          "Keep or update a Section already on the page if it serves the visitor need. For a missing need, reuse a saved Section when its purpose and visible fields fit. When adapting it would leave empty or unrelated elements, compose a new Section using a supported component. Give it a short, descriptive drawer name and choose a comparable section on the page for styleSectionId. Use library style defaults where available and write fresh content for this purpose.",
          "Group related topics, options, or audiences that share a visitor goal and next step within one Section. Use parallel subheadings or items so visitors can compare them. Split them into separate Sections when they serve different goals or need different structures. For separate Sections in the same group, use a common styleSectionId from a comparable body Section so the content widths and side spacing align. Use a text section as the reference for text content.",
          "Before emitting steps, write coverage for each requirement. Name the visible field and the copy or action that will deliver it. Mark a requirement missing if the available facts or Sections cannot support it. Preserve useful existing content and essential location and navigation context. Use repeatedContent to consolidate duplicate copy and actions across the body. A location label in a navigation breadcrumb serves a separate purpose. Remove optional Sections that do not help with the request.",
          "Check the planned steps against coverage. For each covered requirement, verify that the retained copy or the exact field assignments show the intended text or action. Rewrite generic copy in Sections kept to answer the request. Use surviving body Section IDs for later operations and anchors. Emit keep only for a Section that stays unchanged, and update a Section at most once.",
        ]
      : [
          "Return saved Sections in the order they should appear. Before emitting them, check that the planned visible copy delivers each supported requirement and that each Section adds useful information.",
        ]),
    "In the final response, summarize the changes in one short sentence and list any remaining gaps. Use the user's language.",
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
