import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import type { FunctionTool } from "openai/resources/responses/responses";

/**
 * Converts MCP tool definitions into OpenAI Responses API function tools.
 * MCP calls the input schema `inputSchema`; OpenAI calls it `parameters`
 * and also needs `type` and `strict`.
 */
export function toOpenAITools(mcpTools: Tool[]): FunctionTool[] {
  return mcpTools.map((tool) => ({
    type: "function",
    name: tool.name,
    description: tool.description ?? "",
    parameters: tool.inputSchema,
    // Context7 has optional inputs (e.g. language), which strict mode does not allow.
    strict: false,
  }));
}
