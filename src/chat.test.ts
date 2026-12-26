import { describe, expect, it, vi } from "vitest";
import { askSafely } from "./chat.js";
import { errorMessage } from "./errors.js";

describe("askSafely", () => {
  it("returns the answer when the question works", async () => {
    const agent = { ask: vi.fn().mockResolvedValue("Use middleware.ts") };

    expect(await askSafely(agent, "How?")).toBe("Use middleware.ts");
    expect(agent.ask).toHaveBeenCalledWith("How?");
  });

  it("returns a friendly message with the reason when the question fails", async () => {
    const agent = { ask: vi.fn().mockRejectedValue(new Error("429 Rate limit reached")) };

    expect(await askSafely(agent, "How?")).toBe(
      "Sorry, that question failed: 429 Rate limit reached\nYou can ask again.",
    );
  });
});

describe("errorMessage", () => {
  it("reads the message of an Error, and turns anything else into text", () => {
    expect(errorMessage(new Error("boom"))).toBe("boom");
    expect(errorMessage("plain text")).toBe("plain text");
    expect(errorMessage(42)).toBe("42");
  });
});
