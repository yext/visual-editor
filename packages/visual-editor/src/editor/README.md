---
title: Internal Components
outline: deep
---

# Components

## Editor

The editor component forms the iframed portion of the Visual Editor in Storm.
It is automatically used in the edit pages created by the Section Library Vite plugin.

### Props

| Name                             | Type                                                                                      |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| document                         | any (json data from [our hook](../hooks/README.md#usePlatformBridgeDocument))             |
| componentRegistry                | `Record<string, Config<any>>` from [@measuredco/puck](https://github.com/measuredco/puck) |
| metadata?                        | Metadata                                                                                  |
| sectionLibraryMigrationRegistry? | MigrationRegistry                                                                         |

## Semantic theme fields

Use the built-in `surface` and `typographyRole` field types in a consuming
Section Library. Visual Editor supplies their labels, canonical options, and
surface color swatches; libraries do not need to duplicate selector definitions.

```ts
import type {
  SurfaceValue,
  TypographyRole,
  YextFields,
} from "@yext/visual-editor";

type Styles = {
  backgroundColor?: SurfaceValue;
  typographyRole?: TypographyRole;
};

const styleFields = {
  backgroundColor: { type: "surface", allowInherit: false },
  typographyRole: { type: "typographyRole" },
} satisfies YextFields<Styles>;
```

`surface` presents a single **Background Color** control with `page`, `primary`,
`secondary`, `accent`, and `muted` variants, plus **Other** for a custom color or
gradient. Custom values retain the `ThemeColor` object shape and contrast metadata.
Set `allowInherit: false` on section backgrounds. Nested content can retain the
**Inherit Parent** choice (the default). Pass the value directly to
`Background` or `PageSection` as `background`.
`typographyRole` saves a semantic typography role; selecting **Default for
Placement** clears it to `undefined`. Existing saved role values remain valid.
Both fields support an optional `label` and `disableSearch` setting and work
inside object and array fields, through `YextAutoField`, and in generation schemas.
Their `SurfaceField` and `TypographyRoleField` types are exported from both
`@yext/visual-editor` and `@yext/visual-editor/section-library-support`.

## EntityField

Use this to wrap areas which use an entity field to populate data within components. This will
display helpful information to those using the Visual Editor.

### Props

| Name        | Type   |
| ----------- | ------ |
| displayName | string |
| fieldId     | string |

### Usage

```tsx
import { EntityField } from "@yext/visual-editor";

<EntityField displayName="Description" fieldId="c_deliveryPromo.description">
  <Body size={promoDescription.size} weight={promoDescription.weight}>
    {deliveryPromo.description}
  </Body>
</EntityField>;
```

## entityField Field Type

Use the registered `entityField` field type to allow Visual Editor users to choose an entity field or a constant value that will populate data into a component.
The user can choose an entity field from a dropdown or use a constant value.
`YextEntityFieldSelector(...)` remains available as a compatibility wrapper, but new configs should author `entityField` directly in `YextFields`.

The constant value field currently has limited functionality with complex object entity types. When using complex
object types, ensure your render function handles undefined fields.

### Props

| Name                       | Type                | Description                                                    |
| -------------------------- | ------------------- | -------------------------------------------------------------- |
| type                       | `"entityField"`     | Registers the field as the entity/constant selector.           |
| label?                     | string \| MsgString | The user-facing label for the field.                           |
| filter.types               | string[]            | Determines which fields will be available based on field type. |
| filter.allowList?          | string[]            | Field names to include. Cannot be combined with disallowList.  |
| filter.disallowList?       | string[]            | Field names to exclude. Cannot be combined with allowList.     |
| disableConstantValueToggle | boolean             | Disables static-content mode when true.                        |
| disallowTranslation        | boolean             | Uses non-localized constant editors when supported.            |

### Usage

```tsx
import {
  resolveYextEntityField,
  useDocument,
  YextComponentConfig,
  YextFields,
} from "@yext/visual-editor";
import { MyFieldType, TemplateStream } from "../types/autogen";
import { config } from "../templates/myTemplate";

export type ExampleProps = {
  myField: {
    entityField: YextEntityField;
  };
};

const exampleFields: YextFields<ExampleProps> = {
  myField: {
    type: "object",
    label: "Example Parent Field", // top-level sidebar label
    objectFields: {
      entityField: {
        type: "entityField",
        label: "Example Field", // sidebar label for the sub field
        filter: {
          types: ["type.string"],
          disallowList: ["exampleField"],
          //allowList: ["exampleField"],
        },
      },
    },
  },
};

export const ExampleComponent: YextComponentConfig<ExampleProps> = {
  fields: exampleFields,
  defaultProps: {
    myField: {
      entityField: {
        field: "id", // default to the entity's id
        // field: "", // default to Select a Content field (page will display the constant value)
        constantValue: "Example Text", // default constant value
      },
    },
  },
  label: "Example Component",
  render: ({ myField }) => <Example myField={myField} />,
};

const Example = ({ myField }: ExampleProps) => {
  const document = useDocument<TemplateStream>();
  return (
    // myField?.entityField optional chaining only required when updating existing component
    <p>{resolveYextEntityField<MyFieldType>(document, myField?.entityField)}</p>
  );
};
```

## Field transforms

Add `transform: true` to a supported field type to receive resolved props in the render function. The behavior is disabled by default except for `code` and `themeColor`, which always transform.

| Field definition                             | Render value                                                                                      |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `translatableString`                         | Localized, interpolated string                                                                    |
| Ordinary `entityField`                       | Resolved entity or constant value with nested localization and interpolation                      |
| `entityField` with `format: "price"`         | Localized currency string from a structured price, or `undefined` when incomplete                 |
| `entityField` including `type.rich_text_v2`  | Resolved rich-text object or plain string                                                         |
| Rich-text list with `includeListsOnly: true` | Array of resolved rich-text objects or strings                                                    |
| `image`                                      | Localized asset image with resolved alt text and preserved asset metadata                         |
| `multiSelector`                              | Array of selected values, preserving zero, false, and empty strings                               |
| `optional`                                   | Wrapped field’s render value, or `undefined` for Automatic                                        |
| `ctaSelector`                                | Resolved CTA object with localized label and link; Get Directions includes a generated URL        |
| `comprehensiveCTA`                           | Resolved nested CTA, button text, and aria label; styles and interaction settings are preserved   |
| Repeated `entityField`                       | Array of item props resolved against each selected item or manual item                            |
| `video`                                      | Asset video data with interpolated text and preserved metadata                                    |
| `themeColor`                                 | Authored tokens plus `selectedColorCss` and `contrastingColorCss`, or `undefined`                 |
| `styledText`, `styledButton`, `styledLink`   | CSS style object with inherited `"default"` choices omitted                                       |
| `styledImage`                                | CSS style object for border radius and optional aspect ratio                                      |
| `styledPageSection`                          | CSS style object for width or vertical padding                                                    |
| `code`                                       | HTML processes Handlebars; JavaScript interpolates embedded fields; other languages stay authored |

For image styling, enable the optional aspect-ratio control on components that
support it:

```ts
imageStyles: {
  type: "styledImage",
  includeAspectRatio: true,
  transform: true,
}
```

Authored values such as `{ borderRadius: "8px", aspectRatio: 1.78 }` become a CSS
style object. Missing or `"default"` aspect ratios, and nonpositive ratios, are
omitted so the component's sizing still applies. `includeAspectRatio` controls
the editor and generation schema; `transform: true` enables CSS conversion.
Existing border-radius-only values remain valid.

Entity fields still allow entity bindings and constant values.
Transforms return resolved data, including translated and interpolated rich-text
HTML and JSON. `MaybeRTF` renders that data, with optional `className`, `style`,
`typographyRole`, and `richTextStyleOverrides`. CTAs keep their existing field and
renderer API. The shared `Image` component accepts resolved image data; missing
URLs and images that fail to load render nothing.

Use the second `YextComponentConfig` generic to derive render prop types from
the field definitions. Default props and saved data retain their authored types:

```tsx
import {
  type YextComponentConfig,
  type YextEntityField,
  type YextFieldMap,
} from "@yext/visual-editor";

type HeadingProps = { title: YextEntityField<string> };

const headingFields = {
  title: {
    type: "entityField",
    filter: { types: ["type.string"] },
    transform: true,
  },
} satisfies YextFieldMap<HeadingProps>;

const Heading: YextComponentConfig<HeadingProps, typeof headingFields> = {
  fields: headingFields,
  defaultProps: { title: { field: "name", constantValue: "Heading" } },
  render: ({ title }) => <h2>{title}</h2>, // title is string | undefined
};
```

Opted-in fields appear in the editor's component-level entity tooltip when
entity tooltips are enabled. The tooltip reads authored bindings and does not
add source metadata to rendered props or require `EntityField` wrappers. Fields
without `transform: true` retain their existing tooltip behavior.

### Adding field transforms

`fields/fieldTransforms/createYextFieldTransforms.ts` registers the transforms,
while `fields/fieldTransforms/fieldToTransform.ts` dispatches by authored field
type. Puck registration and adapted `custom` fields use that same map.
Each handler receives the authored definition, its value, and the page document
and locale. `resolveValue.ts` handles localization and interpolation across
objects and arrays while retaining rich-text and asset structures. `cta.ts`
contains CTA-specific resolution, `themeColor.ts` resolves theme colors, and
`styles.ts` converts styled fields to CSS objects through field-specific functions. `code.ts` processes
HTML templates through the shared `utils/customCodeHandlebars.ts` utility and
interpolates embedded fields in JavaScript. Price formatting is an explicit `entityField` option rather
than the default behavior for all entity fields.

Use `themeColor` with `SITE_COLOR` or `BACKGROUND_COLOR` for color selections.
Existing `basicSelector` color fields remain editable, but their values are not
transformed. `themeColor` returns the authored `selectedColor`,
`contrastingColor`, and optional `isDarkColor` together with
`selectedColorCss` and `contrastingColorCss`. The same value can be passed to
`Background` or `PageSection` as the `background` prop. A price field uses
`{ type: "entityField", filter: { types: ["type.price"] }, format: "price", transform: true }`
and renders a localized string. Styled fields render CSS style objects that can
be passed to React's `style` prop. Code fields always transform: HTML uses
Handlebars, JavaScript resolves embedded fields, and CSS remains authored.
The built-in `CustomCodeSection` uses those render values. Renderers using the
component directly through Puck must pass
`fieldTransforms={createYextFieldTransforms(streamDocument, locale)}`, as
`VisualEditorRender` does.

To support another opt-in field, add its `transform?: boolean` option, a handler in
`fieldToTransform`, and its output type in `TransformedFieldValues` in `fields.ts`.
An always-transformed field uses its field type directly in the registration and
`YextTransformedProps` mapping instead of an opt-in option.
The handler map requires an entry for each transformable field definition.
Keep field-specific source selection in its handler and return resolved data.
For composite bindings, also describe their authored sources in the component
tooltip. Defaults, editor fields, and saved data keep their authored shapes.

Ordinary entity lists, repeated item sources, and nested Puck arrays support
transforms. For repeated sources, opt in on the parent field; its mappings are
resolved against each selected linked item, including translations and embedded
fields. Manual items resolve against the page document. Missing lists return `[]`.

For repeated fields with formatted prices, styles, or optional numbers, preserve
the mapping definitions so render types match the transformed values. Define
`mappingFields` with `satisfies YextFieldMap<ItemProps>`, then pass its type as the
second `createItemSource` generic:

```tsx
const cardSource = createItemSource<ItemProps, typeof mappingFields>({
  label: "Cards",
  mappingFields,
});
```

```tsx
const fields = {
  cards: { ...cardSource.field, transform: true },
  primaryCta: { type: "comprehensiveCTA", transform: true },
  video: { type: "video", transform: true },
} satisfies YextFieldMap<AuthoredProps>;

// In the component's render function:
<ComprehensiveCTA value={primaryCta} />;
{
  video && (
    <VideoAtom
      youTubeEmbedUrl={video.video.embeddedUrl}
      title={video.video.title}
    />
  );
}
{
  cards.map((card, index) => (
    <article key={index}>
      <h2>{card.title}</h2>
      <MaybeRTF data={card.description} />
    </article>
  ));
}
```

With the repeated source opted in, the render function no longer needs to call
`resolveItems` or resolve text itself. Video asset structure and comprehensive
CTA styles are retained.

## Linked Entity Item Sources

Use `createItemSource(...)` when a component needs to render repeated content
from a linked list field. This keeps the source selection, per-item mappings,
and manual fallback items in one repeated `entityField` value.

### Pattern

1. Define one authored item-props shape whose leaves are `YextEntityField`
   values.
2. Call `createItemSource(...)` with that props shape and `mappingFields`.
3. Store one prop shaped like `typeof articleSource.value`.
4. Use `useDocument()` plus `articleSource.resolveItems(...)` in render to
   resolve the current list without storing derived output back onto props.

Mapped `entityField` values inside one repeated item always resolve relative to
that current mapped item.

When the user switches from one linked parent source to another, the editor
automatically clears stale `mappings.*.field` selections while preserving any
constant fallback values.

### Example

`ArticleCard.tsx`

```tsx
import { type PuckComponent } from "@puckeditor/core";
import {
  resolveComponentData,
  useDocument,
  type TranslatableRichText,
  type TranslatableString,
} from "@yext/visual-editor";
import { useTranslation } from "react-i18next";

export type ArticleCardProps = {
  title?: TranslatableString;
  description?: TranslatableRichText;
};

export const ArticleCard: PuckComponent<ArticleCardProps> = ({
  title,
  description,
}) => {
  const { i18n } = useTranslation();
  const streamDocument = useDocument();

  return (
    <article>
      <h3>
        {resolveComponentData(title, i18n.language, streamDocument, {
          output: "plainText",
        })}
      </h3>
      {description &&
        resolveComponentData(description, i18n.language, streamDocument)}
    </article>
  );
};
```

`ArticleList.tsx`

```tsx
import { type PuckComponent } from "@puckeditor/core";
import {
  createItemSource,
  type TranslatableRichText,
  type YextEntityField,
  resolveComponentData,
  type StreamDocument,
  type TranslatableString,
  toPuckFields,
  type YextComponentConfig,
  useDocument,
} from "@yext/visual-editor";
import { useTranslation } from "react-i18next";
import { ArticleCard } from "./ArticleCard.tsx";

type ArticleCardFields = {
  title: YextEntityField<TranslatableString>;
  description: YextEntityField<TranslatableRichText>;
};

const articleSource = createItemSource<ArticleCardFields>({
  label: "Articles",
  mappingFields: {
    title: {
      type: "entityField",
      label: "Title",
      filter: {
        types: ["type.string"],
      },
    },
    description: {
      type: "entityField",
      label: "Description",
      filter: {
        types: ["type.rich_text_v2"],
      },
    },
  },
});

type ArticleListProps = {
  articles: typeof articleSource.value;
  heading: {
    text: TranslatableString;
  };
};

const articleListFields = {
  articles: articleSource.field,
  heading: {
    type: "object",
    label: "Heading",
    objectFields: {
      text: {
        type: "translatableString",
        label: "Text",
      },
    },
  },
};

const ArticleListComponent: PuckComponent<ArticleListProps> = ({
  articles,
  heading,
}) => {
  const { i18n } = useTranslation();
  const streamDocument = useDocument<StreamDocument>();
  const items = articleSource.resolveItems(articles, streamDocument);

  return (
    <section>
      <h2>
        {resolveComponentData(heading.text, i18n.language, streamDocument, {
          output: "plainText",
        })}
      </h2>
      <div>
        {items.map((item, index) => (
          <ArticleCard key={index} {...item} />
        ))}
      </div>
    </section>
  );
};

export const ArticleList: YextComponentConfig<ArticleListProps> = {
  label: "Article List",
  fields: toPuckFields(articleListFields),
  defaultProps: {
    articles: articleSource.defaultValue,
    heading: {
      text: { defaultValue: "Linked Articles" },
    },
  },
  render: (props) => <ArticleListComponent {...props} />,
};
```

Use this pattern when the repeated UI is rendered directly by the component.

### Slotted Example

Use `createSlottedItemSource(...)` when each repeated item should become a slot
child instead of being rendered inline.

`ItemCard.tsx`

```tsx
import { type PuckComponent, type Slot } from "@puckeditor/core";
import {
  bindSlots,
  type TranslatableRichText,
  type TranslatableString,
  type YextComponentConfig,
} from "@yext/visual-editor";

export type ItemCardProps = {
  id?: string;
  index?: number;
  field?: string;
  title?: TranslatableString;
  description?: TranslatableRichText;
  slots: {
    TitleSlot: Slot;
    DescriptionSlot: Slot;
  };
};

const ItemCardComponent: PuckComponent<ItemCardProps> = ({ slots }) => (
  <article className="flex flex-col gap-3">
    <slots.TitleSlot />
    <slots.DescriptionSlot />
  </article>
);

export const Item: YextComponentConfig<ItemCardProps> = {
  label: "Item",
  fields: {
    slots: {
      type: "object",
      objectFields: {
        TitleSlot: { type: "slot" },
        DescriptionSlot: { type: "slot" },
      },
      visible: false,
    },
  },
  resolveData: (data) =>
    bindSlots(data, {
      TitleSlot: data.props.title,
      DescriptionSlot: data.props.description,
    }),
  render: (props) => <ItemCardComponent {...props} />,
};
```

`FeaturedItems.tsx`

```tsx
import { type ComponentData } from "@puckeditor/core";
import {
  createSlottedItemSource,
  resolveComponentData,
  type StreamDocument,
  type TranslatableRichText,
  type TranslatableString,
  type YextComponentConfig,
  type YextFields,
  useDocument,
} from "@yext/visual-editor";
import { useTranslation } from "react-i18next";
import { type ItemCardProps } from "./ItemCard.tsx";

type FeaturedItemMappings = {
  title: TranslatableString;
  description: TranslatableRichText;
};

const featuredItemsSource = createSlottedItemSource<FeaturedItemMappings>({
  label: "Featured Items",
  itemLabel: "Item",
  mappingFields: {
    title: {
      type: "entityField",
      label: "Title",
      filter: {
        types: ["type.string"],
      },
    },
    description: {
      type: "entityField",
      label: "Description",
      filter: {
        types: ["type.rich_text_v2"],
      },
    },
  },
});

type FeaturedItemsProps = {
  data: typeof featuredItemsSource.value;
  header: TranslatableString;
  slots: {
    CardSlot: ComponentData<ItemCardProps>[];
  };
};

const featuredItemsFields: YextFields<FeaturedItemsProps> = {
  data: featuredItemsSource.field,
  header: {
    type: "translatableString",
    label: "Header",
  },
  slots: {
    type: "object",
    objectFields: {
      CardSlot: { type: "slot" },
    },
    visible: false,
  },
};

export const FeaturedItems: YextComponentConfig<FeaturedItemsProps> = {
  label: "Featured Items",
  fields: featuredItemsFields,
  defaultProps: {
    ...featuredItemsSource.defaultWrapperProps,
    header: {
      defaultValue: "Featured Items",
    },
  },
  resolveData: (data, params) =>
    featuredItemsSource.populateSlots(data, params.metadata.streamDocument),
  render: ({ header, slots }) => {
    const { i18n } = useTranslation();
    const streamDocument = useDocument<StreamDocument>();

    return (
      <section className="flex flex-col gap-6">
        <h2>
          {resolveComponentData(header, i18n.language, streamDocument, {
            output: "plainText",
          })}
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <slots.CardSlot allow={[]} />
        </div>
      </section>
    );
  },
};
```

## basicSelector Field Type

The `basicSelector` field type renders a labeled combobox with optional search, grouped options, translated labels, and empty-state messaging.

### Props

| Name                    | Type                    | Description                                                                 |
| ----------------------- | ----------------------- | --------------------------------------------------------------------------- |
| `type`                  | `"basicSelector"`       | Registers the field as the Yext combobox selector.                          |
| `label?`                | `string \| MsgString`   | The field label shown in the editor.                                        |
| `options`               | `ComboboxOption[]`      | Flat list of selectable options. Cannot be combined with `optionGroups`.    |
| `optionGroups`          | `ComboboxOptionGroup[]` | Grouped options with optional titles and descriptions.                      |
| `translateOptions?`     | `boolean`               | Whether option labels, group titles, and descriptions should be translated. |
| `noOptionsPlaceholder?` | `string \| MsgString`   | Button text shown when no options are available.                            |
| `noOptionsMessage?`     | `string \| MsgString`   | Optional helper text shown below the disabled selector.                     |
| `disableSearch?`        | `boolean`               | Disables the combobox search input.                                         |

### Usage

```tsx
import { YextAutoField, msg } from "@yext/visual-editor";

const toneField = {
  type: "basicSelector" as const,
  label: msg("fields.tone", "Tone"),
  options: [
    { label: "Neutral", value: "neutral" },
    { label: "Bold", value: "bold" },
  ],
};

const ToneField = ({
  value,
  onChange,
}: {
  value?: string;
  onChange: (value: string) => void;
}) => {
  return <YextAutoField field={toneField} value={value} onChange={onChange} />;
};
```

When the field definition is part of a normal component `fields` config, Puck renders it through the registered Yext field override automatically. Use `YextAutoField` only when you are manually rendering a field definition inside a custom render path.

## themeColor Field Type

Use `themeColor` for site and background palette choices, including custom colors. It authors the same `ThemeColor` value as existing color `basicSelector` fields. The render prop always contains the authored tokens plus CSS values for the selected and contrasting colors:

```tsx
const backgroundField = {
  type: "themeColor" as const,
  options: "BACKGROUND_COLOR" as const,
};
```

For a palette color, the render value has the shape `{ selectedColor: "palette-primary", contrastingColor: "palette-primary-contrast", selectedColorCss: "var(--colors-palette-primary)", contrastingColorCss: "var(--colors-palette-primary-contrast)" }`. An empty selection returns `undefined`. The value can be passed to `Background` or `PageSection`. Existing color `basicSelector` definitions remain editable; use `themeColor` for resolved color values.

## image Field

The `image` field type opens the asset selector and stores the selected image as a localized asset image value. Define it directly in `YextFields`.

### Props

| Name                 | Type                                           | Description                                              |
| -------------------- | ---------------------------------------------- | -------------------------------------------------------- |
| `type`               | `"image"`                                      | Registers the field as the Visual Editor image selector. |
| `label?`             | `string \| MsgString`                          | The field label shown in the editor.                     |
| `getAltTextOptions?` | `(templateMetadata) => EmbeddedStringOption[]` | Optional locator-specific alt-text source options.       |

### Usage

```tsx
const myComponentFields: YextFields<MyComponentProps> = {
  image: {
    type: "image",
    label: msg("fields.image", "Image"),
  },
};
```

## optional Field

Wrap an existing field with an Automatic/Custom selector. Automatic stores `undefined`;
Custom stores the wrapped field's value directly. The editor remembers the previous custom
value while the control stays mounted, including `0`, `false`, empty strings, and `null`.

| Name                 | Type                                                | Description                                                                                                          |
| -------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `type`               | `"optional"`                                        | The registered field type.                                                                                           |
| `label?`             | `string \| MsgString`                               | Label for the mode selector.                                                                                         |
| `field`              | `YextFieldDefinition`                               | Field to display when Custom is selected.                                                                            |
| `defaultCustomValue` | `Value \| ((context: { locale: string }) => Value)` | Initial value when Custom is first selected. The factory receives the page locale and is evaluated only when needed. |
| `automaticLabel?`    | `string \| MsgString`                               | Overrides the translated Automatic option label.                                                                     |
| `customLabel?`       | `string \| MsgString`                               | Overrides the translated Custom option label.                                                                        |

```tsx
const fields: YextFields<{ limit?: number }> = {
  limit: {
    type: "optional",
    label: msg("fields.limit", "Limit"),
    defaultCustomValue: 10,
    field: { type: "number", min: 0, step: 1 },
  },
};
```

Objects and arrays may contain other Yext fields. Their numeric bounds, selector options,
translation, and render transformations remain owned by those fields. Mark a wrapped field
with `transform: true` when its resolved render value is needed, as with an unwrapped field.
Generation schemas and authored edits follow the wrapped field's contract and permit unsetting
the optional value. Generation never evaluates the default-value factory.

## YextFields

Author field definitions directly in `YextFields` using the registered Puck and Yext field types.

### Features

- Support for standard Puck field types such as `text`, `array`, and `object`
- Native Puck fields like `radio` can be authored directly inside `YextFields`

### Props

```tsx
import { msg, YextFields, YextComponentConfig } from "@yext/visual-editor";

const myComponentFields: YextFields<myComponentProps> = {
  address: {
    type: "entityField",
    label: msg("fields.address", "Address"),
    filter: { types: ["type.address"] },
  },
  showGetDirections: {
    label: msg("fields.showGetDirections", "Show Get Directions Link"),
    type: "radio",
    options: [
      { label: "Yes", value: true },
      { label: "No", value: false },
    ],
  },
};

export const MyComponent: YextComponentConfig<myComponentProps> = {
  fields: myComponentFields,
  render: (props) => <SomeComponent {...props} />,
};
```

### Translation Requirements

Use the `msg()` function for field labels to ensure proper internationalization.

```tsx
import { msg } from "@yext/visual-editor";

// Correct - uses msg() for a native field
title: {
  label: msg("fields.title", "Title"),
  type: "text",
};

// Incorrect - plain string label will not be translated
title: {
  label: "Title",
  type: "text",
};
```

The `msg()` function takes two parameters:

- `key`: Translation key (e.g., `"fields.title"`)
- `defaultValue`: Fallback text shown if translation is missing

### Supported Field Types

#### Native Text Fields

Define plain string inputs directly in `YextFields`. Use `text` for a single-line input and `textarea` for multiline input.

```tsx
title: {
  label: msg("fields.title", "Title"),
  type: "text",
},
description: {
  label: msg("fields.description", "Description"),
  type: "textarea",
},
```

**Props:**

- `type`: `"text"`
- `type`: `"textarea"`

---

#### Native Radio Field

Define radio fields directly in `YextFields`.

```tsx
alignment: {
  label: msg("fields.alignment", "Alignment"),
  type: "radio",
  options: [
    { label: "Left", value: "left" },
    { label: "Center", value: "center" },
  ],
},
```

---

#### Number Field

Creates a numeric input field with optional min and max values. [Additional documentation](https://puckeditor.com/docs/api-reference/fields/number)

```tsx
spacing: {
  label: msg("fields.spacing", "Spacing"),
  type: "number",
},
```

**Props:**

- `type`: `"number"`
- `min?`: `number`
- `max?`: `number`

---

#### Array Field

Creates a repeatable field group (e.g., a list of items). Define inner fields using `arrayFields`. [Additional documentation](https://puckeditor.com/docs/api-reference/fields/array)

```tsx
items: {
  label: msg("fields.items", "Items"),
  type: "array",
  arrayFields: {
    title: {
      label: msg("fields.title", "Title"),
      type: "text",
    },
    url: {
      label: msg("fields.url", "URL"),
      type: "text",
    },
  },
},
```

**Props:**

- `type`: `"array"`
- `arrayFields`: `object`;
- `defaultItemProps?`: `string`;
- `getItemSummary?`: `function`;
- `max?`: `number`;
- `min?`: `number`;

---

#### Object Field

Creates a nested object field with multiple subfields. [Additional documentation](https://puckeditor.com/docs/api-reference/fields/object)

```tsx
card: {
  label: msg("fields.card", "Card"),
  type: "object",
  objectFields: {
    title: {
      label: msg("fields.title", "Title"),
      type: "text",
    },
    description: {
      label: msg("fields.description", "Description"),
      type: "textarea",
    },
  },
},
```

**Props:**

- `type`: `"object"`
- `objectFields`: `object`

---

#### Entity Selector Field

Use the registered `entityField` type to render the entity selector with filtering capabilities.

```tsx
linkedEntity: {
  type: "entityField",
  label: msg("fields.linkedEntity", "Linked Entity"),
  filter: { types: ["type.string"] },
},
```

**Props:**

- `type`: `"entityField"`
- `label?`: `string | MsgString`
- `filter`: `RenderEntityFieldFilter`

---

#### Translatable String Field

Use the registered `translatableString` field type directly when you need locale-aware string entry with optional entity field embedding and locale management.

```tsx
directoryRoot: {
  type: "translatableString",
  label: msg("fields.directoryRoot", "Directory Root Link Label"),
  filter: { types: ["type.string"] }
},
title: {
  type: "translatableString",
  label: msg("fields.title", "Page Title"),
  filter: { types: ["type.string"] },
  showApplyAllOption: true
},
```

**Props:**

- `type`: `"translatableString"`
- `label?`: `string | MsgString`
- `filter?`: `RenderEntityFieldFilter` — optional filter for entity fields that can be embedded
- `showApplyAllOption?`: `boolean` — enables the "Apply to All Locales" button
- `showFieldSelector?`: `boolean` — controls whether the entity field embed button is shown
- `getOptions?`: `() => EmbeddedStringOption[]` — optional options source for the embed selector
