import React from "react";
import { Puck, useGetPuck, type Config } from "@puckeditor/core";
import {
  cleanup,
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { blockSearchPlugin } from "./blockSearchPlugin.tsx";
import { msg } from "../utils/i18n/platform.ts";
import { TemplatePropsContext } from "../hooks/useDocument.tsx";
import { SavedSectionEditorContext } from "../internal/components/savedSectionEditorContext.ts";
import {
  SavedSectionsContext,
  type SavedSection,
} from "../local-editor/savedSectionsStorage.tsx";
import { EntityTooltipsProvider, useEntityTooltips } from "./EntityField.tsx";

beforeEach(() =>
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    }))
  )
);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.head
    .querySelectorAll("[data-test-preview-style]")
    .forEach((node) => node.remove());
});
const config: Config = {
  components: {
    Heading: {
      label: msg("test.heading", "Heading"),
      render: () => <h2>Heading</h2>,
    },
    Paragraph: { label: "Paragraph", render: () => <p>Paragraph</p> },
    HoursTable: { label: "Hours", render: () => <div /> },
    Cafe: { label: "Café", render: () => <div /> },
    Helper: { label: "Hidden helper", render: () => <div /> },
    Unlisted: { label: "Unlisted", render: () => <div /> },
  },
  categories: {
    content: { title: "Content", components: ["Heading", "Paragraph", "Cafe"] },
    yext: { title: "Yext Data", components: ["HoursTable"] },
    hidden: { visible: false, components: ["Helper"] },
  },
};
const testDocument = { locale: "en", name: "Preview entity" };
function mount(
  puckConfig = config,
  wrap?: (editor: React.ReactElement) => React.ReactElement
) {
  let getPuck!: ReturnType<typeof useGetPuck>;
  function Capture() {
    getPuck = useGetPuck();
    return <></>;
  }
  const editor = (
    <TemplatePropsContext.Provider value={{ document: testDocument }}>
      <EntityTooltipsProvider>
        <Puck
          config={puckConfig}
          data={{ root: { props: {} }, content: [] }}
          iframe={{ enabled: false }}
          plugins={[blockSearchPlugin]}
          overrides={{ header: Capture }}
        />
      </EntityTooltipsProvider>
    </TemplatePropsContext.Provider>
  );
  const view = render(wrap ? wrap(editor) : editor);
  // jsdom cannot parse Puck's layered runtime stylesheet, which normally
  // makes the mounted layout visible over the root's initial hidden style.
  (view.container.querySelector(".Puck") as HTMLElement).style.visibility =
    "visible";
  return {
    ...view,
    getPuck: () => getPuck(),
    search: screen.getByRole("searchbox"),
  };
}
const visibleNames = () =>
  Array.from(document.querySelectorAll('[data-testid^="drawer-item:"]')).map(
    (node) => node.getAttribute("data-testid")
  );

it.each([
  ["heading", ["drawer-item:Heading"]],
  ["HOURS table", ["drawer-item:HoursTable"]],
  ["Yext Data", ["drawer-item:HoursTable"]],
  ["content para", ["drawer-item:Paragraph"]],
  ["cafe", ["drawer-item:Cafe"]],
])(
  "finds blocks by translated names, component names, and categories: %s",
  (query, expected) => {
    const { search } = mount();
    fireEvent.change(search, { target: { value: query } });
    expect(visibleNames()).toEqual(expected);
  }
);

it("excludes hidden helpers and empty categories and shows a clear empty result", () => {
  const { search } = mount();
  expect(visibleNames()).not.toContain("drawer-item:Helper");
  fireEvent.change(search, { target: { value: "Hidden helper" } });
  expect(visibleNames()).toEqual([]);
  expect(screen.getByRole("status").textContent).toBe("No matches found.");
  expect(screen.queryByRole("heading", { name: "Content" })).toBeNull();
});

it("reveals collapsed matches, restores collapsed groups on clear, and leaves history and data alone", () => {
  const { search, getPuck } = mount();
  const before = getPuck().appState.data;
  const history = getPuck().history.histories;
  fireEvent.click(screen.getByRole("button", { name: "Content" }));
  expect(
    screen
      .getByRole("button", { name: "Content" })
      .getAttribute("aria-expanded")
  ).toBe("false");
  fireEvent.change(search, { target: { value: "Heading" } });
  expect(screen.getByRole("heading", { name: "Content" })).toBeTruthy();
  expect(
    screen.getByTestId("drawer-item:Heading").closest("[hidden]")
  ).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(document.activeElement).toBe(search);
  expect(
    screen
      .getByRole("button", { name: "Content" })
      .getAttribute("aria-expanded")
  ).toBe("false");
  fireEvent.change(search, { target: { value: "Hours" } });
  fireEvent.keyDown(search, { key: "Escape" });
  expect((search as HTMLInputElement).value).toBe("");
  expect(getPuck().appState.data).toBe(before);
  expect(getPuck().history.histories).toBe(history);
});

it("supports uncategorized configs and honors a hidden Other category", () => {
  const { search, unmount } = mount({ ...config, categories: undefined });
  fireEvent.change(search, { target: { value: "Unlisted" } });
  expect(visibleNames()).toEqual(["drawer-item:Unlisted"]);
  unmount();
  mount({
    ...config,
    categories: { ...config.categories, other: { visible: false } },
  });
  expect(visibleNames()).not.toContain("drawer-item:Unlisted");
  expect(visibleNames()).not.toContain("drawer-item:Helper");
});

it("preserves disabled insertion permissions in filtered results", async () => {
  const { search } = mount({
    ...config,
    components: {
      ...config.components,
      Heading: { ...config.components.Heading, permissions: { insert: false } },
    },
  });
  fireEvent.change(search, { target: { value: "Heading" } });
  await waitFor(() =>
    expect(screen.getByTestId("drawer-item:Heading").className).toContain(
      "disabled"
    )
  );
});

it("pre-renders before opening, keeps the last frame ready, and dismisses without editing", async () => {
  const resolveData = vi.fn((data) => data);
  const local = {
    ...config,
    components: {
      ...config.components,
      Heading: { ...config.components.Heading, resolveData },
    },
  };
  const { getPuck } = mount(local);
  const before = structuredClone(getPuck().appState.data);
  const item = screen.getByRole("group", { name: "Heading" });
  fireEvent.pointerEnter(item);
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.pointerLeave(item);
  await act(async () => new Promise((resolve) => setTimeout(resolve, 280)));
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.pointerEnter(item);
  const frame = await screen.findByTitle("Heading: Preview");
  await waitFor(() => expect(resolveData).toHaveBeenCalledTimes(1));
  fireEvent.load(frame);
  const tooltip = await screen.findByRole("tooltip");
  expect(tooltip.textContent).not.toContain("Loading preview");
  fireEvent.pointerLeave(item);
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.focus(item);
  expect(await screen.findByRole("tooltip")).toBeTruthy();
  expect(resolveData).toHaveBeenCalledTimes(1);
  expect(screen.getByTitle("Heading: Preview")).toBe(frame);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(getPuck().appState.data).toEqual(before);
  expect(getPuck().history.hasPast).toBe(false);
});

it("closes previews on pointer down so dragging remains available", async () => {
  mount();
  const item = screen.getByRole("group", { name: "Heading" });
  fireEvent.pointerEnter(item);
  fireEvent.load(await screen.findByTitle("Heading: Preview"));
  expect(await screen.findByRole("tooltip")).toBeTruthy();
  fireEvent.pointerDown(item);
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(screen.getByTestId("drawer-item:Heading")).toBeTruthy();
});

it("contains failed preview resolution and keeps the editor usable", async () => {
  mount({
    ...config,
    components: {
      ...config.components,
      Heading: {
        ...config.components.Heading,
        resolveData: async () => {
          throw new Error("Preview-only failure");
        },
      },
    },
  });
  fireEvent.pointerEnter(screen.getByRole("group", { name: "Heading" }));
  expect(
    await screen.findByText("Preview unavailable for this block.")
  ).toBeTruthy();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.getByRole("searchbox", { name: "Search blocks" })).toBeTruthy();
});

it("renders published content without inheriting the editor's mapping overlays", async () => {
  function Heading() {
    const editingTooltips = useEntityTooltips();
    return <h2>{editingTooltips ? "Editor overlays" : "Published content"}</h2>;
  }
  mount({
    ...config,
    components: {
      ...config.components,
      Heading: { ...config.components.Heading, render: Heading },
    },
  });
  fireEvent.pointerEnter(screen.getByRole("group", { name: "Heading" }));
  const frame = (await screen.findByTitle(
    "Heading: Preview"
  )) as HTMLIFrameElement;
  fireEvent.load(frame);
  await waitFor(() =>
    expect(frame.contentDocument?.body.textContent).toContain(
      "Published content"
    )
  );
  expect(frame.contentDocument?.body.textContent).not.toContain(
    "Editor overlays"
  );
});

it("keeps slow resolutions hidden and ignores completion after the pointer leaves", async () => {
  let finish!: () => void;
  const resolveData = vi.fn(async (data) => {
    await new Promise<void>((resolve) => {
      finish = resolve;
    });
    return data;
  });
  mount({
    ...config,
    components: {
      ...config.components,
      Heading: { ...config.components.Heading, resolveData },
    },
  });
  const item = screen.getByRole("group", { name: "Heading" });
  fireEvent.pointerEnter(item);
  await waitFor(() => expect(resolveData).toHaveBeenCalledTimes(1));
  await act(async () => new Promise((resolve) => setTimeout(resolve, 280)));
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.pointerLeave(item);
  await act(async () => finish());
  const frame = await screen.findByTitle("Heading: Preview");
  fireEvent.load(frame);
  await act(async () => new Promise((resolve) => setTimeout(resolve, 280)));
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.focus(item);
  const tooltip = await screen.findByRole("tooltip");
  expect(tooltip.textContent).not.toContain("Loading preview");
});

it("waits for preview styles before revealing the tooltip", async () => {
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = "/slow-preview.css";
  stylesheet.dataset.testPreviewStyle = "true";
  document.head.append(stylesheet);
  mount();
  fireEvent.pointerEnter(screen.getByRole("group", { name: "Heading" }));
  const frame = (await screen.findByTitle(
    "Heading: Preview"
  )) as HTMLIFrameElement;
  fireEvent.load(frame);
  await waitFor(() =>
    expect(frame.contentDocument?.head.querySelector("link")).toBeTruthy()
  );
  await act(async () => new Promise((resolve) => setTimeout(resolve, 280)));
  expect(screen.queryByRole("tooltip")).toBeNull();
  fireEvent.load(frame.contentDocument!.head.querySelector("link")!);
  const tooltip = await screen.findByRole("tooltip");
  expect(tooltip.textContent).not.toContain("Loading preview");
});

it("when the Local Editor has saved sections then only those sections appear in the drawer", async (): Promise<void> => {
  const native = mount();
  const nativeHandle = screen
    .getByTestId("drawer-item:Heading")
    .querySelector("svg")?.outerHTML;
  expect(nativeHandle).toBeDefined();
  native.unmount();

  const sections: SavedSection[] = [
    {
      id: "available",
      name: "Café menu",
      component: { type: "Heading", props: { id: "heading" } },
    },
    {
      id: "unavailable",
      name: "Café address",
      component: { type: "Address", props: { id: "address" } },
    },
  ];
  const deleteSection = vi.fn();
  const editSection = vi.fn();
  const { search } = mount(
    {
      ...config,
      components: {
        ...config.components,
        "SavedSection-available": {
          label: "Café menu",
          render: (): React.ReactElement => <h2>Saved menu</h2>,
        },
      },
    },
    (editor): React.ReactElement => (
      <SavedSectionsContext.Provider
        value={{
          sections,
          layoutId: "location",
          saveSection: vi.fn(),
          updateSection: vi.fn(),
          deleteSection,
        }}
      >
        <SavedSectionEditorContext.Provider
          value={{
            advancedOptions: false,
            editSection,
            canEditSection: (section): boolean => section.id === "available",
            setAdvancedOptions: vi.fn(),
            isStructureFixed: (): boolean => false,
            getSavedSectionType: (section: SavedSection): string | undefined =>
              section.id === "available" ? "SavedSection-available" : undefined,
          }}
        >
          {editor}
        </SavedSectionEditorContext.Provider>
      </SavedSectionsContext.Provider>
    )
  );
  expect(visibleNames()).toEqual([
    "drawer-item:SavedSection-available",
    "drawer-item:Address",
  ]);
  expect(search).toBe(
    screen.getByRole("searchbox", { name: "Search saved sections" })
  );
  fireEvent.change(search, { target: { value: "Heading" } });
  expect(visibleNames()).toEqual([]);
  expect(screen.getByRole("status").textContent).toBe("No matches found.");

  fireEvent.change(search, { target: { value: "cafe menu" } });
  expect(
    screen.getByRole("heading", { name: "Other saved sections" })
  ).toBeTruthy();
  expect(screen.queryByText("No matches found.")).toBeNull();
  expect(visibleNames()).toEqual(["drawer-item:SavedSection-available"]);
  const row = screen.getByTestId("drawer-item:SavedSection-available");
  expect(row.textContent).toBe("Café menu");
  expect(row.className).not.toContain("disabled");
  expect(row.querySelector("svg")?.outerHTML).toBe(nativeHandle);
  expect(screen.queryByRole("button", { name: /insert/i })).toBeNull();
  expect(
    row.contains(screen.getByRole("button", { name: "Delete Café menu" }))
  ).toBe(false);

  const editMenu = screen.getByRole("button", { name: "Edit Café menu" });
  fireEvent.click(editMenu);
  expect(editSection).toHaveBeenCalledExactlyOnceWith(sections[0], editMenu);
  fireEvent.change(search, { target: { value: "cafe address" } });
  expect(
    screen.getByRole("button", { name: "Edit Café address" })
  ).toHaveProperty("disabled", true);
  expect(visibleNames()).toEqual(["drawer-item:Address"]);
  expect(screen.getByTestId("drawer-item:Address").className).toContain(
    "disabled"
  );
  expect(
    screen.getByText("This section is currently unavailable.")
  ).toBeTruthy();
  const deleteAddress = screen.getByRole("button", {
    name: "Delete Café address",
  });
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  try {
    fireEvent.click(deleteAddress);
    expect(deleteSection).not.toHaveBeenCalled();
    fireEvent.click(deleteAddress);
    expect(confirm).toHaveBeenLastCalledWith(
      'Delete "Café address" from Saved sections?'
    );
    expect(deleteSection).toHaveBeenCalledExactlyOnceWith("unavailable");
    await waitFor((): void => expect(document.activeElement).toBe(search));
  } finally {
    confirm.mockRestore();
  }
});

it("when the Local Editor catalog is empty then the drawer shows an empty state", (): void => {
  mount(config, (editor): React.ReactElement => (
    <SavedSectionsContext.Provider
      value={{
        sections: [],
        layoutId: "location",
        saveSection: vi.fn(),
        updateSection: vi.fn(),
        deleteSection: vi.fn(),
      }}
    >
      {editor}
    </SavedSectionsContext.Provider>
  ));
  expect(visibleNames()).toEqual([]);
  expect(screen.getByRole("status").textContent).toBe("No saved sections yet.");
});

it("when saved sections have different sources then the sidebar groups and searches them by layout", (): void => {
  const { search } = mount(config, (editor): React.ReactElement => (
    <SavedSectionsContext.Provider
      value={{
        layoutId: "location",
        layoutDisplayNames: {
          location: "Stores",
          district: "Stores",
          directory: "Directory",
        },
        sections: [
          {
            id: "older",
            name: "Hours",
            component: { type: "Heading", props: { id: "older" } },
          },
          {
            id: "from-removed",
            name: "Intro",
            sourceLayoutId: "old-layout",
            component: { type: "Heading", props: { id: "from-removed" } },
          },
          {
            id: "from-district",
            name: "Hours",
            sourceLayoutId: "district",
            component: { type: "Heading", props: { id: "from-district" } },
          },
          {
            id: "from-location",
            name: "Hours",
            sourceLayoutId: "location",
            component: { type: "Heading", props: { id: "from-location" } },
          },
        ],
        saveSection: vi.fn(),
        updateSection: vi.fn(),
        deleteSection: vi.fn(),
      }}
    >
      <SavedSectionEditorContext.Provider
        value={{
          advancedOptions: false,
          setAdvancedOptions: vi.fn(),
          isStructureFixed: (): boolean => false,
          canEditSection: (): boolean => false,
          getSavedSectionType: (): undefined => undefined,
        }}
      >
        {editor}
      </SavedSectionEditorContext.Provider>
    </SavedSectionsContext.Provider>
  ));
  expect(
    screen
      .getAllByRole("region")
      .map((region) => region.getAttribute("aria-label"))
  ).toEqual([
    "Stores (location)",
    "old-layout",
    "Stores (district)",
    "Other saved sections",
  ]);
  const current = screen.getByRole("button", { name: "Stores (location)" });
  const district = screen.getByRole("button", { name: "Stores (district)" });
  expect(current.getAttribute("aria-expanded")).toBe("true");
  expect(district.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(current);
  fireEvent.change(search, { target: { value: "stores district hours" } });
  expect(
    screen.getByRole("heading", { name: "Stores (district)" })
  ).toBeTruthy();
  expect(
    screen.getByRole("group", { name: "Hours" }).closest("[hidden]")
  ).toBeNull();
  expect(
    screen.queryByRole("region", { name: "Stores (location)" })
  ).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  for (const name of ["Stores (location)", "Stores (district)"]) {
    expect(
      screen.getByRole("button", { name }).getAttribute("aria-expanded")
    ).toBe("false");
  }
});
