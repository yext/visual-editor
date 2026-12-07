import {
  createUsePuck,
  resolveAllData,
  useGetPuck,
  type OnAction,
} from "@puckeditor/core";
import React from "react";
import { InspectorSession } from "../../editor/inspectorSessionPlugin.tsx";
import { useDocument } from "../../hooks/useDocument.tsx";
import { isDeepEqual } from "../../utils/deepEqual.ts";
import { DevLogger } from "../../utils/devLogger.ts";
import { LayoutGenerationChatBridge } from "../layoutGeneration/chat/LayoutGenerationChatBridge.tsx";
import {
  LayoutGenerationChatContext,
  LayoutGenerationChatUiContext,
} from "../layoutGeneration/chat/contexts.tsx";
import {
  IntentPageGenerationChatContext,
  IntentPageGenerationContext,
} from "../layoutGeneration/chat/useIntentPageGeneration.ts";
import { synchronizeManualCardSlots } from "../layoutGeneration/shared/synchronizeManualCardSlots.ts";
import { ValidationReporters } from "../puck/components/ValidationReporters.tsx";
import { clonePuckResolveData } from "../utils/clonePuckResolveData.ts";
import type { SavedSectionEditOptions } from "./SavedSectionEditSession.tsx";
import { SavedSectionEditor } from "./SavedSectionEditor.tsx";

const devLogger = new DevLogger();
const usePuck = createUsePuck();

export const LayoutPreviewOverride = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const getPuck = useGetPuck();
  const intent = React.useContext(IntentPageGenerationChatContext);
  const ui = React.useContext(LayoutGenerationChatUiContext);
  const canvas = React.useContext(LayoutGenerationChatContext);
  const hidePreview =
    ui?.chat.isPlanningIntentPage ||
    (intent?.eligible &&
      (intent.state.stage === "starting" ||
        intent.state.stage === "clarification" ||
        (intent.state.stage === "idle" && intent.status === "PENDING")));

  const preventLinkNavigation = (event: React.MouseEvent) => {
    const target = event.target as Element;
    if (target.closest?.("a[href], area[href]")) {
      // Keep the click available to Puck's component selection handler.
      event.preventDefault();
    }
  };

  // Preserve Puck's preview sizing when visible; an extra block collapses its height.
  return (
    <div
      hidden={!!hidePreview}
      onClickCapture={(event) => {
        preventLinkNavigation(event);
        const target = event.target as Element;
        if (
          canvas &&
          target.closest?.("[data-puck-component]") &&
          getPuck().appState.ui.previewMode === "edit"
        ) {
          canvas.restoreSelectionContext();
        }
      }}
      onAuxClickCapture={preventLinkNavigation}
      style={{ display: hidePreview ? "none" : "contents" }}
    >
      {children}
    </div>
  );
};

/** Wrap the Puck editor in a chat bridge that remains mounted on ordinary editor renders. */
export const LayoutPuckOverride = ({
  children,
  savedSectionActionRef,
  getSectionEditOptions,
}: {
  children: React.ReactNode;
  savedSectionActionRef?: React.MutableRefObject<OnAction | undefined>;
  getSectionEditOptions?: () => SavedSectionEditOptions;
}) => {
  const getPuck = useGetPuck();
  const puckData = usePuck((puck) => puck.appState.data);
  const document = useDocument();

  const isGenerationActive = React.useContext(LayoutGenerationChatUiContext)
    ?.chat.isStreaming;
  const intent = React.useContext(IntentPageGenerationContext);
  const isGenerationActiveRef = React.useRef(isGenerationActive);
  isGenerationActiveRef.current = isGenerationActive;

  const documentRef = React.useRef(document);
  if (!isDeepEqual(documentRef.current, document)) {
    documentRef.current = document;
  }
  const streamDocument = documentRef.current;

  React.useEffect(() => {
    if (isGenerationActiveRef.current) {
      return;
    }
    const { appState, config, dispatch } = getPuck();
    const data = synchronizeManualCardSlots(appState.data, config);
    if (data !== appState.data) {
      dispatch({ type: "setData", data, recordHistory: false });
    }
  }, [getPuck, puckData, isGenerationActive]);

  React.useEffect(() => {
    let active = true;
    const resolveData = async () => {
      devLogger.logFunc("reloadDataOnDocumentChange");
      if (isGenerationActiveRef.current) {
        return;
      }
      const { appState, config, dispatch } = getPuck();
      const resolvedData = await resolveAllData(
        clonePuckResolveData(appState.data),
        config,
        { streamDocument }
      );
      if (
        !active ||
        isGenerationActiveRef.current ||
        getPuck().appState.data !== appState.data
      ) {
        return;
      }
      devLogger.logData("RESOLVED_LAYOUT_DATA", resolvedData);
      if (isDeepEqual(appState.data, resolvedData)) {
        devLogger.log(
          "reloadDataOnDocumentChange - no layout changes detected"
        );
        return;
      }
      dispatch({ type: "setData", data: resolvedData });
    };
    void resolveData();
    return () => {
      active = false;
    };
  }, [getPuck, streamDocument, isGenerationActive]);

  return (
    // Puck recreates wrappers for plugin overrides when its props change.
    // Keep the chat bridge inside this stable override during chat renders.
    <InspectorSession>
      <ValidationReporters />
      <LayoutGenerationChatBridge streamDocument={streamDocument} />
      <SavedSectionEditor
        streamDocument={streamDocument}
        blocked={!!isGenerationActive || !!intent?.blocked}
        actionRef={savedSectionActionRef}
        getSectionEditOptions={getSectionEditOptions}
      >
        {children}
      </SavedSectionEditor>
    </InspectorSession>
  );
};
