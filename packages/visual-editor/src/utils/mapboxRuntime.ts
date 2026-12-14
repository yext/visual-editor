import { useEffect, useState } from "react";
import type mapboxgl from "mapbox-gl";
import { mapboxScriptUrl, mapboxStylesheetUrl } from "./mapboxAssets.ts";

type MapboxRuntime = typeof mapboxgl & { supported(): boolean };
type MapboxWindow = Window & { mapboxgl?: MapboxRuntime };

const loads = new WeakMap<Document, Promise<MapboxRuntime>>();

/** Use the versioned CDN assets in the document that will contain the map. */
export function loadMapboxRuntime(document: Document): Promise<MapboxRuntime> {
  const pending = loads.get(document);
  if (pending) {
    return pending;
  }

  const ownerWindow = document.defaultView as MapboxWindow | null;
  if (!ownerWindow) {
    return Promise.reject(new Error("Mapbox requires a browser window."));
  }

  if (!document.getElementById("mapbox-stylesheet")) {
    const stylesheet = document.createElement("link");
    stylesheet.id = "mapbox-stylesheet";
    stylesheet.rel = "stylesheet";
    stylesheet.href = mapboxStylesheetUrl;
    document.head.append(stylesheet);
  }

  if (ownerWindow.mapboxgl) {
    return Promise.resolve(ownerWindow.mapboxgl);
  }

  const existingScript = document.querySelector<HTMLScriptElement>(
    "script#mapbox-script"
  );
  const script = existingScript ?? document.createElement("script");
  const load = new Promise<MapboxRuntime>((resolve, reject) => {
    function finish() {
      script.removeEventListener("load", finish);
      script.removeEventListener("error", finish);
      ownerWindow?.removeEventListener("load", finish);
      const runtime = ownerWindow?.mapboxgl;
      if (runtime) {
        resolve(runtime);
      } else {
        reject(new Error("Unable to load Mapbox GL."));
      }
    }

    script.addEventListener("load", finish);
    script.addEventListener("error", finish);

    if (!existingScript) {
      script.id = "mapbox-script";
      script.src = mapboxScriptUrl;
      document.head.append(script);
    } else if (document.readyState === "complete") {
      // A generated script may already have failed before hydration.
      finish();
    } else {
      ownerWindow.addEventListener("load", finish);
    }
  });
  loads.set(document, load);
  return load;
}

type MapboxResult =
  | { status: "ready"; runtime: MapboxRuntime }
  | { status: "unsupported" | "failed" };

export function useMapboxRuntime(
  document: Document | undefined
): MapboxResult | { status: "loading" } {
  const [loaded, setLoaded] = useState<{
    document: Document;
    result: MapboxResult;
  }>();

  useEffect(() => {
    if (!document) {
      return;
    }
    let active = true;
    void loadMapboxRuntime(document)
      .then((runtime) => {
        if (active) {
          setLoaded({
            document,
            result: runtime.supported()
              ? { status: "ready", runtime }
              : { status: "unsupported" },
          });
        }
      })
      .catch((error) => {
        if (active) {
          console.error("Unable to initialize Mapbox GL.", error);
          setLoaded({ document, result: { status: "failed" } });
        }
      });
    return () => {
      active = false;
    };
  }, [document]);

  return loaded && loaded.document === document
    ? loaded.result
    : { status: "loading" };
}
