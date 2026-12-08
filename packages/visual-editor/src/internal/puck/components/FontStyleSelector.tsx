import React, { useEffect, useMemo } from "react";
import { FieldLabel } from "@puckeditor/core";
import {
  PUCK_PREVIEW_IFRAME_ID,
  THEME_STYLE_TAG_ID,
} from "../../../utils/applyTheme.ts";
import "../ui/puck.css";
import {
  useFontSelectOptions,
  type FontSelectOption,
} from "./FontWeightSelector.tsx";

type FontStyleSelectorProps = {
  label: string;
  options: FontSelectOption[] | (() => FontSelectOption[]);
  value: string;
  onChange: (value: string) => void;
};

export const FontStyleSelector = ({
  label,
  onChange,
  value,
  options,
}: FontStyleSelectorProps) => {
  const { availableOptions, updateOptions } = useFontSelectOptions(options);

  useEffect(() => {
    if (!availableOptions.length) {
      return;
    }

    const isValid = availableOptions.some((option) => option.value === value);
    if (!isValid) {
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
      const iframeDocument =
        iframe?.contentDocument ?? iframe?.contentWindow?.document ?? null;
      const styleTag = iframeDocument?.getElementById(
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

      iframeObserver?.disconnect();
      iframeObserver = new MutationObserver(() => {
        attachStyleObserver();
      });
      iframeObserver.observe(iframeDocument ?? document, {
        childList: true,
        subtree: true,
      });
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
