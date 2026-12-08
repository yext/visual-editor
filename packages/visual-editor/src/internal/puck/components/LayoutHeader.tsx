import React from "react";
import {
  createUsePuck,
  Data,
  useGetPuck,
  type History,
} from "@puckeditor/core";
import { RotateCcw, RotateCw } from "lucide-react";
import { useEffect } from "react";
import { Separator } from "@radix-ui/react-separator";
import { Button } from "../ui/button.tsx";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/Tooltip.tsx";
import { UIButtonsToggle } from "../ui/UIButtonsToggle.tsx";
import { EntityFieldsToggle } from "../ui/EntityFieldsToggle.tsx";
import { ClearLocalChangesButton } from "../ui/ClearLocalChangesButton.tsx";
import { LayoutApprovalModal } from "../../components/modals/LayoutApprovalModal.tsx";
import { TemplateMetadata } from "../../types/templateMetadata.ts";
import "../ui/puck.css";
import "../../../editor/index.css";
import { migrate, type MigrationRegistry } from "../../../utils/migrate.ts";
import { migrationRegistry } from "../../../components/migrations/migrationRegistry.ts";
import {
  i18nPageInstance,
  i18nPlatformInstance,
} from "../../../utils/i18n/i18nInstances.ts";
import { usePlatformTranslation, pt } from "../../../utils/i18n/platform.ts";
import { useDocument } from "../../../hooks/useDocument.tsx";
import { DevLogger } from "../../../utils/devLogger.ts";
import {
  type ErrorDetail,
  type ErrorSource,
} from "../../../contexts/ErrorContext.tsx";
import { getPublishErrorMessage } from "../../../utils/publishErrors.ts";
import { getPublishTooltipMessageFromHeadDeployStatus } from "../../utils/getPublishTooltipMessageFromHeadDeployStatus.ts";
import { useTranslationRuntime } from "../../../utils/i18n/TranslationRuntimeContext.tsx";

const usePuck = createUsePuck();
const devLogger = new DevLogger();

type LayoutHeaderProps = {
  templateMetadata: TemplateMetadata;
  onClearLocalChanges: () => void;
  onHistoryChange: (histories: History[], index: number) => void;
  onPublishLayout: (data: Data) => Promise<void>;
  onSendLayoutForApproval: (data: Data, comment: string) => void;
  localDev: boolean;
  hasErrors: boolean;
  errorSources: ErrorSource[];
  errorDetails: Partial<Record<ErrorSource, ErrorDetail>>;
  sectionLibraryMigrationRegistry?: MigrationRegistry;
};

export const LayoutHeader = (props: LayoutHeaderProps) => {
  const {
    templateMetadata,
    onClearLocalChanges,
    onHistoryChange,
    onPublishLayout,
    onSendLayoutForApproval,
    localDev,
    hasErrors,
    errorSources,
    errorDetails,
    sectionLibraryMigrationRegistry,
  } = props;
  const streamDocument = useDocument();

  const [approvalModalOpen, setApprovalModalOpen] =
    React.useState<boolean>(false);
  const [clearLocalChangesModalOpen, setClearLocalChangesModalOpen] =
    React.useState<boolean>(false);
  const { i18n } = usePlatformTranslation();
  const getPuck = useGetPuck();
  const histories = usePuck((s) => s.history.histories);
  const index = usePuck((s) => s.history.index);
  const hasFuture = usePuck((s) => s.history.hasFuture);
  const hasPast = usePuck((s) => s.history.hasPast);
  const selectedAtRoot = usePuck((state): boolean =>
    Boolean(state.appState.ui.itemSelector?.zone?.startsWith("root:"))
  );
  const inspectorTitle = usePuck((state): string => {
    const item = state.selectedItem;
    if (!item) {
      return pt("page", "Page");
    }
    const name = item.props.savedSectionName ?? item.props.generatedSectionName;
    return (
      (typeof name === "string" && name.trim()) ||
      state.config.components[item.type]?.label ||
      item.type
    );
  });

  useEffect(() => {
    // A rejected drawer drop can restore history before this effect runs.
    if (getPuck().history.histories === histories) {
      onHistoryChange(histories, index);
    }
  }, [index, histories, onHistoryChange, getPuck]);

  useEffect(translatePuckSidebars, [i18n.language]);
  useEffect(
    () => syncInspectorTitle(inspectorTitle, selectedAtRoot),
    [i18n.language, inspectorTitle, selectedAtRoot]
  );

  const buttonText = (() => {
    if (templateMetadata.assignment === "ALL") {
      // TODO: translation concatenation
      const pageText =
        templateMetadata.entityCount === 1
          ? pt("page", "Page")
          : pt("pages", "Pages");
      return `${pt("update", "Update")} ${templateMetadata.entityCount} ${pageText}`;
    } else if (templateMetadata.assignment === "ENTITY") {
      if (templateMetadata.layoutTaskApprovals) {
        return pt("approvals.send", "Send for Approval");
      }
      return pt("updatePage", "Update Page");
    }
  })();

  const onButtonClick = async () => {
    const {
      appState,
      history: { setHistories },
    } = getPuck();

    if (
      templateMetadata.assignment == "ENTITY" &&
      templateMetadata.layoutTaskApprovals
    ) {
      setApprovalModalOpen(true);
    } else {
      await onPublishLayout(appState.data);
      onClearLocalChanges();
      setHistories([
        { id: "root", state: { data: appState.data, ui: appState.ui } },
      ]);
    }
  };

  const publishDisabled =
    histories.length === 1 ||
    hasErrors ||
    templateMetadata.headDeployStatus !== "ACTIVE";
  const publishTooltipMessage =
    (hasErrors ?? getPublishErrorMessage(errorSources, errorDetails)) ||
    getPublishTooltipMessageFromHeadDeployStatus(
      templateMetadata.headDeployStatus
    );

  return (
    <>
      <LayoutApprovalModal
        open={approvalModalOpen}
        setOpen={setApprovalModalOpen}
        onSendLayoutForApproval={(comment: string) => {
          const { appState } = getPuck();
          onSendLayoutForApproval(appState.data, comment);
        }}
      />
      <header className="puck-header">
        <div className="header-left ve-items-center">
          <UIButtonsToggle showLeft={true} />
          <Separator
            orientation="vertical"
            decorative
            className="ve-mx-4 ve-h-7 ve-w-px ve-bg-gray-300 ve-my-auto"
          />
          <Button
            variant="outline"
            onClick={async () => {
              const { appState } = getPuck();

              try {
                navigator.clipboard.writeText(
                  JSON.stringify(appState.data, null, 2)
                );
              } catch (err) {
                console.error("Failed to copy layout:", err);
                alert(pt("failedToCopyLayout", "Failed to copy layout."));
              }
            }}
            className="mr-2"
          >
            {pt("copyLayout", "Copy Layout")}
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                const { dispatch, config } = getPuck();
                const rawClipboardText = await navigator.clipboard.readText();
                const pastedData = JSON.parse(rawClipboardText);

                if (
                  !pastedData ||
                  typeof pastedData !== "object" ||
                  pastedData.root === undefined ||
                  pastedData.content === undefined
                ) {
                  alert(
                    pt(
                      "failedToPasteLayoutInvalidData",
                      "Failed to paste: Invalid layout data."
                    )
                  );
                  return;
                }

                const migratedPastedData = migrate(
                  config,
                  pastedData,
                  streamDocument,
                  migrationRegistry,
                  sectionLibraryMigrationRegistry
                );

                devLogger.logData("PASTED_DATA", migratedPastedData);
                dispatch({
                  type: "setData",
                  data: migratedPastedData,
                });
              } catch (err) {
                if (
                  err instanceof DOMException &&
                  err.name === "NotAllowedError"
                ) {
                  alert(
                    pt(
                      "failedToPasteLayoutPermissionDenied",
                      "Failed to paste: Clipboard access is blocked. Enable paste permissions and try again."
                    )
                  );
                  return;
                }

                console.error("Failed to paste layout:", err);
                alert(pt("failedToPasteLayout", "Failed to paste layout."));
                return;
              }
            }}
          >
            {pt("pasteLayout", "Paste Layout")}
          </Button>
          <Separator
            orientation="vertical"
            decorative
            className="ve-mx-4 ve-h-7 ve-w-px ve-bg-gray-300 ve-my-auto"
          />
          <EntityFieldsToggle />
          {localDev && (
            <LocalDevOverrideButtons
              sectionLibraryMigrationRegistry={sectionLibraryMigrationRegistry}
            />
          )}
        </div>
        <div className="header-center"></div>
        <div className="actions">
          <Button
            variant="ghost"
            size="icon"
            disabled={!hasPast}
            onClick={() => {
              const {
                history: { back },
              } = getPuck();
              back();
            }}
            aria-label={pt("undo", "Undo")}
          >
            <RotateCcw className="sm-icon" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            disabled={!hasFuture}
            onClick={() => {
              const {
                history: { forward },
              } = getPuck();
              forward();
            }}
            aria-label={pt("redo", "Redo")}
          >
            <RotateCw className="sm-icon" />
          </Button>
          <Separator
            orientation="vertical"
            decorative
            className="ve-mx-4 ve-h-7 ve-w-px ve-bg-gray-300 ve-my-auto"
          />
          <ClearLocalChangesButton
            modalOpen={clearLocalChangesModalOpen}
            setModalOpen={setClearLocalChangesModalOpen}
            disabled={histories.length === 1}
            onClearLocalChanges={() => {
              const {
                history: { setHistories },
              } = getPuck();
              onClearLocalChanges();
              setHistories([{ ...histories[0] }]);
            }}
          />
          {!templateMetadata.isDevMode && (
            <TooltipProvider delayDuration={0}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span
                    tabIndex={publishDisabled ? 0 : -1}
                    className={publishDisabled ? "ve-cursor-not-allowed" : ""}
                    role={publishDisabled ? "button" : undefined}
                    aria-disabled={publishDisabled || undefined}
                  >
                    <Button
                      variant="secondary"
                      disabled={publishDisabled}
                      onClick={onButtonClick}
                      className={
                        publishDisabled ? "ve-pointer-events-none" : ""
                      }
                    >
                      {buttonText}
                    </Button>
                  </span>
                </TooltipTrigger>
                {publishTooltipMessage && (
                  <TooltipContent className="ve-max-w-[320px] ve-whitespace-pre-line ve-text-left">
                    <p>{publishTooltipMessage}</p>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      </header>
    </>
  );
};

export const LocalDevOverrideButtons = ({
  sectionLibraryMigrationRegistry,
  showSetLayoutData = true,
}: {
  sectionLibraryMigrationRegistry?: MigrationRegistry;
  showSetLayoutData?: boolean;
} = {}) => {
  const getPuck = useGetPuck();
  const streamDocument = useDocument();
  const { loadPlatformTranslations, loadPageTranslations } =
    useTranslationRuntime();

  return (
    <>
      <Button
        onClick={() => {
          const { appState } = getPuck();
          console.log(JSON.stringify(appState.data));
        }}
        variant="outline"
        className="ve-ml-4"
      >
        Log Layout Data
      </Button>
      {showSetLayoutData && (
        <Button
          onClick={() => {
            const {
              history: { setHistories, histories },
              config,
            } = getPuck();
            let data = { root: {}, content: [] };
            try {
              data = JSON.parse(prompt("Enter layout data:") ?? "{}");
            } finally {
              const migratedData = migrate(
                config,
                data,
                streamDocument,
                migrationRegistry,
                sectionLibraryMigrationRegistry
              );
              setHistories([...histories, { state: { data: migratedData } }]);
            }
          }}
          variant="outline"
          className="ve-ml-4"
        >
          Set Layout Data
        </Button>
      )}
      <Button
        onClick={async () => {
          const locale = prompt("Enter page locale:") || "en";
          await loadPageTranslations(locale);
          await i18nPageInstance.changeLanguage(locale);
        }}
        variant="outline"
        className="ve-ml-4"
      >
        Set Page Locale
      </Button>
      <Button
        onClick={async () => {
          const locale = prompt("Enter platform locale:") || "en";
          await loadPlatformTranslations(locale);
          await i18nPlatformInstance.changeLanguage(locale);
        }}
        variant="outline"
        className="ve-ml-4"
      >
        Set Platform Locale
      </Button>
    </>
  );
};

const translatePuckSidebars = () => {
  // Translate the static left sidebar titles
  const leftSideBarTitles = document.querySelectorAll<HTMLElement>(
    "[class*='_Sidebar--left_'] h2[class*='_Heading']"
  );
  if (leftSideBarTitles[0]) {
    leftSideBarTitles[0].innerText = pt("components.components", "Components");
  }
  if (leftSideBarTitles[1]) {
    leftSideBarTitles[1].innerText = pt("outline", "Outline");
  }

  // Translate the component category labels
  // These will only translate on initial load
  const componentCategoryTitles = document.querySelectorAll<HTMLElement>(
    "button[class*='ComponentList-title'] > div"
  );
  if (componentCategoryTitles?.length) {
    componentCategoryTitles.forEach((title) => {
      if (title.innerText === "STANDARD SECTIONS") {
        title.innerText = pt(
          "categories.standardSections",
          "Standard Sections"
        ).toUpperCase();
      } else if (title.innerText === "OTHER") {
        title.innerText = pt("categories.other", "Other").toUpperCase();
      }
    });
  }
};

// Puck's sidebar title uses the component type's label. Update the existing title for named instances.
const syncInspectorTitle = (
  title: string,
  selectedAtRoot: boolean
): (() => void) | undefined => {
  const rightSidebar = document.querySelector("[class*='_Sidebar--right_']");
  if (!rightSidebar) {
    return;
  }

  const sync = (): void => {
    const headingText = rightSidebar.querySelector(
      "[class*='_SidebarSection-heading'] > h2"
    )?.firstChild;
    if (
      headingText?.nodeType === Node.TEXT_NODE &&
      headingText.nodeValue !== title
    ) {
      headingText.nodeValue = title;
    }
    if (selectedAtRoot) {
      const breadcrumb = rightSidebar.querySelector(
        "div[class*='_SidebarSection-breadcrumb'] button"
      )?.firstChild;
      const page = pt("page", "Page");
      if (
        breadcrumb?.nodeType === Node.TEXT_NODE &&
        breadcrumb.nodeValue !== page
      ) {
        breadcrumb.nodeValue = page;
      }
    }
  };

  sync();
  const observer = new MutationObserver(sync);
  observer.observe(rightSidebar, {
    characterData: true,
    childList: true,
    subtree: true,
  });

  return (): void => observer.disconnect();
};
