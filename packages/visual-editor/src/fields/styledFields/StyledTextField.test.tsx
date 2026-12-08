import React, { Profiler } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FontStyleSelector } from "../../internal/puck/components/FontStyleSelector.tsx";
import { FontWeightSelector } from "../../internal/puck/components/FontWeightSelector.tsx";
import {
  PUCK_PREVIEW_IFRAME_ID,
  THEME_STYLE_TAG_ID,
} from "../../utils/applyTheme.ts";
import { TemplateMetadataContext } from "../../internal/hooks/useMessageReceivers.ts";
import { type TemplateMetadata } from "../../internal/types/templateMetadata.ts";
import { YextAutoField } from "../YextAutoField.tsx";
import {
  type StyledTextField,
  type StyledTextValue,
} from "./StyledTextField.tsx";

const customFonts = {
  "Weights Only": {
    italics: true,
    weights: [400, 700],
    fallback: "sans-serif",
  },
  "No Italic": {
    italics: false,
    weights: [400],
    fallback: "serif",
  },
} satisfies TemplateMetadata["customFonts"];

const field: StyledTextField = {
  type: "styledText",
  label: "Styled Text",
};

const templateMetadata = {
  siteId: 1,
  templateId: "test",
  assignment: "ALL",
  isDevMode: false,
  devOverride: false,
  isxYextDebug: false,
  isThemeMode: false,
  entityCount: 0,
  totalEntityCount: 0,
  entityTypeDisplayName: "Entity",
  locales: ["en"],
  layoutTaskApprovals: false,
  headDeployStatus: "ACTIVE",
  customFonts,
} satisfies TemplateMetadata;

const styledTextValue = (
  overrides: Partial<StyledTextValue> = {}
): StyledTextValue => ({
  fontFamily: "default",
  fontSize: "default",
  fontWeight: "default",
  fontStyle: "default",
  textTransform: "default",
  ...overrides,
});

const renderField = (value: StyledTextValue = styledTextValue()) => {
  const onChange = vi.fn();

  render(
    <TemplateMetadataContext.Provider value={templateMetadata}>
      <YextAutoField
        field={field}
        id="styled-text"
        onChange={onChange}
        value={value}
      />
    </TemplateMetadataContext.Provider>
  );

  return { onChange };
};

describe("StyledTextField", () => {
  it("renders through YextAutoField as a registered field type", () => {
    renderField(
      styledTextValue({
        fontFamily: "'Weights Only', 'Weights Only Fallback', sans-serif",
        fontSize: "24px",
        fontWeight: "700",
        fontStyle: "italic",
        textTransform: "uppercase",
      })
    );

    expect(screen.getByText("Styled Text")).toBeDefined();
    expect(screen.getByText("Weights Only")).toBeDefined();
    expect(screen.getByText("2XL (24px)")).toBeDefined();
    expect(screen.getByDisplayValue("Bold (700)")).toBeDefined();
    expect(screen.getByDisplayValue("Italic")).toBeDefined();
    expect(screen.getByText("Uppercase")).toBeDefined();
  });

  it("updates each control while preserving existing values", () => {
    const initialValue: StyledTextValue = styledTextValue({
      fontFamily: "'Weights Only', 'Weights Only Fallback', sans-serif",
      fontSize: "24px",
      fontWeight: "700",
      fontStyle: "italic",
      textTransform: "uppercase",
    });
    const { onChange } = renderField(initialValue);

    fireEvent.click(screen.getByText("Weights Only"));
    fireEvent.click(screen.getByText("No Italic"));
    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      fontFamily: "'No Italic', 'No Italic Fallback', serif",
      fontWeight: "default",
      fontStyle: "default",
    });

    fireEvent.click(screen.getByText("2XL (24px)"));
    fireEvent.click(screen.getByText("3XL (32px)"));
    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      fontSize: "32px",
    });

    fireEvent.change(screen.getByDisplayValue("Bold (700)"), {
      target: { value: "400" },
    });
    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      fontWeight: "400",
    });

    fireEvent.change(screen.getByDisplayValue("Italic"), {
      target: { value: "normal" },
    });
    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      fontStyle: "normal",
    });

    fireEvent.click(screen.getByText("Uppercase"));
    fireEvent.click(screen.getByText("Lowercase"));
    expect(onChange).toHaveBeenCalledWith({
      ...initialValue,
      textTransform: "lowercase",
    });
  });

  it("filters font weights based on the selected font", () => {
    renderField(
      styledTextValue({
        fontFamily: "'No Italic', 'No Italic Fallback', serif",
        fontWeight: "400",
      })
    );

    const fontWeightSelect = screen.getByDisplayValue("Normal (400)");
    const weightOptionLabels = within(fontWeightSelect)
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(weightOptionLabels).toEqual(["Default", "Normal (400)"]);
  });

  it("filters font styles based on the selected font", () => {
    renderField(
      styledTextValue({
        fontFamily: "'No Italic', 'No Italic Fallback', serif",
        fontStyle: "normal",
      })
    );

    const fontStyleSelect = screen.getByDisplayValue("Normal");
    const styleOptionLabels = within(fontStyleSelect)
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(styleOptionLabels).toEqual(["Default", "Normal"]);
  });

  it("resets a nested unavailable weight directly to Default without writing on render", () => {
    const onChange = vi.fn();
    const savedStyles = styledTextValue({
      fontFamily: "inherit",
      fontWeight: "inherit",
      fontStyle: "normal",
    });

    render(
      <TemplateMetadataContext.Provider value={templateMetadata}>
        <YextAutoField
          field={{
            type: "object",
            objectFields: {
              description: {
                type: "object",
                objectFields: { styles: field },
              },
            },
          }}
          id="experience-card-styles"
          onChange={onChange}
          value={{ description: { styles: savedStyles } }}
        />
      </TemplateMetadataContext.Provider>
    );

    const fontWeightSelect = screen.getByDisplayValue("inherit");
    expect(
      within(fontWeightSelect).getByRole("option", { name: "inherit" })
    ).toHaveProperty("disabled", true);
    expect(
      within(fontWeightSelect).getByRole("option", { name: "Default" })
    ).toHaveProperty("selected", false);
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(fontWeightSelect, { target: { value: "default" } });
    expect(onChange).toHaveBeenCalledExactlyOnceWith({
      description: { styles: { ...savedStyles, fontWeight: "default" } },
    });
  });
});

describe.each([
  { Selector: FontWeightSelector, name: "FontWeightSelector" },
  { Selector: FontStyleSelector, name: "FontStyleSelector" },
])("$name", ({ Selector }) => {
  let iframe: HTMLIFrameElement;
  let style: HTMLStyleElement;

  beforeEach(() => {
    iframe = document.createElement("iframe");
    iframe.id = PUCK_PREVIEW_IFRAME_ID;
    document.body.appendChild(iframe);

    style = iframe.contentDocument!.createElement("style");
    style.id = THEME_STYLE_TAG_ID;
    style.textContent = ":root { --font-option: default; }";
    iframe.contentDocument!.head.appendChild(style);
  });

  afterEach(() => {
    iframe.remove();
  });

  it("uses array options directly, including freshly allocated equivalents", () => {
    const onRender = vi.fn();
    const onChange = vi.fn();
    const renderSelector = (label: string) => (
      <Profiler id="selector" onRender={onRender}>
        <Selector
          label="Font"
          options={[{ value: "default", label }]}
          value="default"
          onChange={onChange}
        />
      </Profiler>
    );
    const { container, rerender } = render(renderSelector("Default"));

    onRender.mockClear();
    rerender(renderSelector("Default"));
    expect(onRender).toHaveBeenCalledTimes(1);

    onRender.mockClear();
    rerender(renderSelector("Inherited"));
    expect(onRender).toHaveBeenCalledTimes(1);
    expect(
      within(container).getByRole("option", { name: "Inherited" })
    ).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("skips equivalent options and updates when the preview theme CSS changes", async () => {
    const onRender = vi.fn();
    const onChange = vi.fn();
    const getOptions = vi.fn(() => {
      const rule = style.sheet!.cssRules[0] as CSSStyleRule;
      const value = rule.style.getPropertyValue("--font-option").trim();
      return [{ value, label: value }];
    });
    const { container } = render(
      <Profiler id="selector" onRender={onRender}>
        <Selector
          label="Font"
          options={getOptions}
          value="default"
          onChange={onChange}
        />
      </Profiler>
    );

    getOptions.mockClear();
    onRender.mockClear();
    await act(async () => {
      style.textContent = ":root { --font-option: default; color: red; }";
    });
    expect(getOptions).toHaveBeenCalled();
    expect(onRender).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();

    await act(async () => {
      style.textContent = ":root { --font-option: custom; }";
    });
    expect(
      within(container).getByRole("option", { name: "custom" })
    ).toBeTruthy();
    expect(onChange).toHaveBeenCalledExactlyOnceWith("custom");
  });
});
