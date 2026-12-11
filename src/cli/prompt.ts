import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

export interface Prompt {
  /** Shows the text and waits for one line. Returns null once input has ended (e.g. Ctrl+D). */
  ask(text: string): Promise<string | null>;
  /** Stops reading from the terminal so the app can exit. */
  close(): void;
}

/**
 * Opens ONE terminal reader for the whole chat session.
 * Creating a new reader per question loses typed-ahead lines and can hang once input ends.
 */
export function createPrompt(): Prompt {
  const rl = readline.createInterface({ input, output });
  const closed = new Promise<null>((resolve) => rl.once("close", () => resolve(null)));
  let isClosed = false;
  rl.once("close", () => {
    isClosed = true;
  });

  return {
    async ask(text) {
      if (isClosed) {
        return null;
      }
      const answer = await Promise.race([rl.question(text), closed]);
      return answer === null ? null : answer.trim();
    },
    close() {
      rl.close();
    },
  };
}
