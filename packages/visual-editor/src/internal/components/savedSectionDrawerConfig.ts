import type { Config } from "@puckeditor/core";
import {
  createElement,
  Fragment,
  useContext,
  type ReactElement,
  type ReactNode,
} from "react";
import type { SavedSection } from "../../local-editor/savedSectionsStorage.tsx";
import { generationCatalogs } from "../../utils/createPuckGenerationCatalog.ts";
import { getGenerationCatalog } from "../layoutGeneration/shared/catalogRegistry.ts";
import { isPlainObject } from "../utils/isPlainObject.ts";
import {
  getSavedSectionRole,
  getSavedSectionStructure,
} from "./savedSectionData.ts";
import {
  getSavedSectionDrawerType,
  SavedSectionEditorContext,
} from "./savedSectionEditorContext.ts";

type SlotConstraints = { allow?: string[]; disallow?: string[] };
type SlotOptions = SlotConstraints & Record<string, unknown>;
type Fields = NonNullable<Config["components"][string]["fields"]>;
type SlotTransforms = Record<
  string,
  (value: unknown, fixed: boolean) => unknown
>;

/** Admit body drawer entries only in the main slot and landmark entries only at the root. */
function constrainSlot(
  { allow, disallow }: SlotConstraints,
  drawerTypeToBodyType: ReadonlyMap<string, string | undefined>,
  isBody: boolean
): SlotConstraints {
  const baseAllow = allow?.filter(
    (type): boolean => !drawerTypeToBodyType.has(type)
  );
  if (baseAllow && allow && !disallow) {
    return {
      allow: isBody
        ? baseAllow.concat(
            [...drawerTypeToBodyType]
              .filter(([, type]): boolean => !!type && allow.includes(type))
              .map(([drawerType]): string => drawerType)
          )
        : baseAllow,
      disallow: undefined,
    };
  }
  const disallowedDrawers = [...drawerTypeToBodyType]
    .filter(
      ([, type]): boolean =>
        !isBody ||
        !type ||
        (!!disallow?.includes(type) && !allow?.includes(type))
    )
    .map(([drawerType]): string => drawerType);
  return {
    // Puck treats an allow list as exceptions when a disallow list also exists.
    allow: baseAllow,
    disallow: disallowedDrawers.length
      ? [...(disallow ?? []), ...disallowedDrawers]
      : disallow,
  };
}

/** Wrap only the props declared as slots, including slots in objects and arrays. */
function transformSlots<Props extends Record<string, unknown>>(
  props: Props,
  transforms: SlotTransforms,
  fixed = false
): Props {
  const transformed = { ...props } as Record<string, unknown>;
  for (const [name, transform] of Object.entries(transforms)) {
    if (Object.hasOwn(props, name)) {
      transformed[name] = transform(props[name], fixed);
    }
  }
  return transformed as Props;
}

/** Apply the drawer rules to both field definitions and runtime slot options. */
function configureSlots(
  fields: Fields | undefined,
  drawerTypeToBodyType: ReadonlyMap<string, string | undefined>,
  isMainContent = false
): { fields: Fields; transforms: SlotTransforms } | undefined {
  if (!fields) {
    return;
  }

  let configured: Fields | undefined;
  const transforms: SlotTransforms = {};
  for (const [name, field] of Object.entries(fields)) {
    if (field.type === "slot") {
      const isBody = isMainContent && name === "content";
      const constraints = {
        allow: "allow" in field ? field.allow : undefined,
        disallow: "disallow" in field ? field.disallow : undefined,
      };
      configured ??= { ...fields };
      configured[name] = {
        ...field,
        ...constrainSlot(constraints, drawerTypeToBodyType, isBody),
      };
      transforms[name] = (value, fixed): unknown => {
        if (typeof value !== "function") {
          return value;
        }
        return (options?: SlotOptions): ReactNode =>
          value({
            ...options,
            ...(fixed
              ? { allow: [], disallow: undefined }
              : constrainSlot(
                  { ...constraints, ...options },
                  drawerTypeToBodyType,
                  isBody
                )),
          });
      };
    } else if (field.type === "object" || field.type === "array") {
      const nestedFields =
        field.type === "object" && "objectFields" in field
          ? field.objectFields
          : field.type === "array" && "arrayFields" in field
            ? field.arrayFields
            : undefined;
      const nested = configureSlots(nestedFields, drawerTypeToBodyType);
      if (!nested) {
        continue;
      }
      configured ??= { ...fields };
      if (field.type === "object") {
        configured[name] = {
          ...field,
          type: "object",
          objectFields: nested.fields,
        };
        transforms[name] = (value, fixed): unknown =>
          isPlainObject(value)
            ? transformSlots(value, nested.transforms, fixed)
            : value;
      } else {
        configured[name] = {
          ...field,
          type: "array",
          arrayFields: nested.fields,
        };
        transforms[name] = (value, fixed): unknown =>
          Array.isArray(value)
            ? value.map((row: unknown): unknown =>
                isPlainObject(row)
                  ? transformSlots(row, nested.transforms, fixed)
                  : row
              )
            : value;
      }
    }
  }
  return configured ? { fields: configured, transforms } : undefined;
}

/** Register drawer entries and apply the edit permissions for placed saved sections. */
export function withSavedSectionDrawers<T extends Config>(
  config: T,
  sections: SavedSection[]
): T {
  const drawerTypeToBodyType = new Map<string, string | undefined>();
  const drawerComponents: Config["components"] = {};
  for (const section of sections) {
    const drawerType = getSavedSectionDrawerType(section);
    if (
      !Object.hasOwn(config.components, section.component.type) ||
      Object.hasOwn(config.components, drawerType)
    ) {
      continue;
    }
    drawerTypeToBodyType.set(
      drawerType,
      getSavedSectionRole(section.component)
        ? undefined
        : section.component.type
    );
    drawerComponents[drawerType] = {
      label: section.name,
      fields: {},
      render: (): ReactElement => createElement(Fragment),
    };
  }
  const components: Config["components"] = { ...drawerComponents };
  const configured: Config = { ...config, components };
  for (const [type, component] of Object.entries(config.components)) {
    const slots = configureSlots(
      component.fields,
      drawerTypeToBodyType,
      type === "MainContent"
    );
    components[type] = {
      ...component,
      resolvePermissions: async (item, params) => {
        const { fixedIds, descendantIds } = getSavedSectionStructure(
          params.appState.data,
          configured
        );
        const permissions = component.resolvePermissions
          ? await component.resolvePermissions(item, params)
          : params.permissions;
        if (!fixedIds.has(item.props.id)) {
          return permissions;
        }
        const isDescendant = descendantIds.has(item.props.id);
        return {
          ...params.permissions,
          ...permissions,
          insert: false,
          ...((isDescendant || getSavedSectionRole({ ...item, type })) && {
            drag: false,
            duplicate: false,
          }),
          ...(isDescendant && { delete: false }),
        };
      },
      ...(slots && {
        fields: slots.fields,
        render: function SavedSectionSlotOwner(props): ReactElement {
          const savedSections = useContext(SavedSectionEditorContext);
          return createElement(
            component.render,
            props.puck.isEditing
              ? transformSlots(
                  props,
                  slots.transforms,
                  savedSections?.isStructureFixed(props.id)
                )
              : props
          );
        },
      }),
    };
  }
  const root = config.root;
  const rootSlots =
    drawerTypeToBodyType.size &&
    configureSlots(root?.fields, drawerTypeToBodyType);
  const rootRender = root?.render;
  if (rootSlots) {
    configured.root = {
      ...root,
      fields: rootSlots.fields,
      ...(rootRender && {
        render: (props: Parameters<typeof rootRender>[0]): ReactElement =>
          createElement(rootRender, {
            ...(props.puck.isEditing
              ? transformSlots(props, rootSlots.transforms)
              : props),
            children: props.children,
          }),
      }),
    };
  }

  const catalog = getGenerationCatalog(config);
  generationCatalogs.set(configured, catalog);
  generationCatalogs.set(components, catalog);
  return configured as T;
}
