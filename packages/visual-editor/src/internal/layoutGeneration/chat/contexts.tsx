import React from "react";
import type { GenerationEnvironment } from "../shared/contracts.ts";
import type { LayoutGenerationChatCanvas } from "./LayoutGenerationChatCanvas.ts";
import type { useLayoutGenerationChat } from "./useLayoutGenerationChat.ts";

/** Present only while layout generation is enabled. */
export const LayoutGenerationChatContext =
  React.createContext<LayoutGenerationChatCanvas | null>(null);

/** Share Local Editor's generation setup without sharing its chat or canvas. */
export const LocalGenerationEnvironmentContext = React.createContext<{
  environment: GenerationEnvironment;
  layoutId: string;
} | null>(null);
type Chat = ReturnType<typeof useLayoutGenerationChat>;

type LayoutGenerationChatUi = {
  chat: Chat;
  disabled: boolean;
  adaptPageToIntent?: boolean;
};

/** Private UI state; the canvas bridge remains independent of panel visibility. */
export const LayoutGenerationChatUiContext =
  React.createContext<LayoutGenerationChatUi | null>(null);

/** Only the composer subscribes to draft changes, never the Puck editor. */
export const LayoutGenerationChatDraftContext = React.createContext<{
  draft: string;
  setDraft: (draft: string) => void;
} | null>(null);

/** Key this provider by layout so drafts survive editor remounts, but not layout changes. */
export const LayoutGenerationChatUiProvider = ({
  chat,
  disabled,
  scopeKey,
  adaptPageToIntent,
  children,
}: {
  chat: Chat | null;
  disabled: boolean;
  scopeKey?: string;
  adaptPageToIntent?: boolean;
  children: React.ReactNode;
}) => {
  const [draft, setDraft] = React.useState("");
  React.useEffect(() => setDraft(""), [scopeKey]);
  const ui = React.useMemo(
    () => (chat ? { chat, disabled, adaptPageToIntent } : null),
    [chat, disabled, adaptPageToIntent]
  );
  const draftState = React.useMemo(() => ({ draft, setDraft }), [draft]);
  return (
    <LayoutGenerationChatUiContext.Provider value={ui}>
      <LayoutGenerationChatDraftContext.Provider value={draftState}>
        {children}
      </LayoutGenerationChatDraftContext.Provider>
    </LayoutGenerationChatUiContext.Provider>
  );
};
