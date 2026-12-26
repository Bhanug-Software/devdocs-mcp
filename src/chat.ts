import type { Agent } from "./agent.js";
import { errorMessage } from "./errors.js";

/**
 * Answers one question. If it fails (network, rate limit, bad key, too many rounds),
 * returns a friendly message instead of throwing, so one failed question
 * doesn't end the whole chat.
 */
export async function askSafely(agent: Pick<Agent, "ask">, question: string): Promise<string> {
  try {
    return await agent.ask(question);
  } catch (error) {
    return `Sorry, that question failed: ${errorMessage(error)}\nYou can ask again.`;
  }
}
