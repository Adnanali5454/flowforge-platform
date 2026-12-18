<div align="center">

<img src="docs/assets/banner.svg" alt="FlowForge: AI-native workflow automation you can self-host" width="100%" />

<br />

[![License: MIT](https://img.shields.io/badge/License-MIT-6366f1.svg)](LICENSE)
![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle-336791?logo=postgresql&logoColor=white)
![Tests](https://img.shields.io/badge/tests-85%20passing-22c55e)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-ec4899.svg)](CONTRIBUTING.md)

**Build automations on a visual canvas, run them on a durable engine, and keep every byte on your own infrastructure.**

[Features](#-features) · [Quick start](#-quick-start) · [Architecture](#-architecture) · [Step types](#-step-types) · [Connectors](#-connectors) · [API](#-api) · [Deploy](#-deployment) · [Roadmap](#-roadmap)

</div>

---

## Why FlowForge

Hosted automation tools are wonderful until you hit the task ceiling, need to keep customer data in your own database, or want an AI step that is more than a single prompt box. FlowForge is a self-hostable alternative that treats workflows as versioned software:

- **You own the runtime.** Workflows, credentials (AES-256-GCM encrypted) and execution logs live in your Postgres.
- **AI is a first-class step**, not a plug-in. Call Claude, GPT-4o or Gemini with structured output, inside the same data-mapping system as every other step.
- **Humans stay in the loop.** Approval steps pause a run, notify a reviewer and resume on a decision, with deadlines and escalation.
- **Built to be read.** A strict TypeScript codebase with a small plugin interface, so adding a connector is one file.

## ✨ Features

| | |
|---|---|
| 🎨 **Visual canvas** | Drag-and-drop editor built on React Flow, with minimap, zoom and live step configuration |
| ⚙️ **Execution engine** | Step-by-step executor with data mapping (`{{steps.fetch.output.email}}`), retries with fixed or exponential backoff, branching and loops |
| 🧠 **AI steps** | Claude, GPT-4o and Gemini with prompt templates and structured JSON output |
| 🙋 **Human-in-the-loop** | Approval inbox, deadlines, escalation and resume-on-decision |
| 🔌 **25 connectors** | Slack, Gmail, Google Sheets and Calendar, Notion, HubSpot, Salesforce, Stripe, Shopify, GitHub, Jira, Linear and more |
| ⏱️ **Triggers** | Webhooks, polling, cron schedules, manual runs and sub-workflow calls |
| 🗂️ **Versioning** | Every save creates an immutable workflow version you can inspect and roll back to |
| 🧾 **Audit log** | Who changed what, when, across the workspace |
| 👥 **Workspaces and RBAC** | `owner` › `admin` › `editor` › `viewer`, enforced on every API route |
| 🔐 **Encrypted credentials** | OAuth tokens and API keys sealed with AES-256-GCM before they touch the database |
| 🗃️ **Tables, storage and variables** | Key-value storage across runs, workspace variables per environment, lightweight data tables |
| 💬 **Interfaces and chatbots** | Publish forms and chatbots that start workflows |
| 🤖 **MCP endpoint** | Expose workflows as tools to AI agents through the Model Context Protocol |

## 🚀 Quick start

**Prerequisites:** Node.js 18 or newer and a PostgreSQL database. The data layer uses the Neon serverless driver, so a free [Neon](https://neon.tech) database is the fastest path.

```bash
git clone https://github.com/Adnanali5454/flowforge-platform.git
cd flowforge-platform
npm install

cp .env.example .env.local        # then fill in the values below
npx drizzle-kit push               # create the tables
npm run dev                        # http://localhost:3000
```

Create an account on the register page; the first user owns the first workspace.

### Checks

```bash
npm test          # 85 engine and connector tests (Vitest)
npx tsc --noEmit  # type check
npm run build     # production build
```

## 🔧 Configuration

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | ✅ | Postgres connection string |
| `JWT_SECRET` | ✅ | Signs session tokens. 32+ random characters |
| `ENCRYPTION_KEY` | ✅ | 32-byte key for credential encryption. Generate with `openssl rand -hex 16` |
| `NEXT_PUBLIC_APP_URL` | ✅ | Public base URL, used for OAuth callbacks and webhook URLs |
| `CRON_SECRET` | ✅ in production | Bearer token the scheduler must present to `/api/cron/scheduler` |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GOOGLE_AI_API_KEY` | optional | Enables the matching AI provider |
| `SLACK_*`, `GOOGLE_*`, `DROPBOX_*`, `MICROSOFT_*`, `SALESFORCE_*`, `ZOOM_*` | optional | OAuth apps for the matching connectors |
| `BLOB_READ_WRITE_TOKEN` | optional | File storage on Vercel Blob |

## 🏗 Architecture

```mermaid
flowchart LR
    subgraph UI[Next.js app]
        C[Visual canvas<br/>React Flow + Zustand]
        D[Dashboard<br/>runs, approvals, audit]
    end
    subgraph API[API routes]
        W[Workflows and versions]
        T[Triggers<br/>webhooks, cron, manual]
        O[OAuth and connections]
    end
    subgraph Engine[Execution engine]
        X[WorkflowExecutor]
        S[Step executors<br/>action, ai, code, loop, hitl...]
        P[Connector plugins]
    end
    DB[(PostgreSQL<br/>Drizzle ORM)]
    C --> W
    D --> W
    T --> X
    X --> S --> P
    P -->|REST / OAuth| Apps[(Slack, Gmail, Stripe, ...)]
    X --> DB
    W --> DB
    O --> DB
```

```
src/
├── app/                  Next.js App Router: (auth), (canvas), (dashboard), api/
├── components/canvas/    React Flow nodes, edges and side panels
├── hooks/                Zustand canvas store
└── lib/
    ├── auth/             JWT sessions and RBAC guards
    ├── connectors/       Plugin interface, registry and 25 implementations
    ├── db/               Drizzle schema (14 tables) and connection
    ├── engine/           Executor, data mapping and 14 step executors
    └── mcp/              Model Context Protocol server
```

## 🧩 Step types

| Step | What it does |
|---|---|
| **Trigger** | Webhook, polling, schedule, manual, app event or sub-workflow call |
| **Action** | Runs a connector action, for example *Slack › Send message* |
| **Filter** | Stops the run unless conditions pass (13 operators, AND/OR groups) |
| **Path** | If / else-if / else branching |
| **Delay** | Waits for a duration or until a time |
| **Loop** | Iterates over arrays, optionally in parallel, with safety caps |
| **Formatter** | 30+ transforms for text, numbers, dates and CSV |
| **Code** | Runs a JavaScript snippet against the step input |
| **HTTP** | Any REST call, with auth, headers and body types |
| **AI** | Prompt Claude, GPT-4o or Gemini with structured output |
| **Human-in-the-loop** | Pauses for an approval with deadline and escalation |
| **Sub-workflow** | Calls another workflow and waits for its result |
| **Digest** | Batches items and releases them on a schedule or threshold |
| **Storage** | Reads and writes key-value data that persists between runs |
| **Error handler** | Retry, skip, halt or route on failure |

> [!WARNING]
> The **Code** step evaluates JavaScript inside the server process. It is a convenience for trusted workspace members, not a security sandbox. Only give `editor` access to people you trust, or replace the executor with an isolated runtime (for example a separate worker or `isolated-vm`) before opening it to untrusted users.

## 🔌 Connectors

Airtable · Anthropic · Asana · Discord · Dropbox · GitHub · Gmail · Google Calendar · Google Sheets · HubSpot · Intercom · Jira · Linear · Mailchimp · Microsoft Teams · Notion · OpenAI · Pipedrive · Salesforce · Shopify · Slack · Stripe · Twilio · Zendesk · Zoom, plus generic **Webhook** and **Scheduler** triggers.

Adding one is a single file that implements the plugin contract:

```ts
import type { ConnectorPlugin } from "@/lib/connectors/base"

const myApp: ConnectorPlugin = {
  manifest: { id: "my-app", name: "My App", auth: { type: "api_key" }, actions: [/* ... */], triggers: [/* ... */] },
  async testConnection(credentials) { /* return true when the key works */ },
  async executeAction(actionKey, params, credentials) { /* call the API, return JSON */ },
}

export default myApp
```

Register it in `src/lib/connectors/index.ts` and it appears in the canvas picker.

## 📡 API

All routes live under `/api` and require a session cookie unless noted.

| Area | Endpoints |
|---|---|
| Workflows | `GET/POST /api/workflows`, `GET/PATCH/DELETE /api/workflows/:id`, `GET /api/workflows/:id/versions` |
| Runs | `GET /api/executions` |
| Approvals | `GET /api/approvals`, `POST /api/approvals/:id` |
| Connections | `GET/POST /api/connections`, `GET /api/oauth/authorize`, `GET /api/oauth/callback` |
| Triggers | `POST /api/webhooks/:token` (public, per-workflow token), `GET /api/cron/scheduler` (`CRON_SECRET`) |
| Agents and MCP | `GET/POST /api/agents`, `POST /api/agents/:id/run`, `POST /api/mcp` |
| Workspace | `/api/workspace`, `/api/audit`, `/api/variables`, `/api/folders` |
| Data and apps | `/api/tables/:id/rows`, `/api/storage`, `/api/interfaces/:id` (public forms), `/api/chatbots/:id/chat` |

## ☁️ Deployment

**Vercel (one click):** import the repository, add the environment variables, and the included `vercel.json` schedules `/api/cron/scheduler` every minute.

**Any Node host:** `npm run build && npm start` behind a reverse proxy, then call the scheduler every minute from your own cron:

```bash
* * * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://flows.example.com/api/cron/scheduler
```

## Known limits

Being upfront saves you time:

- **The Code step is not a sandbox.** It runs JavaScript inside the server process, so only give `editor` access to people you trust, or replace the executor with an isolated runtime.
- **Not built yet:** generating a workflow from a plain-English description, a connector marketplace, and SSO / SAML.
- **Connectors need your own credentials.** Each of the 25 connectors uses your OAuth app or API key, stored encrypted.

Found a gap? [Open an issue](https://github.com/Adnanali5454/flowforge-platform/issues).

## 🗺 Roadmap

- [x] Canvas editor, execution engine and 15 step types
- [x] 25 connectors with OAuth 2.0 and encrypted credentials
- [x] Human-in-the-loop approvals and audit log
- [ ] Generate a workflow from a plain-English description
- [ ] Isolated runtime for the Code step
- [ ] Connector marketplace and community connectors
- [ ] SSO / SAML and usage-based billing

## 🤝 Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get started and [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## 📄 License and credit

Released under the [MIT License](LICENSE). Copyright © 2026 **Syed Ali Adnan**.

You are free to use, modify and ship this in commercial products. The license requires keeping the copyright notice. If FlowForge helps you, please also credit the project with a link back to [github.com/Adnanali5454](https://github.com/Adnanali5454) in your docs or about page. It's how open source keeps going.

<div align="center"><sub>If this saved you time, a ⭐ on the repo helps other people find it.</sub></div>
