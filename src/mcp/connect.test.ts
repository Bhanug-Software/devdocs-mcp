import { describe, expect, it, vi } from "vitest";
import { connectServers, type ConnectFn } from "./connect.js";
import type { ServerClient } from "./hub.js";

/** A fake connection. Nothing real is started. */
function fakeClient(): ServerClient {
  return {
    listTools: vi.fn().mockResolvedValue({ tools: [] }),
    callTool: vi.fn(),
    close: vi.fn().mockResolvedValue(undefined),
  } as unknown as ServerClient;
}

/** A fake connect function. Servers named in `failing` refuse to start. */
function fakeConnect(failing: string[] = []) {
  return vi.fn<ConnectFn>(async (spec) => {
    if (failing.includes(spec.name)) {
      throw new Error(`${spec.name} could not start`);
    }
    return fakeClient();
  });
}

describe("connectServers", () => {
  it("connects only Context7 when DOCMIND_DIR is not set", async () => {
    const connect = fakeConnect();

    const hub = await connectServers({ docmindDir: undefined }, connect, vi.fn());

    expect(hub.serverNames).toEqual(["context7"]);
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("connects Context7 and DocMind when DOCMIND_DIR is set", async () => {
    const connect = fakeConnect();

    const hub = await connectServers({ docmindDir: "/path/to/docmind" }, connect, vi.fn());

    expect(hub.serverNames).toEqual(["context7", "docmind"]);
    expect(connect.mock.calls[1]?.[0].args).toContain("/path/to/docmind");
  });

  it("warns and continues with Context7 when DocMind cannot start", async () => {
    const warn = vi.fn();

    const hub = await connectServers(
      { docmindDir: "/path/to/docmind" },
      fakeConnect(["docmind"]),
      warn,
    );

    expect(hub.serverNames).toEqual(["context7"]);
    expect(warn).toHaveBeenCalledWith(
      "DocMind is not available (docmind could not start). Check that DOCMIND_DIR " +
        "(/path/to/docmind) is DocMind's folder and that uv is installed. " +
        "Continuing with Context7 only.",
    );
  });

  it("stops with the error when Context7 cannot start", async () => {
    await expect(
      connectServers({ docmindDir: undefined }, fakeConnect(["context7"]), vi.fn()),
    ).rejects.toThrow("context7 could not start");
  });

  it("passes the Context7 key to Context7", async () => {
    const connect = fakeConnect();

    await connectServers({ context7ApiKey: "test-context7-key" }, connect, vi.fn());

    expect(connect.mock.calls[0]?.[0].env).toEqual({ CONTEXT7_API_KEY: "test-context7-key" });
  });
});
