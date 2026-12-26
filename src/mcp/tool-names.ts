/**
 * Tool names are labeled with their server, e.g. "docmind__search_documents",
 * so tools from several MCP servers can share one list without clashing,
 * and each call can be sent back to the server that owns the tool.
 */
const SEPARATOR = "__";

/** "docmind" + "search_documents" → "docmind__search_documents" */
export function labelToolName(server: string, tool: string): string {
  return `${server}${SEPARATOR}${tool}`;
}

/** "docmind__search_documents" → { server: "docmind", tool: "search_documents" } */
export function parseToolName(labeled: string): { server: string; tool: string } {
  // The first "__" ends the server name. Server names never contain "__"; tool names may.
  const i = labeled.indexOf(SEPARATOR);
  const tool = labeled.slice(i + SEPARATOR.length);

  if (i <= 0 || tool === "") {
    throw new Error(`Tool name has no server label: ${labeled}`);
  }

  return { server: labeled.slice(0, i), tool };
}
