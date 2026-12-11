import { Puck, useGetPuck, type Config, type OnAction } from "@puckeditor/core";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import React from "react";
import { expect, it, vi } from "vitest";
import { SearchableBlocks } from "../../editor/blockSearchPlugin.tsx";
import {
  SavedSectionsContext,
  SavedSectionsProvider,
} from "../../local-editor/savedSectionsStorage.tsx";
import { LocalGenerationEnvironmentContext } from "../layoutGeneration/chat/contexts.tsx";
import { testGenerationEnvironment } from "../layoutGeneration/testing/executorFixtures.ts";
import { SavedSectionEditor } from "./SavedSectionEditor.tsx";
import { withSavedSectionDrawers } from "./savedSectionDrawerConfig.ts";

it.each([
  ["Box", "Menu", true],
  ["ExpandedHeader", "Header", true],
  ["ExpandedFooter", "Footer", true],
  ["ExpandedFooter", "Edit-only footer", false],
] as const)(
  "when editing a saved %s named %s then it saves independently of the page",
  async (type, name, allowInsert): Promise<void> => {
    const rootZone = "root:default-zone";
    const storageKey =
      "visual-editor.local-editor.saved-sections.v1:%2Ftest-edit:saved";
    const section = {
      id: "saved",
      name,
      component: {
        type,
        props: {
          id: "catalog",
          title: "Lunch",
          content: [
            { type: "Text", props: { id: "old-text", text: "Original child" } },
          ],
        },
      },
    };
    const host = React.createRef<HTMLDivElement>();
    const actionRef: React.MutableRefObject<OnAction | undefined> = {
      current: undefined,
    };
    let getPage!: ReturnType<typeof useGetPuck>;
    let getDraft!: ReturnType<typeof useGetPuck>;
    const config: Config = {
      components: {
        [type]: {
          permissions: { insert: allowInsert },
          fields: {
            title: { type: "text" },
            content: { type: "slot", allow: ["Text"] },
          },
          render: ({ id, title, content }): React.ReactElement => {
            const getPuck = useGetPuck();
            if (id === "catalog") {
              getDraft = getPuck;
            }
            return (
              <>
                <p>{title}</p>
                {content({})}
              </>
            );
          },
        },
        Text: {
          fields: { text: { type: "text" } },
          defaultProps: { text: "New child" },
          render: ({ text }): React.ReactElement => <span>{text}</span>,
        },
      },
    };
    const Editor = ({
      children,
    }: {
      children: React.ReactNode;
    }): React.ReactElement => {
      getPage = useGetPuck();
      return (
        <SavedSectionEditor
          getSectionEditOptions={() => ({
            config,
            host,
            iframe: { enabled: false },
          })}
          streamDocument={{}}
          actionRef={actionRef}
          blocked={false}
        >
          {children}
        </SavedSectionEditor>
      );
    };
    const Page = (): React.ReactElement => {
      const { sections } = React.useContext(SavedSectionsContext)!;
      const editorConfig = React.useMemo(
        (): Config => withSavedSectionDrawers(config, sections),
        [sections]
      );
      return (
        <>
          <div ref={host} />
          <Puck
            config={editorConfig}
            data={{
              root: {},
              content: [
                {
                  type,
                  props: {
                    id: "placed",
                    title: "Original page copy",
                    content: [],
                  },
                },
              ],
            }}
            ui={{ itemSelector: { zone: rootZone, index: 0 } }}
            iframe={{ enabled: false }}
            overrides={{ puck: Editor, drawer: SearchableBlocks }}
            onAction={(action, state, before): void =>
              actionRef.current?.(action, state, before)
            }
          />
        </>
      );
    };

    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: true,
        addEventListener(): void {},
        removeEventListener(): void {},
      }))
    );
    window.localStorage.setItem(storageKey, JSON.stringify(section));
    try {
      const { container } = render(
        <LocalGenerationEnvironmentContext.Provider
          value={
            type === "Box"
              ? {
                  environment: testGenerationEnvironment("/test-edit", config),
                  layoutId: "local",
                }
              : null
          }
        >
          <SavedSectionsProvider routePath="/test-edit" layoutId="location">
            <Page />
          </SavedSectionsProvider>
        </LocalGenerationEnvironmentContext.Provider>
      );
      // jsdom does not apply Puck's layered stylesheet.
      container.querySelector<HTMLElement>(".Puck")!.style.visibility =
        "visible";
      const pencil = await screen.findByRole("button", {
        name: `Edit ${name}`,
      });
      if (!allowInsert) {
        expect(pencil).toHaveProperty("disabled", false);
        expect(screen.getByTestId(`drawer-item:${type}`).className).toContain(
          "disabled"
        );
      }
      const page = getPage().appState.data;
      const history = getPage().history.histories;
      const search = screen.getByRole("searchbox", {
        name: "Search saved sections",
      });
      fireEvent.change(search, { target: { value: name } });

      fireEvent.click(pencil);
      let dialog = await screen.findByRole("dialog", { name: `Edit ${name}` });
      let [input] = await within(dialog).findAllByDisplayValue("Lunch");
      dialog.querySelector<HTMLElement>(".Puck")!.style.visibility = "visible";
      expect(
        Boolean(
          within(within(dialog).getByRole("navigation")).queryByText(
            "Layout Assistant"
          )
        )
      ).toBe(type === "Box");
      expect(
        getDraft().appState.data.content.map(({ props }) => props.id)
      ).toEqual(["catalog"]);
      expect(
        within(dialog).queryByRole("button", { name: `Delete ${name}` })
      ).toBeNull();
      await waitFor((): void => {
        expect(
          getDraft().getPermissions({ item: getDraft().selectedItem! })
        ).toMatchObject({
          drag: false,
          delete: false,
          duplicate: false,
          edit: true,
        });
      });
      fireEvent.keyDown(dialog, { key: "Delete", code: "Delete" });
      expect(getDraft().appState.data.content[0].props.id).toBe("catalog");
      fireEvent.change(input, { target: { value: "Canceled" } });
      await waitFor((): void =>
        expect(getDraft().appState.data.content[0].props.title).toBe("Canceled")
      );
      fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
      await waitFor((): void => expect(document.activeElement).toBe(pencil));
      expect(JSON.parse(window.localStorage.getItem(storageKey)!)).toEqual(
        section
      );
      expect(getPage().appState.data).toBe(page);
      expect(getPage().history.histories).toBe(history);
      expect(getPage().selectedItem?.props.id).toBe("placed");
      expect(search).toHaveProperty("value", name);

      fireEvent.click(pencil);
      dialog = await screen.findByRole("dialog", { name: `Edit ${name}` });
      [input] = await within(dialog).findAllByDisplayValue("Lunch");
      dialog.querySelector<HTMLElement>(".Puck")!.style.visibility = "visible";
      fireEvent.change(input, { target: { value: "Dinner" } });
      await waitFor((): void => expect(getDraft().history.index).toBe(1));
      fireEvent.keyDown(dialog, { key: "z", code: "KeyZ", ctrlKey: true });
      expect(getDraft().appState.data.content[0].props.title).toBe("Lunch");
      expect(getPage().history.index).toBe(0);
      fireEvent.click(within(dialog).getByRole("button", { name: "Redo" }));

      act((): void =>
        getDraft().dispatch({
          type: "insert",
          componentType: "Text",
          destinationZone: "catalog:content",
          destinationIndex: 0,
          id: "new-text",
        })
      );
      if (type === "Box") {
        const write = vi
          .spyOn(Storage.prototype, "setItem")
          .mockImplementationOnce((): never => {
            throw new DOMException(
              "Storage quota exceeded",
              "QuotaExceededError"
            );
          });
        fireEvent.click(
          within(dialog).getByRole("button", { name: "Save changes" })
        );
        expect((await within(dialog).findByRole("alert")).textContent).toBe(
          "Cannot save this section."
        );
        expect(getDraft().appState.data.content[0].props.title).toBe("Dinner");
        expect(getPage().history.histories).toBe(history);
        write.mockRestore();
      }
      if (name === "Menu") {
        let finishSave!: () => void;
        Object.defineProperty(window.navigator, "locks", {
          configurable: true,
          value: {
            request: (_key: string, write: () => void): Promise<void> =>
              new Promise<void>((resolve) => {
                finishSave = (): void => {
                  write();
                  resolve();
                };
              }),
          },
        });
        act((): void =>
          getDraft().dispatch({
            type: "setUi",
            ui: { itemSelector: { zone: "catalog:content", index: 0 } },
          })
        );
        const [text] = await within(dialog).findAllByDisplayValue("New child");
        fireEvent.click(
          within(dialog).getByRole("button", { name: "Save changes" })
        );
        expect(dialog.getAttribute("aria-busy")).toBe("true");
        const pending = getDraft().appState.data;
        fireEvent.change(text, { target: { value: "Later edit" } });
        fireEvent.keyDown(dialog, { key: "z", ctrlKey: true });
        fireEvent.keyDown(within(dialog).getByRole("navigation"), {
          key: "Delete",
        });
        expect(getDraft().appState.data).toBe(pending);
        await act(async (): Promise<void> => finishSave());
      } else {
        fireEvent.click(
          within(dialog).getByRole("button", { name: "Save changes" })
        );
      }
      await waitFor((): void =>
        expect(screen.queryByRole("dialog")).toBeNull()
      );
      const reopenedPencil = screen.getByRole("button", {
        name: `Edit ${name}`,
      });
      await waitFor((): void =>
        expect(document.activeElement).toBe(reopenedPencil)
      );
      expect(
        screen.getByRole("searchbox", { name: "Search saved sections" })
      ).toHaveProperty("value", name);
      const updated = JSON.parse(window.localStorage.getItem(storageKey)!);
      expect(updated).toMatchObject({
        id: section.id,
        name,
        component: {
          type,
          props: {
            id: "catalog",
            title: "Dinner",
            content: [
              { type: "Text", props: { id: "new-text", text: "New child" } },
              section.component.props.content[0],
            ],
          },
        },
      });
      expect(getPage().appState.data).toEqual(page);
      expect(getPage().history.histories).toBe(history);

      if (!allowInsert) {
        return;
      }

      if (type !== "Box") {
        act((): void =>
          getPage().dispatch({ type: "remove", zone: rootZone, index: 0 })
        );
        await waitFor((): void => expect(getPage().history.index).toBe(1));
      }
      await act(async (): Promise<void> =>
        getPage().dispatch({
          type: "insert",
          componentType: "SavedSection-saved",
          destinationZone: rootZone,
          destinationIndex: 0,
          id: "drawer",
        })
      );
      await waitFor((): void => {
        expect(getPage().appState.data.content[0].props.title).toBe("Dinner");
        expect(getPage().history.index).toBe(type === "Box" ? 1 : 2);
      });
      expect(getPage().appState.data.content[0].props.id).not.toBe("catalog");
      if (type === "Box") {
        expect(getPage().appState.data.content[1].props.title).toBe(
          "Original page copy"
        );
      }
      fireEvent.keyDown(screen.getByRole("button", { name: `Edit ${name}` }), {
        key: "z",
        code: "KeyZ",
        ctrlKey: true,
      });
      expect(
        getPage().appState.data.content.some(
          (item) => item.props.title === "Dinner"
        )
      ).toBe(false);
    } finally {
      if (name === "Menu") {
        Reflect.deleteProperty(window.navigator, "locks");
      }
      vi.unstubAllGlobals();
      window.localStorage.removeItem(storageKey);
    }
  }
);
