import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import {
  StdioClientTransport,
  getDefaultEnvironment,
} from "@modelcontextprotocol/sdk/client/stdio.js";

const CLIENT_INFO = { name: "devdocs-mcp", version: "1.0.0" };

/** How to start one MCP server as a child process. */
export interface ServerSpec {
  /** Short name, e.g. "context7" or "docmind". */
  name: string;
  /** The program to run, e.g. "npx" or "uv". */
  command: string;
  /** The arguments passed to that program. */
  args: string[];
  /** Extra environment variables this server needs, on top of the safe defaults. */
  env?: Record<string, string>;
  /** Hide the server's own log output (its stderr) so it doesn't fill the chat. */
  quiet?: boolean;
}

/** Context7: up-to-date public library docs. */
export function context7Server(apiKey?: string): ServerSpec {
  return {
    name: "context7",
    command: "npx",
    args: ["-y", "@upstash/context7-mcp"],
    env: apiKey ? { CONTEXT7_API_KEY: apiKey } : {},
  };
}

/** DocMind: the user's own PDFs. DocMind reads its own .env, so it needs no keys from here. */
export function docmindServer(docmindDir: string): ServerSpec {
  return {
    name: "docmind",
    command: "uv",
    args: ["--directory", docmindDir, "run", "python", "mcp_server.py"],
    quiet: true,
  };
}

/**
 * The environment a server is started with: only safe defaults (PATH, HOME, ...)
 * plus the variables that server needs. Other secrets, such as the OpenAI key,
 * never reach a server process.
 */
export function serverEnvironment(spec: ServerSpec): Record<string, string> {
  return { ...getDefaultEnvironment(), ...spec.env };
}

/** Starts an MCP server as a child process and connects to it over stdio. */
export async function connectToServer(spec: ServerSpec): Promise<Client> {
  const transport = new StdioClientTransport({
    command: spec.command,
    args: spec.args,
    env: serverEnvironment(spec),
    stderr: spec.quiet ? "ignore" : "inherit",
  });

  const client = new Client(CLIENT_INFO);
  await client.connect(transport);
  return client;
}
