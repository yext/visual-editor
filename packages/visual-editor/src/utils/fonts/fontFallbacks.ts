export const fontFallbackMetricProperties = [
  "ascent-override",
  "descent-override",
  "line-gap-override",
  "size-adjust",
] as const;

export type FontFallbackFace = [
  weight: number,
  italic: 0 | 1,
  ascentOverride: number | null,
  descentOverride: number | null,
  lineGapOverride: number | null,
  sizeAdjust: number | null,
];

export type FontFallbackData = {
  sources: string[];
  fonts: Record<string, [sourceIndex: number, faces: FontFallbackFace[]]>;
};

export const formatFontFallbackFace = (
  fontFamily: string,
  source: string,
  [weight, italic, ...metrics]: FontFallbackFace
): string => {
  const lines = [
    "@font-face {",
    `  font-family: "${fontFamily} Fallback";`,
    `  src: ${source};`,
  ];
  for (const [index, property] of fontFallbackMetricProperties.entries()) {
    const value = metrics[index];
    if (value !== null) {
      lines.push(`  ${property}: ${value}%;`);
    }
  }
  lines.push(
    `  font-weight: ${weight};`,
    `  font-style: ${italic ? "italic" : "regular"};`,
    "}"
  );
  return lines.join("\n");
};

export const getFontFallbackCss = (
  { sources, fonts }: FontFallbackData,
  fontFamily: string
): string | undefined => {
  if (!Object.hasOwn(fonts, fontFamily)) {
    return undefined;
  }
  const [sourceIndex, faces] = fonts[fontFamily];
  return faces
    .map((face) =>
      formatFontFallbackFace(fontFamily, sources[sourceIndex], face)
    )
    .join("\n");
};
