import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { describe, expect, it } from "vitest";
import { toOpenAITools } from "./tools.js";

const resolveLibraryId: Tool = {
  name: "resolve-library-id",
  description: "Resolves a library name to a Context7 library ID.",
  inputSchema: {
    type: "object",
    properties: {
      libraryName: { type: "string" },
      query: { type: "string" },
    },
    required: ["libraryName", "query"],
  },
};

describe("toOpenAITools", () => {
  it("converts an MCP tool into an OpenAI function tool", () => {
    const [tool] = toOpenAITools([resolveLibraryId]);

    expect(tool).toEqual({
      type: "function",
      name: "resolve-library-id",
      description: "Resolves a library name to a Context7 library ID.",
      parameters: resolveLibraryId.inputSchema,
      strict: false,
    });
  });

  it("renames inputSchema to parameters without changing the schema", () => {
    const [tool] = toOpenAITools([resolveLibraryId]);

    expect(tool.parameters).toBe(resolveLibraryId.inputSchema);
    expect(tool).not.toHaveProperty("inputSchema");
  });

  it("uses an empty description when the MCP tool has none", () => {
    const [tool] = toOpenAITools([
      { name: "no-description", inputSchema: { type: "object" } },
    ]);

    expect(tool.description).toBe("");
  });

  it("converts every tool and keeps their order", () => {
    const queryDocs: Tool = { name: "query-docs", inputSchema: { type: "object" } };

    const tools = toOpenAITools([resolveLibraryId, queryDocs]);

    expect(tools.map((tool) => tool.name)).toEqual(["resolve-library-id", "query-docs"]);
  });

  it("returns an empty list when there are no tools", () => {
    expect(toOpenAITools([])).toEqual([]);
  });
});
