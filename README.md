# devdocs-mcp

**An AI coding assistant that answers from today's documentation, not from what the model remembered at training time.**

Ask a question about a library. The agent fetches the current, official docs through the [Model Context Protocol (MCP)](https://modelcontextprotocol.io) and answers from them, with working code.

It can also search **your own documents** (PDFs) through [DocMind](https://github.com/Bhanug-Software/docmind), a separate RAG service that is also an MCP server. The model decides, per question, whether to look in library docs, your documents, or both.

Built from scratch in **TypeScript** with the **OpenAI Responses API** and the **MCP TypeScript SDK**, using no agent framework, so every step of the tool-calling loop is visible in the code.

---

## Demo

```text
$ npm run dev
Ask a question: How do I add middleware in Next.js 15?
Converted 2 Context7 tools to OpenAI format.
[round 1] resolve-library-id {"libraryName":"Next.js","query":"Next.js 15 middleware setup ..."}
[round 2] query-docs {"libraryId":"/vercel/next.js","version":"15","query":"middleware.ts ..."}

Add a `middleware.ts` file at your project root, or in `src/` if your app uses that
directory, at the same level as `app` or `pages`.

// middleware.ts
import { NextResponse, type NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const isAuthenticated = /* check the user's session */
  if (!isAuthenticated) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: '/dashboard/:path*',
}
```

The model decided on its own to look up the library, then fetched the **version 15** docs, because the question named a version. For a general question such as *"What is 2 + 2?"*, it answers directly and calls no tools.

---

## The problem it solves

Language models learn from a snapshot of the internet. Libraries move faster than that snapshot, so models often:

- suggest APIs that were renamed or removed
- miss features added after their training cutoff
- mix up code from different major versions

devdocs-mcp gives the model a way to **look things up** before it answers, using [Context7](https://context7.com), an MCP server with up-to-date docs for thousands of libraries.

---

## How it works

```mermaid
sequenceDiagram
    actor User
    participant Agent as Agent (this app)
    participant OpenAI as OpenAI Responses API
    participant MCP as Context7 MCP server

    Agent->>MCP: connect over stdio, listTools()
    MCP-->>Agent: resolve-library-id, query-docs
    Note over Agent: convert MCP tool schemas<br/>to OpenAI function tools

    User->>Agent: "How do I add middleware in Next.js 15?"
    Agent->>OpenAI: question + tools
    OpenAI-->>Agent: function_call: resolve-library-id
    Agent->>MCP: callTool(resolve-library-id)
    MCP-->>Agent: "/vercel/next.js"
    Agent->>OpenAI: function_call_output (same call_id)
    OpenAI-->>Agent: function_call: query-docs
    Agent->>MCP: callTool(query-docs)
    MCP-->>Agent: current Next.js 15 docs
    Agent->>OpenAI: function_call_output
    OpenAI-->>Agent: final answer (no more tool calls)
    Agent-->>User: answer with code
```

1. **Connect.** The app starts the Context7 MCP server as a child process and talks to it over stdio.
2. **Discover tools.** It asks the server which tools it offers, and converts each MCP tool schema into the OpenAI function-tool format.
3. **Agent loop.** It sends the question and the tools to the model. While the model asks for tools, the agent runs each one on the MCP server and sends the result back, matched by `call_id`. When the model stops asking, its reply is the answer.

The OpenAI model decides **what** to call. The agent does the calling. The model never talks to the MCP server directly.

---

## Search your own documents (DocMind)

devdocs-mcp can connect to several MCP servers at once. With [DocMind](https://github.com/Bhanug-Software/docmind) connected, the same agent answers from public library docs **and** your own PDFs:

```text
                               ┌──► Context7 (npx)   public library docs
You ──► Agent ──► OpenAI       │
            │                  │
            └──► McpHub ───────┤
                               └──► DocMind (uv)     your own PDFs (Python, Qdrant)
```

| You ask | The model uses |
|---|---|
| "How do I add middleware in Next.js 15?" | `context7__resolve-library-id`, `context7__query-docs` |
| "What does the Kafka guide say about partitions?" | `docmind__search_documents` |
| "Write Next.js code that follows our internal guide" | both |

**How it works**

- **One hub, many servers.** `McpHub` holds a connection per server. It lists every server's tools under a labeled name, `server__tool` (for example `docmind__search_documents`), so tools from different servers can't clash, and sends each call back to the server that owns it, under its real name.
- **The prompt follows the servers.** With DocMind connected, the system prompt also allows questions about your own documents, tells the model when to use DocMind, to name the document it used, and to say so when the documents don't hold the answer.
- **DocMind is optional.** Without `DOCMIND_DIR`, the app runs on Context7 only, exactly as before. If DocMind can't start, the app prints a warning and continues with Context7.

**Turn it on**

1. Set up [DocMind](https://github.com/Bhanug-Software/docmind) (it has its own `.env` with its keys) and start its database: `docker compose up -d qdrant`.
2. Add its folder to this project's `.env`:
   ```bash
   DOCMIND_DIR=/absolute/path/to/docmind
   ```
3. `npm run dev`. The app prints `Connected to: context7, docmind.`

devdocs-mcp starts DocMind itself (`uv --directory $DOCMIND_DIR run python mcp_server.py`) and passes it no keys; DocMind reads its own `.env`.

---

## Engineering decisions

| Decision | Why |
|---|---|
| **No agent framework** | The whole tool-calling loop is one `ask()` method of about 50 lines in [`src/agent.ts`](src/agent.ts), so it is easy to read, debug and change. |
| **Least-privilege environment for every MCP server** | Each child process gets only basic variables such as `PATH` and `HOME`, plus what that server needs (the Context7 key if set; nothing for DocMind). The OpenAI key never reaches a server process. |
| **Several MCP servers behind one hub** | `McpHub` gives the agent one `callTool()` however many servers there are, so the agent loop did not change when DocMind was added. A new server is one `ServerSpec`. |
| **Tool names labeled with their server** | `server__tool` names keep tools from different servers apart and tell the hub where to send each call. `__` is safe because OpenAI tool names allow only letters, digits, `_` and `-`. |
| **Optional servers fail soft** | DocMind is optional: if it can't start, the app warns and keeps working with Context7. Context7 is required, so its failure stops the app with a clear error. |
| **Loop safety limit** | `MAX_ROUNDS = 10` stops a model that keeps calling tools, so a bad run cannot loop, and spend, forever. |
| **Server-side conversation state** | Each round sends only the new tool results and continues with `previous_response_id`, instead of resending the whole history. |
| **Dependency injection** | The `Agent` receives its OpenAI client, MCP client, model and tools from outside, which keeps secrets in one place and makes it easy to test with fakes. |
| **Fail fast on configuration** | A missing `OPENAI_API_KEY` stops the app at startup with a clear message, not halfway through a request. |
| **Strict TypeScript** | `strict: true`, typed MCP and OpenAI payloads, and type guards to narrow the model's mixed output items. |
| **Tested without the network** | 59 Vitest unit tests run the real agent loop, the hub and server start-up against fake OpenAI and MCP clients, including `call_id` matching across rounds, routing calls to the right server and the safety limit. They run in under a second and cost nothing. |
| **Clean shutdown** | Every MCP connection is closed in a `finally` block, even if one of them fails to close, so no child process is left running. |

---

## Tech stack

- **Language:** TypeScript (strict), Node.js, ES modules
- **AI:** OpenAI Responses API with function calling
- **Protocol:** Model Context Protocol, using `@modelcontextprotocol/sdk` (stdio transport)
- **Docs sources:** Context7 MCP server (`@upstash/context7-mcp`) for library docs; optionally [DocMind](https://github.com/Bhanug-Software/docmind) (Python, LangGraph, Qdrant) for your own PDFs
- **Tooling:** `tsx` for development, `tsc` for type checking and builds, Vitest for unit tests, `dotenv` for configuration

---

## Project structure

```text
src/
├── index.ts          entry point: load config, connect, build the agent, ask
├── agent.ts          the agent and its tool-calling loop
├── config.ts         loads and validates environment variables
├── cli/
│   └── prompt.ts     reads the question from the terminal
├── prompts/
│   └── system.ts     builds the system prompt, with DocMind rules when it is connected
├── mcp/
│   ├── servers.ts    how to start each MCP server (Context7, DocMind) and connect to it
│   ├── connect.ts    starts the servers into one hub; DocMind is optional
│   ├── hub.ts        McpHub: lists all servers' tools, routes each call to its server
│   ├── tool-names.ts labels tool names with their server (docmind__search_documents)
│   └── tool-result.ts  turns an MCP tool result into plain text
└── openai/
    └── tools.ts      converts MCP tool definitions to OpenAI function tools
```

Each folder has one job. Everything about MCP lives in `mcp/` and everything about OpenAI lives in `openai/`, so the agent in the middle stays small.

---

## Getting started

**Requirements:** Node.js 20 or later, and an [OpenAI API key](https://platform.openai.com/api-keys).

```bash
git clone https://github.com/Bhanug-Software/devdocs-mcp.git
cd devdocs-mcp
npm install
cp .env.example .env    # then add your OpenAI key
npm run dev
```

You don't need to install Context7. The app starts it with `npx` the first time it runs.

### Configuration

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `OPENAI_API_KEY` | Yes | | Your OpenAI API key |
| `OPENAI_MODEL` | No | `gpt-5.4-mini` | The model that answers and decides on tool calls |
| `CONTEXT7_API_KEY` | No | | Raises Context7's rate limits ([get one free](https://context7.com/dashboard)) |
| `DOCMIND_DIR` | No | | Absolute path to a [DocMind](https://github.com/Bhanug-Software/docmind) folder, to also search your own PDFs |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Run the app from source with `tsx` |
| `npm test` | Run the unit tests once (Vitest) |
| `npm run test:watch` | Re-run the tests on every save |
| `npm run typecheck` | Type-check without building |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run the compiled app |

---

## Development workflow

`main` is protected. Every change goes through a feature branch and a pull request that is reviewed, then squash-merged, so each step of the build is a small, reviewable PR in the history.

---

## Roadmap

- [x] Connect to an MCP server over stdio and discover its tools
- [x] Convert MCP tool schemas to OpenAI function tools
- [x] Agent loop with tool calling, result passing and a safety limit
- [x] Read the question from the terminal
- [x] Unit tests for the config, the tool conversion and the agent loop, using fake OpenAI and MCP clients
- [x] Connect to several MCP servers at once (Context7 + DocMind) through one hub
- [ ] Interactive chat: connect once, ask many questions, follow-up context
- [ ] ESLint, Prettier and a GitHub Actions CI workflow
- [ ] Stream the answer as it is generated
