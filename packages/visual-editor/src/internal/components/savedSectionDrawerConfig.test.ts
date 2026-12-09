import type { Config } from "@puckeditor/core";
import { createElement, Fragment, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { getGenerationCatalog } from "../layoutGeneration/shared/catalogRegistry.ts";
import { withSavedSectionDrawers } from "./savedSectionDrawerConfig.ts";

it("when saved sections are registered, then the body admits the same types as the normal drawer", (): void => {
  const config: Config = {
    components: {
      MainContent: {
        fields: { content: { type: "slot", allow: ["Box"] } },
        render: ({ content }): ReactElement =>
          createElement(
            Fragment,
            null,
            content({
              allow: ["Text"],
              disallow: undefined,
              className: "body",
            })
          ),
      },
      Box: { render: (): ReactElement => createElement(Fragment) },
      Text: { render: (): ReactElement => createElement(Fragment) },
    },
  };
  const configured = withSavedSectionDrawers(config, [
    {
      id: "box",
      name: "Saved box",
      component: { type: "Box", props: { id: "box" } },
    },
    {
      id: "footer",
      name: "Footer",
      component: { type: "Box", props: { id: "footer", as: "footer" } },
    },
    {
      id: "text",
      name: "Saved text",
      component: { type: "Text", props: { id: "text" } },
    },
    {
      id: "unknown",
      name: "Unknown",
      component: { type: "Unknown", props: { id: "unknown" } },
    },
  ]);

  expect(configured.components["SavedSection-box"]).toMatchObject({
    label: "Saved box",
    fields: {},
  });
  expect(configured.components["SavedSection-unknown"]).toBeUndefined();
  expect(configured.components.MainContent.fields?.content).toMatchObject({
    allow: ["Box", "SavedSection-box"],
  });
  expect(config.components.MainContent.fields?.content).toMatchObject({
    allow: ["Box"],
  });
  expect(getGenerationCatalog(configured)).toBe(getGenerationCatalog(config));
  expect(
    getGenerationCatalog(configured).data.components["SavedSection-box"]
  ).toBeUndefined();

  const content = vi.fn((): ReactElement => createElement(Fragment));
  const render = configured.components.MainContent.render;
  renderToStaticMarkup(
    createElement(render, {
      id: "main",
      content,
      puck: {
        isEditing: true,
        metadata: {},
        dragRef: null,
        renderDropZone: (): ReactElement => createElement(Fragment),
      },
    })
  );
  expect(content).toHaveBeenCalledWith({
    allow: ["Text", "SavedSection-text"],
    disallow: undefined,
    className: "body",
  });
});

it("when slots are nested in fields, then runtime overrides still block saved drawer types", (): void => {
  const boxSlot = vi.fn((): ReactElement => createElement(Fragment));
  const rowSlot = vi.fn((): ReactElement => createElement(Fragment));
  const config: Config = {
    components: {
      Box: {
        fields: {
          layout: {
            type: "object",
            objectFields: { content: { type: "slot", allow: ["Text"] } },
          },
          rows: { type: "array", arrayFields: { content: { type: "slot" } } },
        },
        render: ({ layout, rows }): ReactElement =>
          createElement(
            Fragment,
            null,
            layout.content({ allow: ["Text"], disallow: ["Text", "Other"] }),
            rows[0].content({ allow: ["Text"], disallow: undefined })
          ),
      },
    },
  };
  const configured = withSavedSectionDrawers(config, [
    {
      id: "box",
      name: "Saved box",
      component: { type: "Box", props: { id: "box" } },
    },
  ]);
  const render = configured.components.Box.render;
  renderToStaticMarkup(
    createElement(render, {
      id: "box",
      layout: { content: boxSlot },
      rows: [{ content: rowSlot }],
      puck: {
        isEditing: true,
        metadata: {},
        dragRef: null,
        renderDropZone: (): ReactElement => createElement(Fragment),
      },
    })
  );
  expect(boxSlot).toHaveBeenCalledWith({
    allow: ["Text"],
    disallow: ["Text", "Other", "SavedSection-box"],
  });
  expect(rowSlot).toHaveBeenCalledWith({
    allow: ["Text"],
    disallow: undefined,
  });
});
