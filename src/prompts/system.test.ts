import { describe, expect, it } from "vitest";
import { OFF_TOPIC_REPLY, SYSTEM_PROMPT, buildSystemPrompt } from "./system.js";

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

describe("buildSystemPrompt", () => {
  it("without DocMind, gives exactly the original Context7-only prompt", () => {
    const original = [
      "You are a helpful assistant for developers.",
      "Only answer questions about programming, libraries, frameworks, APIs, and developer tools.",
      `For anything else, reply exactly: "${OFF_TOPIC_REPLY}"`,
      "Use the Context7 tools to get up-to-date documentation before answering questions about a library, framework, or API.",
      "Give complete, runnable code examples, including all imports and any config files needed.",
      "After the code, briefly explain the key parts.",
    ].join("\n");

    expect(buildSystemPrompt({ docmind: false })).toBe(original);
    expect(SYSTEM_PROMPT).toBe(original);
  });

  it("without DocMind, does not mention DocMind", () => {
    expect(buildSystemPrompt({ docmind: false })).not.toContain("DocMind");
  });

  it("with DocMind, allows questions about the user's own documents", () => {
    expect(buildSystemPrompt({ docmind: true })).toContain(
      "or questions about the user's own documents",
    );
  });

  it("with DocMind, says when to use its tools, to cite the document, and not to guess", () => {
    const prompt = buildSystemPrompt({ docmind: true });

    expect(prompt).toContain("The DocMind tools search the user's own documents");
    expect(prompt).toContain("docmind__list_documents");
    expect(prompt).toContain("name the document you used");
    expect(prompt).toContain("don't guess");
  });

  it("with DocMind, keeps the off-topic rule and the Context7 rule", () => {
    const prompt = buildSystemPrompt({ docmind: true });

    expect(prompt).toContain(OFF_TOPIC_REPLY);
    expect(prompt).toContain("Use the Context7 tools");
  });
});
