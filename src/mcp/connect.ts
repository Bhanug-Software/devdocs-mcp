import type { AppConfig } from "../config.js";
import { McpHub, type ServerClient } from "./hub.js";
import { connectToServer, context7Server, docmindServer, type ServerSpec } from "./servers.js";

/** Starts one server and returns its connection. Tests pass a fake. */
export type ConnectFn = (spec: ServerSpec) => Promise<ServerClient>;

/**
 * Starts the MCP servers and puts them in one hub.
 * - Context7 is required: if it cannot start, this throws.
 * - DocMind is optional: it starts only when DOCMIND_DIR is set, and if it fails,
 *   a warning is shown and the app continues with Context7 only.
 */
export async function connectServers(
  config: Pick<AppConfig, "context7ApiKey" | "docmindDir">,
  connect: ConnectFn = connectToServer,
  warn: (message: string) => void = console.warn,
): Promise<McpHub> {
  const hub = new McpHub();

  const context7 = context7Server(config.context7ApiKey);
  hub.add(context7.name, await connect(context7));

  if (config.docmindDir) {
    const docmind = docmindServer(config.docmindDir);
    try {
      hub.add(docmind.name, await connect(docmind));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      warn(
        `DocMind is not available (${reason}). Check that DOCMIND_DIR (${config.docmindDir}) ` +
          "is DocMind's folder and that uv is installed. Continuing with Context7 only.",
      );
    }
  }

  return hub;
}
