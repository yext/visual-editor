import { createFontStack } from "@capsizecss/core";
import { fontFamilyToCamelCase } from "@capsizecss/metrics";
import type { FontRegistry } from "./visualEditorFonts.ts";
import { defaultFonts as rawFontRegistry } from "./font_registry.js";
import {
  fontFallbackMetricProperties,
  formatFontFallbackFace,
  type FontFallbackData,
  type FontFallbackFace,
} from "./fontFallbacks.ts";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { format } from "prettier";

// Requires different TS module resolution than we're using
//@ts-ignore
import arial from "@capsizecss/metrics/arial";
//@ts-ignore
import georgia from "@capsizecss/metrics/georgia";
//@ts-ignore
import courierNew from "@capsizecss/metrics/courierNew";
//@ts-ignore
import brushScript from "@capsizecss/metrics/brushScript";

const outputFilepath = resolve(
  "src/utils/fonts/fontFallbackTransformations.json"
);

const systemFallbacks: Record<string, any> = {
  "sans-serif": arial,
  serif: georgia,
  cursive: brushScript,
  monospace: courierNew,
};

const defaultFonts = rawFontRegistry as FontRegistry;

const parseFontFallbackFace = (
  fontFaces: string,
  fontFamily: string,
  weight: number,
  style: "regular" | "italic"
): { source: string; face: FontFallbackFace } => {
  const [, , sourceLine, ...metricLines] = fontFaces.split("\n");
  const source = sourceLine.slice("  src: ".length, -1);
  const metrics = new Map(
    metricLines.slice(0, -1).map((line) => {
      const [property, value] = line.trim().split(": ");
      return [property, Number(value.slice(0, -2))];
    })
  );
  const [ascent, descent, lineGap, sizeAdjust] =
    fontFallbackMetricProperties.map(
      (property) => metrics.get(property) ?? null
    );
  const face: FontFallbackFace = [
    weight,
    style === "italic" ? 1 : 0,
    ascent,
    descent,
    lineGap,
    sizeAdjust,
  ];

  // Capsize returns CSS. Check that its declarations survive the conversion.
  const expected = fontFaces.replace(
    "}",
    `  font-weight: ${weight};\n  font-style: ${style};\n}`
  );
  if (formatFontFallbackFace(fontFamily, source, face) !== expected) {
    throw new Error(
      `Unexpected fallback CSS for ${fontFamily} (${weight} ${style})`
    );
  }
  return { source, face };
};

/**
 * This script generates a JSON mapping of font families to the corresponding
 * font transformations that minimizes layout shift during font loading.
 *
 * Run this after updating font_registry.js or the Capsize metrics dependency.
 */
const generate = async () => {
  const fontData: FontFallbackData = { sources: [], fonts: {} };

  for (const [fontFamily, config] of Object.entries(defaultFonts)) {
    const camelName = fontFamilyToCamelCase(fontFamily);

    const fallbackMetrics = systemFallbacks[config.fallback] || arial;

    let weights = [];
    if ("weights" in config) {
      weights = config.weights;
    } else {
      for (let w = config.minWeight; w <= config.maxWeight; w += 100) {
        weights.push(w);
      }
    }

    let familySource: string | undefined;
    const faces: FontFallbackFace[] = [];

    for (const weight of weights) {
      const styles = config.italics
        ? (["regular", "italic"] as const)
        : (["regular"] as const);

      for (const style of styles) {
        // Build the dynamic path (e.g., @capsizecss/metrics/inter/700italic)
        let variantSuffix =
          style === "regular" ? `/${weight}` : `/${weight}${style}`;
        if (weight === 400 && style === "regular") {
          variantSuffix = "";
        } else if (weight === 400 && style === "italic") {
          variantSuffix = `/italic`;
        }
        const importPath = `@capsizecss/metrics/${camelName}${variantSuffix}`;

        const metricsModule = await import(importPath).catch(() => undefined);
        if (!metricsModule) {
          console.warn(
            `Could not find metrics for ${fontFamily} (${variantSuffix})`
          );
          continue;
        }
        const { fontFaces } = createFontStack(
          [metricsModule.default, fallbackMetrics],
          {}
        );
        const { source, face } = parseFontFallbackFace(
          fontFaces,
          fontFamily,
          weight,
          style
        );
        if (familySource !== undefined && familySource !== source) {
          throw new Error(`Multiple fallback sources for ${fontFamily}`);
        }
        familySource = source;
        faces.push(face);
      }
    }

    if (familySource === undefined) {
      continue;
    }
    let sourceIndex = fontData.sources.indexOf(familySource);
    if (sourceIndex === -1) {
      sourceIndex = fontData.sources.push(familySource) - 1;
    }
    fontData.fonts[fontFamily] = [sourceIndex, faces];
  }

  const json = await format(JSON.stringify(fontData), {
    filepath: outputFilepath,
  });
  writeFileSync(outputFilepath, json, "utf-8");
  console.log(`Successfully wrote to ${outputFilepath}`);
};

generate();
