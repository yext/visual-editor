import type { Config, Data } from "@puckeditor/core";
import { createElement } from "react";
import { expect, it, vi } from "vitest";
import { z } from "zod";
import type { LayoutGenerationMetadata } from "../../../types/layoutGeneration.ts";
import {
  generatedSavedSectionId,
  type SavedSection,
} from "../../components/savedSectionData.ts";
import { getGenerationCatalog } from "../shared/catalogRegistry.ts";
import { completed, responseModelTransport } from "../testing/modelFixtures.ts";
import {
  testGenerationSettings,
  testPrompts,
} from "../testing/promptFixtures.ts";
import { executeGeneration } from "../transport/executeGeneration.ts";
import type { ModelRequestBody } from "../transport/modelTransport.ts";
import { applyFullPageUpdateStep } from "./fullPageUpdate/applyFullPageUpdateStep.ts";
import type { FullPageUpdateStep } from "./fullPageUpdate/contracts.ts";
import { runFullPageUpdate } from "./fullPageUpdate/runFullPageUpdate.ts";
import { getSavedSectionFields } from "./savedSectionFields.ts";
import {
  compileSavedSectionPage,
  getCompatibleSavedSections,
} from "./savedSectionPageSchema.ts";

const render = () => createElement("div");
const config: Config & {
  components: Record<
    string,
    { layoutGenerationMetadata?: LayoutGenerationMetadata }
  >;
} = {
  components: {
    MainContent: { render, fields: { content: { type: "slot" } } },
    Box: {
      render,
      fields: { content: { type: "slot" }, styles: { type: "text" } },
    },
    Text: {
      render,
      fields: {
        data: {
          type: "custom",
          render,
          metadata: {
            yextField: {
              type: "entityField",
              filter: { types: ["type.string"] },
            },
          },
        },
        text: { type: "text" },
      },
      layoutGenerationMetadata: {
        props: z.object({
          text: z.string(),
          data: z.object({
            field: z.string(),
            constantValue: z.array(z.string()),
            constantValueEnabled: z.boolean(),
          }),
        }),
      },
    },
  },
};
const catalog = getGenerationCatalog(config);
const component = {
  type: "Box",
  props: {
    id: "seed",
    generatedSectionName: "Location details",
    styles: "keep me",
    content: [
      {
        type: "Text",
        props: {
          id: "text",
          text: "Original",
          data: {
            field: "",
            constantValue: ["One", "Two"],
            constantValueEnabled: true,
          },
        },
      },
    ],
  },
};
const section = {
  id: generatedSavedSectionId("brand", "seed"),
  name: "Location details",
  component,
};
const runtime = { ...section, id: "runtime", name: "Saved at runtime" };
const blank: Data = {
  root: {},
  content: [{ type: "MainContent", props: { id: "main", content: [] } }],
};
const entity = {
  fields: [
    {
      name: "name",
      definition: { name: "name", typeRegistryId: "type.string", type: {} },
    },
  ],
};

function compile(
  mode: "create" | "fullPageUpdate",
  data: Data,
  sections: SavedSection[]
) {
  return compileSavedSectionPage(
    mode,
    { config, sections, brandLayoutRunId: "brand" },
    catalog,
    data,
    ["en"],
    entity
  );
}

it("creates streamed copies from the live library and changes only existing content and validated bindings", async () => {
  const compiled = compile("create", blank, [section, runtime]);
  const context = compiled.context as {
    savedSections: {
      fields: {
        fieldId: number;
        path: string;
        bindingOptions?: (string | null)[];
      }[];
    }[];
  };
  const { fields } = context.savedSections[1];
  const text = fields.find((field) => field.path === "/text")!;
  const binding = fields.find((field) => field.path === "/data/field")!;
  expect(binding.bindingOptions).toEqual([null, "name"]);
  const bind = { fieldId: binding.fieldId, value: 1 };
  const literal = { fieldId: text.fieldId, value: "Visit us" };
  const { schema } = getSavedSectionFields(catalog, runtime.component, entity);
  expect(schema.safeParse([bind, literal]).success).toBe(true);
  expect(schema.safeParse([{ ...bind, value: "madeUp" }]).success).toBe(false);
  expect(schema.safeParse([{ ...bind, value: 2 }]).success).toBe(false);
  expect(schema.safeParse([{ ...bind, value: 0 }]).success).toBe(true);
  expect(schema.safeParse([{ ...literal, value: 1 }]).success).toBe(false);
  expect(fields.some((field) => field.path === "/styles")).toBe(false);
  const response = JSON.stringify({
    result: {
      action: "create",
      sections: [
        {
          templateId: runtime.id,
          edits: [literal, bind],
        },
        { templateId: runtime.id, edits: [] },
      ],
    },
    text: "Created",
  });
  const preview: { content: Data["content"] }[] = [];
  const stream = compiled.stream!(async (spec) => {
    preview.push(spec as (typeof preview)[number]);
  });
  for (const char of response) {
    await stream.write(char);
  }
  stream.finish();
  const result = compiled.parseResponse(response) as { spec: Data };
  expect(preview).toHaveLength(2);
  expect(result.spec.content).toEqual(preview[1].content);
  const [first, second] = result.spec.content[0].props.content;
  expect(first.props).toMatchObject({
    savedSectionName: runtime.name,
    savedSectionId: runtime.id,
    styles: "keep me",
    content: [
      {
        type: "Text",
        props: {
          text: "Visit us",
          data: {
            field: "name",
            constantValue: ["One", "Two"],
            constantValueEnabled: false,
          },
        },
      },
    ],
  });
  expect(first.props.id).not.toBe(second.props.id);
  expect(first.props.content[0].props.id).not.toBe(
    second.props.content[0].props.id
  );
  expect(component.props.content[0].props.text).toBe("Original");
  expect(() =>
    compile("create", blank, [runtime]).parseResponse(
      response.replace(
        JSON.stringify(bind),
        JSON.stringify({ ...bind, value: 2 })
      )
    )
  ).toThrow(/Invalid entity binding/);
  expect(() =>
    compile("create", blank, [section]).parseResponse(response)
  ).toThrow();
  expect(() => compile("create", blank, []).parseResponse(response)).toThrow(
    /No compatible/
  );
});

it("updates only live matching Sections and preserves the shell and whole-block operations after deletion", () => {
  const page: Data = {
    root: {},
    content: [
      { type: "Box", props: { id: "header", as: "header", content: [] } },
      { type: "MainContent", props: { id: "main", content: [component] } },
      { type: "Box", props: { id: "footer", as: "footer", content: [] } },
    ],
  };
  const compiled = compile("fullPageUpdate", page, [section]);
  const { sectionsOnPage } = compiled.context as {
    sectionsOnPage: {
      fields: {
        path: string;
        fieldId: number;
        bindingOptions?: (string | null)[];
      }[];
    }[];
  };
  const text = sectionsOnPage[0].fields.find(
    (field) => field.path === "/text"
  )!;
  const binding = sectionsOnPage[0].fields.find(
    (field) => field.path === "/data/field"
  )!;
  const response = (steps: object[]) =>
    JSON.stringify({
      result: {
        action: "fullPageUpdate",
        coverage: [
          {
            need: "New heading",
            status: "covered",
            delivery: "Location details heading",
          },
        ],
        steps,
      },
      text: "Updated",
    });
  const update = {
    kind: "update",
    sectionId: "seed",
    edits: [
      { fieldId: text.fieldId, value: "New intent" },
      { fieldId: binding.fieldId, value: 1 },
    ],
  };
  const { result } = compiled.parseResponse(response([update])) as {
    result: { steps: FullPageUpdateStep[] };
  };
  const changed = applyFullPageUpdateStep(catalog, page, result.steps[0]);
  expect(changed.content[0]).toEqual(page.content[0]);
  expect(changed.content[2]).toEqual(page.content[2]);
  expect(changed.content[1].props.content[0].props).toMatchObject({
    id: "seed",
    styles: "keep me",
    content: [
      { props: { id: "text", text: "New intent", data: { field: "name" } } },
    ],
  });
  const deleted = compile("fullPageUpdate", page, [runtime]);
  expect(() => deleted.parseResponse(response([update]))).toThrow(
    /matching saved Section/
  );
  const empty = compile("fullPageUpdate", page, []);
  expect(
    empty.parseResponse(response([{ kind: "remove", sectionId: "seed" }]))
  ).toMatchObject({
    result: { steps: [{ kind: "remove", sectionId: "seed" }] },
  });
  expect(() =>
    compile("fullPageUpdate", page, []).parseResponse(
      response([{ kind: "remove", sectionId: "header" }])
    )
  ).toThrow(/body section/);
});

it("passes saved Section choices through the real executor without exposing raw component insertion", async () => {
  const respond = vi.fn<
    (body: ModelRequestBody, signal: AbortSignal) => Promise<Response>
  >(async () =>
    completed({
      text: "Created",
      result: {
        action: "create",
        sections: [{ templateId: runtime.id, edits: [] }],
      },
    })
  );
  const result = await executeGeneration(
    {
      mode: "create",
      layoutId: "local",
      currentData: blank,
      messages: [{ role: "user", content: "Create a page" }],
    },
    {
      model: "test",
      prompts: testPrompts,
      generationSettings: testGenerationSettings,
      catalog,
      savedSections: { config, sections: [runtime] },
      locales: ["en"],
      transport: responseModelTransport(respond),
      diagnostics: { log: vi.fn(), report: vi.fn() },
    },
    new AbortController().signal,
    "saved-section-test"
  );
  const [request] = respond.mock.calls[0];
  expect(request.instructions).toContain("Work with the saved Sections");
  expect(
    JSON.parse(request.input.at(-1)!.content).context.savedSections
  ).toMatchObject([{ id: runtime.id, name: runtime.name }]);
  expect(result).toMatchObject({
    type: "accepted",
    spec: {
      content: [
        {
          type: "MainContent",
          props: {
            content: [{ type: "Box", props: { savedSectionId: runtime.id } }],
          },
        },
      ],
    },
  });
});

it("renders literal edits to a bound field and reports repeated copy across body sections", async () => {
  const first = structuredClone(component);
  first.props.content[0].props.data = {
    field: "name",
    constantValue: ["One", "Two"],
    constantValueEnabled: false,
  };
  const second = structuredClone(component);
  second.props.id = "second";
  second.props.content[0].props.id = "second-text";
  const page = structuredClone(blank);
  page.content[0].props.content = [first, second];
  const compiled = compile("fullPageUpdate", page, [section]);
  const context = compiled.context as {
    sectionsOnPage: {
      fields: { fieldId: number; path: string; currentBinding?: string }[];
    }[];
    repeatedContent: { text: string; sectionIds: string[] }[];
  };
  expect(context.repeatedContent).toContainEqual({
    text: "Original",
    sectionIds: ["seed", "second"],
  });
  const field = context.sectionsOnPage[0].fields.find(
    ({ path }) => path === "/data/constantValue/0"
  )!;
  expect(field.currentBinding).toBe("name");
  const step = {
    kind: "update",
    sectionId: "seed",
    edits: [{ fieldId: field.fieldId, value: "Catering details" }],
  };
  const apply = vi.fn(async () => {});
  const output = (coverage?: object[]) =>
    JSON.stringify({
      text: "Updated",
      result: { action: "fullPageUpdate", coverage, steps: [step] },
    });
  await expect(
    compiled.streamFullPageUpdate!(apply).write(output())
  ).rejects.toThrow();
  expect(apply).not.toHaveBeenCalled();
  await compiled.streamFullPageUpdate!(apply).write(
    output([
      {
        need: "Catering details",
        status: "covered",
        delivery: "Location details copy",
      },
    ])
  );
  expect(apply).toHaveBeenCalledWith(
    expect.objectContaining({
      section: expect.objectContaining({
        props: expect.objectContaining({
          content: [
            expect.objectContaining({
              props: expect.objectContaining({
                data: {
                  field: "",
                  constantValue: ["Catering details", "Two"],
                  constantValueEnabled: true,
                },
              }),
            }),
          ],
        }),
      }),
    }),
    0
  );
});

it("accepts identical binding assignments and rejects conflicting assignments before editing a saved Section", () => {
  const linked = structuredClone(component);
  linked.props.content[0].props.data.field = "name";
  linked.props.content[0].props.data.constantValueEnabled = false;
  const bindingPath = "/data/field";
  const fields = getSavedSectionFields(catalog, linked, entity);
  const field = fields.context.find(({ path }) => path === bindingPath)!;
  const clear = { fieldId: field.fieldId, value: 0 };
  const change = { fieldId: field.fieldId, value: 1 };

  expect(() => fields.apply([clear, change])).toThrow(
    `Conflicting edits for saved Section field ${field.fieldId} (Text ${bindingPath}).`
  );
  expect(linked.props.content[0].props.data.field).toBe("name");
  expect(fields.apply([clear, clear])).toEqual(["text"]);
  expect(linked.props.content[0].props.data).toEqual({
    field: "",
    constantValue: ["One", "Two"],
    constantValueEnabled: true,
  });
});

it("applies a complete intent-specific draft from a single model request", async () => {
  const first = structuredClone(component);
  const second = structuredClone(component);
  second.props.id = "second";
  second.props.content[0].props.id = "second-text";
  const page = structuredClone(blank);
  page.content[0].props.content = [first, second];
  const draft = (steps: object[]) => ({
    text: "Address consolidated.",
    result: {
      action: "fullPageUpdate",
      coverage: [
        {
          need: "Show the address once",
          status: "covered",
          delivery: "Keep it in the first block",
        },
      ],
      steps,
    },
  });
  const userText =
    "Keep the address in the first block only and explain the catering formats in their own section.";
  const formats = "Compare boxed lunches, buffets, and tailgate catering.";
  const formatsField = getSavedSectionFields(
    catalog,
    runtime.component
  ).context.find(({ path }) => path === "/text")!;
  const addFormats = {
    kind: "insert",
    anchor: { position: "end" },
    sections: [
      {
        templateId: runtime.id,
        edits: [
          { fieldId: formatsField.fieldId, value: formats },
          { fieldId: formatsField.fieldId, value: formats },
        ],
      },
    ],
  };
  const applyFullPageUpdate = vi.fn(async () => {});
  const respond =
    vi.fn<(body: ModelRequestBody, signal: AbortSignal) => Promise<Response>>();
  respond.mockImplementationOnce(async (body) => {
    const request = JSON.parse(body.input.at(-1)!.content);
    expect(body.text.format.name).toBe("puck_full_page_update");
    expect(request.request).toBe(userText);
    expect(body.instructions).toContain(
      "populate its description as well as its title"
    );
    expect(applyFullPageUpdate).not.toHaveBeenCalled();
    return completed(
      draft([{ kind: "remove", sectionId: "second" }, addFormats])
    );
  });
  const signal = new AbortController().signal;
  const finishFullPageUpdate = vi.fn();
  await expect(
    runFullPageUpdate({
      layoutId: "local",
      currentData: page,
      messages: [{ role: "user", content: userText }],
      signal,
      active: () => true,
      request: (body, requestSignal, onCreation, onStep, onSection) =>
        executeGeneration(
          body,
          {
            model: "test",
            prompts: testPrompts,
            generationSettings: testGenerationSettings,
            catalog,
            savedSections: {
              config,
              sections: [section, runtime],
              brandLayoutRunId: "brand",
            },
            locales: ["en"],
            transport: responseModelTransport(respond),
            diagnostics: { log: vi.fn(), report: vi.fn() },
          },
          requestSignal ?? signal,
          "single-pass-intent-test",
          onCreation,
          onStep,
          onSection
        ),
      canvas: {
        beginFullPageUpdate: vi.fn(),
        applyFullPageUpdate,
        finishFullPageUpdate,
      },
      onProgress: vi.fn(),
    })
  ).resolves.toMatchObject({ text: "Address consolidated." });
  expect(respond).toHaveBeenCalledOnce();
  expect(applyFullPageUpdate).toHaveBeenCalledTimes(2);
  expect(applyFullPageUpdate).toHaveBeenNthCalledWith(
    1,
    { kind: "remove", sectionId: "second" },
    0,
    signal
  );
  expect(applyFullPageUpdate).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({ kind: "insert" }),
    1,
    signal
  );
  expect(finishFullPageUpdate).toHaveBeenCalledOnce();
});

it("exposes rich FAQ answers as plain prose and synchronizes both rich text representations", () => {
  const answer = {
    type: "Text",
    props: {
      id: "answer",
      data: {
        field: "",
        constantValueEnabled: true,
        constantValue: {
          defaultValue: { html: "<p>Old jobs answer</p>", json: "old" },
        },
      },
      text: "Old answer",
    },
  };
  const editable = getSavedSectionFields(catalog, answer, entity);
  const field = editable.context.find(
    ({ path }) => path === "/data/constantValue/defaultValue/html"
  )!;
  expect(field).toMatchObject({
    value: "Old jobs answer",
    format: "plainText",
  });
  editable.apply([
    {
      fieldId: field.fieldId,
      value: "Buffet catering serves groups. <example>",
    },
  ]);
  const actual = answer.props.data.constantValue.defaultValue;
  expect(actual.html).toContain(
    "Buffet catering serves groups. &lt;example&gt;"
  );
  expect(JSON.parse(actual.json).root.children[0].children[0].text).toBe(
    "Buffet catering serves groups. <example>"
  );
});

it("suppresses starter placeholder copy when a binding is cleared", () => {
  const paragraph = {
    type: "Text",
    props: {
      id: "paragraph",
      data: {
        field: "description",
        constantValueEnabled: false,
        constantValue: { defaultValue: "Add your text here." },
      },
      text: "",
    },
  };
  const editable = getSavedSectionFields(catalog, paragraph, entity);
  const binding = editable.context.find(({ path }) => path === "/data/field")!;
  expect(editable.apply([{ fieldId: binding.fieldId, value: 0 }])).toEqual([
    "paragraph",
  ]);
  expect(paragraph.props.data.constantValue.defaultValue).toBe("");
});

it("when a component cannot be inserted, then page generation excludes its saved section", (): void => {
  expect(
    getCompatibleSavedSections(
      {
        config: {
          components: {
            ...config.components,
            Box: { ...config.components.Box, permissions: { insert: false } },
          },
        },
        sections: [section],
      },
      blank
    )
  ).toEqual([]);
});
