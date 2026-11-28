export type ProjectType = 'AI Agent' | 'ML Model' | 'Website';

export type CloudPlatform =
  | 'Google Cloud'
  | 'Microsoft Azure'
  | 'AWS Cloud'
  | 'Oracle Cloud'
  | 'Other';

export type ArchitectureLayer =
  | 'edge'
  | 'compute'
  | 'ai_ml'
  | 'data'
  | 'security_ops';

export interface RepoFileContent {
  path: string;
  content: string;
  size: number;
  truncated?: boolean;
}

export interface RepositorySnapshot {
  owner: string;
  repo: string;
  url: string;
  branch: string;
  defaultBranch: string;
  description: string;
  stars: number;
  primaryLanguage: string;
  totalTreeFiles: number;
  analyzedFiles: RepoFileContent[];
  treePaths: string[];
}

export interface DetectionAnalysis {
  summary: string;
  detectedProjectType: ProjectType;
  confidenceNote: string;
  detectedArchetype: string;
  primaryLanguage: string;
  frameworks: string[];
  runtime: string;
  packageManager: string;
  entryPoints: string[];
  exposedPort: number;
  envVarsDetected: string[];
  pocGaps: string[];
}

export interface GeneratedFile {
  path: string;
  language: string;
  action: 'created' | 'modified';
  purpose: string;
  content: string;
}

export interface ArchitecturalShift {
  area: string;
  beforePoc: string;
  afterProduction: string;
  rationale: string;
}

export interface FileChangeItem {
  path: string;
  changeType: 'created' | 'modified';
  summary: string;
}

export interface EnvVarSpec {
  name: string;
  required: boolean;
  description: string;
  exampleValue: string;
}

export interface DeployStep {
  step: number;
  title: string;
  command: string;
  notes: string;
}

export interface ChangeReport {
  executiveSummary: string;
  architecturalShifts: ArchitecturalShift[];
  fileChanges: FileChangeItem[];
  securityHardening: string[];
  envVariables: EnvVarSpec[];
  deploySteps: DeployStep[];
}

export interface ArchitectureNode {
  id: string;
  label: string;
  service: string;
  layer: ArchitectureLayer;
  x: number;
  y: number;
  description: string;
  tier: string;
  securityNote: string;
}

export interface ArchitectureEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  protocol: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ArchitectureDiagram {
  title: string;
  summary: string;
  researchSummary: string;
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
  sources: GroundingSource[];
}

export interface ProductionBundle {
  projectType: ProjectType;
  cloudPlatform: string;
  files: GeneratedFile[];
  report: ChangeReport;
  architecture: ArchitectureDiagram;
}
