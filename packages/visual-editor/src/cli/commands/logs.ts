import { defineYextVECommand } from "../command.ts";
import { resolveBuildLogsConfig } from "./internal/deploy/config.ts";
import { getSectionLibraryRevisionBuildLogs } from "./internal/deploy/sectionLibraryApi.ts";

const usage = `Usage:
  yextve logs <revision-name> [-u <universe>]

Fetch completed build logs for accounts/<account-id>/sectionLibraries/<library-id>/revisions/<revision-id>.

Options:
  -u, --universe <universe>        Override the Yext environment from YEXT_UNIVERSE or .yextrc.
  -h, --help                       Show this help.

Use YEXT_API_KEY or .yextrc to set an API key with Section Library read access.
`;

const revisionNamePattern =
  /^accounts\/(\d+)\/sectionLibraries\/[a-z][a-z0-9_-]*\/revisions\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const logsCmd = defineYextVECommand({
  usage,
  parseArgsConfig: {
    strict: true,
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" },
      universe: { type: "string", short: "u" },
    },
  },
  run: async (values, positionals, io, rootDir) => {
    const [revisionName] = positionals;
    const accountId = revisionName?.match(revisionNamePattern)?.[1];
    if (positionals.length !== 1 || !accountId) {
      io.stderr.write(
        `Provide one full Section Library revision name.\n\n${usage}`
      );
      return 2;
    }

    try {
      const config = resolveBuildLogsConfig(
        rootDir,
        accountId,
        values.universe
      );
      const logs = await getSectionLibraryRevisionBuildLogs(
        config,
        revisionName
      );
      if (logs) {
        io.stdout.write(logs);
      } else {
        io.stderr.write("No build logs are available for this revision.\n");
      }
      return 0;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const label = io.stderr.isTTY ? "\x1b[1;31merror:\x1b[0m" : "error:";
      io.stderr.write(`${label} ${message}\n`);
      return 1;
    }
  },
});
