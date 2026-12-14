import { afterEach, describe, expect, it } from "vitest";
import { loadMapboxRuntime } from "./mapboxRuntime.ts";

function createPreviewDocument(): Document {
  const iframe = document.createElement("iframe");
  document.body.append(iframe);
  return iframe.contentDocument!;
}

function insertScript(document: Document): HTMLScriptElement {
  const script = document.createElement("script");
  script.id = "mapbox-script";
  document.head.append(script);
  return script;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("loadMapboxRuntime", () => {
  it("shares a pending load in one document and uses distinct iframe runtimes", async () => {
    const first = createPreviewDocument();
    const second = createPreviewDocument();
    const firstLoad = loadMapboxRuntime(first);
    const secondLoad = loadMapboxRuntime(second);

    expect(loadMapboxRuntime(first)).toBe(firstLoad);
    expect(secondLoad).not.toBe(firstLoad);
    for (const [document, load] of [
      [first, firstLoad],
      [second, secondLoad],
    ] as const) {
      const scripts = document.querySelectorAll("script#mapbox-script");
      expect(scripts).toHaveLength(1);
      expect(scripts[0].getAttribute("src")).toBe(
        "https://api.mapbox.com/mapbox-gl-js/v3.36.1/mapbox-gl.js"
      );
      expect(
        document.getElementById("mapbox-stylesheet")?.getAttribute("href")
      ).toBe("https://api.mapbox.com/mapbox-gl-js/v3.36.1/mapbox-gl.css");
      const runtime = { supported: () => true };
      Object.assign(document.defaultView!, { mapboxgl: runtime });
      scripts[0].dispatchEvent(new Event("load"));
      await expect(load).resolves.toBe(runtime);
    }
  });

  it("uses the loaded runtime and preserves an existing generated script", async () => {
    const document = createPreviewDocument();
    const script = insertScript(document);
    const runtime = { supported: () => true };
    Object.assign(document.defaultView!, { mapboxgl: runtime });

    await expect(loadMapboxRuntime(document)).resolves.toBe(runtime);
    expect(document.querySelectorAll("script#mapbox-script")).toHaveLength(1);
    expect(document.getElementById("mapbox-script")).toBe(script);
  });

  it("rejects a script error even when it occurred before hydration", async () => {
    const document = createPreviewDocument();
    insertScript(document);
    Object.defineProperty(document, "readyState", { value: "complete" });

    await expect(loadMapboxRuntime(document)).rejects.toThrow(
      "Unable to load Mapbox GL."
    );
  });
});
