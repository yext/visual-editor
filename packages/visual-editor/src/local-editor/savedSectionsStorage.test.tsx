import { act, cleanup, renderHook } from "@testing-library/react";
import type { Config } from "@puckeditor/core";
import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import {
  generatedSavedSectionId,
  intentSavedSectionId,
} from "../internal/components/savedSectionData.ts";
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
  <SavedSectionsProvider routePath="/local-editor" layoutId="location">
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
      sourceLayoutId: "location",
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
    {
      id: expect.any(String),
      name: "Section",
      sourceLayoutId: "location",
      component,
    },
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
  expect(window.localStorage.getItem(key)).toBe(JSON.stringify(record));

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

it("when a section is deleted then only its record for this route is removed", async (): Promise<void> => {
  const { result, unmount } = renderHook(useSavedSections, { wrapper });
  act((): void => {
    result.current.saveSection("Section", { type: "Box", props: { id: "a" } });
    result.current.saveSection("Section", { type: "Box", props: { id: "b" } });
  });
  const [deleted, kept] = result.current.sections;
  const otherRouteKey = `visual-editor.local-editor.saved-sections.v1:%2Fother:${deleted.id}`;
  window.localStorage.setItem(otherRouteKey, JSON.stringify(deleted));

  await act(() => result.current.deleteSection(deleted.id));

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

it("when deletion fails then the error reaches the caller and the record stays in the list", async (): Promise<void> => {
  const { result } = renderHook(useSavedSections, { wrapper });
  act((): void =>
    result.current.saveSection("Section", { type: "Box", props: { id: "box" } })
  );
  const [section] = result.current.sections;
  const error = new DOMException("Storage is blocked", "SecurityError");
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation((): never => {
    throw error;
  });

  await expect(result.current.deleteSection(section.id)).rejects.toThrow(
    expect.objectContaining({ name: error.name, message: error.message })
  );
  expect(result.current.sections).toEqual([section]);
  expect(window.localStorage.getItem(`${storagePrefix}${section.id}`)).toBe(
    JSON.stringify(section)
  );
});

it("when a brand layout opens then eligible sections are saved once across page groups", async (): Promise<void> => {
  const config: Config = {
    components: {
      ExpandedFooter: { render: (): React.ReactElement => <></> },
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
      {
        type: "ExpandedFooter",
        props: { id: "footer", generatedSectionName: "Footer" },
      },
    ],
  };
  const layoutDefaults = { brand: { defaultLayoutData: layout } };
  const brand = ({
    children,
  }: {
    children: React.ReactNode;
  }): React.ReactElement => (
    <SavedSectionsProvider
      routePath="/local-editor"
      layoutId="brand"
      config={config}
      layoutDefaults={layoutDefaults}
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
    "Header",
    "Store details",
    "Footer",
    "FAQs",
  ]);
  const records = first.result.current.sections;
  expect(records.map(({ sourceLayoutId }) => sourceLayoutId)).toEqual([
    "brand",
    "brand",
    "brand",
    "brand",
  ]);
  first.unmount();
  storage.mockRestore();

  const retry = renderHook(useSavedSections, { wrapper: brand });
  expect(retry.result.current.sections).toEqual(records);
  await act(() => retry.result.current.deleteSection(records[0].id));
  retry.unmount();

  const otherGroup = renderHook(useSavedSections, { wrapper });
  expect(otherGroup.result.current.sections).toEqual(records.slice(1));
  otherGroup.unmount();
  expect(
    renderHook(useSavedSections, { wrapper: brand }).result.current.sections
  ).toEqual(records.slice(1));
});

it("when updating a saved section then only that record changes and stale drafts cannot write", async (): Promise<void> => {
  const { result, unmount } = renderHook(useSavedSections, { wrapper });
  act((): void => {
    result.current.saveSection("Menu", {
      type: "Box",
      props: { id: "menu", title: "Lunch" },
    });
    result.current.saveSection("Footer", {
      type: "ExpandedFooter",
      props: { id: "footer" },
    });
  });
  const [original, footer] = result.current.sections;
  const updated = { type: "Box", props: { id: "menu", title: "Dinner" } };
  await act(() => result.current.updateSection(original, updated));
  const [fresh] = result.current.sections;
  expect(result.current.sections).toEqual([
    { ...original, component: updated },
    footer,
  ]);
  expect(
    JSON.parse(window.localStorage.getItem(`${storagePrefix}${original.id}`)!)
  ).toEqual(fresh);
  await expect(
    result.current.updateSection(original, original.component)
  ).rejects.toMatchObject({ reason: "changed" });

  unmount();
  const reopened = renderHook(useSavedSections, { wrapper });
  expect(reopened.result.current.sections).toEqual([fresh, footer]);
  await act(() => reopened.result.current.deleteSection(original.id));
  await expect(
    reopened.result.current.updateSection(fresh, original.component)
  ).rejects.toMatchObject({ reason: "deleted" });
  expect(reopened.result.current.sections).toEqual([footer]);
});

it("when an updated snapshot cannot be written then the existing snapshot stays available", async (): Promise<void> => {
  const { result } = renderHook(useSavedSections, { wrapper });
  act((): void =>
    result.current.saveSection("Menu", { type: "Box", props: { id: "menu" } })
  );
  const [original] = result.current.sections;
  const before = window.localStorage.getItem(`${storagePrefix}${original.id}`);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation((): never => {
    throw new DOMException("Storage quota exceeded", "QuotaExceededError");
  });
  await expect(
    result.current.updateSection(original, {
      type: "Box",
      props: { id: "menu", title: "Dinner" },
    })
  ).rejects.toMatchObject({ name: "QuotaExceededError" });
  expect(result.current.sections).toEqual([original]);
  expect(window.localStorage.getItem(`${storagePrefix}${original.id}`)).toBe(
    before
  );
});

it("when generation freezes saved sections then pending writes fail and cross-tab changes wait", async (): Promise<void> => {
  const { result } = renderHook(() =>
    useSavedSectionLibrary({ routePath: "/local-editor", layoutId: "location" })
  );
  const component = { type: "Box", props: { id: "box" } };
  act((): void => result.current.value.saveSection("Original", component));
  const original = result.current.value.sections[0];
  const originalKey = `${storagePrefix}${original.id}`;
  let acquireLock!: () => void;
  const lock = new Promise<void>((resolve): void => {
    acquireLock = resolve;
  });
  const request = vi.fn((_key: string, change: () => void): Promise<void> =>
    lock.then(change)
  );
  Object.defineProperty(window.navigator, "locks", {
    configurable: true,
    value: { request },
  });

  try {
    const update = result.current.value.updateSection(original, {
      type: "Box",
      props: { id: "box", title: "Pending update" },
    });
    let snapshot!: ReturnType<typeof result.current.freeze>;
    act((): void => {
      snapshot = result.current.freeze();
    });
    acquireLock();
    await expect(update).rejects.toMatchObject({ name: "InvalidStateError" });
    await expect(
      result.current.value.deleteSection(original.id)
    ).rejects.toMatchObject({ name: "InvalidStateError" });
    act((): void => result.current.value.saveSection("Blocked", component));
    expect(request).toHaveBeenCalledExactlyOnceWith(
      originalKey,
      expect.any(Function)
    );
    expect(window.localStorage.getItem(originalKey)).toBe(
      JSON.stringify(original)
    );
    expect(Object.keys(window.localStorage)).toEqual([originalKey]);

    const replacement = { id: "remote", name: "Replacement", component };
    const key = `${storagePrefix}${replacement.id}`;
    act((): void => {
      window.localStorage.removeItem(originalKey);
      window.localStorage.setItem(key, JSON.stringify(replacement));
      window.dispatchEvent(new StorageEvent("storage", { key }));
    });
    expect(result.current.value.frozen).toBe(true);
    expect(result.current.value.sections).toEqual([original]);
    expect(snapshot.sections).toEqual([original]);
    act((): void => snapshot.release());
    expect(result.current.value.frozen).toBe(false);
    expect(result.current.value.sections).toEqual([replacement]);
  } finally {
    Reflect.deleteProperty(window.navigator, "locks");
  }
});

it.each([false, true])(
  "when saving a generated section then reload preserves exactly one record or reports a write failure (%s)",
  (fail): void => {
    const { result, unmount } = renderHook(() =>
      useSavedSectionLibrary({
        routePath: "/local-editor",
        layoutId: "location",
        config: {
          components: { Box: { render: (): React.ReactElement => <div /> } },
        },
      })
    );
    const component = {
      type: "Box",
      props: {
        id: "new-section",
        savedSectionName: "Branch Visit Guide",
        conditionalRender: true,
      },
    };
    const write = vi.spyOn(Storage.prototype, "setItem");
    if (fail) {
      write.mockImplementation((): never => {
        throw new DOMException("Storage quota exceeded", "QuotaExceededError");
      });
    }
    act((): void => {
      expect(result.current.saveGeneratedSections([component])).toEqual(
        fail ? ["Branch Visit Guide"] : []
      );
      if (!fail) {
        expect(result.current.saveGeneratedSections([component])).toEqual([]);
      }
    });
    expect(write).toHaveBeenCalledOnce();
    unmount();
    const reopened = renderHook(useSavedSections, { wrapper });
    expect(reopened.result.current.sections).toEqual(
      fail
        ? []
        : [
            {
              id: intentSavedSectionId("new-section"),
              name: "Branch Visit Guide",
              sourceLayoutId: "location",
              component: {
                type: "Box",
                props: {
                  id: "new-section",
                  savedSectionName: "Branch Visit Guide",
                },
              },
            },
          ]
    );
  }
);

it("when a saved section is edited from another layout then it keeps its original group", async (): Promise<void> => {
  const first = renderHook(useSavedSections, { wrapper });
  const component = { type: "Box", props: { id: "intro", title: "Welcome" } };
  act((): void => first.result.current.saveSection("Intro", component));
  const [original] = first.result.current.sections;
  first.unmount();
  const second = renderHook(() =>
    useSavedSectionLibrary({
      routePath: "/local-editor",
      layoutId: "directory",
    })
  );
  const updated = {
    ...component,
    props: { ...component.props, title: "Updated" },
  };
  await act(() => second.result.current.value.updateSection(original, updated));
  act((): void =>
    second.result.current.value.saveSection("Intro copy", updated)
  );
  expect(second.result.current.value.sections).toEqual([
    { ...original, sourceLayoutId: "location", component: updated },
    {
      id: expect.any(String),
      name: "Intro copy",
      sourceLayoutId: "directory",
      component: updated,
    },
  ]);
});

it.each([false, true])(
  "when a completed brand import has older sections then only a unique source is recovered (shared run: %s)",
  (sharedRun): void => {
    const record = {
      id: generatedSavedSectionId("run-1", "intro"),
      name: "Edited intro",
      component: { type: "Box", props: { id: "intro", title: "Edited" } },
    };
    const key = `${storagePrefix}${record.id}`;
    window.localStorage.setItem(key, JSON.stringify(record));
    window.localStorage.setItem(`${storagePrefix}brand:run-1:complete`, "1");
    const defaultLayoutData = {
      root: { props: { brandLayoutRunId: "run-1" } },
      content: [
        { type: "Box", props: { id: "intro", generatedSectionName: "Intro" } },
        { type: "Box", props: { id: "deleted", generatedSectionName: "Old" } },
      ],
    };
    const layoutDefaults = {
      branch: { defaultLayoutData },
      ...(sharedRun ? { directory: { defaultLayoutData } } : {}),
    };
    const config = {
      components: { Box: { render: (): React.ReactElement => <div /> } },
    };
    const { result } = renderHook(() =>
      useSavedSectionLibrary({
        routePath: "/local-editor",
        layoutId: "branch",
        config,
        layoutDefaults,
      })
    );
    const expected = sharedRun
      ? record
      : { ...record, sourceLayoutId: "branch" };
    expect(result.current.value.sections).toEqual([expected]);
    expect(JSON.parse(window.localStorage.getItem(key)!)).toEqual(expected);
    expect(
      window.localStorage.getItem(
        `${storagePrefix}${generatedSavedSectionId("run-1", "deleted")}`
      )
    ).toBeNull();
  }
);
