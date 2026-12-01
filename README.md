# Aethera — AI Support Widget & Agent Console

![Frontend](https://img.shields.io/badge/Frontend-Vanilla%20ES%20Modules-F7DF1E?logo=javascript&logoColor=black)
![Server](https://img.shields.io/badge/Static%20Server-Node.js%20http-339933?logo=node.js&logoColor=white)
![AI](https://img.shields.io/badge/AI-Gemini%201.5%20Flash%20%7C%20Local%20FAQ-6366f1)
![Port](https://img.shields.io/badge/Port-8007-06b6d4)

**Aethera** is a client-side customer support simulation and live agent console built for a storefront demo (**AetherCart**), served by a lightweight zero-dependency Node.js static server. Everything from conversation persistence and sentiment scoring to FAQ matching and optional Gemini 1.5 Flash calls runs cleanly in the browser using `localStorage` and ES modules.

---

## Dual-Persona Experience

Switch seamlessly between two views from the top navigation bar:

### 1. Customer Storefront & Chat Widget
- Interactive product showcase (`Apex Hyper-Jacket v2`, `Neural Glide Sneakers`, `Nano Chronograph`) with one-click **"Ask Aethera"** triggers.
- Floating support widget with quick-reply chips (`Track Order`, `Refund Policy`, `Speak to Agent`), mock file attachment, chat reset, and instant live-agent handover detection (`"transfer to human"`).

### 2. Support Agent Console
- **Analytics Overview**: Tracks Total Conversations, CSAT, Active Sessions, and Resolution Rate alongside **Chart.js** volume/sentiment and category charts.
- **Live Chats Workspace**: Filterable ticket queue, customer profile sidebar, real-time rule-based sentiment tagging (`positive`, `frustrated`, `neutral`), one-click **Intervene** / **Resolve** controls, and canned response shortcuts (`/greet`, `/refund`, `/thanks`, `/escalate`).
- **FAQ Manager**: Search, create, and manage knowledge base articles, plus **Auto-Generate FAQs** using Gemini 1.5 Flash when an API key is configured.
- **System Settings & Diagnostics**: Customize bot name, company name, system prompt, dark/light theme, optional Gemini API key, factory data reset, and a live **AI Diagnostics Debug Console** (last prompt, confidence %, estimated tokens, and raw JSON payload).

---

## Tech Stack

- **Static Server**: Built-in Node.js `http`, `fs`, `path` (`serve.js`, zero npm dependencies)
- **Client App**: HTML5, CSS3, Native JavaScript ES Modules (`app.js`, `ai-engine.js`, `storage.js`)
- **UI & Charts**: Lucide Icons + Chart.js (via CDN)
- **Optional AI**: Direct browser `fetch` to Google Generative Language API (`gemini-1.5-flash`)

---

## Project Structure

```text
ai-support-agent/
├── index.html          # Dual-view Customer Storefront & Agent Console UI
├── style.css           # Dark/light theme variables and responsive console layout
├── app.js              # View switching, widget logic, Chart.js dashboards & console actions
├── ai-engine.js        # Sentiment analyzer, FAQ scorer, Gemini 1.5 Flash client & FAQ generator
├── storage.js          # localStorage persistence, seed conversations & default FAQs
├── serve.js            # Zero-dependency Node.js static HTTP server (default port 8007)
├── run.bat             # Windows launcher (sets PORT=8007 and opens browser)
└── RUN_ON_ANY_PC.bat   # Portable Windows launcher
```

---

## Configuration

No `.env` file or `npm install` is required.

- **Port**: Controlled via `PORT` environment variable (defaults to **`8007`** in `serve.js`).
- **Gemini API Key *(optional)***: Configured in the UI under **Agent Console → System Settings** (stored in browser `localStorage`). Without a key, Aethera uses its built-in keyword/FAQ matcher and simulated thinking delay.

---

## How to Run

### Windows Batch Script

Double-click **`run.bat`** (or **`RUN_ON_ANY_PC.bat`**) to start `serve.js` on port `8007` and launch `http://127.0.0.1:8007`.

### Command Line

```bash
node serve.js
```

Then visit **`http://localhost:8007`**.
