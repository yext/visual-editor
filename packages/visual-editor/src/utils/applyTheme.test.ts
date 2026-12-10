import { afterEach, describe, it, expect, vi } from "vitest";
import {
  applyTheme,
  PUCK_PREVIEW_IFRAME_ID,
  THEME_STYLE_TAG_ID,
  updateThemeInEditor,
} from "./applyTheme.ts";
import { ThemeConfig } from "./themeResolver.ts";
import { StreamDocument } from "./types/StreamDocument.ts";

describe("buildCssOverridesStyle", () => {
  it("should generate correct CSS with one override in c_theme", () => {
    const streamDocument: StreamDocument = {
      siteId: 123,
      __: {
        theme: JSON.stringify({ "--colors-palette-text": "red" }),
      },
    };
    const result = applyTheme(streamDocument, "./", themeConfig);

    // Should include Google Font links and the CSS style tag
    expect(result).toContain("fonts.googleapis.com");
    expect(result).toContain(
      '<style id="visual-editor-theme" type="text/css">.components{'
    );
    expect(result).toContain("--colors-palette-text:red !important;");
    expect(result).toContain(
      "--colors-palette-primary-DEFAULT:hsl(0 68% 51%) !important;"
    );
    expect(result).toContain(
      "--colors-palette-primary-foreground:hsl(0 0% 100%) !important;"
    );
    expect(result).toContain("--borderRadius-border-lg:8px !important;");
    expect(result).toContain("--borderRadius-border-sm:4px !important");
  });

  it("should generate correct CSS with multiple overrides in c_theme", () => {
    const streamDocument: StreamDocument = {
      siteId: 123,
      __: {
        theme: JSON.stringify({
          "--colors-palette-primary-DEFAULT": "hsl(0 68% 51%)",
          "--colors-palette-primary-foreground": "hsl(0 0% 100%)",
          "--fontFamily-h1-fontFamily": "'Roboto', sans-serif",
          "--fontFamily-h2-fontFamily": "'Yext Custom', serif",
          __customFontAssets: {
            stylesheetPaths: ["y-fonts/yextcustom.css"],
            preloads: [],
          },
          "--borderRadius-border-lg": "20px",
        }),
      },
    };

    const result = applyTheme(streamDocument, "./", themeConfig);

    // Should include Google Font links and the CSS style tag
    expect(result).toContain("fonts.googleapis.com");
    expect(result).toContain(
      '<link href="https://fonts.googleapis.com/css2?family=Roboto:ital,wght@0,100..900;1,100..900&display=swap" rel="stylesheet">'
    );
    expect(result).toContain(
      '<link href="./y-fonts/yextcustom.css" rel="stylesheet">'
    );
    expect(result).toContain(
      '<style id="visual-editor-theme" type="text/css">.components{'
    );
    expect(result).toContain("--colors-palette-text:black !important;");
    expect(result).toContain(
      "--colors-palette-primary-DEFAULT:hsl(0 68% 51%) !important;"
    );
    expect(result).toContain(
      "--colors-palette-primary-foreground:hsl(0 0% 100%) !important;"
    );
    expect(result).toContain("--borderRadius-border-lg:20px !important;");
    expect(result).toContain("--borderRadius-border-sm:4px !important");
  });

  it("should return default values for an empty c_theme field", () => {
    const result = applyTheme({} as StreamDocument, "./", themeConfig);

    expect(result).toContain("fonts.googleapis.com");
    expect(result).toContain(
      '<style id="visual-editor-theme" type="text/css">.components{' +
        "--colors-palette-text:black !important;" +
        "--colors-palette-primary-DEFAULT:hsl(0 68% 51%) !important;" +
        "--colors-palette-primary-foreground:hsl(0 0% 100%) !important;" +
        "--borderRadius-border-lg:8px !important;" +
        "--borderRadius-border-sm:4px !important" +
        "}</style>"
    );
  });

  it("should return font style tag only for fonts in theme", () => {
    const streamDocument: StreamDocument = {
      siteId: 123,
      __: {
        theme: JSON.stringify({
          "--fontFamily-button-fontFamily":
            "'Adamina', 'Adamina Fallback', serif",
          "--fontFamily-h2-fontFamily":
            "'Yext Custom', 'Yext Custom Fallback', serif",
          __customFontAssets: {
            stylesheetPaths: ["y-fonts/yextcustom.css"],
            preloads: ["/y-fonts/yextcustom-bold.woff2"],
          },
        }),
      },
    };

    const result = applyTheme(streamDocument, "./", themeConfig);

    expect(result).toBe(
      '<link rel="preload" href="/y-fonts/yextcustom-bold.woff2" as="font" type="font/woff2" crossorigin="anonymous">\n' +
        '<link href="./y-fonts/yextcustom.css" rel="stylesheet">\n' +
        '<link rel="preconnect" href="https://fonts.googleapis.com">\n' +
        '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous">\n' +
        '<link href="https://fonts.googleapis.com/css2?family=Adamina:wght@400&display=swap" rel="stylesheet">' +
        '<style type="text/css">@font-face {\n  font-family: "Adamina Fallback";\n  src: local(\'Georgia\');\n  ' +
        "ascent-override: 100.1884%;\n  descent-override: 27.1032%;\n  size-adjust: 106.9985%;\n  font-weight: 400;\n  font-style: regular;\n}</style>" +
        '<style id="visual-editor-theme" type="text/css">.components{' +
        "--colors-palette-text:black !important;" +
        "--colors-palette-primary-DEFAULT:hsl(0 68% 51%) !important;" +
        "--colors-palette-primary-foreground:hsl(0 0% 100%) !important;" +
        "--borderRadius-border-lg:8px !important;" +
        "--borderRadius-border-sm:4px !important;" +
        "--fontFamily-button-fontFamily:'Adamina', 'Adamina Fallback', serif !important;" +
        "--fontFamily-h2-fontFamily:'Yext Custom', 'Yext Custom Fallback', serif !important" +
        "}</style>"
    );
  });

  it("keeps regular and italic fallback rules with zero line gap overrides", () => {
    const streamDocument: StreamDocument = {
      __: {
        theme: JSON.stringify({
          "--fontFamily-button-fontFamily":
            "'ABeeZee', 'ABeeZee Fallback', sans-serif",
        }),
      },
    };

    const result = applyTheme(streamDocument, "./", themeConfig);

    expect(result).toContain(
      `<style type="text/css">@font-face {
  font-family: "ABeeZee Fallback";
  src: local('Arial'), local('ArialMT');
  ascent-override: 85.2675%;
  descent-override: 24.2827%;
  line-gap-override: 0%;
  size-adjust: 107.8957%;
  font-weight: 400;
  font-style: regular;
}
@font-face {
  font-family: "ABeeZee Fallback";
  src: local('Arial'), local('ArialMT');
  ascent-override: 86.5267%;
  descent-override: 24.6413%;
  line-gap-override: 0%;
  size-adjust: 106.3255%;
  font-weight: 400;
  font-style: italic;
}</style>`
    );
  });

  it("should only load custom font stylesheets from __customFontAssets", () => {
    const streamDocument: StreamDocument = {
      siteId: 123,
      __: {
        theme: JSON.stringify({
          "--fontFamily-h1-fontFamily":
            "'EBB_Melvyn_Regular', 'EBB_Melvyn_Regular Fallback', sans-serif",
          __customFontAssets: {
            stylesheetPaths: ["y-fonts/ebbmelvynregular.css"],
            preloads: ["/y-fonts/not-the-right-font-regular.woff2"],
          },
        }),
      },
    };

    const result = applyTheme(streamDocument, "./", themeConfig);

    expect(result).toContain(
      '<link href="./y-fonts/ebbmelvynregular.css" rel="stylesheet">'
    );
    expect(result).not.toContain("./y-fonts/not-the-right-font.css");
    expect(result).not.toContain("./y-fonts/ebbmelvynregular-regular.css");
  });

  it("should not infer custom font stylesheet urls when stylesheetPaths are empty", () => {
    const streamDocument: StreamDocument = {
      siteId: 123,
      __: {
        theme: JSON.stringify({
          "--fontFamily-h1-fontFamily":
            "'EBB_Melvyn_Regular', 'EBB_Melvyn_Regular Fallback', sans-serif",
          __customFontAssets: {
            stylesheetPaths: [],
            preloads: ["/y-fonts/ebbmelvynregular-regular.woff2"],
          },
        }),
      },
    };

    const result = applyTheme(streamDocument, "./", themeConfig);

    expect(result).not.toContain(
      '<link href="./y-fonts/ebbmelvynregular.css" rel="stylesheet">'
    );
    expect(result).toContain(
      '<link rel="preload" href="/y-fonts/ebbmelvynregular-regular.woff2" as="font" type="font/woff2" crossorigin="anonymous">'
    );
  });

  it("should not include non-css keys in the theme style tag", () => {
    const streamDocument: StreamDocument = {
      siteId: 123,
      __: {
        theme: JSON.stringify({
          "--fontFamily-h1-fontFamily": "'Roboto', sans-serif",
          __customFontAssets: {
            stylesheetPaths: ["y-fonts/roboto.css"],
            preloads: ["./y-fonts/roboto-regular.woff2"],
          },
        }),
      },
    };

    const result = applyTheme(streamDocument, "./", themeConfig);

    expect(result).toContain(
      '<link rel="preload" href="./y-fonts/roboto-regular.woff2" as="font" type="font/woff2" crossorigin="anonymous">'
    );
    expect(result).not.toContain("__customFontAssets");
  });

  it("should return the base string unmodified when themeConfig is empty", () => {
    const base = "<style>div{color:blue}</style>";
    const result = applyTheme({} as StreamDocument, "./", {}, base);

    expect(result).toBe(base);
  });

  it("should ignore saved values that are no longer in the themeConfig", () => {
    const streamDocument: StreamDocument = {
      __: {
        theme: JSON.stringify({ "--absdag": "red" }),
      },
    };
    const result = applyTheme(streamDocument, "./", themeConfig);

    // Should include Google Font links and the CSS style tag
    expect(result).toContain("fonts.googleapis.com");
    expect(result).toContain(
      '<style id="visual-editor-theme" type="text/css">.components{'
    );
    expect(result).toContain("--colors-palette-text:black !important;");
    expect(result).toContain(
      "--colors-palette-primary-DEFAULT:hsl(0 68% 51%) !important;"
    );
    expect(result).toContain(
      "--colors-palette-primary-foreground:hsl(0 0% 100%) !important;"
    );
    expect(result).toContain("--borderRadius-border-lg:8px !important;");
    expect(result).toContain("--borderRadius-border-sm:4px !important");
  });

  it("should generate contrasting palette colors", () => {
    const streamDocument: StreamDocument = {
      __: {
        theme: JSON.stringify({
          "--colors-palette-primary": "#7ED321",
          "--colors-palette-secondary": "#305af3",
        }),
      },
    };
    const result = applyTheme(streamDocument, "./", {
      palette: {
        label: "Colors",
        styles: {
          primary: {
            label: "Primary",
            plugin: "colors",
            type: "color",
            default: "#000000",
          },
          secondary: {
            label: "Secondary",
            plugin: "colors",
            type: "color",
            default: "#000000",
          },
        },
      },
    });

    // Should include Google Font links and the CSS style tag
    expect(result).toContain("fonts.googleapis.com");
    expect(result).toContain(
      '<style id="visual-editor-theme" type="text/css">.components{'
    );
    expect(result).toContain("--colors-palette-primary:#7ED321 !important");
    expect(result).toContain(
      "--colors-palette-primary-contrast:#000000 !important"
    );
    expect(result).toContain(
      "--colors-palette-secondary-contrast:#FFFFFF !important"
    );
  });
});

describe("updateThemeInEditor", () => {
  afterEach(() => {
    document.getElementById(PUCK_PREVIEW_IFRAME_ID)?.remove();
    document.getElementById(THEME_STYLE_TAG_ID)?.remove();
    document
      .querySelectorAll(
        'link[href*="fonts.googleapis.com"]:not([data-visual-editor-font="true"]), link[href*="y-fonts"]:not([data-visual-editor-font="true"])'
      )
      .forEach((link) => link.remove());
  });

  it("updates the existing iframe theme style tag without duplicating it", async () => {
    const iframe = document.createElement("iframe");
    iframe.id = PUCK_PREVIEW_IFRAME_ID;
    document.body.appendChild(iframe);

    const iframeStyleTag = iframe.contentDocument!.createElement("style");
    iframeStyleTag.id = THEME_STYLE_TAG_ID;
    iframe.contentDocument!.head.appendChild(iframeStyleTag);

    await updateThemeInEditor({}, themeConfig, false);

    expect(
      iframe.contentDocument!.querySelectorAll(`#${THEME_STYLE_TAG_ID}`)
    ).toHaveLength(1);
    expect(iframeStyleTag.textContent).toContain("--colors-palette-text");
  });

  it("waits for the real iframe theme style tag", async () => {
    const iframe = document.createElement("iframe");
    iframe.id = PUCK_PREVIEW_IFRAME_ID;
    document.body.appendChild(iframe);

    await updateThemeInEditor({}, themeConfig, false);

    expect(
      iframe.contentDocument!.getElementById(THEME_STYLE_TAG_ID)
    ).toBeNull();

    const iframeStyleTag = iframe.contentDocument!.createElement("style");
    iframeStyleTag.id = THEME_STYLE_TAG_ID;
    iframe.contentDocument!.head.appendChild(iframeStyleTag);
    const mutationTarget = document.createElement("div");
    document.body.appendChild(mutationTarget);

    await vi.waitFor(() => {
      expect(iframeStyleTag.textContent).toContain("--colors-palette-text");
    });
    mutationTarget.remove();
  });
});

const themeConfig: ThemeConfig = {
  palette: {
    label: "Colors",
    styles: {
      text: {
        label: "Text",
        plugin: "colors",
        type: "color",
        default: "black",
      },
      primary: {
        label: "Primary",
        plugin: "colors",
        styles: {
          DEFAULT: {
            label: "Default",
            type: "color",
            default: "hsl(0 68% 51%)",
          },
          foreground: {
            label: "Default",
            type: "color",
            default: "hsl(0 0% 100%)",
          },
        },
      },
    },
  },
  border: {
    label: "Border Radius",
    styles: {
      lg: {
        label: "Large Border Radius",
        plugin: "borderRadius",
        type: "number",
        default: 8,
      },
      sm: {
        label: "Small Border Radius",
        plugin: "borderRadius",
        type: "number",
        default: 4,
      },
    },
  },
};
