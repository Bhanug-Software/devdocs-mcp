import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import {
  StdioClientTransport,
  getDefaultEnvironment,
} from "@modelcontextprotocol/sdk/client/stdio.js";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";

const CLIENT_INFO = { name: "devdocs-mcp", version: "1.0.0" };
const CONTEXT7_PACKAGE = "@upstash/context7-mcp";

export interface Context7Options {
  apiKey?: string;
}

export interface ToolSummary {
  name: string;
  description: string;
  inputs: string[];
}

/**
 * Starts the Context7 MCP server as a child process and connects to it over stdio.
 * Only safe default env vars (PATH, HOME, ...) are passed on, plus the Context7 key if set,
 * so other secrets such as the OpenAI key never reach the server process.
 */
export async function connectToContext7(options: Context7Options = {}): Promise<Client> {
  const env = getDefaultEnvironment();
  if (options.apiKey) {
    env.CONTEXT7_API_KEY = options.apiKey;
  }

  const transport = new StdioClientTransport({
    command: "npx",
    args: ["-y", CONTEXT7_PACKAGE],
    env,
  });

  const client = new Client(CLIENT_INFO);
  await client.connect(transport);
  return client;
}

/** Returns Context7's full tool definitions, including each tool's input schema. */
export async function listTools(client: Client): Promise<Tool[]> {
  const { tools } = await client.listTools();
  return tools;
}

export async function listToolSummaries(client: Client): Promise<ToolSummary[]> {
  const tools = await listTools(client);
  return tools.map((tool) => ({
    name: tool.name,
    description: tool.description ?? "",
    inputs: Object.keys(tool.inputSchema.properties ?? {}),
  }));
}
