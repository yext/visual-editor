import {
  Puck,
  useGetPuck,
  type ComponentData,
  type Config,
  type Data,
  type OnAction,
  type PuckAction,
} from "@puckeditor/core";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import React from "react";
import { toast } from "sonner";
import { expect, it, vi } from "vitest";
import {
  SavedSectionsContext,
  type SavedSection,
} from "../../local-editor/savedSectionsStorage.tsx";
import { fieldsOverride } from "../puck/components/FieldsOverride.tsx";
import {
  SaveSectionAction,
  SavedSectionEditor,
} from "./SavedSectionEditor.tsx";
import { withSavedSectionDrawers } from "./savedSectionDrawerConfig.ts";
import { SavedSectionEditorContext } from "./savedSectionEditorContext.ts";

it("when a saved section is dropped twice, then Puck inserts and records the original component type", async (): Promise<void> => {
  const config: Config = {
    root: { metadata: { rootAllowedComponentIds: ["Panel"] } },
    components: {
      Panel: {
        fields: { title: { type: "text" }, content: { type: "slot" } },
        render: ({ title, content: Content }): React.ReactElement => (
          <>
            <p>{title}</p>
            <Content />
          </>
        ),
      },
      Text: {
        fields: { text: { type: "text", label: "Text" } },
        render: ({ text }): React.ReactElement => <p>{text}</p>,
      },
    },
  };
  let getPuck!: ReturnType<typeof useGetPuck>;
  let drawerType: string | undefined;
  const actionRef: React.MutableRefObject<OnAction | undefined> = {
    current: undefined,
  };
  const Controls = (): React.ReactElement => {
    getPuck = useGetPuck();
    const storage = React.useContext(SavedSectionsContext)!;
    const editor = React.useContext(SavedSectionEditorContext)!;
    drawerType = storage.sections[0]
      ? editor.getSavedSectionType(storage.sections[0])
      : undefined;
    return <SaveSectionAction disabled={false} />;
  };
  const EditorOverride = ({
    children,
  }: {
    children: React.ReactNode;
  }): React.ReactElement => (
    <SavedSectionEditor
      streamDocument={{}}
      blocked={false}
      actionRef={actionRef}
    >
      <Controls />
      {children}
    </SavedSectionEditor>
  );
  const Harness = (): React.ReactElement => {
    const [sections, setSections] = React.useState<SavedSection[]>([]);
    const editorConfig = React.useMemo(
      (): Config => withSavedSectionDrawers(config, sections),
      [sections]
    );
    return (
      <SavedSectionsContext.Provider
        value={{
          sections,
          layoutId: "location",
          saveSection: (name, component): void =>
            setSections([{ id: "saved", name, component }]),
          updateSection: vi.fn(),
          deleteSection: vi.fn(),
        }}
      >
        <Puck
          config={editorConfig}
          data={{
            root: {},
            content: [
              {
                type: "Panel",
                props: {
                  id: "original",
                  title: "Menu",
                  generatedSectionName: "Store menu",
                  content: [
                    { type: "Text", props: { id: "first", text: "Hours" } },
                    { type: "Text", props: { id: "second", text: "Address" } },
                  ],
                },
              },
              { type: "Panel", props: { id: "end", title: "End" } },
            ],
          }}
          ui={{ itemSelector: { zone: "root:default-zone", index: 0 } }}
          iframe={{ enabled: false }}
          onAction={(action, state, previous): void =>
            actionRef.current?.(action, state, previous)
          }
          overrides={{ puck: EditorOverride }}
        >
          <Puck.Fields />
        </Puck>
      </SavedSectionsContext.Provider>
    );
  };

  const prompt = vi
    .spyOn(window, "prompt")
    .mockReturnValueOnce(null)
    .mockReturnValueOnce(" Menu copy ");
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      addEventListener(): void {},
      removeEventListener(): void {},
    }))
  );
  try {
    render(<Harness />);
    const save = await screen.findByTitle("Save section");
    fireEvent.click(save);
    expect(prompt).toHaveBeenCalledWith("Section name", "Store menu");
    expect(drawerType).toBeUndefined();
    fireEvent.click(save);
    await waitFor((): void => expect(drawerType).toBe("SavedSection-saved"));

    for (const [offset, index] of [1, 0].entries()) {
      await act(async (): Promise<void> => {
        const { dispatch } = getPuck();
        dispatch({
          type: "insert",
          componentType: drawerType!,
          destinationZone: "root:default-zone",
          destinationIndex: index,
          id: `pending-${index}`,
          recordHistory: true,
        });
        dispatch({
          type: "setUi",
          ui: {
            itemSelector: { zone: "root:default-zone", index },
            isDragging: false,
          },
          recordHistory: true,
        });
      });
      await waitFor((): void =>
        expect(getPuck().history.histories).toHaveLength(offset + 2)
      );
      expect(getPuck().appState.data.content[index]).toMatchObject({
        type: "Panel",
        props: {
          title: "Menu",
          generatedSectionName: "Store menu",
          savedSectionName: "Menu copy",
        },
      });
      expect(getPuck().appState.ui.itemSelector?.index).toBe(index);
    }

    const ids = getPuck().appState.data.content.map(
      ({ props }): string => props.id
    );
    expect(ids[1]).toBe("original");
    expect(ids[3]).toBe("end");
    expect(new Set(ids).size).toBe(4);
    expect(JSON.stringify(getPuck().history.histories)).not.toMatch(
      /SavedSection-|pending-/
    );

    act((): void => getPuck().history.back());
    expect(
      getPuck().appState.data.content.map(({ props }): string => props.id)
    ).toEqual(ids.slice(1));

    act((): void => getPuck().history.back());
    expect(
      getPuck().appState.data.content.map(({ props }): string => props.id)
    ).toEqual(["original", "end"]);
    act((): void => getPuck().history.forward());
    expect(
      getPuck().appState.data.content.map(({ props }): string => props.id)
    ).toEqual(ids.slice(1));
    const [original, copy] = getPuck().appState.data.content;
    const [child] = copy.props.content as ComponentData[];
    const fixedZone = `${copy.props.id}:content`;
    const originalZone = `${original.props.id}:content`;
    await waitFor((): void => {
      const { getPermissions } = getPuck();
      expect(getPermissions({ item: copy })).toMatchObject({
        edit: true,
        drag: true,
        delete: true,
        duplicate: true,
        insert: false,
      });
      expect(getPermissions({ item: child })).toMatchObject({
        edit: true,
        drag: false,
        delete: false,
        duplicate: false,
        insert: false,
      });
      expect(getPermissions({ item: original.props.content[0] })).toMatchObject(
        { drag: true, delete: true }
      );
    });

    const data = getPuck().appState.data;
    const invalidActions: PuckAction[] = [
      {
        type: "reorder",
        sourceIndex: 0,
        destinationIndex: 1,
        destinationZone: fixedZone,
      },
      {
        type: "move",
        sourceIndex: 0,
        sourceZone: fixedZone,
        destinationIndex: 0,
        destinationZone: originalZone,
      },
      {
        type: "move",
        sourceIndex: 0,
        sourceZone: originalZone,
        destinationIndex: 0,
        destinationZone: fixedZone,
        recordHistory: false,
      },
      { type: "remove", zone: fixedZone, index: 0 },
      { type: "duplicate", sourceZone: fixedZone, sourceIndex: 0 },
      {
        type: "insert",
        componentType: "Text",
        destinationZone: fixedZone,
        destinationIndex: 0,
      },
    ];
    for (const action of invalidActions) {
      await act(async (): Promise<void> => {
        const { dispatch } = getPuck();
        dispatch(action);
        if (action.type === "move" && !action.recordHistory) {
          dispatch({
            type: "setUi",
            ui: { itemSelector: { zone: action.destinationZone, index: 0 } },
            recordHistory: true,
          });
        }
      });
      expect(getPuck().appState.data.content).toEqual(data.content);
    }

    act((): void =>
      getPuck().dispatch({
        type: "setUi",
        ui: { itemSelector: { zone: fixedZone, index: 0 } },
      })
    );
    expect(getPuck().selectedItem?.props).toMatchObject({
      id: child.props.id,
      text: "Hours",
    });
    const text = await screen.findByDisplayValue("Hours");
    fireEvent.change(text, { target: { value: "Holiday hours" } });
    await waitFor((): void =>
      expect(getPuck().getItemById(child.props.id)?.props.text).toBe(
        "Holiday hours"
      )
    );
    expect(getPuck().getItemById("first")?.props.text).toBe("Hours");
    act((): void =>
      getPuck().dispatch({
        type: "reorder",
        sourceIndex: 1,
        destinationIndex: 0,
        destinationZone: "root:default-zone",
      })
    );
    expect(getPuck().appState.data.content[0]?.props.id).toBe(copy.props.id);
  } finally {
    prompt.mockRestore();
    vi.unstubAllGlobals();
  }
});

it("when a generated section's child is selected then styling is behind Advanced Options", async (): Promise<void> => {
  const actionRef: React.MutableRefObject<OnAction | undefined> = {
    current: undefined,
  };
  const EditorOverride = ({
    children,
  }: {
    children: React.ReactNode;
  }): React.ReactElement => (
    <SavedSectionEditor
      streamDocument={{}}
      blocked={false}
      actionRef={actionRef}
    >
      {children}
    </SavedSectionEditor>
  );
  const config: Config = {
    components: {
      Box: {
        fields: { content: { type: "slot" } },
        render: (): React.ReactElement => <></>,
      },
      Text: {
        fields: {
          text: { type: "text", label: "Copy" },
          styles: { type: "text", label: "Style" },
        },
        render: (): React.ReactElement => <></>,
      },
    },
  };
  let getPuck!: ReturnType<typeof useGetPuck>;
  const Controls = (): null => {
    getPuck = useGetPuck();
    return null;
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      addEventListener(): void {},
      removeEventListener(): void {},
    }))
  );
  try {
    render(
      <Puck
        config={config}
        data={{
          root: {},
          content: [
            {
              type: "Box",
              props: {
                id: "section",
                generatedSectionName: "Store details",
                content: [
                  {
                    type: "Text",
                    props: { id: "child", text: "Hours", styles: "Blue" },
                  },
                ],
              },
            },
            {
              type: "Text",
              props: { id: "ordinary", text: "Address", styles: "Red" },
            },
          ],
        }}
        ui={{ itemSelector: { zone: "section:content", index: 0 } }}
        iframe={{ enabled: false }}
        overrides={{ puck: EditorOverride, fields: fieldsOverride }}
      >
        <Controls />
        <Puck.Fields />
      </Puck>
    );
    expect(await screen.findByDisplayValue("Hours")).toBeDefined();
    expect(screen.queryByDisplayValue("Blue")).toBeNull();
    const toggle = screen.getByLabelText("Advanced Options");
    expect(toggle.getAttribute("role")).toBe("switch");
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    const data = getPuck().appState.data;
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(await screen.findByDisplayValue("Blue")).toBeDefined();
    expect(getPuck().appState.data).toBe(data);
    fireEvent.click(toggle);
    expect(screen.queryByDisplayValue("Blue")).toBeNull();
    act((): void =>
      getPuck().dispatch({
        type: "setUi",
        ui: { itemSelector: { zone: "root:default-zone", index: 1 } },
      })
    );
    expect(await screen.findByDisplayValue("Red")).toBeDefined();
    expect(screen.queryByLabelText("Advanced Options")).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("when saved landmarks are dropped, then only the matching empty root positions accept a copy", async (): Promise<void> => {
  const actionRef: React.MutableRefObject<OnAction | undefined> = {
    current: undefined,
  };
  const config: Config = {
    root: {
      metadata: {
        rootAllowedComponentIds: ["ExpandedHeader", "Box", "MainContent"],
      },
    },
    components: {
      ExpandedHeader: {
        fields: { title: { type: "text" } },
        render: (): React.ReactElement => <></>,
      },
      Box: { render: (): React.ReactElement => <></> },
      MainContent: {
        fields: { content: { type: "slot" } },
        render: (): React.ReactElement => <></>,
      },
    },
  };
  const sections: SavedSection[] = [
    {
      id: "header",
      name: "Header",
      component: {
        type: "ExpandedHeader",
        props: { id: "original-header", title: "Navigation" },
      },
    },
    {
      id: "footer",
      name: "Footer",
      component: {
        type: "Box",
        props: { id: "original-footer", as: "footer" },
      },
    },
  ];
  const editorConfig = withSavedSectionDrawers(config, sections);
  let getPuck!: ReturnType<typeof useGetPuck>;
  const drawerTypes: (string | undefined)[] = [];
  const Controls = (): null => {
    getPuck = useGetPuck();
    const editor = React.useContext(SavedSectionEditorContext)!;
    drawerTypes.splice(
      0,
      drawerTypes.length,
      ...sections.map(editor.getSavedSectionType)
    );
    return null;
  };
  const EditorOverride = ({
    children,
  }: {
    children: React.ReactNode;
  }): React.ReactElement => (
    <SavedSectionEditor
      streamDocument={{}}
      blocked={false}
      actionRef={actionRef}
    >
      <Controls />
      {children}
    </SavedSectionEditor>
  );
  const PageGroup = ({ data }: { data: Data }): React.ReactElement => (
    <SavedSectionsContext.Provider
      value={{
        sections,
        layoutId: "location",
        saveSection: vi.fn(),
        updateSection: vi.fn(),
        deleteSection: vi.fn(),
      }}
    >
      <Puck
        config={editorConfig}
        data={data}
        iframe={{ enabled: false }}
        onAction={(action, state, previous): void =>
          actionRef.current?.(action, state, previous)
        }
        overrides={{ puck: EditorOverride }}
      >
        <Puck.Fields />
      </Puck>
    </SavedSectionsContext.Provider>
  );
  const drop = async (
    name: string,
    zone: string,
    index: number
  ): Promise<void> => {
    await act(async (): Promise<void> => {
      const { dispatch } = getPuck();
      dispatch({
        type: "insert",
        componentType: `SavedSection-${name}`,
        destinationZone: zone,
        destinationIndex: index,
        id: `pending-${name}`,
        recordHistory: true,
      });
      dispatch({
        type: "setUi",
        ui: { itemSelector: { zone, index }, isDragging: false },
        recordHistory: true,
      });
    });
  };
  const rootZone = "root:default-zone";
  const toaster = vi.spyOn(toast, "error");
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      addEventListener(): void {},
      removeEventListener(): void {},
    }))
  );
  try {
    const firstGroup = render(
      <PageGroup
        data={{
          root: {},
          content: [
            { type: "MainContent", props: { id: "main", content: [] } },
          ],
        }}
      />
    );
    await waitFor((): void =>
      expect(drawerTypes).toEqual([
        "SavedSection-header",
        "SavedSection-footer",
      ])
    );
    await drop("header", rootZone, 0);
    await waitFor((): void => expect(getPuck().history.index).toBe(1));
    await drop("footer", rootZone, 2);
    await waitFor((): void => expect(getPuck().history.index).toBe(2));
    const originalHistory = getPuck().history.histories;
    const [header, , footer] = getPuck().appState.data.content;
    expect(header.props.savedSectionName).toBe("Header");
    expect(footer.props.savedSectionName).toBe("Footer");
    expect(header.props.id).not.toBe(sections[0].component.props.id);
    expect(footer.props.id).not.toBe(sections[1].component.props.id);
    expect(JSON.stringify(originalHistory)).not.toMatch(
      /SavedSection-|pending-/
    );

    act((): void => getPuck().history.back());
    for (const [name, zone, index] of [
      ["header", rootZone, 0],
      ["footer", rootZone, 0],
      ["footer", "main:content", 0],
    ] as const) {
      await drop(name, zone, index);
      // Wait past Puck's 250 ms history debounce.
      await act(async (): Promise<void> => {
        await new Promise<void>((resolve) => setTimeout(resolve, 300));
      });
      expect(getPuck().history.histories).toBe(originalHistory);
      expect(getPuck().history.index).toBe(1);
      expect(getPuck().appState.data.content).toHaveLength(2);
      expect(getPuck().appState.data.content[1].props.content).toEqual([]);
      if (name === "header") {
        expect(getPuck().selectedItem?.props.id).toBe(header.props.id);
        expect(getPuck().appState.ui.plugin.current).toBe("outline");
      }
    }
    expect(toaster).toHaveBeenCalledWith(
      "Remove the existing header or footer before adding another."
    );
    act((): void => getPuck().history.forward());
    expect(getPuck().appState.data.content[2].props.id).toBe(footer.props.id);

    act((): void =>
      getPuck().dispatch({ type: "remove", zone: rootZone, index: 0 })
    );
    await waitFor((): void => expect(getPuck().history.index).toBe(3));
    act((): void =>
      getPuck().dispatch({ type: "remove", zone: rootZone, index: 1 })
    );
    await waitFor((): void => expect(getPuck().history.index).toBe(4));
    expect(getPuck().appState.data.content).toHaveLength(1);
    await drop("header", rootZone, 0);
    await waitFor((): void => expect(getPuck().history.index).toBe(5));
    await drop("footer", rootZone, 2);
    await waitFor((): void => expect(getPuck().history.index).toBe(6));
    expect(getPuck().appState.data.content[0].props.id).not.toBe(
      header.props.id
    );
    expect(getPuck().appState.data.content[2].props.id).not.toBe(
      footer.props.id
    );
    firstGroup.unmount();

    render(<PageGroup data={{ root: {}, content: [] }} />);
    await waitFor((): void =>
      expect(drawerTypes[0]).toBe("SavedSection-header")
    );
    await drop("header", rootZone, 0);
    await waitFor((): void => expect(getPuck().history.index).toBe(1));
    const title = await screen.findByDisplayValue("Navigation");
    fireEvent.change(title, { target: { value: "New navigation" } });
    await waitFor((): void => {
      const copy = getPuck().appState.data.content[0];
      expect(copy.props.title).toBe("New navigation");
      expect(copy.props.id).not.toBe(header.props.id);
    });
    expect(header.props.title).toBe("Navigation");
    expect(sections[0].component.props.title).toBe("Navigation");
  } finally {
    toaster.mockRestore();
    vi.unstubAllGlobals();
  }
});
