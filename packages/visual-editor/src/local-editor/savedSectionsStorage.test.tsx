import { act, cleanup, renderHook } from "@testing-library/react";
import type { Config } from "@puckeditor/core";
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import {
  SavedSectionsContext,
  SavedSectionsProvider,
  useSavedSections as useSavedSectionLibrary,
} from "./savedSectionsStorage.tsx";

const storagePrefix =
  "visual-editor.local-editor.saved-sections.v1:%2Flocal-editor:";
const wrapper = ({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement => (
  <SavedSectionsProvider routePath="/local-editor">
    {children}
  </SavedSectionsProvider>
);
const useSavedSections = (): NonNullable<
  React.ContextType<typeof SavedSectionsContext>
> => React.useContext(SavedSectionsContext)!;

afterEach((): void => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

it("when saving the same name twice then each snapshot has a persistent record", (): void => {
  const { result, unmount } = renderHook(useSavedSections, { wrapper });
  const component = {
    type: "Box",
    props: {
      id: "box",
      content: [
        { type: "Heading", props: { id: "heading", text: "Original" } },
      ],
    },
  };
  act((): void => result.current.saveSection("  Section  ", component));
  component.props.content[0].props.text = "Changed";
  act((): void => result.current.saveSection("Section", component));

  expect(result.current.sections).toEqual([
    {
      id: expect.any(String),
      name: "Section",
      component: {
        type: "Box",
        props: {
          id: "box",
          content: [
            { type: "Heading", props: { id: "heading", text: "Original" } },
          ],
        },
      },
    },
    { id: expect.any(String), name: "Section", component },
  ]);
  const savedSections = result.current.sections;
  expect(savedSections[0].id).not.toBe(savedSections[1].id);
  expect(Object.keys(window.localStorage)).toEqual(
    savedSections.map(({ id }) => `${storagePrefix}${id}`)
  );

  unmount();
  expect(
    renderHook(useSavedSections, { wrapper }).result.current.sections
  ).toEqual(savedSections);
});

it("when storage changes then only valid records from this route are loaded", (): void => {
  window.localStorage.setItem(`${storagePrefix}malformed`, "{");
  window.localStorage.setItem(
    `${storagePrefix}mismatched`,
    JSON.stringify({
      id: "different",
      name: "Malformed",
      component: { type: "Box", props: { id: "box" } },
    })
  );
  window.localStorage.setItem(
    "visual-editor.local-editor.saved-sections.v1:%2Fother:remote",
    JSON.stringify({
      id: "remote",
      name: "Other route",
      component: { type: "Box", props: { id: "box" } },
    })
  );
  const { result } = renderHook(useSavedSections, { wrapper });
  expect(result.current.sections).toEqual([]);

  const record = {
    id: "remote",
    name: "New tab",
    component: { type: "Box", props: { id: "box" } },
  };
  const key = `${storagePrefix}remote`;
  act((): void => {
    window.localStorage.setItem(key, JSON.stringify(record));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  });
  expect(result.current.sections).toEqual([record]);

  act((): void => {
    window.localStorage.clear();
    window.dispatchEvent(new StorageEvent("storage", { key: null }));
  });
  expect(result.current.sections).toEqual([]);
});

it("when writing fails then the error reaches the caller and the list stays empty", (): void => {
  const { result } = renderHook(useSavedSections, { wrapper });
  const error = new DOMException(
    "Storage quota exceeded",
    "QuotaExceededError"
  );
  vi.spyOn(Storage.prototype, "setItem").mockImplementation((): never => {
    throw error;
  });

  expect((): void =>
    result.current.saveSection("Section", {
      type: "Box",
      props: { id: "box" },
    })
  ).toThrow(
    expect.objectContaining({ name: error.name, message: error.message })
  );
  expect(result.current.sections).toEqual([]);
});

it("when a section is deleted then only its record for this route is removed", (): void => {
  const { result, unmount } = renderHook(useSavedSections, { wrapper });
  act((): void => {
    result.current.saveSection("Section", { type: "Box", props: { id: "a" } });
    result.current.saveSection("Section", { type: "Box", props: { id: "b" } });
  });
  const [deleted, kept] = result.current.sections;
  const otherRouteKey = `visual-editor.local-editor.saved-sections.v1:%2Fother:${deleted.id}`;
  window.localStorage.setItem(otherRouteKey, JSON.stringify(deleted));

  act((): void => result.current.deleteSection(deleted.id));

  expect(result.current.sections).toEqual([kept]);
  expect(
    window.localStorage.getItem(`${storagePrefix}${deleted.id}`)
  ).toBeNull();
  expect(window.localStorage.getItem(otherRouteKey)).toBe(
    JSON.stringify(deleted)
  );

  unmount();
  expect(
    renderHook(useSavedSections, { wrapper }).result.current.sections
  ).toEqual([kept]);
});

it("when deletion fails then the error reaches the caller and the record stays in the list", (): void => {
  const { result } = renderHook(useSavedSections, { wrapper });
  act((): void =>
    result.current.saveSection("Section", { type: "Box", props: { id: "box" } })
  );
  const [section] = result.current.sections;
  const error = new DOMException("Storage is blocked", "SecurityError");
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation((): never => {
    throw error;
  });

  expect((): void => result.current.deleteSection(section.id)).toThrow(
    expect.objectContaining({ name: error.name, message: error.message })
  );
  expect(result.current.sections).toEqual([section]);
  expect(window.localStorage.getItem(`${storagePrefix}${section.id}`)).toBe(
    JSON.stringify(section)
  );
});

it("when a brand layout opens then eligible sections are saved once across page groups", (): void => {
  const config: Config = {
    components: {
      Box: {
        fields: { content: { type: "slot" } },
        render: (): React.ReactElement => <></>,
      },
      MainContent: {
        fields: { content: { type: "slot" } },
        render: (): React.ReactElement => <></>,
      },
    },
  };
  const layout = {
    root: { props: { brandLayoutRunId: "run-1" } },
    content: [
      {
        type: "Box",
        props: { id: "header", as: "header", generatedSectionName: "Header" },
      },
      {
        type: "Box",
        props: { id: "hero", generatedSectionName: "Store details" },
      },
      { type: "Box", props: { id: "ordinary" } },
      {
        type: "MainContent",
        props: {
          id: "main",
          generatedSectionName: "Main",
          content: [
            {
              type: "Box",
              props: {
                id: "faq",
                generatedSectionName: "FAQs",
                content: [
                  {
                    type: "Box",
                    props: { id: "nested", generatedSectionName: "Nested" },
                  },
                ],
              },
            },
          ],
        },
      },
    ],
  };
  const brand = ({
    children,
  }: {
    children: React.ReactNode;
  }): React.ReactElement => (
    <SavedSectionsProvider
      routePath="/local-editor"
      config={config}
      defaultLayout={layout}
    >
      {children}
    </SavedSectionsProvider>
  );
  // A failed completion write leaves the same record Ids available for retry.
  const setItem = window.localStorage.setItem.bind(window.localStorage);
  const storage = vi
    .spyOn(Storage.prototype, "setItem")
    .mockImplementation((key, value): void => {
      if (key.endsWith(":complete")) {
        throw new DOMException("Storage quota exceeded", "QuotaExceededError");
      }
      setItem(key, value);
    });
  vi.spyOn(console, "error").mockImplementation((): void => {});
  const first = renderHook(useSavedSections, { wrapper: brand });
  expect(first.result.current.sections.map(({ name }) => name)).toEqual([
    "Store details",
    "FAQs",
  ]);
  const records = first.result.current.sections;
  first.unmount();
  storage.mockRestore();

  const retry = renderHook(useSavedSections, { wrapper: brand });
  expect(retry.result.current.sections).toEqual(records);
  act((): void => retry.result.current.deleteSection(records[0].id));
  retry.unmount();

  const otherGroup = renderHook(useSavedSections, { wrapper });
  expect(otherGroup.result.current.sections).toEqual([records[1]]);
  otherGroup.unmount();
  expect(
    renderHook(useSavedSections, { wrapper: brand }).result.current.sections
  ).toEqual([records[1]]);
});

it("freezes local writes and buffers cross-tab updates until the request releases its snapshot", () => {
  const { result } = renderHook(() =>
    useSavedSectionLibrary({ routePath: "/local-editor" })
  );
  const component = { type: "Box", props: { id: "box" } };
  act(() => result.current.value.saveSection("Original", component));
  const original = result.current.value.sections[0];
  let snapshot!: ReturnType<typeof result.current.freeze>;
  act(() => {
    snapshot = result.current.freeze();
  });
  const replacement = { id: "remote", name: "Replacement", component };
  const key = `${storagePrefix}${replacement.id}`;
  act(() => {
    result.current.value.deleteSection(original.id);
    result.current.value.saveSection("Blocked", component);
    expect(
      window.localStorage.getItem(`${storagePrefix}${original.id}`)
    ).not.toBeNull();
    window.localStorage.removeItem(`${storagePrefix}${original.id}`);
    window.localStorage.setItem(key, JSON.stringify(replacement));
    window.dispatchEvent(new StorageEvent("storage", { key }));
  });
  expect(result.current.value.frozen).toBe(true);
  expect(result.current.value.sections).toEqual([original]);
  expect(snapshot.sections).toEqual([original]);
  act(() => snapshot.release());
  expect(result.current.value.frozen).toBe(false);
  expect(result.current.value.sections).toEqual([replacement]);
});
