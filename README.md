<div align="center">

# Ordo

**Organize projects, tasks and ideas in one self-hosted workspace.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Rust](https://img.shields.io/badge/backend-Rust-orange.svg)](#tech-stack)
[![React](https://img.shields.io/badge/frontend-React-blue.svg)](#tech-stack)

</div>

## What is Ordo?

A self-hosted project and task manager with kanban boards, sprints, labels, comments and visual diagrams — plus a Telegram bot for quick capture and daily summaries. Single binary, SQLite, no external services.

## Features

- **Kanban boards** with drag-and-drop (reorder tasks *and* columns)
- **Projects, sprints and rules** to organize your work
- **Recurring tasks** with priority and due dates
- **Labels and comments** on every task
- **Visual diagrams** (built on tldraw)
- **Home dashboard** with recent tickets and diagrams
- **Telegram bot** — quick capture and daily summary
- **Dark/light theme** · **pt-BR** and **English**

## Tech stack

| Layer | Tech |
|---|---|
| Backend | Rust · axum · sqlx (SQLite) |
| Frontend | React · TypeScript · Mantine · Vite |
| Diagrams | tldraw |
| Bot | Telegram Bot API (long-polling) |

## Quick start

**Prerequisites:** Rust toolchain and Node.js 18+.

```bash
# backend
cargo build --release
cp .env.example .env        # adjust as needed
./target/release/taskflow

# frontend (in another terminal)
cd frontend
npm install
npm run build               # outputs to web/, served by the backend
```

Open <http://localhost:8080>.

## Configuration

| Variable | Default | Description |
|---|---|---|
| `TASKFLOW_BIND` | `0.0.0.0:8080` | listen address |
| `DATABASE_URL` | `sqlite://taskflow.db` | SQLite path |
| `TASKFLOW_AUTH_TOKEN` | *(empty)* | optional access token protecting `/api` |
| `TELEGRAM_BOT_TOKEN` | *(empty)* | bot token from @BotFather |
| `TELEGRAM_CHAT_ID` | *(empty)* | authorized chat id |
| `SUMMARY_TIME` | `07:00` | daily summary time (HH:MM) |

## License

[MIT](LICENSE) © 2026 kassops
