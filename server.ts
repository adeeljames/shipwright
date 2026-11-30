import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ArchitectureDiagram,
  ArchitectureNode,
  DetectionAnalysis,
  GroundingSource,
  ProductionBundle,
  ProjectType,
  RepoFileContent,
  RepositorySnapshot,
} from './src/types/shipwright.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your key in the Settings > Secrets panel.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isQuotaOrRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('quota') ||
    msg.toLowerCase().includes('rate limit')
  );
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  if (isQuotaOrRateLimitError(err)) {
    return {
      status: 429,
      message:
        'Gemini API quota or rate limit reached (429 RESOURCE_EXHAUSTED). Wait a moment and retry, or update GEMINI_API_KEY in Settings > Secrets with a billing-enabled key.',
    };
  }
  const raw = err instanceof Error ? err.message : 'AI generation failed.';
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  return { status: 500, message: raw };
}

async function withRetry<T>(
  fn: () => Promise<T>,
  retries = 2,
  baseDelayMs = 2000
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const shouldRetry =
        attempt < retries &&
        (isQuotaOrRateLimitError(err) ||
          String(err).includes('503') ||
          String(err).includes('UNAVAILABLE'));
      if (!shouldRetry) {
        throw err;
      }
      const delay = baseDelayMs * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

interface ParsedRepo {
  owner: string;
  repo: string;
  branchHint?: string;
}

function parseGitHubRepoInput(rawInput: string): ParsedRepo {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Please provide a GitHub repository URL or owner/repo.');
  }

  const slugPattern = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;
  if (slugPattern.test(trimmed)) {
    const [owner, repoRaw] = trimmed.split('/');
    const repo = repoRaw.replace(/\.git$/i, '');
    return { owner, repo };
  }

  let parsedUrl: URL;
  try {
    const withProtocol =
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`;
    parsedUrl = new URL(withProtocol);
  } catch {
    throw new Error(
      'Invalid GitHub repository URL. Example: https://github.com/owner/repo'
    );
  }

  if (
    parsedUrl.hostname !== 'github.com' &&
    parsedUrl.hostname !== 'www.github.com'
  ) {
    throw new Error(
      'Only github.com repositories are supported (e.g. https://github.com/owner/repo).'
    );
  }

  const segments = parsedUrl.pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length < 2) {
    throw new Error(
      'URL must include both owner and repository name (https://github.com/owner/repo).'
    );
  }

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');
  const validPart = /^[a-zA-Z0-9_.-]+$/;
  if (!validPart.test(owner) || !validPart.test(repo)) {
    throw new Error('Repository owner or name contains invalid characters.');
  }

  let branchHint: string | undefined;
  if (segments[2] === 'tree' && segments[3]) {
    branchHint = segments.slice(3).join('/');
  }

  return { owner, repo, branchHint };
}

function buildGitHubHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Shipwright-Analyzer',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token && token.trim()) {
    headers['Authorization'] = `Bearer ${token.trim()}`;
  }
  return headers;
}

const IGNORED_DIRS = [
  'node_modules/',
  '.git/',
  '.next/',
  'dist/',
  'build/',
  'out/',
  '__pycache__/',
  '.venv/',
  'venv/',
  'env/',
  '.pytest_cache/',
  'coverage/',
  '.mypy_cache/',
  'target/',
  'vendor/',
];

const IGNORED_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.eot',
  '.otf',
  '.mp4',
  '.mp3',
  '.wav',
  '.pdf',
  '.zip',
  '.tar',
  '.gz',
  '.pkl',
  '.pt',
  '.pth',
  '.onnx',
  '.safetensors',
  '.bin',
  '.exe',
  '.dll',
  '.so',
  '.dylib',
  '.pyc',
  '.lock',
]);

const SKIP_EXACT_FILENAMES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'bun.lockb',
  'bun.lock',
  'poetry.lock',
  'uv.lock',
  'pipfile.lock',
]);

const HIGH_PRIORITY_FILES = new Set([
  'package.json',
  'requirements.txt',
  'pyproject.toml',
  'setup.py',
  'pipfile',
  'environment.yml',
  'go.mod',
  'cargo.toml',
  'pom.xml',
  'dockerfile',
  'docker-compose.yml',
  'docker-compose.yaml',
  'readme.md',
  '.env.example',
  'tsconfig.json',
  'vite.config.ts',
  'vite.config.js',
  'next.config.js',
  'next.config.mjs',
  'next.config.ts',
  'app.py',
  'main.py',
  'server.py',
  'api.py',
  'agent.py',
  'graph.py',
  'model.py',
  'inference.py',
  'predict.py',
  'serve.py',
  'train.py',
  'server.ts',
  'server.js',
  'index.ts',
  'index.js',
  'app.ts',
  'app.js',
]);

function scoreRepoFile(filePath: string, size: number): number {
  const lower = filePath.toLowerCase();
  const baseName = path.posix.basename(lower);

  if (
    IGNORED_DIRS.some(
      (dir) => lower.startsWith(dir) || lower.includes(`/${dir}`)
    )
  ) {
    return -1;
  }
  if (SKIP_EXACT_FILENAMES.has(baseName)) {
    return -1;
  }
  const ext = path.posix.extname(lower);
  if (
    IGNORED_EXTENSIONS.has(ext) ||
    lower.endsWith('.min.js') ||
    lower.endsWith('.min.css')
  ) {
    return -1;
  }
  if (size > 100_000) {
    return -1;
  }

  if (HIGH_PRIORITY_FILES.has(baseName)) {
    return 100 - filePath.split('/').length;
  }

  if (
    lower.startsWith('src/') ||
    lower.startsWith('app/') ||
    lower.startsWith('api/') ||
    lower.startsWith('server/') ||
    lower.startsWith('agents/') ||
    lower.startsWith('models/') ||
    lower.startsWith('langgraph/')
  ) {
    return 65 - filePath.split('/').length;
  }

  if (
    [
      '.py',
      '.ts',
      '.tsx',
      '.js',
      '.jsx',
      '.go',
      '.rs',
      '.yaml',
      '.yml',
      '.toml',
      '.json',
      '.md',
    ].includes(ext)
  ) {
    return 40 - filePath.split('/').length;
  }

  return 10;
}

interface GitTreeEntry {
  path: string;
  mode: string;
  type: 'blob' | 'tree';
  sha: string;
  size?: number;
}

async function githubFetchJson<T>(
  url: string,
  headers: Record<string, string>
): Promise<T> {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    let message = `GitHub API returned ${res.status}`;
    try {
      const errBody = (await res.json()) as { message?: string };
      if (errBody?.message) {
        message = errBody.message;
      }
    } catch {
      // ignore json parse failure
    }
    if (res.status === 404) {
      throw new Error(
        'Repository or branch not found. If this is a private repository, supply a GitHub Personal Access Token.'
      );
    }
    if (res.status === 403 && message.toLowerCase().includes('rate limit')) {
      throw new Error(
        'GitHub API rate limit reached for unauthenticated requests. Add a GitHub Personal Access Token to continue.'
      );
    }
    if (res.status === 401) {
      throw new Error('Invalid or expired GitHub Personal Access Token.');
    }
    throw new Error(`GitHub REST API error: ${message}`);
  }
  return (await res.json()) as T;
}

function extractGroundingSources(response: unknown): GroundingSource[] {
  const r = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{
          web?: { uri?: string; title?: string };
        }>;
      };
    }>;
  };
  const chunks = r?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (
      uri &&
      title &&
      (uri.startsWith('https://') || uri.startsWith('http://')) &&
      !seen.has(uri)
    ) {
      seen.add(uri);
      sources.push({ title, uri });
    }
  }
  return sources.slice(0, 8);
}

function normalizeDiagramLayout(nodes: ArchitectureNode[]): ArchitectureNode[] {
  const NODE_W = 224;
  const NODE_H = 104;
  const COL_GAP = 165;
  const ROW_GAP = 72;

  // Group into 4 clean logical columns left-to-right:
  // 0: edge, 1: compute, 2: ai_ml + data, 3: security_ops
  const colOrder: Array<ArchitectureNode[]> = [[], [], [], []];

  for (const node of nodes) {
    if (node.layer === 'edge') {
      colOrder[0].push(node);
    } else if (node.layer === 'compute') {
      colOrder[1].push(node);
    } else if (node.layer === 'ai_ml') {
      colOrder[2].unshift(node);
    } else if (node.layer === 'data') {
      colOrder[2].push(node);
    } else {
      colOrder[3].push(node);
    }
  }

  // Compact out any empty columns so diagram stays tight and balanced
  const activeCols = colOrder.filter((col) => col.length > 0);
  const maxRows = Math.max(1, ...activeCols.map((c) => c.length));
  const totalHeight = maxRows * NODE_H + (maxRows - 1) * ROW_GAP;

  const positioned: ArchitectureNode[] = [];
  activeCols.forEach((colNodes, colIdx) => {
    const colHeight =
      colNodes.length * NODE_H + (colNodes.length - 1) * ROW_GAP;
    const startY = 60 + Math.round((totalHeight - colHeight) / 2);
    const x = 60 + colIdx * (NODE_W + COL_GAP);

    colNodes.forEach((node, rowIdx) => {
      const y = startY + rowIdx * (NODE_H + ROW_GAP);
      positioned.push({
        ...node,
        x,
        y,
      });
    });
  });

  return positioned;
}

const app = express();
app.use(express.json({ limit: '6mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'shipwright' });
});

app.post('/api/github/analyze', async (req, res) => {
  try {
    const { repoUrl, branch: requestedBranch, token } = req.body as {
      repoUrl?: string;
      branch?: string;
      token?: string;
    };

    if (!repoUrl || typeof repoUrl !== 'string') {
      res.status(400).json({ error: 'Repository URL is required.' });
      return;
    }

    const { owner, repo, branchHint } = parseGitHubRepoInput(repoUrl);
    const headers = buildGitHubHeaders(token);

    interface GitHubRepoInfo {
      html_url: string;
      description: string | null;
      stargazers_count: number;
      language: string | null;
      default_branch: string;
    }

    const repoInfo = await githubFetchJson<GitHubRepoInfo>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      headers
    );

    const activeBranch =
      (requestedBranch && requestedBranch.trim()) ||
      branchHint ||
      repoInfo.default_branch ||
      'main';

    interface GitTreeResponse {
      sha: string;
      tree: GitTreeEntry[];
      truncated: boolean;
    }

    const treeData = await githubFetchJson<GitTreeResponse>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(activeBranch)}?recursive=1`,
      headers
    );

    const allBlobPaths = treeData.tree
      .filter((entry) => entry.type === 'blob')
      .map((entry) => entry.path);

    const scoredCandidates = treeData.tree
      .filter((entry) => entry.type === 'blob')
      .map((entry) => ({
        entry,
        score: scoreRepoFile(entry.path, entry.size ?? 0),
      }))
      .filter((item) => item.score >= 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);

    const analyzedFiles: RepoFileContent[] = [];
    let totalChars = 0;
    const MAX_TOTAL_CHARS = 38_000;
    const MAX_FILE_CHARS = 5_500;

    for (let i = 0; i < scoredCandidates.length; i += 6) {
      if (totalChars >= MAX_TOTAL_CHARS) break;
      const batch = scoredCandidates.slice(i, i + 6);
      const batchResults = await Promise.all(
        batch.map(async ({ entry }) => {
          try {
            const blob = await githubFetchJson<{
              content?: string;
              encoding?: string;
              size?: number;
            }>(
              `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${entry.sha}`,
              headers
            );
            if (!blob.content || blob.encoding !== 'base64') return null;
            const decoded = Buffer.from(
              blob.content.replace(/\n/g, ''),
              'base64'
            ).toString('utf8');
            if (decoded.includes('\u0000')) return null;

            const truncated = decoded.length > MAX_FILE_CHARS;
            const content = truncated
              ? `${decoded.slice(0, MAX_FILE_CHARS)}\n\n... [truncated]`
              : decoded;
            return {
              path: entry.path,
              content,
              size: entry.size ?? decoded.length,
              truncated,
            } as RepoFileContent;
          } catch {
            return null;
          }
        })
      );

      for (const file of batchResults) {
        if (!file) continue;
        if (totalChars + file.content.length > MAX_TOTAL_CHARS) continue;
        analyzedFiles.push(file);
        totalChars += file.content.length;
      }
    }

    if (analyzedFiles.length === 0) {
      res.status(400).json({
        error:
          'No readable source or configuration files were found in this repository.',
      });
      return;
    }

    const fileBundleText = analyzedFiles
      .map((f) => `=== ${f.path} ===\n${f.content}`)
      .join('\n\n');

    const treeOutline = allBlobPaths.slice(0, 80).join('\n');

    const ai = getAiClient();
    const aiResponse = await withRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Analyze this GitHub Proof-of-Concept (POC) repository.

Repo: ${owner}/${repo} (${activeBranch})
Description: ${repoInfo.description ?? 'None'}
Primary Language: ${repoInfo.language ?? 'Unknown'}

Paths (top 80):
${treeOutline}

Files:
${fileBundleText}

Classify into exactly one Project Type: "AI Agent", "ML Model", or "Website".
Identify archetype, frameworks, runtime, package manager, entry points, exposed port, env vars referenced, and concrete POC gaps keeping it from production.`,
              },
            ],
          },
        ],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a principal cloud architect inspecting a GitHub POC codebase. Be concise and cite actual filenames and dependencies observed.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              detectedProjectType: {
                type: Type.STRING,
                enum: ['AI Agent', 'ML Model', 'Website'],
              },
              confidenceNote: { type: Type.STRING },
              detectedArchetype: { type: Type.STRING },
              primaryLanguage: { type: Type.STRING },
              frameworks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              runtime: { type: Type.STRING },
              packageManager: { type: Type.STRING },
              entryPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              exposedPort: { type: Type.INTEGER },
              envVarsDetected: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              pocGaps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'summary',
              'detectedProjectType',
              'confidenceNote',
              'detectedArchetype',
              'primaryLanguage',
              'frameworks',
              'runtime',
              'packageManager',
              'entryPoints',
              'exposedPort',
              'envVarsDetected',
              'pocGaps',
            ],
          },
        },
      })
    );

    const analysis = JSON.parse(
      (aiResponse.text ?? '{}').trim()
    ) as DetectionAnalysis;

    const repository: RepositorySnapshot = {
      owner,
      repo,
      url: repoInfo.html_url,
      branch: activeBranch,
      defaultBranch: repoInfo.default_branch,
      description: repoInfo.description ?? '',
      stars: repoInfo.stargazers_count ?? 0,
      primaryLanguage: repoInfo.language ?? analysis.primaryLanguage,
      totalTreeFiles: allBlobPaths.length,
      analyzedFiles,
      treePaths: allBlobPaths.slice(0, 150),
    };

    res.json({ repository, analysis });
  } catch (err) {
    const formatted = formatGeminiError(err);
    console.error('[analyze error]', formatted.message);
    res.status(formatted.status >= 400 ? formatted.status : 400).json({
      error: formatted.message,
    });
  }
});

app.post('/api/production/generate', async (req, res) => {
  try {
    const {
      repository,
      analysis,
      projectType,
      cloudPlatform,
    } = req.body as {
      repository?: RepositorySnapshot;
      analysis?: DetectionAnalysis;
      projectType?: ProjectType;
      cloudPlatform?: string;
    };

    if (!repository || !analysis || !projectType || !cloudPlatform) {
      res.status(400).json({
        error:
          'Repository snapshot, analysis, project type, and cloud platform are required.',
      });
      return;
    }

    const ai = getAiClient();

    // Step 1: Compact Google Search Grounding for best cloud architecture
    let researchSummary = '';
    let sources: GroundingSource[] = [];

    try {
      const searchPrompt = `Summarize in under 220 words the current best-practice production deployment architecture on ${cloudPlatform} for a "${projectType}" (${analysis.primaryLanguage}, ${analysis.frameworks.slice(0, 4).join(', ')}). Include recommended compute, ingress/TLS, secrets/IAM, data/AI services, and observability.`;

      const groundedResponse = await withRetry(
        () =>
          ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: searchPrompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              tools: [{ googleSearch: {} }],
            },
          }),
        1,
        1500
      );

      researchSummary = (groundedResponse.text ?? '').trim();
      sources = extractGroundingSources(groundedResponse);
    } catch (searchErr) {
      // If search grounding hits transient rate limit, continue gracefully with architectural synthesis
      console.warn(
        '[grounding fallback]',
        searchErr instanceof Error ? searchErr.message : String(searchErr)
      );
      researchSummary = `Synthesized using ${cloudPlatform} reference architecture standards for ${projectType} workloads running ${analysis.primaryLanguage} (${analysis.frameworks.join(', ')}).`;
    }

    // Step 2: Compact, high-signal repo digest to keep token usage fast & quota-friendly
    const condensedFiles = repository.analyzedFiles
      .slice(0, 10)
      .map((f) => `--- ${f.path} ---\n${f.content.slice(0, 2200)}`)
      .join('\n\n');

    const synthesisPrompt = `Convert this Proof-of-Concept GitHub repo into a deployment-ready production system on ${cloudPlatform}.

Repo: ${repository.owner}/${repository.repo} (${repository.branch})
Project Type: ${projectType}
Cloud Platform: ${cloudPlatform}
Stack: ${analysis.detectedArchetype} | ${analysis.primaryLanguage} (${analysis.runtime}) | ${analysis.packageManager}
Frameworks: ${analysis.frameworks.join(', ')}
Entry Points: ${analysis.entryPoints.join(', ')} | Port: ${analysis.exposedPort}
Env Vars: ${analysis.envVarsDetected.join(', ') || 'None'}
POC Gaps: ${analysis.pocGaps.join('; ')}

Cloud Research Notes:
${researchSummary}

Key Repo Files:
${condensedFiles}

Return JSON with "files", "report", and "architecture":
1. "files" (6 to 8 complete production files tailored to THIS repo & ${cloudPlatform}):
   - Multi-stage "Dockerfile" (non-root user, HEALTHCHECK, exact runtime & entrypoint)
   - ".dockerignore"
   - "docker-compose.prod.yml"
   - Cloud-native deploy/IaC manifest for ${cloudPlatform} (e.g., cloudbuild.yaml + service.yaml, ECS/Terraform, Azure Bicep, OCI Terraform/OKE, or custom platform config)
   - ".github/workflows/deploy.yml"
   - ".env.example"
   - Language-appropriate production wrapper/config (e.g. gunicorn.conf.py, nginx.conf, or production healthcheck entrypoint)
2. "report": executiveSummary, 4-5 architecturalShifts, fileChanges, securityHardening list, envVariables, and ordered deploySteps with CLI commands.
3. "architecture": title, summary, 7-8 non-overlapping cloud nodes (x in 80..950, y in 70..470 across layers edge/compute/ai_ml/data/security_ops), and 7-10 directed edges with protocol labels.`;

    const synthesisResponse = await withRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: synthesisPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are a staff DevOps & cloud architect. Output valid JSON strictly conforming to the schema. Every generated file must be complete and production-ready with zero TODO placeholders.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              files: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    path: { type: Type.STRING },
                    language: { type: Type.STRING },
                    action: {
                      type: Type.STRING,
                      enum: ['created', 'modified'],
                    },
                    purpose: { type: Type.STRING },
                    content: { type: Type.STRING },
                  },
                  required: ['path', 'language', 'action', 'purpose', 'content'],
                },
              },
              report: {
                type: Type.OBJECT,
                properties: {
                  executiveSummary: { type: Type.STRING },
                  architecturalShifts: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        area: { type: Type.STRING },
                        beforePoc: { type: Type.STRING },
                        afterProduction: { type: Type.STRING },
                        rationale: { type: Type.STRING },
                      },
                      required: [
                        'area',
                        'beforePoc',
                        'afterProduction',
                        'rationale',
                      ],
                    },
                  },
                  fileChanges: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        path: { type: Type.STRING },
                        changeType: {
                          type: Type.STRING,
                          enum: ['created', 'modified'],
                        },
                        summary: { type: Type.STRING },
                      },
                      required: ['path', 'changeType', 'summary'],
                    },
                  },
                  securityHardening: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  envVariables: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        required: { type: Type.BOOLEAN },
                        description: { type: Type.STRING },
                        exampleValue: { type: Type.STRING },
                      },
                      required: [
                        'name',
                        'required',
                        'description',
                        'exampleValue',
                      ],
                    },
                  },
                  deploySteps: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        step: { type: Type.INTEGER },
                        title: { type: Type.STRING },
                        command: { type: Type.STRING },
                        notes: { type: Type.STRING },
                      },
                      required: ['step', 'title', 'command', 'notes'],
                    },
                  },
                },
                required: [
                  'executiveSummary',
                  'architecturalShifts',
                  'fileChanges',
                  'securityHardening',
                  'envVariables',
                  'deploySteps',
                ],
              },
              architecture: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  nodes: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        label: { type: Type.STRING },
                        service: { type: Type.STRING },
                        layer: {
                          type: Type.STRING,
                          enum: [
                            'edge',
                            'compute',
                            'ai_ml',
                            'data',
                            'security_ops',
                          ],
                        },
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        description: { type: Type.STRING },
                        tier: { type: Type.STRING },
                        securityNote: { type: Type.STRING },
                      },
                      required: [
                        'id',
                        'label',
                        'service',
                        'layer',
                        'x',
                        'y',
                        'description',
                        'tier',
                        'securityNote',
                      ],
                    },
                  },
                  edges: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        from: { type: Type.STRING },
                        to: { type: Type.STRING },
                        label: { type: Type.STRING },
                        protocol: { type: Type.STRING },
                      },
                      required: ['id', 'from', 'to', 'label', 'protocol'],
                    },
                  },
                },
                required: ['title', 'summary', 'nodes', 'edges'],
              },
            },
            required: ['files', 'report', 'architecture'],
          },
        },
      })
    );

    const parsed = JSON.parse((synthesisResponse.text ?? '{}').trim()) as {
      files: ProductionBundle['files'];
      report: ProductionBundle['report'];
      architecture: Omit<ArchitectureDiagram, 'researchSummary' | 'sources'>;
    };

    const normalizedNodes = normalizeDiagramLayout(parsed.architecture.nodes);

    const bundle: ProductionBundle = {
      projectType,
      cloudPlatform,
      files: parsed.files,
      report: parsed.report,
      architecture: {
        ...parsed.architecture,
        nodes: normalizedNodes,
        researchSummary,
        sources,
      },
    };

    res.json(bundle);
  } catch (err) {
    const formatted = formatGeminiError(err);
    console.error('[generate error]', formatted.message);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shipwright server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
