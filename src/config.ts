import "dotenv/config";

export interface AppConfig {
  openaiApiKey: string;
  openaiModel: string;
  context7ApiKey?: string;
  /** DocMind's project folder. When set, the agent can also search the user's own documents. */
  docmindDir?: string;
}

const DEFAULT_OPENAI_MODEL = "gpt-5.4-mini";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Copy .env.example to .env and set it.`,
    );
  }
  return value;
}

export function loadConfig(): AppConfig {
  return {
    openaiApiKey: requireEnv("OPENAI_API_KEY"),
    openaiModel: process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL,
    context7ApiKey: process.env.CONTEXT7_API_KEY || undefined,
    docmindDir: process.env.DOCMIND_DIR || undefined,
  };
}
