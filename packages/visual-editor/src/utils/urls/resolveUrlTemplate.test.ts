import { describe, expect, it, vi } from "vitest";
import {
  resolveUrlTemplate,
  resolveUrlTemplateOfChild,
} from "./resolveUrlTemplate.ts";
import { StreamDocument } from "../types/StreamDocument.ts";

const mockStreamDocument: StreamDocument = {
  id: "123",
  locale: "en",
  address: {
    line1: "61 9th Ave",
    city: "New York",
    region: "NY",
  },
  __: {
    isPrimaryLocale: true,
  },
  _pageset: JSON.stringify({
    config: {
      urlTemplate: {
        primary: "[[address.region]]/[[address.city]]/[[address.line1]]",
        alternate:
          "[[locale]]/[[address.region]]/[[address.city]]/[[address.line1]]",
      },
    },
  }),
};

const mockDMCityDocument: StreamDocument = {
  name: "Arlington",
  id: "arlington-va",
  locale: "en",
  __: {
    pathInfo: {
      template: "directory/[[id]]",
      primaryLocale: "en",
      sourceEntityPageSetTemplate:
        "[[address.region]]/[[address.city]]/[[address.line1]]",
    },
  },
  _pageset: JSON.stringify({
    type: "DIRECTORY",
  }),
};

const mockLocatorDocument: StreamDocument = {
  name: "Locator",
  id: "locator",
  locale: "en",
  __: {
    codeTemplate: "locator",
    entityPageSetUrlTemplates: JSON.stringify({
      primary: "location/[[address.city]]/[[id]]",
      includeLocalePrefixForPrimaryLocale: false,
      primaryLocale: "en",
    }),
  },
  _pageset: JSON.stringify({
    type: "LOCATOR",
  }),
};

const mockChildProfile = {
  id: "child-profile-1",
  locale: "en",
  address: {
    line1: "2000 University Dr",
    city: "Fairfax",
    region: "VA",
  },
};

const matrixCases = [
  {
    breadcrumbPrefix: "stores",
    locale: "en",
    includeLocalePrefixForPrimaryLocale: true,
    expected: "en/stores/123",
  },
  {
    breadcrumbPrefix: "stores",
    locale: "en",
    includeLocalePrefixForPrimaryLocale: false,
    expected: "stores/123",
  },
  {
    breadcrumbPrefix: "stores",
    locale: "es",
    includeLocalePrefixForPrimaryLocale: true,
    expected: "es/stores/123",
  },
  {
    breadcrumbPrefix: "stores",
    locale: "es",
    includeLocalePrefixForPrimaryLocale: false,
    expected: "es/stores/123",
  },
  {
    breadcrumbPrefix: "",
    locale: "en",
    includeLocalePrefixForPrimaryLocale: true,
    expected: "en/123",
  },
  {
    breadcrumbPrefix: "",
    locale: "en",
    includeLocalePrefixForPrimaryLocale: false,
    expected: "123",
  },
  {
    breadcrumbPrefix: "",
    locale: "zh-Hans",
    includeLocalePrefixForPrimaryLocale: true,
    expected: "zh-hans/123",
  },
  {
    breadcrumbPrefix: "",
    locale: "es-MX",
    includeLocalePrefixForPrimaryLocale: false,
    expected: "es-mx/123",
  },
] as const;

describe("resolveUrlTemplate", () => {
  it.each(matrixCases)(
    "prefers pathInfo template matrix case: breadcrumbPrefix=$breadcrumbPrefix locale=$locale includeLocalePrefixForPrimaryLocale=$includeLocalePrefixForPrimaryLocale",
    ({
      breadcrumbPrefix,
      locale,
      includeLocalePrefixForPrimaryLocale,
      expected,
    }) => {
      const template = breadcrumbPrefix
        ? `${breadcrumbPrefix}/[[id]]`
        : "[[id]]";

      const documentWithPathInfo: StreamDocument = {
        ...mockStreamDocument,
        locale,
        __: {
          ...mockStreamDocument.__,
          pathInfo: {
            template,
            primaryLocale: "en",
            includeLocalePrefixForPrimaryLocale,
          },
        },
      };

      expect(resolveUrlTemplate(documentWithPathInfo, "")).toBe(expected);
    }
  );

  it("falls back to page set template when pathInfo is missing", () => {
    expect(resolveUrlTemplate(mockStreamDocument, "")).toBe(
      "ny/new-york/61-9th-ave"
    );
  });

  it("uses alternate page set template for non-primary locale", () => {
    const alternateLocaleDoc: StreamDocument = {
      ...mockStreamDocument,
      locale: "es",
      __: {
        ...mockStreamDocument.__,
        isPrimaryLocale: false,
      },
    };

    expect(resolveUrlTemplate(alternateLocaleDoc, "")).toBe(
      "es/ny/new-york/61-9th-ave"
    );
  });

  it("normalizes locale before resolving page set templates", () => {
    const alternateLocaleDoc: StreamDocument = {
      ...mockStreamDocument,
      locale: "Zh_HANS-hk",
      __: {
        ...mockStreamDocument.__,
        isPrimaryLocale: false,
      },
    };

    expect(resolveUrlTemplate(alternateLocaleDoc, "")).toBe(
      "zh-hans-hk/ny/new-york/61-9th-ave"
    );
  });

  it("falls back to location path when no templates are available", () => {
    const documentWithoutTemplates: StreamDocument = {
      id: "location1",
      locale: "en",
    };

    expect(resolveUrlTemplate(documentWithoutTemplates, "")).toBe("location1");
  });

  it("throws error when no resolver succeeds", () => {
    expect(() => resolveUrlTemplate({} as StreamDocument, "")).toThrowError();
  });
});

describe("resolveUrlTemplateOfChild", () => {
  it("skips layout parsing without mutating parent or child metadata", () => {
    const parentLayout = JSON.stringify({
      content: [{ type: "Directory", props: { locale: "en_US" } }],
    });
    const childLayout = JSON.stringify({
      content: [{ type: "DirectoryCard", props: { locale: "fr_CA" } }],
    });
    const document: StreamDocument = {
      ...mockDMCityDocument,
      __: {
        ...mockDMCityDocument.__,
        layout: parentLayout,
        pathInfo: {
          primaryLocale: "en",
          sourceEntityPageSetTemplate: "locations/[[id]]",
        },
      },
    };
    const profiles = [
      { ...mockChildProfile, id: "child-1" },
      { ...mockChildProfile, id: "child-2", __: { layout: childLayout } },
    ];
    const originalDocument = structuredClone(document);
    const originalProfiles = structuredClone(profiles);
    const parse = vi.spyOn(JSON, "parse");

    try {
      expect(
        profiles.map((profile) =>
          resolveUrlTemplateOfChild(profile, document, "../../")
        )
      ).toEqual(["../../locations/child-1", "../../locations/child-2"]);
      expect(
        parse.mock.calls.filter(
          ([value]) => value === parentLayout || value === childLayout
        )
      ).toEqual([]);
    } finally {
      parse.mockRestore();
    }

    expect(document).toEqual(originalDocument);
    expect(profiles).toEqual(originalProfiles);
  });

  it.each([
    {
      resolver: "pathInfo",
      document: mockDMCityDocument,
      expected: "zh-hans-hk/va/fairfax/2000-university-dr",
    },
    {
      resolver: "legacy template",
      document: mockLocatorDocument,
      expected: "zh-hans-hk/location/fairfax/child-profile-1",
    },
    {
      resolver: "location fallback",
      document: { locale: "en" } as StreamDocument,
      expected: "zh-hans-hk/va/fairfax/2000-university-dr",
    },
  ])(
    "preserves locale normalization and $resolver resolution with a layout",
    ({ document, expected }) => {
      expect(
        resolveUrlTemplateOfChild(
          {
            ...mockChildProfile,
            locale: "Zh_HANS-hk",
            meta: { locale: "Zh_HANS-hk" },
          },
          {
            ...document,
            __: { ...document.__, layout: JSON.stringify({ content: [] }) },
          }
        )
      ).toBe(expected);
    }
  );

  it("uses sourceEntityPageSetTemplate for child URL", () => {
    expect(
      resolveUrlTemplateOfChild(mockChildProfile, mockDMCityDocument, "")
    ).toBe("va/fairfax/2000-university-dr");
  });

  it("resolves locator profile links for primary locale", () => {
    expect(
      resolveUrlTemplateOfChild(mockChildProfile, mockLocatorDocument, "")
    ).toBe("location/fairfax/child-profile-1");
  });

  it("resolves locator profile links for non-primary locale", () => {
    expect(
      resolveUrlTemplateOfChild(
        { ...mockChildProfile, locale: "es" },
        mockLocatorDocument,
        ""
      )
    ).toBe("es/location/fairfax/child-profile-1");
  });

  it("resolves locator profile links for primary locale with includeLocalePrefixForPrimaryLocale", () => {
    expect(
      resolveUrlTemplateOfChild(
        { ...mockChildProfile, locale: "en" },
        {
          ...mockLocatorDocument,
          __: {
            codeTemplate: "locator",
            entityPageSetUrlTemplates: JSON.stringify({
              primary: "location/[[address.city]]/[[id]]",
              includeLocalePrefixForPrimaryLocale: true,
              primaryLocale: "en",
            }),
          },
        }
      )
    ).toBe("en/location/fairfax/child-profile-1");
  });
});
