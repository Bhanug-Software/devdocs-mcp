# AGENTS.md

## What this project is
A terminal chat app that answers programming questions.
OpenAI (Responses API) is the brain. Context7 (an MCP server) supplies up-to-date library docs.
Optionally, DocMind (a separate Python MCP server, set with `DOCMIND_DIR`) searches the user's own PDFs.

## Commands
- `npm run dev` – start the chat
- `npm test` – run the tests (Vitest)
- `npm run typecheck` – check types
- `npm run build` – build to `dist/`

## Where things are
- `src/index.ts` – chat loop (connect once, ask repeatedly, `exit` to quit)
- `src/agent.ts` – agent loop: model → tool calls → results → final answer (max 10 rounds)
- `src/mcp/servers.ts` – how to start each MCP server (`context7Server`, `docmindServer`) and `connectToServer`
- `src/mcp/connect.ts` – `connectServers`: Context7 (required) + DocMind (optional) into one hub
- `src/mcp/hub.ts` – `McpHub`: lists all servers' tools with labeled names, routes each call to its server
- `src/mcp/tool-names.ts` – `labelToolName` / `parseToolName` (`server__tool`)
- `src/mcp/tool-result.ts` – turns an MCP tool result into text
- `src/openai/tools.ts` – converts MCP tools to OpenAI tools
- `src/prompts/system.ts` – `buildSystemPrompt({ docmind })`: the system prompt, with DocMind rules only when it is connected
- `src/cli/prompt.ts` – terminal input
- `src/config.ts` – environment variables

## Rules (don't break these)
- Chain rounds with `previous_response_id`. Pushing `response.output` back into `input` fails the type check with this SDK.
- Use ONE readline for the whole chat session. One per question made the chat hang.
- Only pass safe environment variables to any MCP server (`serverEnvironment`). Never pass the OpenAI key.
- Tool names the model sees are labeled `server__tool`. The agent calls tools only through the hub, which removes the label before calling the server. Server names must not contain `__`.
- DocMind is optional: if it can't start, warn and continue with Context7. Context7 failing stops the app.
- Tests use fake OpenAI/MCP clients. Never call real APIs in tests.

## Standards
- Strict TypeScript, small functions, add tests with every change.
- Run `npm test` and `npm run typecheck` before opening a PR.

## Git flow
- Feature branch → PR → squash merge → delete branch.
- Commit prefixes: `feat:`, `fix:`, `test:`, `docs:`, `refactor:`.
