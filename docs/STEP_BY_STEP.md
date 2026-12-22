# Set up FlowForge, step by step

FlowForge is automations you draw on a canvas. It is free and open source. This guide is for people who have not done this before.

## 1. Get ready

1. Install [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org) 22 or newer.
2. Make a free database at [neon.tech](https://neon.tech). FlowForge talks to Neon directly, so a normal local database will not work without code changes.
3. In Neon, copy the connection string. It starts with `postgresql://`.

## 2. Download FlowForge

```bash
git clone https://github.com/Adnanali5454/flowforge-platform.git
cd flowforge-platform
```

## 3. Make your settings file

```bash
cp .env.example .env.local
```

Open `.env.local` in a text editor and set these lines:

| Line | What to put |
|---|---|
| `DATABASE_URL` | Your Neon connection string |
| `JWT_SECRET` | Run `openssl rand -hex 32` and copy the result |
| `ENCRYPTION_KEY` | Run `openssl rand -hex 16` and copy the result |
| `CRON_SECRET` | Another `openssl rand -hex 32` |

Delete the example lines you do not use, such as the Slack and Zoom ones.

## 4. Start it

```bash
npm install
npx drizzle-kit push
npm run dev
```

## 5. Open it

Go to http://localhost:3000 and create an account on the register page. The first account owns the installation, and registration closes after it. Set `ALLOW_REGISTRATION=true` to let more people sign up.

## 6. Your first five minutes

1. Create a workflow.
2. Add a webhook trigger. It gives you a web address that starts the workflow.
3. Add one step after it and connect the two.
4. Press **Test Run**.
5. Open **Executions** to see what happened at each step.

## 7. Connect your apps

Each app needs its own key or sign-in from that app's developer page. Add them under **Connections**. The [README](../README.md) lists what is supported.

The sidebar shows a task counter with a limit of 500. In this version it only counts. Nothing in the code stops a workflow when it is full.

## If something goes wrong

| What you see | What to do |
|---|---|
| Database errors on start | Check that `DATABASE_URL` in `.env.local` is the full Neon address, with no quotes or spaces. |
| `Port 3000 is in use` | Use the address the terminal prints instead. |

## Good to know

- The Code step is off. It runs inside the server, so only set `ENABLE_CODE_STEP=true` when you trust everyone with editor access.
- Each connector needs your own account with that app.

The install, the type check and the tests were run on a clean copy on 22 December 2026. The Neon steps were not, because they need your own account.

## Stuck?

- Open an [issue](https://github.com/Adnanali5454/flowforge-platform/issues) and say which step you were on.
- Want it set up for you? Visit [landingease.com](https://landingease.com).
