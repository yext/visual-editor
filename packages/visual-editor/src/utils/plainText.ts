import {
  RichText,
  TranslatableRichText,
  TranslatableString,
} from "../types/types.ts";

export const isRichText = (value: unknown): value is RichText => {
  return typeof value === "object" && value !== null && "html" in value;
};

const namedHtmlEntities = new Map([
  ["nbsp", " "],
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
  ["copy", "©"],
  ["reg", "®"],
  ["trade", "™"],
  ["ndash", "–"],
  ["mdash", "—"],
  ["hellip", "…"],
  ["lsquo", "‘"],
  ["rsquo", "’"],
  ["ldquo", "“"],
  ["rdquo", "”"],
  ["eacute", "é"],
  ["Eacute", "É"],
]);

const decodeHtmlEntities = (value: string): string =>
  // A single pass prevents replacement text from being decoded a second time.
  value.replace(
    /&(#(?:x[0-9a-f]+|\d+)|[a-z][a-z0-9]*);/gi,
    (entity, reference: string) => {
      if (!reference.startsWith("#")) {
        return (
          namedHtmlEntities.get(reference) ??
          namedHtmlEntities.get(reference.toLowerCase()) ??
          entity
        );
      }

      const codePoint = /^#x/i.test(reference)
        ? Number.parseInt(reference.slice(2), 16)
        : Number.parseInt(reference.slice(1), 10);
      if (
        codePoint === 0 ||
        codePoint > 0x10ffff ||
        (codePoint >= 0xd800 && codePoint <= 0xdfff)
      ) {
        return "\uFFFD";
      }
      return String.fromCodePoint(codePoint);
    }
  );

export const richTextHtmlToPlainText = (html?: string): string => {
  if (!html) {
    return "";
  }

  const withLineBreaks = html
    .replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\/\s*(?:p|div|li|h[1-6])\s*>/gi, "\n");
  const withoutTags = withLineBreaks.replace(/<[^>]+>/g, "");
  const decoded = decodeHtmlEntities(withoutTags);

  return decoded
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

export const richTextToPlainText = (
  value: string | RichText | undefined
): string => {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  return richTextHtmlToPlainText(value.html);
};

export const translatableToPlainText = (
  value: TranslatableString | TranslatableRichText | undefined
): TranslatableString | undefined => {
  if (value === undefined || value === null) {
    return value as undefined;
  }

  if (typeof value === "string" || isRichText(value)) {
    return richTextToPlainText(value);
  }

  const localizedValues = Object.entries(value).reduce(
    (acc, [key, localizedValue]) => {
      if (key === "hasLocalizedValue") {
        acc.hasLocalizedValue = "true";
        return acc;
      }

      if (
        typeof localizedValue === "string" ||
        isRichText(localizedValue) ||
        localizedValue === undefined ||
        localizedValue === null
      ) {
        acc[key] = richTextToPlainText(localizedValue ?? "");
      }

      return acc;
    },
    {} as Record<string, string>
  );

  if ("hasLocalizedValue" in value) {
    localizedValues.hasLocalizedValue = "true";
  }

  return localizedValues as TranslatableString;
};

export const getLocalizedPlainText = (
  value:
    TranslatableString | TranslatableRichText | string | RichText | undefined,
  locale: string
): string => {
  if (!value) {
    return "";
  }

  if (typeof value === "string" || isRichText(value)) {
    return richTextToPlainText(value);
  }

  const localeValue = value[locale];
  const resolvedValue = localeValue ?? value.defaultValue;
  return richTextToPlainText(resolvedValue);
};
