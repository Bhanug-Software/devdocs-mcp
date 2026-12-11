import OpenAI from "openai";
import { Agent } from "./agent.js";
import { createPrompt } from "./cli/prompt.js";
import { loadConfig } from "./config.js";
import { connectToContext7, listTools } from "./mcp/context7.js";
import { toOpenAITools } from "./openai/tools.js";
import { SYSTEM_PROMPT } from "./prompts/system.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const client = await connectToContext7({ apiKey: config.context7ApiKey });
  const prompt = createPrompt();

  try {
    const openaiTools = toOpenAITools(await listTools(client));
    const openai = new OpenAI({ apiKey: config.openaiApiKey });
    const agent = new Agent({
      openai,
      model: config.openaiModel,
      instructions: SYSTEM_PROMPT,
      tools: openaiTools,
      mcp: client,
    });

    console.log('Connected to Context7. Ask about any library. Type "exit" to quit.');

    while (true) {
      const question = await prompt.ask("\nYou: ");

      // null = input ended (Ctrl+D); "exit" = the user wants to leave
      if (question === null || question.toLowerCase() === "exit") {
        break;
      }
      if (!question) {
        continue;
      }

      const answer = await agent.ask(question);
      console.log(`\n${answer}`);
    }

    console.log("Bye!");
  } finally {
    prompt.close();
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error("Fatal:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
