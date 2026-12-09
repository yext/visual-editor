import type { Config, Data } from "@puckeditor/core";
import { createElement, type ReactElement } from "react";
import { expect, it, vi } from "vitest";
import { slottedFixture } from "../layoutGeneration/testing/slottedFixtures.ts";
import {
  canSaveSection,
  getSavedSectionDestination,
  getSavedSectionStructure,
  isSavedSectionCompatible,
  prepareSavedSectionInsert,
  snapshotSavedSection,
} from "./savedSectionData.ts";

const render = (): ReactElement => createElement("div");

it("when the page has a shell, then its landmarks and body sections can be saved", (): void => {
  const config: Config = {
    components: {
      MainContent: {
        fields: { content: { type: "slot", allow: ["Box"] } },
        render,
      },
      Box: {
        fields: { content: { type: "slot" } },
        render,
      },
      Directory: { render },
    },
  };
  const data: Data = {
    root: {},
    content: [
      { type: "Box", props: { id: "header", as: "header" } },
      {
        type: "MainContent",
        props: {
          id: "main",
          content: [
            {
              type: "Box",
              props: {
                id: "section",
                content: [{ type: "Box", props: { id: "nested" } }],
              },
            },
            { type: "Directory", props: { id: "directory" } },
          ],
        },
      },
      { type: "Box", props: { id: "footer", as: "footer" } },
    ],
  };
  const destination = getSavedSectionDestination(data, config)!;
  expect(destination).toMatchObject({
    zone: "main:content",
    startIndex: 0,
    endIndex: 2,
  });
  expect(
    canSaveSection(
      data,
      config,
      { zone: destination.zone, index: 0 },
      destination.items[0]
    )
  ).toBe(true);
  for (const index of [0, 2]) {
    expect(canSaveSection(data, config, { index }, data.content[index])).toBe(
      true
    );
  }
  for (const { component, selector } of [
    { component: data.content[1], selector: { index: 1 } },
    {
      component: destination.items[0].props.content[0],
      selector: { zone: "section:content", index: 0 },
    },
    {
      component: destination.items[1],
      selector: { zone: destination.zone, index: 1 },
    },
  ]) {
    expect(canSaveSection(data, config, selector, component)).toBe(false);
  }
  expect(
    getSavedSectionDestination(
      { ...data, content: [data.content[0], data.content[2]] },
      config
    )
  ).toMatchObject({ zone: "root:default-zone", startIndex: 1, endIndex: 1 });
});

it("when a nested component is unavailable or disallowed, then the section is incompatible", (): void => {
  const component = {
    type: "Box",
    props: {
      id: "box",
      content: [{ type: "Text", props: { id: "text" } }],
    },
  };
  const data: Data = { root: {}, content: [] };
  const config: Config = {
    components: {
      Box: {
        fields: { content: { type: "slot", allow: ["Text"] } },
        render,
      },
    },
  };
  const destination = getSavedSectionDestination(data, config)!;
  for (const [components, expected] of [
    [config.components, false],
    [{ ...config.components, Text: { render } }, true],
    [
      {
        Box: {
          fields: { content: { type: "slot", disallow: ["Text"] } },
          render,
        },
        Text: { render },
      },
      false,
    ],
    [{ Box: { render }, Text: { render } }, false],
  ] satisfies [Config["components"], boolean][]) {
    expect(
      isSavedSectionCompatible(component, { components }, destination)
    ).toBe(expected);
  }
});

it("when a section is inserted twice, then each copy resolves against the destination and gets unique Ids", async (): Promise<void> => {
  const unrelatedResolver = vi.fn();
  const config: Config = {
    components: {
      MainContent: {
        fields: { content: { type: "slot", allow: ["Box"] } },
        render,
      },
      Box: {
        fields: { content: { type: "slot" } },
        render,
      },
      Text: {
        resolveData: (item, { metadata, root, parent }): typeof item => ({
          ...item,
          props: {
            ...item.props,
            resolved: [
              metadata.streamDocument?.name,
              root.props?.title,
              parent?.type,
            ],
          },
        }),
        render,
      },
      Header: {
        resolveData: unrelatedResolver,
        render,
      },
    },
  };
  const data: Data = {
    root: { props: { title: "Destination" } },
    content: [
      {
        type: "Header",
        props: { id: "header", attributes: { htmlId: "items" } },
      },
      { type: "MainContent", props: { id: "main", content: [] } },
    ],
  };
  const component = {
    type: "Box",
    props: {
      id: "source",
      attributes: { htmlId: "items" },
      content: [
        {
          type: "Text",
          props: {
            id: "child",
            parentData: { source: true },
            literal: "#items",
            cta: { constantValue: { link: "#items" } },
            source: { field: "name", constantValueEnabled: false },
          },
          readOnly: { source: true },
        },
      ],
    },
  };
  const snapshot = snapshotSavedSection(component, config);
  const first = prepareSavedSectionInsert(
    data,
    config,
    getSavedSectionDestination(data, config)!,
    0,
    snapshot,
    { name: "Page name" }
  );
  const second = prepareSavedSectionInsert(
    first.data,
    config,
    getSavedSectionDestination(first.data, config)!,
    1,
    snapshot,
    { name: "Page name" }
  );
  const [firstCopy, secondCopy] = await Promise.all([
    first.resolved,
    second.resolved,
  ]);
  expect(second.data.content[1].props.content).toEqual([
    first.copy,
    second.copy,
  ]);
  expect(firstCopy.props.attributes.htmlId).toBe("items-2");
  expect(secondCopy.props.attributes.htmlId).toBe("items-3");
  expect(firstCopy.props.content[0]).toMatchObject({
    props: {
      literal: "#items",
      cta: { constantValue: { link: "#items-2" } },
      source: { field: "name", constantValueEnabled: false },
      resolved: ["Page name", "Destination", "Box"],
    },
  });
  expect(secondCopy.props.content[0].props.cta.constantValue.link).toBe(
    "#items-3"
  );
  expect(firstCopy.props.content[0].props).not.toHaveProperty("parentData");
  expect(firstCopy.props.content[0]).not.toHaveProperty("readOnly");
  expect(
    new Set([
      firstCopy.props.id,
      secondCopy.props.id,
      firstCopy.props.content[0].props.id,
      secondCopy.props.content[0].props.id,
    ]).size
  ).toBe(4);
  expect(second.data.content[0]).toBe(data.content[0]);
  expect(snapshot.props.attributes.htmlId).toBe("items");
  expect(data.content[1].props.content).toEqual([]);
  expect(unrelatedResolver).not.toHaveBeenCalled();
});

it("when cards are linked, then saving preserves manual cards and inserting resolves new linked cards", async (): Promise<void> => {
  const fixture = slottedFixture();
  const config: Config = { components: fixture.components };
  const manualLayout = fixture.materialize([
    fixture.section([fixture.card("Manual question")]),
  ]);
  Object.assign(manualLayout.content[0].props.data, {
    field: "c_items",
    constantValueEnabled: false,
    mappings: { question: { field: "name", constantValueEnabled: false } },
  });
  const resolved = await fixture.resolve(manualLayout, {
    locale: "en",
    c_items: [{ name: "Source question" }],
  });
  const source = resolved.content[0];
  const snapshot = snapshotSavedSection(source, config);
  expect(source.props.slots.CardSlot[0].props.question).toBe("Source question");
  expect(snapshot.props.slots.CardSlot).toEqual([]);
  expect(
    snapshot.props.manualSlots.CardSlot[0].props.data.question.defaultValue
  ).toBe("Manual question");
  const destination: Data = { root: {}, content: [] };
  const inserted = prepareSavedSectionInsert(
    destination,
    config,
    getSavedSectionDestination(destination, config)!,
    0,
    snapshot,
    { locale: "en", c_items: [{ name: "Destination question" }] }
  );
  const props = (await inserted.resolved).props;
  expect(props.slots.CardSlot[0].props.question).toBe("Destination question");
  const manualCard = props.manualSlots.CardSlot[0];
  expect(manualCard.props.id).not.toBe(
    snapshot.props.manualSlots.CardSlot[0].props.id
  );
  expect(manualCard.props.slots.BodySlot[0].props.id).toBe(
    `${manualCard.props.id}-BodySlot-0`
  );
  expect(props.data.constantValue).toEqual([{ id: manualCard.props.id }]);
});

it.each([true, false])(
  "when a generated page has landmarks then their descendants have fixed structure (brand layout %s)",
  (brandLayout): void => {
    const config: Config = {
      components: {
        Box: { fields: { content: { type: "slot" } }, render },
        Text: { render },
      },
    };
    const data: Data<any, { title?: string; brandLayoutRunId?: string }> = {
      root: { props: brandLayout ? { brandLayoutRunId: "run" } : {} },
      content: [
        {
          type: "Box",
          props: {
            id: "header",
            as: "header",
            generatedSectionName: brandLayout ? undefined : "Header",
            content: [{ type: "Text", props: { id: "header-text" } }],
          },
        },
        {
          type: "Box",
          props: {
            id: "body",
            generatedSectionName: "About us",
            content: [{ type: "Text", props: { id: "body-text" } }],
          },
        },
        {
          type: "Box",
          props: {
            id: "footer",
            as: "footer",
            generatedSectionName: brandLayout ? undefined : "Footer",
            content: [{ type: "Text", props: { id: "footer-text" } }],
          },
        },
      ],
    };
    expect(getSavedSectionStructure(data, config)).toEqual({
      config,
      fixedIds: new Set(["header", "header-text", "footer", "footer-text"]),
      descendantIds: new Set(["header-text", "footer-text"]),
    });
  }
);
