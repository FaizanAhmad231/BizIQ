# BizIQ

**A NotebookLM-style business intelligence chatbot built with React, Gemini, and Claude.**

BizIQ is a single-page application that lets users ask questions about business, economics, finance, and commerce while grounding its answers in user-uploaded documents and live web search results. It streams AI responses in real time, supports dual LLM backends (Google Gemini and Anthropic Claude), and includes a deep research mode for complex multi-step analysis powered by the Gemini Interactions API.

Think of it as a private business analyst that can read your documents and search the web at the same time.

---

## Table of Contents

- [Overview](#overview)
- [Who This Is For](#who-this-is-for)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [Architecture](#architecture)
  - [Frontend Architecture](#frontend-architecture)
  - [API Layer and Cognitive Routing](#api-layer-and-cognitive-routing)
  - [Backend Proxy Servers](#backend-proxy-servers)
  - [State Management](#state-management)
  - [Streaming Implementation](#streaming-implementation)
- [API Integration Details](#api-integration-details)
  - [Google Gemini](#google-gemini)
  - [Anthropic Claude](#anthropic-claude)
  - [Adaptive Cognitive Router](#adaptive-cognitive-router)
  - [Deep Research via Gemini Interactions API](#deep-research-via-gemini-interactions-api)
- [File Upload System](#file-upload-system)
- [Live Web Search and Google Grounding](#live-web-search-and-google-grounding)
- [MCP Tool Integration](#mcp-tool-integration)
- [Speech Recognition](#speech-recognition)
- [Component Reference](#component-reference)
- [Styling and Design System](#styling-and-design-system)
- [Markdown Rendering](#markdown-rendering)
- [Error Handling](#error-handling)
- [Security Considerations](#security-considerations)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

BizIQ is structured as a two-panel interface. The left panel is a sidebar for managing uploaded document sources, configuring API settings, and controlling features like adaptive routing, thinking mode, and web search. The right panel is the chat interface where the user converses with the AI. All uploaded document content is injected into the system prompt on every request, giving the model full context over the user's files without requiring server-side storage or vector databases.

The application connects to two LLM providers -- Google Gemini (primary) and Anthropic Claude (alternative) -- and routes requests through a thin abstraction layer. An adaptive cognitive router, powered by a lightweight Gemini model, can dynamically decide which model to use, whether to enable search or thinking, and how much thinking effort to allocate, all before the main query is sent. Responses are streamed token-by-token using Server-Sent Events parsed over the Fetch API's ReadableStream interface.

A dedicated deep research mode leverages the Gemini Interactions API to perform autonomous, multi-step, agent-driven research with progress tracking, thinking summaries, and a structured final output. This mode optionally supports remote MCP (Model Context Protocol) server connections for tool-augmented research.

---

## Who This Is For

- Business analysts and consultants who need quick, framework-grounded answers
- Finance professionals and investors evaluating companies or market trends
- Entrepreneurs and startup founders doing competitive analysis
- Economics students and researchers looking for structured explanations
- Anyone who wants to interrogate their own documents with an AI that also has access to live web data

---

## Key Features

- **Multi-turn chat** with full conversation history maintained across messages
- **Streaming responses** that appear word-by-word as the model generates them, with a visible thinking process for complex queries
- **Document grounding** -- upload PDFs, CSVs, TXT, Markdown, JSON, or DOCX files and the AI will reference their content when answering
- **Audio file support** -- upload MP3, WAV, OGG, or M4A files as inline multimodal context for Gemini
- **Live web search** via Google Search grounding (Gemini only), toggled on or off from the sidebar
- **URL crawling** -- paste a URL in the sidebar and the backend scrapes its text content into a document source
- **Dual LLM support** -- switch between Google Gemini and Anthropic Claude, each with its own API key field
- **Adaptive cognitive routing** -- a lightweight pre-flight LLM call that dynamically selects the best model, decides whether to enable search or thinking, and chooses the thinking effort level based on query complexity
- **Deep research mode** -- autonomous multi-step analysis using the Gemini Interactions API with the `deep-research-preview-04-2026` agent, featuring real-time progress updates, thinking summaries, and tool calls
- **MCP tool integration** -- attach a remote MCP server to deep research sessions for domain-specific tooling
- **Custom markdown rendering** -- AI responses are rendered with headers, bold, italic, code blocks, tables, lists, blockquotes, and links without any external markdown library
- **Thinking mode** -- configurable thinking budget with five effort tiers, displayed in a collapsible section above the answer
- **Drag-and-drop file uploads** with visual feedback and file type validation
- **Voice input** via the Web Speech API with continuous recognition and interim results
- **Chat export** -- download the full conversation as a structured text file including thinking process and citations
- **Responsive layout** -- the sidebar collapses into a toggleable overlay on narrow screens
- **Welcome screen** with six domain-specific suggestion cards to help users get started immediately

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| UI Framework | React 19 (JSX, Hooks) | Component rendering and state management |
| Build Tool | Vite 8 | Development server, HMR, production bundling |
| Styling | Vanilla CSS with custom properties | DANZAN brutalist dark theme, responsive layout |
| Fonts | Space Grotesk, Bebas Neue, Barlow Condensed (Google Fonts) | Typography system |
| Primary LLM | Google Gemini API (`gemini-3.5-flash`) | Chat completions, search grounding, thinking |
| Router LLM | Google Gemini API (`gemini-3.1-flash-lite`) | Adaptive pre-flight query routing |
| Deep Research | Gemini Interactions API (`deep-research-preview-04-2026`) | Autonomous multi-step research agent |
| Secondary LLM | Anthropic Claude API (`claude-3-5-sonnet-latest`) | Alternative chat completions |
| PDF Parsing | pdfjs-dist | Page-by-page text extraction from PDF files |
| DOCX Parsing | mammoth | Word document to plain text conversion |
| CSV Parsing | papaparse | Structured CSV parsing and validation |
| Node.js Proxy | Express 5 + Puppeteer | CORS proxy, headless web scraping, Interactions API relay |
| Python Proxy | Flask + requests + BeautifulSoup4 | Lightweight alternative CORS proxy and scraper |
| Linting | ESLint 10 with React hooks and refresh plugins | Code quality |

---

## Project Structure

```
biziq/
  index.html                   Root HTML shell with Google Fonts preconnect and meta tags
  package.json                 Dependencies and npm scripts
  vite.config.js               Vite configuration with React plugin
  eslint.config.js             ESLint flat config for JSX
  server.js                    Node.js/Express proxy server (Puppeteer-based scraping)
  server.py                    Python/Flask proxy server (BeautifulSoup-based scraping)
  .env                         API keys (git-ignored, never commit)
  .gitignore                   Standard ignores including .env and node_modules
  public/
    favicon.svg                Application favicon
    icons.svg                  SVG icon sprite
  src/
    main.jsx                   React entry point, mounts App into #root with StrictMode
    App.jsx                    Root component -- all state, business logic, layout orchestration
    App.css                    Complete application stylesheet (~21KB, 1000+ lines)
    index.css                  CSS entry point, imports globals.css and sets up #root
    api/
      gemini.js                Gemini SSE streaming handler with thinking and grounding support
      anthropic.js             Anthropic SSE streaming handler (via localhost proxy)
      router.js                Adaptive cognitive router using gemini-3.1-flash-lite
    components/
      Sidebar.jsx              Left panel: branding, sources, URL crawler, settings, MCP config
      ChatPanel.jsx            Right panel: messages, input, speech recognition, chat export
      MessageBubble.jsx        Message rendering with thinking, citations, and router decisions
      UploadZone.jsx           Drag-and-drop file upload with audio support
      WelcomeScreen.jsx        Empty-state screen with suggestion cards
      SourceItem.jsx           Single uploaded file display in sidebar
      SuggestionCard.jsx       Clickable starter question card
    utils/
      fileReader.js            File-to-text extraction for all supported formats including audio
      markdown.js              Regex-based markdown-to-HTML renderer with table support
      formatters.js            File size and time formatting utilities
    styles/
      globals.css              DANZAN design system -- CSS custom properties, reset, animations
    assets/
      hero.png                 Hero/branding image
      react.svg                React logo asset
      vite.svg                 Vite logo asset
```

---

## Prerequisites

- **Node.js** 18 or later
- **npm** 9 or later (ships with Node.js)
- **Python 3.8+** (only needed if using the Python proxy server instead of the Node.js one)
- A **Google Gemini API key** -- obtain one from [Google AI Studio](https://aistudio.google.com/app/apikey)
- Optionally, an **Anthropic API key** if you want to use Claude as an alternative backend

---

## Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/FaizanAhmad231/BizIQ.git
cd BizIQ
npm install
```

If you plan to use the Python proxy server instead of the Node.js one, install the Python dependencies:

```bash
pip install flask requests beautifulsoup4
```

---

## Configuration

Create a `.env` file in the project root. This file is git-ignored and must never be committed.

```
VITE_GEMINI_API_KEY=your_gemini_api_key_here
VITE_ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

The `VITE_` prefix is required by Vite to expose environment variables to the client-side code at build time. On application load, the Gemini key is read from `import.meta.env.VITE_GEMINI_API_KEY` and pre-populated in the sidebar's API key input field. The key can also be entered or changed directly in the UI during a session. API keys entered through the UI are held only in React component state and are never persisted to disk.

---

## Running the Application

Two processes are needed: the Vite development server (frontend) and a proxy server (backend).

**Start the frontend:**

```bash
npm run dev
```

This launches Vite on `http://localhost:5173` by default with hot module replacement enabled.

**Start the backend proxy (choose one):**

Node.js server (includes headless Puppeteer-based web scraping):

```bash
node server.js
```

Python server (lighter footprint, uses requests + BeautifulSoup for scraping):

```bash
npm run server
```

or directly:

```bash
python server.py
```

Both servers start on port `3001` by default. The proxy server is required for:

- Anthropic API calls (to bypass browser CORS restrictions)
- Deep Research Interactions API requests (creation and polling)
- URL crawling/scraping via the `/api/scrape` endpoint

**Production build:**

```bash
npm run build
npm run preview
```

The build output goes to the `dist/` directory.

---

## Architecture

### Frontend Architecture

The application follows a top-down, props-based architecture. All state lives in the root `App.jsx` component and flows downward through props to child components. There is no Redux, no Context API, and no external state management library. This keeps the data flow explicit and the debugging surface small.

```
App.jsx (all state, all handlers)
  |
  +-- Sidebar.jsx
  |     +-- UploadZone.jsx
  |     +-- SourceItem.jsx (one per uploaded file)
  |
  +-- ChatPanel.jsx
  |     +-- MessageBubble.jsx (one per message)
  |
  +-- WelcomeScreen.jsx (rendered inside ChatPanel when messages array is empty)
        +-- SuggestionCard.jsx (six cards)
```

### API Layer and Cognitive Routing

The API layer consists of three modules under `src/api/`:

**`router.js`** -- the cognitive pre-flight router. Before the main query is sent, `routeQuery()` makes a non-streaming call to `gemini-3.1-flash-lite` with the user's query, the last four messages of context (truncated to 100 characters each), and whether document sources are loaded. It uses `responseMimeType: 'application/json'` and a low temperature (0.1) to produce a deterministic JSON decision object:

```json
{
  "reasoning": "why this routing was chosen",
  "recommendedModel": "gemini-3.5-flash | gemini-3.1-flash-lite",
  "useSearch": true,
  "useThinking": true,
  "thinkingEffort": "low | medium | high | max | ultra_max_pro_giza_chizga"
}
```

When adaptive routing is enabled in the sidebar, `App.jsx` calls this router first, then uses its decisions to configure the main generation call. If routing fails for any reason, it falls back to safe defaults (gemini-3.5-flash, search off, thinking on, medium effort).

**`gemini.js`** -- handles direct HTTPS calls to the Gemini API with SSE streaming. It maps `"assistant"` roles to `"model"` (Gemini's naming convention), validates that message roles strictly alternate, and merges consecutive same-role messages when violations are detected. When `useSearch` is true, it includes `{"google_search": {}}` in the tools array. Thinking is controlled by setting `thinkingConfig.thinkingBudget` in `generationConfig` -- set to the budget value when thinking is on, or 0 when off. The streaming parser separates regular text parts from `thought: true` parts, and extracts `groundingMetadata` for citations.

**`anthropic.js`** -- handles calls to the Anthropic Messages API, routed through the local proxy at `http://localhost:3001/api/anthropic` to avoid browser CORS restrictions. The system prompt is passed as a top-level `system` field rather than inside the messages array. Roles use `"assistant"` rather than `"model"`. The SSE parser looks for `content_block_delta` events and extracts `delta.text`. Anthropic mode does not support thinking, grounding, or audio multimodal input.

### Backend Proxy Servers

Two interchangeable proxy servers are provided. Only one needs to run at a time.

**Node.js (`server.js`)** -- Express 5 application with five endpoints:

| Method | Endpoint | Purpose |
|--------|---------|---------|
| `GET` | `/api/scrape?url=...` | Headless web scraping via Puppeteer. Blocks images, fonts, and CSS for faster load times. Strips scripts, styles, nav, header, and footer elements. Returns cleaned text content capped at 100,000 characters. |
| `POST` | `/api/interactions` | Proxy for the Gemini Interactions API. Forwards the request body and API key to create a deep research interaction. Sends `Api-Revision: 2026-05-20` header. |
| `GET` | `/api/interactions/:id` | Polls the status of a Gemini Interaction by ID. Returns the current state, progress steps, and final output when complete. |
| `POST` | `/api/zai/web_search` | Proxy for Z.AI web search API. Forwards the request with the Authorization header. |
| `POST` | `/api/anthropic` | SSE stream proxy for Anthropic Claude. Reads the response stream from Anthropic and pipes it directly to the client, preserving the `text/event-stream` content type. |

**Python (`server.py`)** -- Flask application with equivalent endpoints. Uses `requests` + `BeautifulSoup` instead of Puppeteer for scraping (no headless browser, so JavaScript-rendered pages will not be fully captured). Handles CORS via manual `before_request` and `after_request` hooks that set `Access-Control-Allow-Origin: *`.

### State Management

All application state is declared in `App.jsx` using React's `useState` hook. The following table lists every state variable:

| Variable | Type | Description |
|----------|------|-------------|
| `messages` | `array` | Full conversation history. Each message has `role`, `content`, `time`, `loading`, `isStreaming`, `thinking`, `grounding`, `routing`, and `routerDecision` fields. |
| `input` | `string` | Current value of the chat textarea. |
| `sources` | `array` | Uploaded files and crawled URLs. Each entry has `id`, `name`, `size`, `text`, `type`, and optionally `isAudio`, `audioData`, `mimeType`. |
| `streaming` | `boolean` | True while an AI response is being generated. Disables the send button and textarea. |
| `error` | `string` | Error message to display in the banner. Empty string means no error. |
| `useSearch` | `boolean` | Whether Google Search grounding is enabled. |
| `apiKey` | `string` | Gemini API key. Initialized from `import.meta.env.VITE_GEMINI_API_KEY`. |
| `apiMode` | `string` | Either `"gemini"`, `"deep-research"`, or `"anthropic"`. |
| `thinkingMode` | `boolean` | Whether to enable the model's extended thinking capability. |
| `thinkingEffort` | `string` | Thinking effort tier: `"low"`, `"medium"`, `"high"`, `"max"`, or `"ultra_max_pro_giza_chizga"`. |
| `adaptiveRouting` | `boolean` | Whether the cognitive router should decide model, search, thinking, and effort before each query. |
| `enableMcp` | `boolean` | Whether MCP tool server is attached in deep research mode. |
| `mcpPreset` | `string` | Selected MCP server preset. |
| `mcpUrl` | `string` | Custom MCP server URL. |
| `mcpName` | `string` | Custom MCP server display name. |
| `mcpToken` | `string` | Authentication token for the MCP server. |

Key refs used for DOM interactions:

- `messagesEndRef` -- invisible div at the bottom of the message list, scrolled into view on new messages
- `textareaRef` -- the chat input textarea, used for focus management and auto-resize height calculation

### Streaming Implementation

Both the Gemini and Anthropic API handlers use the same streaming pattern. They do not use the browser's `EventSource` API because it only supports GET requests. Instead, they use the Fetch API with `ReadableStream`:

```
1. POST request to the API endpoint
2. Get response.body (a ReadableStream)
3. Create a reader via response.body.getReader()
4. Create a TextDecoder instance
5. Loop:
   a. Read a chunk from the reader
   b. Decode the chunk to a string
   c. Split by newlines
   d. Find lines starting with "data: "
   e. Check for "data: [DONE]" to terminate
   f. Parse the JSON payload
   g. Extract text delta; for Gemini, also separate thought parts
   h. Call the onChunk callback (or onThinkingChunk for thought parts)
6. When the reader signals done, call onComplete with accumulated text
7. On any error, call onError
```

In `App.jsx`, the streaming callbacks use a "snap-update" pattern. Before streaming begins, the current `messages` array is captured into a local variable (`messagesBeforeAI`). Each callback then calls `setMessages([...messagesBeforeAI, updatedPlaceholder])` with the accumulated content. This avoids the stale closure problem that would occur with functional state updates inside streaming callbacks.

---

## API Integration Details

### Google Gemini

**Endpoint:**

```
POST https://generativelanguage.googleapis.com/v1beta/models/{model}:streamGenerateContent?key={API_KEY}&alt=sse
```

**Models used:**

- `gemini-3.5-flash` -- primary generation model, used for most chat interactions
- `gemini-3.1-flash-lite` -- used by the adaptive router for pre-flight routing decisions, and optionally for simple user queries when the router recommends it

**Request body shape:**

```json
{
  "system_instruction": {
    "parts": [{ "text": "<system prompt with injected documents>" }]
  },
  "contents": [
    {
      "role": "user",
      "parts": [
        { "text": "user message" },
        { "inlineData": { "mimeType": "audio/mp3", "data": "<base64>" } }
      ]
    },
    { "role": "model", "parts": [{ "text": "ai response" }] }
  ],
  "tools": [{ "google_search": {} }],
  "generationConfig": {
    "temperature": 0.7,
    "maxOutputTokens": 4096,
    "thinkingConfig": { "thinkingBudget": 2048 }
  }
}
```

Key conventions: Gemini uses `"model"` for the assistant role. Roles must strictly alternate between `"user"` and `"model"`. The first message must always be from `"user"`. The `tools` array is only included when live search is enabled. The `system_instruction` is a top-level field separate from `contents`. Audio files are attached as `inlineData` parts on user messages.

**Thinking budget mapping:**

| Effort Tier | Budget (tokens) |
|------------|----------------|
| `low` | 1,024 |
| `medium` | 2,048 |
| `high` | 4,096 |
| `max` | 8,192 |
| `ultra_max_pro_giza_chizga` | 16,384 |

When thinking mode is disabled, `thinkingBudget` is set to 0.

**Response parsing:** Each SSE data line contains a JSON object. Text is extracted from `parsed.candidates[0].content.parts`. Parts with `thought: true` are routed to the `onThinkingChunk` callback. `groundingMetadata` is extracted from the candidate for citation display.

### Anthropic Claude

**Endpoint (proxied through localhost):**

```
POST http://localhost:3001/api/anthropic
```

The proxy server forwards the request to `https://api.anthropic.com/v1/messages` with the `x-api-key` header and `anthropic-version: 2023-06-01`, then pipes the SSE stream back to the browser.

**Model:** `claude-3-5-sonnet-latest`

**Request body shape:**

```json
{
  "model": "claude-3-5-sonnet-latest",
  "max_tokens": 4096,
  "stream": true,
  "system": "<system prompt with injected documents>",
  "messages": [
    { "role": "user",      "content": "user message" },
    { "role": "assistant", "content": "ai response" }
  ]
}
```

Key differences from Gemini: the system prompt is a top-level string field (not nested in `system_instruction.parts`), the assistant role is `"assistant"` (not `"model"`), and Google Search grounding, thinking mode, and audio multimodal input are not available.

**Response parsing:** The stream emits typed events. `content_block_delta` events contain `delta.text` for content chunks. The stream ends with a `message_stop` event.

### Adaptive Cognitive Router

The router is a pre-flight intelligence layer that runs before the main generation call when adaptive routing is toggled on in the sidebar.

**How it works:**

1. `routeQuery()` sends a non-streaming `generateContent` request to `gemini-3.1-flash-lite`.
2. The request includes the user's query, the last four conversation messages (truncated), and a flag indicating whether document sources are loaded.
3. The prompt instructs the model to return a JSON object with four routing decisions.
4. `responseMimeType: 'application/json'` and `temperature: 0.1` are used to ensure deterministic, parseable output.
5. The parsed decision object is used to configure the subsequent call to the primary model.

**Routing rules embedded in the prompt:**

- `useSearch: true` for queries involving real-time facts, 2025/2026 news, or current market data. False for static theory, definitions, or historical concepts.
- `useThinking: true` for queries requiring deep logic, mathematical reasoning, DCF analysis, or code generation. False for simple definitions or summaries.
- `recommendedModel`: `gemini-3.5-flash` for complex analysis, multi-step reasoning, or anything requiring depth. `gemini-3.1-flash-lite` for simple factual lookups and short answers.
- `thinkingEffort`: scaled from `low` (brief internal check) through `medium`, `high`, `max`, up to `ultra_max_pro_giza_chizga` (exhaustive reasoning for the hardest problems).

The router decision is displayed in the chat UI as a decision box showing the chosen model, whether search and thinking are enabled, the effort level, and the router's reasoning.

When adaptive routing is enabled, the manual search, thinking, and effort controls in the sidebar are visually dimmed since the router overrides them.

### Deep Research via Gemini Interactions API

Deep research is a separate `apiMode` that uses the Gemini Interactions API to perform autonomous, multi-step research. When the user selects "Deep Research" from the API mode dropdown, sending a message triggers the deep research flow instead of standard chat.

**Flow:**

1. A `POST` request is sent to `http://localhost:3001/api/interactions?apiKey={key}` (proxied to the Gemini Interactions API) with:

```json
{
  "input": "user's research query",
  "agent": "deep-research-preview-04-2026",
  "background": true,
  "store": true,
  "agent_config": {
    "type": "deep-research",
    "thinking_summaries": "auto",
    "visualization": "auto",
    "collaborative_planning": false
  },
  "tools": [
    {
      "type": "mcp_server",
      "name": "server-name",
      "url": "https://mcp-server-url",
      "headers": { "Authorization": "Bearer token" }
    }
  ]
}
```

The `tools` array is only included when MCP is enabled and configured.

2. The API returns an interaction ID.
3. `App.jsx` starts a polling loop using `setInterval` that hits `GET /api/interactions/{id}?apiKey={key}` every 10 seconds.
4. Each poll response contains the current status, an array of completed steps, and (once finished) the final output text.
5. Steps come in two types: `model_output` (containing `text` and `thought` sub-items) and `tool_call` (indicating external tool invocations).
6. The UI displays progress in real time, updating the chat with thinking summaries, step descriptions, and a final comprehensive research output.
7. When the interaction reaches a `completed` state, the polling stops and the final result is rendered. A `failed` state also stops polling and surfaces the error.

The Interactions API requests include the header `Api-Revision: 2026-05-20`.

---

## File Upload System

### Supported Formats

| Extension | Method | Library |
|-----------|--------|---------|
| `.txt` | `FileReader.readAsText()` | None (native) |
| `.md` | `FileReader.readAsText()` | None (native) |
| `.json` | `FileReader.readAsText()` | None (native) |
| `.csv` | PapaParse conversion to tab-separated rows | papaparse |
| `.pdf` | Page-by-page text extraction with `--- Page N ---` markers | pdfjs-dist (worker loaded from unpkg CDN) |
| `.docx` | Raw text extraction from ArrayBuffer | mammoth |
| `.mp3`, `.wav`, `.ogg`, `.m4a` | Read as base64 DataURL; passed as inline multimodal data to Gemini | None (native FileReader) |

Unsupported formats fall back to `FileReader.readAsText()` with best-effort results.

### Size Limits

- **Per file:** 10 MB maximum, enforced in the frontend before reading
- **Per file text injection:** 50,000 characters -- the `truncateText` utility appends a truncation marker (`[... content truncated at 50000 characters ...]`) when text exceeds this limit

### How Document Context Works

Every time the user sends a message, `buildSystemPrompt()` constructs the system prompt fresh:

1. The base `BIZIQ_SYSTEM_PROMPT` constant defines the persona -- a business intelligence analyst with expertise in strategy, finance, economics, marketing, supply chains, regulatory environments, and industry analysis.
2. If any files are uploaded, their text content is appended in this format:

```
The user has uploaded the following documents for analysis:

--- SOURCE: quarterly_report.pdf ---
[extracted text content, up to 50,000 characters]

--- SOURCE: market_data.csv ---
[tab-separated csv content]
```

3. Audio files are handled differently. Instead of being injected into the system prompt as text, they are attached as `inlineData` parts on the user message, with the appropriate `mimeType` and base64-encoded `data`.

4. This combined prompt is sent with every API request. There is no server-side memory, vector store, or conversation persistence -- the entire context is passed inline every time.

### Drag-and-Drop and File Browsing

The `UploadZone` component handles drag events (`onDragEnter`, `onDragOver`, `onDragLeave`, `onDrop`). When a file is dragged over the zone, a `.drag-active` CSS class is applied that changes the border and background to indicate the active drop target. Files can also be selected via a traditional click-to-browse file picker using a hidden `<input type="file">` element. The file input value is reset after each upload to allow re-uploading the same file. Duplicate uploads (by filename) are prevented at the `App.jsx` level.

### URL Crawling

The sidebar includes a URL crawler form. When a URL is submitted, a `GET` request is made to `http://localhost:3001/api/scrape?url={encoded_url}`. The backend fetches the page, strips non-content elements (scripts, styles, nav, header, footer), and returns cleaned text. This text is added to the sources list with `type: 'web'`.

---

## Live Web Search and Google Grounding

When the live search toggle is enabled in the sidebar (or when the adaptive router decides to enable it), BizIQ passes `{"google_search": {}}` as a tool in the Gemini API request. The model autonomously decides when a query would benefit from current web data and performs the search transparently. The search results are synthesised directly into the response.

This feature is only available when using the Gemini API. When the user switches to Anthropic mode, the search toggle should be considered non-functional since Claude does not support Google Search grounding.

The response may include `groundingMetadata` with `groundingChunks`, each containing a `web.title` and `web.uri`. These are rendered as clickable citation chips at the bottom of the assistant message, deduplicated by URI.

---

## MCP Tool Integration

When the API mode is set to "Deep Research," an additional MCP (Model Context Protocol) configuration section appears in the sidebar. This allows the user to attach a remote MCP server to the deep research agent, giving it access to external tools during its autonomous research process.

Configuration fields:

- **MCP Preset** -- a dropdown to select from predefined server configurations
- **Server URL** -- the endpoint of the MCP server
- **Server Name** -- a display name for the tool server
- **Auth Token** -- a bearer token for authenticating with the MCP server

When enabled, the MCP server configuration is included in the `tools` array of the Interactions API request body. The deep research agent can then invoke tools from the MCP server as part of its multi-step research workflow.

---

## Speech Recognition

The chat panel includes a microphone button that activates the Web Speech API (`SpeechRecognition` or `webkitSpeechRecognition`). Recognition runs in continuous mode with interim results enabled, allowing the user to speak naturally while seeing their words appear in the textarea in real time.

The implementation preserves any text already typed in the input field (tracked via `baseTextRef`). Recognized speech is appended to the existing text. The microphone button shows a red animated glow when actively listening.

Error handling covers `not-allowed` (microphone permission denied), `audio-capture` (no microphone found), `no-speech` (silently suppressed), and `network` errors.

---

## Component Reference

### App.jsx

The root component. Holds all application state as `useState` declarations, defines all event handlers (`handleSendMessage`, `handleFileUpload`, `handleDeepResearch`, `handleRemoveSource`, `clearChat`, `buildSystemPrompt`, and the chat export function), and renders the two-panel layout. This is the only component that calls the API layer. It is approximately 555 lines.

### Sidebar.jsx

The left panel. Receives 33 props covering all relevant state and setters. Organized into three labeled sections:

- **01 SOURCES** -- the upload zone, a URL crawler form, and a scrollable list of active document sources
- **02 ANALYST SETTINGS** -- API mode dropdown (Gemini / Deep Research / Anthropic), API key input fields, MCP configuration (visible only in deep-research mode), adaptive routing toggle, web search toggle, deep thinking toggle, and thinking effort dropdown. The manual controls are visually dimmed when adaptive routing is active.
- **Footer** -- sources loaded count, analyses generated count, and a clear chat button

The brand header displays "BIZIQ/INTEL -- NotebookLM Business Analyst -- v1.0".

### ChatPanel.jsx

The right panel. Contains a header bar with "BIZIQ CHAT INTERACTIVE" title, status badges (Live Search, Deep Thinking), and a Download Chat button. Below that is the scrollable message area (showing `WelcomeScreen` when empty, or a list of `MessageBubble` components). At the bottom is the input area with an auto-resizing textarea (max height 140px), a mode indicator tag, a streaming status indicator, a microphone button, and the send button.

Enter sends the message. Shift+Enter inserts a newline. The textarea auto-resizes by setting height to `"auto"` then to `scrollHeight` in a `useEffect` triggered by input changes.

### MessageBubble.jsx

Renders a single message with multiple conditional sections for assistant messages:

1. **Router loading state** -- "Deciding execution strategy..." with a blinking indicator, shown while the adaptive router is working
2. **Router decision results** -- displays the chosen model, search/thinking/effort tags, and the router's reasoning text
3. **Thinking block** -- a collapsible section (open by default) with a red left border, showing the model's raw thinking process
4. **Content** -- the main response, rendered as HTML via `dangerouslySetInnerHTML` after processing through the custom markdown renderer, with a blinking streaming cursor during generation
5. **Loading dots** -- three-dot animation while waiting for the first token
6. **Citations footer** -- grounding sources displayed as clickable chips, deduplicated by URI

User messages simply show their text content and timestamp.

### UploadZone.jsx

A drag-and-drop area with visual state feedback. Accepts `.txt`, `.md`, `.csv`, `.json`, `.pdf`, `.docx`, `.mp3`, `.wav`, `.ogg`, and `.m4a` files. Supports multi-file selection. Audio files receive special handling, producing source objects with `isAudio: true`, `audioData`, and `mimeType` fields.

### WelcomeScreen.jsx

Rendered inside `ChatPanel` when the `messages` array is empty. Displays the branding ("Intel Grounding Station" eyebrow, "BIZIQ" title with decorative kanji characters) and six suggestion cards covering market trends, DCF valuation, Porter's Five Forces vs SWOT, macroeconomic indicators, venture capital term sheets, and supply chain optimization.

### SourceItem.jsx

Displays a single uploaded file in the sidebar source list. Shows a file type icon (mapped by extension), the file name, the file type label, the formatted size, and a remove button. Icons are emoji-based: PDF gets a document icon, CSV gets a chart icon, audio gets a music note, web sources get a globe, and so on.

### SuggestionCard.jsx

A simple clickable card with `topic` and `prompt` props. Renders the topic as a label and the prompt as the card body. Clicking it calls `onClick` to populate the chat input.

---

## Styling and Design System

The application uses the DANZAN design system, a brutalist-inspired dark theme defined through CSS custom properties in `globals.css`. No CSS framework, preprocessor, or utility library is used. The total stylesheet (across `globals.css`, `index.css`, and `App.css`) exceeds 23KB.

### Colour Palette

| Variable | Value | Role |
|----------|-------|------|
| `--red` | `#E00000` | "Slash Red" -- primary CTA, destructive actions, highlights |
| `--yellow` | `#FFD300` | "Signal Yellow" -- primary accents, active states, streaming cursor |
| `--dark-teal` | `#2C5555` | "Grind Teal" -- depth backgrounds, table headers |
| `--black` | `#1F1F1F` | "Raw Ground" -- main canvas background |
| `--white` | `#FFFFFF` | Primary text colour |
| `--surface` | `#272C2C` | Card and panel backgrounds |
| `--surface2` | `#323A3A` | Hover states, input fields |
| `--surface3` | `#3E4949` | Active/pressed states |
| `--border` | `rgba(255,255,255,0.08)` | Default subtle borders |
| `--border-strong` | `rgba(255,255,255,0.15)` | Emphasis borders |
| `--text-muted` | `rgba(255,255,255,0.55)` | Secondary text |
| `--text-disabled` | `rgba(255,255,255,0.25)` | Disabled/placeholder text |

### Typography

| Variable | Font | Usage |
|----------|------|-------|
| `--font-display` | Bebas Neue | Headlines, brand text, large titles |
| `--font-body` | Barlow Condensed | Body labels, sidebar section headers |
| `--font-ui` | Space Grotesk | UI text, input fields, buttons, messages |

### Spacing Scale

| Variable | Value |
|----------|-------|
| `--sp-xs` | 4px |
| `--sp-sm` | 8px |
| `--sp-md` | 16px |
| `--sp-lg` | 24px |
| `--sp-xl` | 40px |
| `--sp-2xl` | 64px |
| `--sp-3xl` | 96px |

### Border Radii and Strokes

The design system uses zero or near-zero border radii throughout, consistent with its brutalist aesthetic:

| Variable | Value |
|----------|-------|
| `--radius-none` | 0px |
| `--radius-sm` | 2px |
| `--radius-md` | 4px |
| `--stroke-hairline` | 0.5px |
| `--stroke-rule` | 1px |
| `--stroke-bold` | 2px |

### Easing Curves

| Variable | Value | Name |
|----------|-------|------|
| `--t-fast` | `cubic-bezier(0.22,1,0.36,1) 250ms` | "Slash In" |
| `--t-snap` | `cubic-bezier(0.77,0,0.18,1) 350ms` | "Grind Push" |
| `--t-flow` | `cubic-bezier(0.45,0,0.55,1) 200ms` | "Raw Flow" |
| `--t-spring` | `cubic-bezier(0.34,1.56,0.64,1) 450ms` | "Burst" |

### Layout

- Two-column flex layout: sidebar at 320px fixed width, chat panel fills remaining space with `flex: 1`
- On viewports narrower than the breakpoint (`max-width: 640px`), the sidebar collapses and becomes a toggleable overlay
- The message area scrolls vertically with custom-styled scrollbars (teal thumb, yellow on hover)
- Background decorative elements: a "DANZAN" ghost text watermark (260px) and a kanji character watermark

### Animations

| Keyframe | Description |
|----------|-------------|
| `blink` | Opacity pulse for the streaming cursor and loading indicators |
| `cursor-blink` | Step-function cursor blink |

CSS transitions (`all 0.2s ease`, `all 0.3s ease`) are applied across interactive elements for hover effects, focus states, and UI state changes.

### Message Styling

- **User messages:** yellow background with red offset box-shadow, aligned right
- **Assistant messages:** surface-coloured card with subtle border, aligned left. During streaming, an accent-coloured left border and a glowing box-shadow are applied.
- **Thinking blocks:** red left border with a collapsible arrow that rotates on toggle
- **Streaming cursor:** yellow blinking block character appended to the end of in-progress text
- **Loading dots:** three-dot animation with staggered delays

---

## Markdown Rendering

BizIQ includes a custom regex-based markdown renderer in `src/utils/markdown.js` that converts markdown text to HTML. No external markdown library is used.

**Rendering pipeline (processed in order):**

1. HTML entity escaping (`&`, `<`, `>`) for XSS prevention
2. Fenced code blocks (` ```language ... ``` `) with a language header bar
3. Tables -- a custom line-by-line parser that detects `|...|` rows with a separator row and generates a scrollable table container
4. Blockquotes (`>`) with adjacent-line collapse
5. Headings (`#`, `##`, `###`)
6. Horizontal rules (`---`, `***`)
7. Unordered lists (`-`, `*`, `+`)
8. Ordered lists (`1.`, `2.`)
9. Inline formatting: bold (`**`), italic (`*`), inline code (`` ` ``)
10. Paragraphs -- wraps remaining non-block content in `<p>` tags, converts single newlines to `<br/>`

The output is set via React's `dangerouslySetInnerHTML`. XSS risk is mitigated by the HTML entity escaping in step 1, which runs before any other transformation.

---

## Error Handling

The application handles errors at the API, file, and network levels:

| Error | Trigger | User-Facing Behaviour |
|-------|---------|----------------------|
| Missing API key | User sends a message without entering the appropriate key | Error banner displayed, message not sent |
| HTTP 400 | Malformed request body (role alternation violations, invalid JSON) | Error message extracted from API response and shown in banner |
| HTTP 401 / 403 | Invalid or expired API key | Banner indicates the key is invalid |
| HTTP 429 | Rate limited by Google or Anthropic | Banner advises waiting before retrying |
| HTTP 500 | Server error on the API provider's side | Banner indicates temporary unavailability |
| HTTP 0 / 405 (Anthropic) | CORS error when proxy is not running | Banner with specific message about CORS and the proxy server |
| File too large | File exceeds 10 MB | Error propagated via `onError` callback from UploadZone |
| File read failure | FileReader error or unsupported format | Error message surfaced in the banner |
| Network failure | No internet, DNS failure, or API unreachable | Fetch catch block surfaces the error |
| Deep research failure | Interaction enters `failed` state during polling | Polling stops, error displayed in chat |
| Router failure | Pre-flight routing call fails | Silent fallback to safe defaults (gemini-3.5-flash, search off, thinking on, medium effort) |

Errors are displayed in a dismissable banner in the chat panel. When an error occurs during streaming, the placeholder assistant message is removed from the conversation history so the UI does not show an empty or broken message bubble.

---

## Security Considerations

**API key handling:** API keys exist only in React component state during the browser session. The Gemini key is passed as a URL query parameter directly to Google's API. The Anthropic key is sent as a request header to the local proxy server, which forwards it to Anthropic's endpoint. Keys are never written to `localStorage`, `sessionStorage`, cookies, or any persistent client-side storage.

**The `.env` file** is git-ignored. Its contents are embedded into the frontend bundle by Vite at build time through `import.meta.env`. For production, this approach should be replaced with server-side key management.

**For production deployment:**
- Move all API calls behind an authenticated backend server
- Store API keys server-side in a secrets manager, never in frontend code or build-time environment variables
- Implement user authentication and per-user rate limiting
- Lock down the proxy server's CORS policy (currently `Access-Control-Allow-Origin: *`)

**File content** is read entirely in the browser and injected into the system prompt. No uploaded data is sent to any server other than the LLM API endpoints. Files are not persisted to disk or any database.

**Markdown rendering** includes HTML entity escaping as a first step, which mitigates XSS from model-generated content before it is set via `dangerouslySetInnerHTML`. However, this is a regex-based approach and has not been audited for all edge cases.

---

## Known Limitations

1. **No conversation persistence.** Closing or refreshing the browser tab loses the entire chat history, all uploaded files, and all configuration. There is no database, no local storage backing, and no session recovery.

2. **Context window pressure.** All uploaded document texts are concatenated into the system prompt and sent with every message. Uploading several large files will consume a significant portion of the model's context window, leaving less room for conversation history and generated output. The 50,000-character-per-file limit helps, but the aggregate across many files can still be substantial.

3. **PDF extraction quality.** The pdfjs-dist library extracts text from text-layer PDFs only. Scanned or image-based PDFs will yield little to no text. Complex layouts, multi-column documents, and PDFs with embedded tables may produce garbled or out-of-order text.

4. **Anthropic CORS.** Claude API calls must go through the local proxy server. Direct browser-to-Anthropic requests will fail due to CORS policy. The proxy server must be running for Anthropic mode to work.

5. **Google Search grounding** is only available with Gemini models. There is no web search capability when using Claude.

6. **Deep research polling.** The polling loop uses `setInterval` at 10-second intervals. If the browser tab is backgrounded, the browser may throttle the interval timer, causing slower status updates. There is no WebSocket or push-based alternative.

7. **No XLSX/XLS support.** These formats appear in some parts of the documentation but the `fileReader.js` utility does not include a parser for them. Uploading a spreadsheet will not produce useful text.

8. **Speech recognition** depends on the Web Speech API, which has limited browser support. It works reliably in Chrome and Edge but may not be available in Firefox or Safari.

---

## Roadmap

### Phase 2 -- Post-MVP

- Citation display with clickable source links parsed from Gemini's `groundingMetadata` (partially implemented)
- Conversation persistence via local storage or IndexedDB
- Multiple chat sessions with a session history list
- XLSX/XLS parsing via a library such as SheetJS
- Improved PDF handling for scanned documents (OCR integration)

### Phase 3 -- Advanced

- Backend server for secure API key management and user authentication
- User accounts with conversation persistence in a database
- Gemini context caching to reduce token cost on repeated document queries
- Image upload support for charts, financial statements, and screenshots
- Voice output via text-to-speech or the Gemini Live API
- Team workspaces with shared document sources and conversations
- Integration with financial data APIs for real-time stock prices and economic indicators
- WebSocket-based deep research status updates to replace polling

---

## Contributing

1. Fork the repository.
2. Create a feature branch from `main`.
3. Make your changes and ensure the linter passes (`npm run lint`).
4. Test manually against Gemini, Anthropic, and Deep Research modes.
5. Verify that the proxy server endpoints still work correctly.
6. Submit a pull request with a clear description of what you changed and why.

Please keep the single-component state management pattern. If a new feature requires shared state, add it to `App.jsx` and pass it down as props rather than introducing Redux or Context. The project intentionally avoids external state management to keep the architecture simple and the data flow traceable.

---

## License

This project is currently unlicensed. Contact the maintainers before using it in a commercial or redistributed context.

---

*Built by @JIEJOE -- Design and Architecture, June 2026.*
