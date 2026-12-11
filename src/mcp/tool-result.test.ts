import { describe, expect, it } from "vitest";
import { toolResultToText } from "./tool-result.js";

describe("toolResultToText", () => {
  it("returns the text of a single text part", () => {
    const content = [{ type: "text", text: "ID: /vercel/next.js" }];

    expect(toolResultToText(content)).toBe("ID: /vercel/next.js");
  });

  it("joins several text parts with new lines", () => {
    const content = [
      { type: "text", text: "First part" },
      { type: "text", text: "Second part" },
    ];

    expect(toolResultToText(content)).toBe("First part\nSecond part");
  });

  it("turns non-text parts into JSON so nothing is lost", () => {
    const content = [
      { type: "text", text: "Docs:" },
      { type: "image", data: "abc", mimeType: "image/png" },
    ];

    expect(toolResultToText(content)).toBe(
      'Docs:\n{"type":"image","data":"abc","mimeType":"image/png"}',
    );
  });

  it("uses an empty string for a text part with no text", () => {
    const content = [{ type: "text" }];

    expect(toolResultToText(content)).toBe("");
  });

  it("returns an empty string for an empty list", () => {
    expect(toolResultToText([])).toBe("");
  });

  it("turns content that is not a list into JSON instead of crashing", () => {
    expect(toolResultToText({ error: "unexpected" })).toBe('{"error":"unexpected"}');
  });

  it("always returns a string, even when the content is missing", () => {
    expect(toolResultToText(undefined)).toBe("");
  });
});
