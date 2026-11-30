# Shipwright

**Shipwright** takes a Proof-of-Concept (POC) GitHub repository and converts it into a production-ready cloud deployment package—complete with multi-stage Dockerfiles, cloud-native IaC/deployment manifests, CI/CD workflows, a technical migration report, and an interactive, web-grounded cloud architecture diagram.

---

## What Shipwright Does

1. **Connect & Scan GitHub Repositories**  
   Paste any public GitHub repository URL (or `owner/repo` shorthand), optionally specifying a branch or an in-memory Personal Access Token (PAT) for private repositories. Shipwright reads the repository tree and prioritized manifests/source modules via the GitHub REST API.

2. **Automatic Stack Detection & Workload Classification**  
   Inspects languages, frameworks, package managers, entry points, exposed ports, referenced environment variables, and production readiness gaps, then recommends a workload type—which you can confirm or override:
   - **AI Agent** (LangGraph, tool-calling workflows, MCP servers, orchestration)
   - **ML Model** (inference endpoints, training pipelines, GPU/vector workloads)
   - **Website** (SPAs, SSR apps, SaaS portals, full-stack web APIs)

3. **Target Cloud Synthesis & Grounded Architecture**  
   Select a destination cloud platform to generate tailored production files, a change report, and an interactive deployment topology:
   - **Google Cloud** (Cloud Run, GKE, Artifact Registry, Cloud Build)
   - **Microsoft Azure** (Container Apps, AKS, ACR, Bicep IaC)
   - **AWS Cloud** (ECS Fargate, App Runner, EKS, ECR)
   - **Oracle Cloud** (OCI Container Instances, OKE, OCIR)
   - **Other / Custom** (Fly.io, DigitalOcean, Cloudflare, self-hosted Kubernetes, etc.)

4. **Inspect, Copy, and Export Everything**  
   - **Production Files Viewer**: Browse generated files alongside the original POC files with syntax highlighting, line wrapping, and one-click copy.
   - **ZIP Bundle Download**: Export all generated production files plus `SHIPWRIGHT_REPORT.md` in a single `.zip` archive.
   - **Migration & Change Report**: Side-by-side POC-to-production comparison, security hardening checklist, environment variable specification, and copyable CLI deployment runbook.
   - **Interactive Architecture Canvas**: Drag nodes, pan/zoom, fit all nodes to viewport, inspect individual cloud services & network boundaries, review web-grounded documentation citations, and export the diagram as an `.svg`.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, JSZip
- **Backend**: Node.js (v22+), Express, `@google/genai` (with Google Search grounding and automatic model fallback), optional Groq API fallback
- **Build & Tooling**: Vite, `tsx`

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20` (Node 22 recommended)
- A **Gemini API key** (`GEMINI_API_KEY`) for repository analysis, web-grounded cloud research, and production synthesis
- *(Optional)* A **Groq API key** (`GROQ_API_KEY`) as an automatic server-side fallback if primary models hit temporary rate limits or traffic spikes

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root (using `.env.example` as a reference):

```env
GEMINI_API_KEY="your_gemini_api_key"
GROQ_API_KEY=""
APP_URL="http://localhost:3000"
```

> **Note**: API keys are read strictly on the server inside `server.ts` and are never exposed to browser clients. GitHub Personal Access Tokens entered in the UI are used only in-memory for the immediate GitHub REST API read and are never stored or logged.

### 3. Run in Development

```bash
npm run dev
```

The Express + Vite development server starts on `http://localhost:3000`.

### 4. Build & Run in Production

```bash
npm run build
npm start
```

### Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Starts Express with Vite middleware on port `3000` |
| `npm run build` | Builds the React frontend into `dist/` |
| `npm start` | Runs the production server serving `dist/` and `/api/*` |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run clean` | Removes build artifacts (`dist/`) |

---

## How to Use

1. **Open Shipwright** and paste a GitHub repository URL (e.g. `https://github.com/langchain-ai/react-agent` or `owner/repo`) into the **Inspect GitHub Repository** input, or click **Paste** / choose one of the quick-start sample repositories.
2. *(Optional)* Click **Branch / Private Token** to target a non-default branch or supply a read-only GitHub PAT for private repositories.
3. Click **Analyze** to inspect the codebase and view detected frameworks, ports, environment variables, and POC gaps.
4. Confirm or switch the **Project Type** (`AI Agent`, `ML Model`, or `Website`).
5. Click your **Target Cloud Platform** (`Google Cloud`, `Microsoft Azure`, `AWS Cloud`, `Oracle Cloud`, or `Other / Custom`).
6. Review the generated tabs in the top bar:
   - **Production Files** — inspect code and download the complete `.zip` bundle
   - **Change Report** — review architectural shifts, hardening steps, env vars, and CLI deploy commands
   - **Architecture** — explore the interactive cloud diagram, inspect services, and export `.svg`

---

## Backend API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check returning `{ "status": "ok", "service": "shipwright" }` |
| `POST` | `/api/github/analyze` | Fetches prioritized repo files via GitHub REST API and returns stack detection & POC gaps |
| `POST` | `/api/production/generate` | Runs web-grounded cloud research + synthesis to return production files, migration report, and architecture graph |

---

## Project Structure

```text
.
├── server.ts                            # Express server, GitHub REST scanner, and AI synthesis API
├── index.html                           # HTML shell & typography imports
├── .env.example                         # Environment variable template
├── package.json                         # Scripts and dependencies
└── src/
    ├── App.tsx                          # Top-level workflow state, ZIP export, and modal preview
    ├── index.css                        # Tailwind CSS v4 theme & layout styles
    ├── types/
    │   └── shipwright.ts                # Shared TypeScript interfaces
    └── components/
        ├── TopBar.tsx                   # Navigation header & primary ZIP/connect action
        ├── ConnectRepoStage.tsx         # GitHub repo URL input, paste controls & workflow overview
        ├── ClassifyProjectStage.tsx     # Stack analysis summary, workload & cloud selectors
        ├── CodeViewerPanel.tsx          # Split file explorer & syntax-highlighted code viewer
        ├── ChangeReportPanel.tsx        # POC-to-production report, env table & CLI runbook
        └── ArchitectureCanvasPanel.tsx  # Interactive node-edge canvas, service inspector & SVG export
```
