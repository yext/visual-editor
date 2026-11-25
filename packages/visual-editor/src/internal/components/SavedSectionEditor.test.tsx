import { Puck, useGetPuck, type Config, type OnAction } from "@puckeditor/core";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import React from "react";
import { expect, it, vi } from "vitest";
import {
  SavedSectionsContext,
  type SavedSection,
} from "../../local-editor/savedSectionsStorage.tsx";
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
        fields: { title: { type: "text" } },
        render: ({ title }): React.ReactElement => <p>{title}</p>,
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
          saveSection: (name, component): void =>
            setSections([{ id: "saved", name, component }]),
          deleteSection: vi.fn(),
        }}
      >
        <Puck
          config={editorConfig}
          data={{
            root: {},
            content: [
              { type: "Panel", props: { id: "original", title: "Menu" } },
              { type: "Panel", props: { id: "end", title: "End" } },
            ],
          }}
          ui={{ itemSelector: { zone: "root:default-zone", index: 0 } }}
          iframe={{ enabled: false }}
          onAction={(action, state, previous): void =>
            actionRef.current?.(action, state, previous)
          }
          overrides={{ puck: EditorOverride }}
        />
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
        props: { title: "Menu" },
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
  } finally {
    prompt.mockRestore();
    vi.unstubAllGlobals();
  }
});
