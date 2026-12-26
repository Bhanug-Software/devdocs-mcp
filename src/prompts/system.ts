/** Reply for questions outside the assistant's scope. Exported so tests can check it. */
export const OFF_TOPIC_REPLY =
  "I can only help with programming and library documentation questions.";

export interface PromptOptions {
  /** True when DocMind is connected, so the user's own documents can be searched. */
  docmind: boolean;
}

/** Rules for DocMind's tools, added only when DocMind is connected. */
const DOCMIND_RULES = `
The DocMind tools search the user's own documents (PDFs).
Use them when the question is about the user's documents, files, or internal guides.
Call docmind__list_documents if you are not sure what is stored.
When you answer from a document, name the document you used.
If the documents don't contain the answer, say so; don't guess.
`.trim();

/** Builds the system prompt: the rules the model follows for every question. */
export function buildSystemPrompt(options: PromptOptions): string {
  const scope = options.docmind
    ? "Only answer questions about programming, libraries, frameworks, APIs, and developer tools, or questions about the user's own documents."
    : "Only answer questions about programming, libraries, frameworks, APIs, and developer tools.";

  return [
    "You are a helpful assistant for developers.",
    scope,
    `For anything else, reply exactly: "${OFF_TOPIC_REPLY}"`,
    "Use the Context7 tools to get up-to-date documentation before answering questions about a library, framework, or API.",
    ...(options.docmind ? [DOCMIND_RULES] : []),
    "Give complete, runnable code examples, including all imports and any config files needed.",
    "After the code, briefly explain the key parts.",
  ].join("\n");
}

/** The system prompt without DocMind (Context7 only). */
export const SYSTEM_PROMPT = buildSystemPrompt({ docmind: false });
