import { describe, expect, it } from "vitest";
import { OFF_TOPIC_REPLY, SYSTEM_PROMPT } from "./system.js";

describe("SYSTEM_PROMPT", () => {
  it("limits the assistant to programming topics", () => {
    expect(SYSTEM_PROMPT).toContain("Only answer questions about programming");
  });

  it("tells the model the exact reply for off-topic questions", () => {
    expect(SYSTEM_PROMPT).toContain(OFF_TOPIC_REPLY);
  });

  it("tells the model to use the Context7 tools for library questions", () => {
    expect(SYSTEM_PROMPT).toContain("Use the Context7 tools");
  });
});
