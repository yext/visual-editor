import type { AppState } from "@puckeditor/core";
import * as lzstring from "lz-string";
import { describe, expect, it } from "vitest";
import { compressLayoutHistory } from "./useLocalStorage.ts";

describe("compressLayoutHistory", () => {
  it("persists layout and UI state without Puck's runtime indexes", () => {
    const data = { root: {}, content: [] };
    const ui = { itemSelector: { zone: "root:default-zone", index: 0 } };
    const state = {
      data,
      ui: ui as AppState["ui"],
      indexes: { nodes: { root: { data } }, zones: {} },
    };

    const compressed = compressLayoutHistory([
      { id: "original", state: { data } },
      { id: "edited", state },
    ]);

    expect(JSON.parse(lzstring.decompress(compressed))).toEqual([
      { id: "original", state: { data } },
      { id: "edited", state: { data, ui } },
    ]);
  });
});
