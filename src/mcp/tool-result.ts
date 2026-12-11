/** Turns an MCP tool result's content list into plain text for OpenAI. */
export function toolResultToText(content: unknown): string {
  if (!Array.isArray(content)) {
    // JSON.stringify(undefined) returns undefined, so fall back to "" to always return text
    return JSON.stringify(content) ?? "";
  }
  return content
    .map((part: { type?: string; text?: string }) =>
      part.type === "text" ? (part.text ?? "") : JSON.stringify(part),
    )
    .join("\n");
}
