import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FieldLabel } from "@puckeditor/core";
import { isDeepEqual } from "../../../utils/deepEqual.ts";
import type { StyleSelectOption } from "../../../utils/themeResolver.ts";
import {
  PUCK_PREVIEW_IFRAME_ID,
  THEME_STYLE_TAG_ID,
} from "../../../utils/applyTheme.ts";
import "../ui/puck.css";

export type FontSelectOption = StyleSelectOption & { disabled?: boolean };

type FontWeightSelectorProps = {
  label: string;
  options: FontSelectOption[] | (() => FontSelectOption[]);
  value: string;
  onChange: (value: any) => void;
};

export const useFontSelectOptions = (
  options: FontSelectOption[] | (() => FontSelectOption[])
) => {
  const getOptions = typeof options === "function" ? options : undefined;
  const [dynamicOptions, setDynamicOptions] = useState(
    () => getOptions?.() ?? []
  );

  const updateOptions = useCallback(() => {
    if (!getOptions) {
      return;
    }

    const nextOptions = getOptions();
    setDynamicOptions((previousOptions) =>
      isDeepEqual(previousOptions, nextOptions) ? previousOptions : nextOptions
    );
  }, [getOptions]);

  return {
    availableOptions: typeof options === "function" ? dynamicOptions : options,
    updateOptions: getOptions ? updateOptions : undefined,
  };
};

export const FontWeightSelector = ({
  label,
  onChange,
  value,
  options,
}: FontWeightSelectorProps) => {
  const { availableOptions, updateOptions } = useFontSelectOptions(options);

  useEffect(() => {
    if (!availableOptions.length) {
      return;
    }

    const isValid = availableOptions.some((option) => option.value === value);
    if (!isValid) {
      // If the existing font weight value is no longer valid, reset to the first available option
      onChange(availableOptions[0].value);
    }
  }, [availableOptions, onChange, value]);

  useEffect(() => {
    if (!updateOptions) {
      return;
    }

    let styleObserver: MutationObserver | null = null;
    let iframeObserver: MutationObserver | null = null;

    const attachStyleObserver = () => {
      const iframe = document.getElementById(
        PUCK_PREVIEW_IFRAME_ID
      ) as HTMLIFrameElement | null;
      const styleTag = iframe?.contentDocument?.getElementById(
        THEME_STYLE_TAG_ID
      ) as HTMLStyleElement | null;

      if (styleTag || !iframeObserver) {
        updateOptions();
      }

      if (styleTag) {
        styleObserver?.disconnect();
        styleObserver = new MutationObserver(updateOptions);
        styleObserver.observe(styleTag, {
          childList: true,
          subtree: true,
          characterData: true,
        });
        iframeObserver?.disconnect();
        return;
      }

      if (!iframeObserver) {
        iframeObserver = new MutationObserver(() => {
          attachStyleObserver();
        });
        iframeObserver.observe(document, {
          childList: true,
          subtree: true,
        });
      }
    };

    attachStyleObserver();

    return () => {
      styleObserver?.disconnect();
      iframeObserver?.disconnect();
    };
  }, [updateOptions]);

  const selectedValue = useMemo(() => value ?? "", [value]);

  return (
    <FieldLabel label={label} el="div">
      <select
        className="puck-select"
        value={selectedValue}
        onChange={(event) => onChange(event.target.value)}
      >
        {availableOptions.map((option) => (
          <option
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            {option.label}
          </option>
        ))}
      </select>
    </FieldLabel>
  );
};
