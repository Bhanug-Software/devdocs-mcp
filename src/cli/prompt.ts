import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

/** Asks the user a question in the terminal and returns what they typed. */
export async function askQuestion(prompt: string): Promise<string> {
  const rl = readline.createInterface({ input, output });
  try {
    const answer = await rl.question(prompt);
    return answer.trim();
  } finally {
    rl.close();
  }
}
