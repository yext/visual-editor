import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTempRoot } from "../../internal/sectionLibraryValidation/testUtils.ts";
import { runCli } from "../yextve.ts";

const revisionPath =
  "sectionLibraries/test-library/revisions/019c9cb5-0bc5-76cd-848c-25657b850a8f";
const revisionName = `accounts/123/${revisionPath}`;
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("YEXT_UNIVERSE", "production");
  vi.stubEnv("YEXT_API_KEY", "test-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("yextve logs", () => {
  it("fetches raw logs for the active API account and honors --universe", async () => {
    const buildLogs = "Compilation started.\nFailed to resolve import.";
    fetchMock.mockResolvedValueOnce(
      Response.json({ meta: { errors: [] }, response: { buildLogs } })
    );

    const result = await invoke([revisionName, "--universe", "sbx"]);

    expect(result).toEqual({ exitCode: 0, stdout: buildLogs, stderr: "" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, request] = fetchMock.mock.calls[0];
    expect(url.toString()).toBe(
      `https://sbx-api.yextapis.com/v2/accounts/me/${revisionPath}/buildLogs?v=20260819&api_key=test-key`
    );
    expect(request?.method).toBe("GET");
  });

  it("reads credentials from .yextrc and uses the revision account's partition", async () => {
    vi.stubEnv("YEXT_UNIVERSE", undefined);
    vi.stubEnv("YEXT_API_KEY", undefined);
    const rootDir = createTempRoot();
    const configPath = path.join(rootDir, ".yextrc");
    const credentials = "universe: production\napiKey: saved-key\n";
    fs.writeFileSync(configPath, credentials);
    fetchMock.mockResolvedValueOnce(
      Response.json({
        meta: { errors: [] },
        response: { buildLogs: "Build complete.\n" },
      })
    );

    const result = await invoke(
      [`accounts/100000123/${revisionPath}`],
      rootDir
    );

    expect(result).toEqual({
      exitCode: 0,
      stdout: "Build complete.\n",
      stderr: "",
    });
    const [url] = fetchMock.mock.calls[0];
    expect(new URL(url.toString()).hostname).toBe("api.eu.yextapis.com");
    expect(new URL(url.toString()).searchParams.get("api_key")).toBe(
      "saved-key"
    );
    expect(fs.readFileSync(configPath, "utf8")).toBe(credentials);
  });

  it("reports when the API has no saved logs", async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ meta: { errors: [] }, response: {} })
    );

    expect(await invoke([revisionName])).toEqual({
      exitCode: 0,
      stdout: "",
      stderr: "No build logs are available for this revision.\n",
    });
  });

  it("reports when the build is still running", async () => {
    const message =
      "build logs are only available after the revision build has completed";
    fetchMock.mockResolvedValueOnce(
      Response.json(
        {
          meta: { errors: [{ code: 104001, message }] },
          response: {},
        },
        { status: 400 }
      )
    );

    expect(await invoke([revisionName])).toEqual({
      exitCode: 1,
      stdout: "",
      stderr: `error: ${message}\n`,
    });
  });

  it.each([[], ["../buildLogs"], [revisionName, revisionName]])(
    "rejects invalid revision arguments %j before making an API request",
    async (...args) => {
      const result = await invoke(args);

      expect(result.exitCode).toBe(2);
      expect(result.stderr).toContain(
        "Provide one full Section Library revision name."
      );
      expect(fetchMock).not.toHaveBeenCalled();
    }
  );
});

async function invoke(args: string[], rootDir = createTempRoot()) {
  let stdout = "";
  let stderr = "";
  const exitCode = await runCli(
    ["logs", ...args],
    {
      stdout: {
        isTTY: false,
        write: (value: string) => {
          stdout += value;
          return true;
        },
      },
      stderr: {
        isTTY: false,
        write: (value: string) => {
          stderr += value;
          return true;
        },
      },
    },
    rootDir
  );
  return { exitCode, stdout, stderr };
}
