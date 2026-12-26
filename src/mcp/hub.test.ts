import { describe, expect, it, vi } from "vitest";
import { McpHub, type ServerClient } from "./hub.js";

/** A fake MCP server with the given tool names. Nothing real is started. */
function fakeServer(toolNames: string[]) {
  const callTool = vi.fn().mockResolvedValue({ content: [{ type: "text", text: "ok" }] });
  const close = vi.fn().mockResolvedValue(undefined);
  const listTools = vi.fn().mockResolvedValue({
    tools: toolNames.map((name) => ({
      name,
      description: `${name} tool`,
      inputSchema: { type: "object", properties: {} },
    })),
  });
  return { client: { listTools, callTool, close } as unknown as ServerClient, callTool, close };
}

function hubWithTwoServers() {
  const context7 = fakeServer(["resolve-library-id", "query-docs"]);
  const docmind = fakeServer(["search_documents"]);
  const hub = new McpHub();
  hub.add("context7", context7.client);
  hub.add("docmind", docmind.client);
  return { hub, context7, docmind };
}

describe("McpHub", () => {
  it("lists every server's tools with labeled names, keeping the rest of each tool", async () => {
    const { hub } = hubWithTwoServers();

    const tools = await hub.listTools();

    expect(tools.map((t) => t.name)).toEqual([
      "context7__resolve-library-id",
      "context7__query-docs",
      "docmind__search_documents",
    ]);
    expect(tools[2]?.description).toBe("search_documents tool");
  });

  it("sends a call to the server named in its label, with the real tool name", async () => {
    const { hub, context7, docmind } = hubWithTwoServers();

    const result = await hub.callTool({
      name: "docmind__search_documents",
      arguments: { query: "staging" },
    });

    expect(docmind.callTool).toHaveBeenCalledWith({
      name: "search_documents",
      arguments: { query: "staging" },
    });
    expect(context7.callTool).not.toHaveBeenCalled();
    expect(result.content).toEqual([{ type: "text", text: "ok" }]);
  });

  it("throws a clear error for a tool of a server that is not connected", async () => {
    const { hub } = hubWithTwoServers();

    await expect(hub.callTool({ name: "github__search", arguments: {} })).rejects.toThrow(
      'No connected server "github"',
    );
  });

  it("refuses a second server with the same name, or a name containing __", () => {
    const hub = new McpHub();
    hub.add("docmind", fakeServer([]).client);

    expect(() => hub.add("docmind", fakeServer([]).client)).toThrow("already added");
    expect(() => hub.add("doc__mind", fakeServer([]).client)).toThrow('must not contain "__"');
  });

  it("closes every server, even when one fails to close", async () => {
    const { hub, context7, docmind } = hubWithTwoServers();
    context7.close.mockRejectedValueOnce(new Error("already gone"));

    await hub.close();

    expect(context7.close).toHaveBeenCalled();
    expect(docmind.close).toHaveBeenCalled();
  });

  it("knows which servers are connected", () => {
    expect(hubWithTwoServers().hub.serverNames).toEqual(["context7", "docmind"]);
  });
});
