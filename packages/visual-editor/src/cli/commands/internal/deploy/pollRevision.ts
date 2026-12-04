import ora from "ora";
import type { DeployConfig } from "./config.ts";
import {
  getSectionLibraryRevision,
  sectionLibraryRevisionNamePattern,
  type SectionLibraryRevision,
} from "./sectionLibraryApi.ts";

const BUILD_SUCCESS_STATUS = "STATUS_BUILD_SUCCEEDED";
const BUILD_PROCESSING_STATUS = "STATUS_BUILD_PROCESSING";
const REVISION_POLLING_TEXT = "Waiting for Section Library Revision build...";

export async function pollRevision(
  config: DeployConfig,
  revisionName: string,
  verbose: boolean,
  isInteractive: boolean
): Promise<void> {
  const pollingIntervalMs = isInteractive ? 10_000 : 30_000;
  let lastStatus = BUILD_PROCESSING_STATUS;
  let revision: SectionLibraryRevision | undefined;
  const startedAt = Date.now();
  const spinner = ora(REVISION_POLLING_TEXT).start();
  const spinnerTimer = setInterval(() => {
    const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
    spinner.text = `${REVISION_POLLING_TEXT} ${formatElapsed(elapsedSeconds)} elapsed (expected build time: 5-10 minutes)`;
  }, 1000);
  try {
    while (lastStatus === BUILD_PROCESSING_STATUS) {
      revision = await getSectionLibraryRevision(
        config,
        revisionName,
        verbose,
        true
      );
      lastStatus = revision.status;

      if (lastStatus === BUILD_PROCESSING_STATUS) {
        await new Promise((resolve) => setTimeout(resolve, pollingIntervalMs));
      }
    }
  } catch (error) {
    spinner.fail("Section Library Revision build failed.");
    throw error;
  } finally {
    clearInterval(spinnerTimer);
  }

  if (revision?.status === BUILD_SUCCESS_STATUS) {
    const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
    const revisionId = revision.name.split("/").pop();
    spinner.succeed(
      `Section Library Revision ${revisionId} build succeeded after ${formatElapsed(elapsedSeconds)}.`
    );
  } else {
    const message = `Section Library Revision failed with status ${lastStatus}.`;
    spinner.fail(message);
    if (!sectionLibraryRevisionNamePattern.test(revisionName)) {
      throw new Error(message);
    }
    throw new Error(
      `${message}\nTo fetch build logs, run\n  npx yextve logs ${revisionName} --universe ${config.universe}`
    );
  }
}

function formatElapsed(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes ? `${minutes}m` : ""}${seconds % 60}s`;
}
