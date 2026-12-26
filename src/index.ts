import OpenAI from "openai";
import { Agent } from "./agent.js";
import { askSafely } from "./chat.js";
import { createPrompt } from "./cli/prompt.js";
import { loadConfig } from "./config.js";
import { connectServers } from "./mcp/connect.js";
import { toOpenAITools } from "./openai/tools.js";
import { buildSystemPrompt } from "./prompts/system.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const hub = await connectServers(config);
  const prompt = createPrompt();

  try {
    const hasDocmind = hub.serverNames.includes("docmind");
    const openaiTools = toOpenAITools(await hub.listTools());
    const openai = new OpenAI({ apiKey: config.openaiApiKey });
    const agent = new Agent({
      openai,
      model: config.openaiModel,
      instructions: buildSystemPrompt({ docmind: hasDocmind }),
      tools: openaiTools,
      mcp: hub,
    });

    console.log(`Connected to: ${hub.serverNames.join(", ")}.`);
    console.log(
      hasDocmind
        ? 'Ask about any library or your own documents. Type "exit" to quit.'
        : 'Ask about any library. Type "exit" to quit.',
    );

    while (true) {
      const question = await prompt.ask("\nYou: ");

      // null = input ended (Ctrl+D); "exit" = the user wants to leave
      if (question === null || question.toLowerCase() === "exit") {
        break;
      }
      if (!question) {
        continue;
      }

      const answer = await askSafely(agent, question);
      console.log(`\n${answer}`);
    }

    console.log("Bye!");
  } finally {
    prompt.close();
    await hub.close();
  }
}

main().catch((error: unknown) => {
  console.error("Fatal:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
