import { describe, expect, it } from "vitest";
import { labelToolName, parseToolName } from "./tool-names.js";

describe("labelToolName", () => {
  it("puts the server name and __ in front of the tool name", () => {
    expect(labelToolName("docmind", "search_documents")).toBe("docmind__search_documents");
    expect(labelToolName("context7", "query-docs")).toBe("context7__query-docs");
  });
});

describe("parseToolName", () => {
  it("splits a labeled name into server and tool", () => {
    expect(parseToolName("docmind__search_documents")).toEqual({
      server: "docmind",
      tool: "search_documents",
    });
  });

  it("splits at the first __, so a tool name may contain __", () => {
    expect(parseToolName("docmind__odd__name")).toEqual({ server: "docmind", tool: "odd__name" });
  });

  it("gives back exactly what labelToolName put together", () => {
    const labeled = labelToolName("context7", "resolve-library-id");

    expect(parseToolName(labeled)).toEqual({ server: "context7", tool: "resolve-library-id" });
  });

  it.each(["search_documents", "__search_documents", "docmind__", ""])(
    "throws a clear error for a name without a proper label: %j",
    (name) => {
      expect(() => parseToolName(name)).toThrow("Tool name has no server label");
    },
  );
});
