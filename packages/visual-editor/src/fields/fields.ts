import type { LayoutGenerationMetadata } from "../types/layoutGeneration.ts";
export type {
  LayoutGenerationMetadata,
  FieldGenerationMetadata,
} from "../types/layoutGeneration.ts";
import { createElement, type CSSProperties, type ReactElement } from "react";
import type { LinkType } from "@yext/pages-components";
import type { ResolvedThemeColor } from "../utils/colors.ts";
import type {
  ArrayField,
  CustomField,
  ComponentConfig,
  DefaultComponentProps,
  Field,
  FieldProps,
  Fields,
  ObjectField,
} from "@puckeditor/core";
import type { BasicSelectorField } from "./BasicSelectorField.tsx";
import type { ThemeColorField } from "./ThemeColorField.tsx";
import type { SurfaceField } from "./SurfaceField.tsx";
import type { TypographyRoleField } from "./TypographyRoleField.tsx";
import type { CodeField } from "./CodeField.tsx";
import type { DateTimeSelectorField } from "./DateTimeSelectorField.tsx";
import type { EntityFieldSelectorField } from "./EntityFieldSelectorField.tsx";
import type { FontSizeSelectorField } from "./FontSizeSelectorField.tsx";
import type { CTASelectorField } from "./CTASelectorField.tsx";
import type { MultiSelectorField } from "./MultiSelectorField.tsx";
import type { OptionalField } from "./OptionalField.tsx";
import type { ImageField } from "./ImageField.tsx";
import type { StyledButtonField } from "./styledFields/StyledButtonField.tsx";
import type { StyledImageField } from "./styledFields/StyledImageField.tsx";
import type { StyledLinkField } from "./styledFields/StyledLinkField.tsx";
import type { StyledPageSectionField } from "./styledFields/StyledPageSection.tsx";
import type { StyledTextField } from "./styledFields/StyledTextField.tsx";
import type { TranslatableStringField } from "./TranslatableStringField.tsx";
import type { VideoField } from "./VideoField.tsx";
import type {
  ComprehensiveCTAField,
  ComprehensiveCTAValue,
} from "./styledFields/ComprehensiveCTAField.tsx";
import type { EnhancedTranslatableCTA } from "../types/types.ts";
import type { alwaysTransformedFieldTypes } from "./fieldTransforms/fieldToTransform.ts";
import type { entityFieldFormatters } from "./fieldTransforms/entityFieldFormats.ts";
import { YextAutoField } from "./YextAutoField.tsx";
import { adaptYextFieldMap } from "./yextFieldAdapter.ts";

type LocalizedRenderValue<Value> = Value extends readonly (infer Item)[]
  ? LocalizedRenderValue<Item>[]
  : Value extends object
    ? "defaultValue" extends keyof Value
      ? LocalizedRenderValue<Value["defaultValue"]>
      : { [Key in keyof Value]: LocalizedRenderValue<Value[Key]> }
    : Value;

/** CTA data after localized text and links are resolved for rendering. */
export type ResolvedCTAValue = {
  link: string;
  label?: string;
  linkType?: LinkType;
  normalizeLink?: boolean;
  openInNewTab?: boolean;
  ctaType?: "textAndLink" | "getDirections" | "presetImage";
};

/** The presentation component consumes this data contract without resolving authored bindings. */
export type ResolvedComprehensiveCTAValue = Omit<
  ComprehensiveCTAValue,
  "data"
> & {
  data: Omit<
    ComprehensiveCTAValue["data"],
    "cta" | "buttonText" | "ariaLabel"
  > & {
    cta: ResolvedCTAValue | undefined;
    buttonText?: string;
    ariaLabel?: string;
  };
};

/** Retains value-based inference for item sources with widened field definitions. */
type ResolvedRepeatedValue<Value> = Value extends {
  constantValue: infer Constant;
}
  ? LocalizedRenderValue<Constant> | undefined
  : Value extends ComprehensiveCTAValue
    ? ResolvedComprehensiveCTAValue
    : Value extends { selections: { value: infer Selection }[] }
      ? Exclude<Selection, undefined>[]
      : Value extends readonly (infer Item)[]
        ? ResolvedRepeatedValue<Item>[]
        : Value extends object
          ? { [Key in keyof Value]: ResolvedRepeatedValue<Value[Key]> }
          : Value;

/** Repeated sources transform all mapped fields, even without a child opt-in. */
type ResolvedRepeatedItem<Value, Definitions> =
  Value extends readonly (infer Item)[]
    ? ResolvedRepeatedItem<Item, Definitions>[]
    : {
        [Key in keyof Value]: Key extends keyof Definitions
          ? ResolvedRepeatedFieldValue<Value[Key], Definitions[Key]>
          : LocalizedRenderValue<Value[Key]>;
      };

type ResolvedRepeatedFieldValue<Value, Definition> =
  YextFieldDefinition["type"] extends (
    Definition extends { type: infer FieldType } ? FieldType : never
  )
    ? ResolvedRepeatedValue<Value>
    : Definition extends { type: "optional"; field: infer Wrapped }
      ? Value extends undefined
        ? undefined
        : ResolvedRepeatedFieldValue<Value, Wrapped>
      : Definition extends { type: "object"; objectFields: infer Fields }
        ? ResolvedRepeatedItem<Value, Fields>
        : Definition extends { type: "array"; arrayFields: infer Fields }
          ? ResolvedRepeatedItem<Value, Fields>
          : Definition extends { type: infer FieldType }
            ? FieldType extends keyof TransformedFieldValues<Value, Definition>
              ? TransformedFieldValues<Value, Definition>[FieldType]
              : LocalizedRenderValue<Value>
            : LocalizedRenderValue<Value>;

type TransformedFieldValues<Value, Definition> = {
  themeColor: ResolvedThemeColor | undefined;
  code: string;
  styledText: CSSProperties;
  styledButton: CSSProperties;
  styledLink: CSSProperties;
  styledImage: CSSProperties;
  styledPageSection: CSSProperties;
  translatableString: string;
  image: LocalizedRenderValue<Value>;
  video: LocalizedRenderValue<Value>;
  comprehensiveCTA: ResolvedComprehensiveCTAValue;
  multiSelector: Value extends { selections: { value: infer Selection }[] }
    ? Exclude<Selection, undefined>[]
    : never;
  optional: Definition extends { field: infer Wrapped }
    ? Value extends undefined
      ? undefined
      : TransformedFieldValue<Value, Wrapped>
    : Value;
  ctaSelector: LocalizedRenderValue<EnhancedTranslatableCTA> | undefined;
  entityField: Definition extends { format: infer Format }
    ? Format extends keyof typeof entityFieldFormatters
      ? ReturnType<(typeof entityFieldFormatters)[Format]>
      : never
    : Definition extends { repeated: { mappingFields: infer Fields } }
      ? Value extends { constantValue: infer Constant }
        ? ResolvedRepeatedItem<Constant, Fields>
        : never
      : Value extends { constantValue: infer Constant }
        ? LocalizedRenderValue<Constant> | undefined
        : never;
};

/** Derives render prop types for nested object fields and array items; leaves other values unchanged. */
type NestedFieldValue<Value, Definition> = Definition extends {
  type: "object";
  objectFields: object;
}
  ? YextTransformedProps<Value, Definition["objectFields"]>
  : Definition extends { type: "array"; arrayFields: object }
    ? Value extends unknown[]
      ? YextTransformedProps<Value[number], Definition["arrayFields"]>[]
      : Value
    : Value;

type TransformedFieldValue<Value, Definition> = Definition extends
  { transform: true } | { type: (typeof alwaysTransformedFieldTypes)[number] }
  ? Definition extends { type: infer FieldType }
    ? FieldType extends keyof TransformedFieldValues<Value, Definition>
      ? TransformedFieldValues<Value, Definition>[FieldType]
      : Value
    : Value
  : NestedFieldValue<Value, Definition>;

/** Derives render values from authored props and supported field definitions. */
export type YextTransformedProps<Props, Definitions> = {
  [Key in keyof Props]: Key extends keyof Definitions
    ? TransformedFieldValue<Props[Key], Definitions[Key]>
    : Props[Key];
};

type YextPuckFields = {
  basicSelector: BasicSelectorField;
  surface: SurfaceField;
  typographyRole: TypographyRoleField;
  themeColor: ThemeColorField;
  ctaSelector: CTASelectorField;
  code: CodeField;
  comprehensiveCTA: ComprehensiveCTAField;
  dateTimeSelector: DateTimeSelectorField;
  entityField: EntityFieldSelectorField;
  multiSelector: MultiSelectorField;
  fontSizeSelector: FontSizeSelectorField;
  image: ImageField;
  optional: OptionalField;
  styledButton: StyledButtonField;
  styledImage: StyledImageField;
  styledLink: StyledLinkField;
  styledPageSection: StyledPageSectionField;
  styledText: StyledTextField;
  translatableString: TranslatableStringField;
  video: VideoField;
};

export type YextPuckField = YextPuckFields[keyof YextPuckFields];

export type YextArrayField<
  Props extends { [key: string]: any }[] = { [key: string]: any }[],
> = Omit<ArrayField<Props, YextPuckField>, "arrayFields"> & {
  arrayFields: YextFieldMap<Props[0]>;
};

export type YextObjectField<
  Props extends { [key: string]: any } = { [key: string]: any },
> = Omit<ObjectField<Props, YextPuckField>, "objectFields"> & {
  objectFields: YextFieldMap<Props>;
};

export type YextCustomFieldRenderProps<ValueType> = Parameters<
  CustomField<ValueType>["render"]
>[0];

export type YextFieldDefinition<ValueType = any> =
  | Field<ValueType, YextPuckField>
  | Field<NonNullable<ValueType>, YextPuckField>
  | YextPuckField
  | (ValueType extends Record<string, any>[]
      ? YextArrayField<ValueType>
      : never)
  | (ValueType extends Record<string, any>
      ? YextObjectField<ValueType>
      : never);

/**
 * Puck 0.24's deep slot mapper expands intersections such as CSS's `string & {}`
 * into string-method objects. Normalize broad primitives before Puck traverses
 * them, while retaining literal unions, brands, and Puck's built-in leaf types.
 */
type NormalizePuckPrimitives<Value> = Value extends string
  ? string extends Value
    ? string
    : Value
  : Value extends number
    ? number extends Value
      ? number
      : Value
    : Value extends Date | RegExp | Error | Function
      ? Value
      : Value extends object
        ? { [Key in keyof Value]: NormalizePuckPrimitives<Value[Key]> }
        : Value;

export type YextComponentConfig<
  Props extends DefaultComponentProps = DefaultComponentProps,
  TransformFields = {},
> = Omit<
  ComponentConfig<{
    props: Props;
    fields: YextPuckFields;
  }>,
  "fields" | "resolveFields" | "render"
> & {
  render: ComponentConfig<{
    props: NormalizePuckPrimitives<
      YextTransformedProps<Props, TransformFields>
    >;
    fields: YextPuckFields;
  }>["render"];
  fields?: YextFields<Props>;
  layoutGenerationMetadata?: LayoutGenerationMetadata;
  resolveFields?: ComponentConfig<{
    props: Props;
    fields: YextPuckFields;
  }>["resolveFields"];
};

// TODO(SUMO-8378): Remove this and make YextFieldsInternal -> YextFields once Puck fixes their objectField typing
export type YextFields<
  T extends DefaultComponentProps = DefaultComponentProps,
> = YextFieldsInternal<T> & YextFieldMap<T>;

type YextFieldsInternal<
  T extends DefaultComponentProps = DefaultComponentProps,
> = Fields<T, any>;

export type YextFieldMap<
  T extends DefaultComponentProps = DefaultComponentProps,
> = {
  [PropName in keyof Omit<T, "editMode">]: YextFieldDefinition<T[PropName]>;
};

/** Keeps custom field components mounted when Puck updates field definitions. */
const renderYextField = ({
  field,
  ...props
}: FieldProps<CustomField<any>>): ReactElement =>
  createElement(YextAutoField, {
    ...props,
    field: (
      field as CustomField<any> & {
        yextField: YextFieldDefinition<any>;
      }
    ).yextField,
  });

/**
 * Converts Yext field definitions into a runtime `Fields` object that Puck can
 * render safely.
 *
 * Yext field types are registered as Puck overrides, but Puck still asks its
 * internal default field registry to render child fields inside native `object`
 * and `array` fields. Since field types like `basicSelector` do not exist in
 * that registry, this wraps each Yext-specific field as a Puck `custom` field
 * rendered by `YextAutoField`, including nested `objectFields` and
 * `arrayFields`. Normal Puck field types are left unchanged.
 */
export const toPuckFields = <
  Props extends DefaultComponentProps = DefaultComponentProps,
>(
  fields: Fields<Props, any>
): Fields<Props> =>
  adaptYextFieldMap(
    fields as Record<string, YextFieldDefinition<any>>,
    (yextField) => ({
      ...yextField,
      type: "custom",
      yextField,
      render: renderYextField,
    })
  ) as Fields<Props>;
