import "dotenv/config";

export interface AppConfig {
  openaiApiKey: string;
  context7ApiKey?: string;
}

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
    context7ApiKey: process.env.CONTEXT7_API_KEY || undefined,
  };
}
