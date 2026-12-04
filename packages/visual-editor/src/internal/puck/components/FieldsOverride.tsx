import React from "react";
import { FaArrowLeft } from "react-icons/fa";
import {
  createUsePuck,
  useGetPuck,
  type ComponentData,
  type Overrides,
  type RadioField,
} from "@puckeditor/core";
import { GeneratedSectionStylesContext } from "../../../editor/inspectorSessionPlugin.tsx";
import { AdvancedSettings } from "../../../internal/components/AdvancedSettings.tsx";
import { SavedSectionEditorContext } from "../../components/savedSectionEditorContext.ts";
import { YextAutoField } from "../../../fields/YextAutoField.tsx";
import { msg, pt } from "../../../utils/i18n/platform.ts";
import { Switch } from "../ui/switch.tsx";

const usePuck = createUsePuck();

// Overrides the right sidebar when the Advanced Settings panel is active
export const fieldsOverride: Overrides["fields"] = ({
  children,
  fields,
}): React.ReactElement => {
  const getPuck = useGetPuck();
  const appState = usePuck((s) => s.appState);
  const savedSections = React.useContext(SavedSectionEditorContext);
  const inGeneratedSection = usePuck((state): boolean => {
    if (!savedSections) {
      return false;
    }
    for (
      let item: ComponentData | null | undefined = state.selectedItem;
      item;
      item = state.getParentById(item.props.id)
    ) {
      if (
        typeof item.props.generatedSectionName === "string" &&
        item.props.generatedSectionName.trim()
      ) {
        return true;
      }
    }
    return false;
  });

  const isAdvancedSettingsSelected =
    appState?.ui?.itemSelector &&
    appState.ui.itemSelector.zone === "root:advanced";

  if (isAdvancedSettingsSelected) {
    const advancedSettingsField = AdvancedSettings.fields?.data;

    if (
      advancedSettingsField &&
      advancedSettingsField.type === "object" &&
      advancedSettingsField.objectFields?.schemaMarkup
    ) {
      const schemaMode =
        appState.data.root?.props?.schemaMode === "custom"
          ? "custom"
          : "recommended";
      const fieldName =
        schemaMode === "custom" ? "customSchemaMarkup" : "schemaMarkup";
      const schemaField = advancedSettingsField.objectFields[fieldName] as any;
      const modeField = advancedSettingsField.objectFields
        .schemaMode as RadioField;
      const updateRoot = (name: string, value: string) => {
        const { dispatch, appState: currentState } = getPuck();
        dispatch({
          type: "replaceRoot",
          root: {
            ...currentState.data.root,
            props: { ...currentState.data.root?.props, [name]: value },
          },
        });
      };

      if (schemaField.type === "custom" && schemaField.render) {
        return (
          <div className="ve-p-4 ve-mb-4">
            {/* Title */}
            <div className="ve-mb-4">
              <div className="ve-text-md ve-font-semibold ve-text-gray-900 ve-mb-2">
                {pt("advancedSettings", "Advanced Settings")}
              </div>
            </div>

            {modeField?.type === "radio" && (
              <div className="ve-mb-4">
                <YextAutoField
                  id="schemaMode"
                  field={{
                    ...modeField,
                    label: pt(modeField.label ?? ""),
                    options: modeField.options.map((option) => ({
                      ...option,
                      label: pt(option.label),
                    })),
                  }}
                  value={schemaMode}
                  onChange={(value) => updateRoot("schemaMode", value)}
                />
              </div>
            )}
            {React.createElement(schemaField.render, {
              key: fieldName,
              onChange: (value: string) => updateRoot(fieldName, value),
              value: appState.data.root?.props?.[fieldName],
              field: { label: msg("schemaMarkup", "Schema Markup") },
            })}

            {/* Back button */}
            <div className="ve-mt-4">
              <button
                onClick={() => {
                  const { dispatch } = getPuck();
                  dispatch({
                    type: "setUi",
                    ui: {
                      ...appState.ui,
                      itemSelector: null,
                      rightSideBarVisible: true,
                    },
                  });
                }}
                className="ve-flex ve-items-center ve-gap-2 ve-text-sm ve-text-blue-600 hover:ve-text-blue-800 ve-bg-none ve-border-none ve-cursor-pointer ve-p-0"
              >
                <FaArrowLeft className="ve-w-4 ve-h-4" />
                {pt("back", "Back")}
              </button>
            </div>
          </div>
        );
      }
    }
  }

  const restricted = inGeneratedSection && !savedSections?.advancedOptions;
  let content = children;
  if (restricted && React.isValidElement<{ fields: typeof fields }>(children)) {
    // Older components use a single Styles group with Puck's default field layout.
    const { styles: _styles, ctaStyles: _ctaStyles, ...contentFields } = fields;
    content = React.cloneElement(children, { fields: contentFields });
  }
  return (
    <GeneratedSectionStylesContext.Provider value={restricted}>
      {inGeneratedSection && savedSections && (
        <label className="ve-flex ve-items-center ve-gap-2 ve-px-4 ve-py-2 ve-text-sm">
          <Switch
            checked={savedSections.advancedOptions}
            onCheckedChange={savedSections.setAdvancedOptions}
            className="data-[state=checked]:ve-bg-[var(--puck-color-interactive)]"
          />
          {pt("advancedOptions", "Advanced Options")}
        </label>
      )}
      {content}
    </GeneratedSectionStylesContext.Provider>
  );
};
