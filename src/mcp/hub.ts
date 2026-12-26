import type { Client } from "@modelcontextprotocol/sdk/client/index.js";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { labelToolName, parseToolName } from "./tool-names.js";

/** The parts of an MCP client the hub uses. A real Client fits; tests pass fakes. */
export type ServerClient = Pick<Client, "listTools" | "callTool" | "close">;

/** A tool call from the model, with the labeled tool name. */
export interface ToolCall {
  name: string;
  arguments?: Record<string, unknown>;
}

/** What a tool call returns, as the MCP SDK defines it. */
export type ToolResult = Awaited<ReturnType<Client["callTool"]>>;

/** What the agent needs to run tools: one method, however many servers there are. */
export interface ToolCaller {
  callTool(call: ToolCall): Promise<ToolResult>;
}

/**
 * The switchboard between the agent and several MCP servers.
 * It lists every server's tools under labeled names ("docmind__search_documents")
 * and sends each tool call to the server that owns the tool.
 */
export class McpHub implements ToolCaller {
  private readonly servers = new Map<string, ServerClient>();

  /** Adds a connected server under a short name, e.g. "docmind". */
  add(name: string, client: ServerClient): void {
    if (!name || name.includes("__")) {
      throw new Error(`Server name must be non-empty and must not contain "__": ${name}`);
    }
    if (this.servers.has(name)) {
      throw new Error(`A server named "${name}" was already added.`);
    }
    this.servers.set(name, client);
  }

  /** The names of the connected servers, in the order they were added. */
  get serverNames(): string[] {
    return [...this.servers.keys()];
  }

  /** Every server's tools in one list, each name labeled with its server. */
  async listTools(): Promise<Tool[]> {
    const all: Tool[] = [];
    for (const [server, client] of this.servers) {
      const { tools } = await client.listTools();
      for (const tool of tools) {
        all.push({ ...tool, name: labelToolName(server, tool.name) });
      }
    }
    return all;
  }

  /** Reads the label on a tool call and sends the call, unlabeled, to that server. */
  async callTool(call: ToolCall): Promise<ToolResult> {
    const { server, tool } = parseToolName(call.name);
    const client = this.servers.get(server);
    if (!client) {
      throw new Error(`No connected server "${server}" for tool ${call.name}.`);
    }
    return client.callTool({ name: tool, arguments: call.arguments });
  }

  /** Closes every server, even if closing one of them fails. */
  async close(): Promise<void> {
    await Promise.allSettled([...this.servers.values()].map((client) => client.close()));
  }
}
