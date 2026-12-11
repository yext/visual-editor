import type { Config, Data } from "@puckeditor/core";
import { createElement } from "react";
import { expect, it, vi } from "vitest";
import { z } from "zod";
import type { LayoutGenerationMetadata } from "../../../types/layoutGeneration.ts";
import {
  generatedSavedSectionId,
  intentSavedSectionId,
  type SavedSection,
} from "../../components/savedSectionData.ts";
import { getGenerationCatalog } from "../shared/catalogRegistry.ts";
import { completed, responseModelTransport } from "../testing/modelFixtures.ts";
import {
  testGenerationSettings,
  testPrompts,
} from "../testing/promptFixtures.ts";
import { slottedFixture } from "../testing/slottedFixtures.ts";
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
  const live = structuredClone(page);
  live.content[1].props.content[0].props.styles = "live style";
  const changed = applyFullPageUpdateStep(catalog, live, result.steps[0]);
  expect(changed.content[0]).toEqual(page.content[0]);
  expect(changed.content[2]).toEqual(page.content[2]);
  expect(changed.content[1].props.content[0].props).toMatchObject({
    id: "seed",
    styles: "live style",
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
  expect(request.instructions).toContain(
    "Give each named option its own explanation."
  );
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
  const apply = vi.fn(async (_step: FullPageUpdateStep): Promise<void> => {});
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
  expect(apply).toHaveBeenCalledOnce();
  const materialized = applyFullPageUpdateStep(
    catalog,
    page,
    apply.mock.calls[0][0]
  );
  expect(
    materialized.content[0].props.content[0].props.content[0].props.data
  ).toEqual({
    field: "",
    constantValue: ["Catering details", "Two"],
    constantValueEnabled: true,
  });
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

it("when intent generation streams a catering comparison, then the applied page explains each option and shows one address and a valid action", async (): Promise<void> => {
  const cateringConfig: typeof config = {
    ...config,
    components: {
      ...config.components,
      Button: {
        render,
        fields: { text: { type: "text" }, href: { type: "text" } },
      },
    },
  };
  const cateringCatalog = getGenerationCatalog(cateringConfig);
  const address = "12 Market Street";
  const actionUrl = "https://example.com/catering/order";
  const formats = [
    "Boxed lunches include individually packed meals for meetings.",
    "Buffets let guests serve themselves from shared trays.",
    "Tailgate catering comes in portable trays for outdoor groups.",
  ];
  const first = structuredClone(component);
  first.props.content[0].props.text = address;
  const second = structuredClone(first);
  second.props.id = "second";
  second.props.content[0].props.id = "second-text";
  const page = structuredClone(blank);
  page.content[0].props.content = [first, second];
  const catering: SavedSection = {
    id: "catering",
    name: "Catering options",
    component: {
      type: "Box",
      props: {
        id: "catering-template",
        styles: "keep me",
        content: [
          ...formats.map((_, index): Data["content"][number] => ({
            type: "Text",
            props: {
              ...component.props.content[0].props,
              id: `format-${index}`,
            },
          })),
          {
            type: "Button",
            props: { id: "action", text: "Learn more", href: "/" },
          },
        ],
      },
    },
  };
  const userText = `Keep the address in the first block only. Explain all three catering formats in their own section and link to ${actionUrl}. ${formats.join(" ")}`;
  const fields = getSavedSectionFields(
    cateringCatalog,
    catering.component
  ).context;
  const addFormats = {
    kind: "insert",
    anchor: { position: "end" },
    sections: [
      {
        templateId: catering.id,
        edits: [
          ...fields
            .filter(
              ({ componentType, path }): boolean =>
                componentType === "Text" && path === "/text"
            )
            .map(({ fieldId }, index): { fieldId: number; value: string } => ({
              fieldId,
              value: formats[index],
            })),
          {
            fieldId: fields.find(
              ({ componentType, path }) =>
                componentType === "Button" && path === "/text"
            )!.fieldId,
            value: "Order catering",
          },
          {
            fieldId: fields.find(({ path }) => path === "/href")!.fieldId,
            value: actionUrl,
          },
        ],
      },
    ],
  };
  let appliedPage = page;
  let signalRemoval!: () => void;
  const removed = new Promise<void>((resolve): void => {
    signalRemoval = resolve;
  });
  const applyFullPageUpdate = vi.fn(
    async (step: FullPageUpdateStep): Promise<void> => {
      appliedPage = applyFullPageUpdateStep(cateringCatalog, appliedPage, step);
      if (step.kind === "remove") {
        signalRemoval();
      }
    }
  );
  const respond =
    vi.fn<(body: ModelRequestBody, signal: AbortSignal) => Promise<Response>>();
  respond.mockImplementationOnce(async (body): Promise<Response> => {
    const request = JSON.parse(body.input.at(-1)!.content);
    expect(body.text.format.name).toBe("puck_full_page_update");
    expect(request.request).toBe(userText);
    expect(body.instructions).toContain(
      "populate its description as well as its title"
    );
    expect(body.instructions).toContain(
      "Write new copy as a literal string edit"
    );
    expect(applyFullPageUpdate).not.toHaveBeenCalled();
    const output = JSON.stringify({
      text: "The draft compares three catering formats and links to ordering.",
      result: {
        action: "fullPageUpdate",
        coverage: [
          {
            need: "Address",
            status: "covered",
            delivery: "Keep it in the first block",
          },
          {
            need: "Compare three formats",
            status: "covered",
            delivery: "Explain each format in the Catering options body",
          },
          {
            need: "Order catering",
            status: "covered",
            delivery: `Use ${actionUrl} in the primary action`,
          },
        ],
        steps: [{ kind: "remove", sectionId: "second" }, addFormats],
      },
    });
    const split = output.indexOf('},{"kind":"insert"') + 1;
    const encoder = new TextEncoder();
    return new Response(
      new ReadableStream({
        async start(controller): Promise<void> {
          const send = (event: unknown): void => {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
            );
          };
          send({
            type: "response.output_text.delta",
            delta: output.slice(0, split),
          });
          await removed;
          expect(applyFullPageUpdate).toHaveBeenCalledOnce();
          expect(appliedPage.content[0].props.content).toEqual([first]);
          send({
            type: "response.output_text.delta",
            delta: output.slice(split),
          });
          send({
            type: "response.completed",
            response: { status: "completed", output_text: output },
          });
          controller.close();
        },
      }),
      { headers: { "content-type": "text/event-stream" } }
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
            catalog: cateringCatalog,
            savedSections: {
              config: cateringConfig,
              sections: [section, catering],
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
  ).resolves.toMatchObject({
    text: "The draft compares three catering formats and links to ordering.",
  });
  expect(respond).toHaveBeenCalledOnce();
  expect(applyFullPageUpdate).toHaveBeenCalledTimes(2);
  expect(applyFullPageUpdate).toHaveBeenNthCalledWith(
    1,
    { kind: "remove", sectionId: "second" },
    0,
    signal
  );
  const appliedSections: Data["content"] = appliedPage.content[0].props.content;
  expect(appliedSections).toHaveLength(2);
  expect(appliedSections[0]).toEqual(first);
  expect(appliedSections[1].props.content).toMatchObject([
    ...formats.map((text): { type: string; props: { text: string } } => ({
      type: "Text",
      props: { text },
    })),
    { type: "Button", props: { text: "Order catering", href: actionUrl } },
  ]);
  expect(JSON.stringify(appliedSections).split(address)).toHaveLength(2);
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
  const editable = getSavedSectionFields(catalog, paragraph, entity, "copy");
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

it("when cards use a linked source, then backup copy is inactive until the source switches to manual", (): void => {
  const fixture = slottedFixture();
  const page = fixture.materialize([fixture.section(), fixture.section()]);
  for (const { props } of page.content) {
    props.data = { ...props.data, ...fixture.linked };
    props.slots.CardSlot = [];
  }
  fixture.components.Section.fields.data = {
    type: "custom",
    render,
    metadata: { yextField: fixture.source.field },
  };
  fixture.components.Text.fields = { text: { type: "text" } };
  const [linked] = page.content as Data["content"];
  linked.props.savedSectionId = "faq";
  const compiled = compileSavedSectionPage(
    "fullPageUpdate",
    {
      config: { components: fixture.components },
      sections: [{ id: "faq", name: "FAQs", component: linked }],
    },
    fixture.catalog,
    page,
    ["en"]
  );
  expect(compiled.context).toMatchObject({
    repeatedContent: [],
    sectionsOnPage: [
      {
        fields: expect.arrayContaining([
          expect.objectContaining({
            value: "Default body",
            inactiveUntilManual: true,
          }),
        ]),
      },
      {
        content: expect.not.arrayContaining([
          expect.objectContaining({ value: "Default body" }),
        ]),
      },
    ],
  });

  const fields = getSavedSectionFields(fixture.catalog, linked);
  const source = fields.context.find(
    ({ path }): boolean => path === "/data/field"
  )!;
  const body = fields.context.find(({ path }): boolean => path === "/text")!;
  const edits = [
    { fieldId: body.fieldId, value: "Use this option for groups." },
    { fieldId: source.fieldId, value: 0 },
  ];
  expect(source.bindingOptions).toEqual([null]);
  expect(() => fields.apply(edits.slice(0, 1))).toThrow(/manual list source/);
  expect(fields.schema.safeParse(edits).success).toBe(true);
  fields.apply(edits);
  expect(
    linked.props.slots.CardSlot[0].props.slots.BodySlot[0].props.text
  ).toBe("Use this option for groups.");
  const visibleBody = getSavedSectionFields(
    fixture.catalog,
    linked
  ).context.find(({ fieldId }): boolean => fieldId === body.fieldId);
  expect(visibleBody).toMatchObject({
    path: "/text",
    value: "Use this option for groups.",
  });
  expect(visibleBody?.inactiveUntilManual).toBeUndefined();
});

it("when an intent needs a new section then generation mixes new and saved sections and matches existing styles", async (): Promise<void> => {
  const styledConfig: Config & {
    components: Record<
      string,
      { layoutGenerationMetadata?: LayoutGenerationMetadata }
    >;
  } = {
    components: {
      ...config.components,
      Box: {
        render,
        fields: {
          content: { type: "slot" },
          styles: {
            type: "object",
            objectFields: { padding: { type: "number" } },
          },
        },
        defaultProps: {
          content: [],
          styles: { padding: 8 },
          layout: { width: "100%", maxWidth: "1200px", display: "block" },
        },
        layoutGenerationMetadata: {
          props: z.object({
            content: z.array(z.unknown()),
            styles: z.object({ padding: z.number() }),
            layout: z.object({
              width: z.string(),
              maxWidth: z.string(),
              display: z.string(),
            }),
          }),
        },
      },
    },
  };
  const styledCatalog = getGenerationCatalog(styledConfig);
  const template = {
    ...section,
    name: "Branch Visit Guide",
    component: {
      ...section.component,
      props: {
        ...section.component.props,
        styles: { padding: 24 },
        layout: {
          width: "calc(100% - 40px)",
          maxWidth: "960px",
          display: "grid",
        },
      },
    },
  };
  const page = structuredClone(blank);
  page.content[0].props.content = [template.component];
  const compiled = compileSavedSectionPage(
    "fullPageUpdate",
    { config: styledConfig, sections: [template] },
    styledCatalog,
    page,
    ["en"]
  );
  expect(compiled.context).toMatchObject({
    sectionsOnPage: [
      { style: { width: "calc(100% - 40px)", maxWidth: "960px" } },
    ],
  });
  const output = JSON.stringify({
    result: {
      action: "fullPageUpdate",
      coverage: [
        {
          need: "Visit guide",
          status: "covered",
          delivery: "New section with preparation guidance",
        },
      ],
      steps: [
        {
          kind: "insert",
          anchor: { position: "end" },
          sections: [
            { templateId: template.id, edits: [] },
            {
              name: "Branch Visit Guide",
              styleSectionId: "seed",
              component: {
                type: "Box",
                props: {
                  styles: { padding: 8 },
                  layout: {
                    width: "100%",
                    maxWidth: "1200px",
                    display: "block",
                  },
                  content: [
                    {
                      type: "Text",
                      props: {
                        text: "Write down your questions before the visit.",
                        data: {
                          field: "",
                          constantValue: ["Preparation"],
                          constantValueEnabled: true,
                        },
                      },
                    },
                  ],
                },
              },
            },
          ],
        },
      ],
    },
    text: "Added the visit guide.",
  });
  const apply = vi.fn(async (_step: FullPageUpdateStep): Promise<void> => {});
  const stream = compiled.streamFullPageUpdate!(apply);
  await stream.write(output);
  stream.finish();
  const parsed = compiled.parseResponse(output) as {
    result: { steps: FullPageUpdateStep[] };
  };
  const [step] = parsed.result.steps;
  expect(apply).toHaveBeenCalledExactlyOnceWith(step, 0);
  const next = applyFullPageUpdateStep(styledCatalog, page, step);
  const [, reused, generated] = next.content[0].props.content;
  expect(reused.props.savedSectionId).toBe(template.id);
  expect(generated.props.id).not.toBe(reused.props.id);
  expect(generated.props).toMatchObject({
    savedSectionId: intentSavedSectionId(generated.props.id),
    savedSectionName: "Branch Visit Guide 2",
    styles: { padding: 24 },
    layout: { width: "calc(100% - 40px)", maxWidth: "960px", display: "block" },
    content: [
      { props: { text: "Write down your questions before the visit." } },
    ],
  });
});

it("when creating with a saved section then the French override is preserved", (): void => {
  const paragraph = {
    type: "Text",
    props: {
      id: "paragraph",
      data: {
        field: "",
        constantValueEnabled: true,
        constantValue: { defaultValue: "Welcome", fr: "Bienvenue" },
      },
      text: "",
    },
  };
  const fields = getSavedSectionFields(catalog, paragraph, entity, "create");
  expect(fields.context.some(({ path }) => path.endsWith("/fr"))).toBe(false);
  const english = fields.context.find(({ path }) =>
    path.endsWith("/defaultValue")
  )!;
  fields.apply([{ fieldId: english.fieldId, value: "Hello" }]);
  expect(paragraph.props.data.constantValue).toEqual({
    defaultValue: "Hello",
    fr: "Bienvenue",
  });
});
