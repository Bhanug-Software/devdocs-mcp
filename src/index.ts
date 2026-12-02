// Part 1: Imports
import "dotenv/config";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import {
  StdioClientTransport,
  getDefaultEnvironment,
} from "@modelcontextprotocol/sdk/client/stdio.js";

// Temporary check: did .env load? (prints yes/no, never the key itself)
console.log("OpenAI key loaded:", process.env.OPENAI_API_KEY ? "yes" : "no");

// Part 2: Transport (how to start Context7)
const env: Record<string, string> = { ...getDefaultEnvironment() };
if (process.env.CONTEXT7_API_KEY) {
  env.CONTEXT7_API_KEY = process.env.CONTEXT7_API_KEY;
}

const transport = new StdioClientTransport({
  command: "npx",
  args: ["-y", "@upstash/context7-mcp"],
  env,
});

console.log("Transport ready (Context7 not started yet)");

// Part 3: Create the client and connect
const mcp = new Client({ name: "devdocs-mcp", version: "1.0.0" });

await mcp.connect(transport);
console.log("✅ Connected to Context7");

// Part 4: Ask Context7 which tools it has
const { tools } = await mcp.listTools();

for (const tool of tools) {
  const inputs = Object.keys(tool.inputSchema.properties ?? {});
  console.log(`\n🔧 ${tool.name}`);
  console.log(`   Inputs: ${inputs.join(", ")}`);
}

// Part 5: Close the connection (stops Context7 so the app can exit)
await mcp.close();
console.log("\n👋 Connection closed");
