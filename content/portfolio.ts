/**
 * Deep's portfolio as structured data.
 * The About page's tools, its visual components and the system prompt all read from here,
 * so this is the one place to edit roles, projects and skills.
 */

export type SkillId =
  | 'agents'
  | 'llm'
  | 'rag'
  | 'prompt'
  | 'evals'
  | 'aws'
  | 'terraform'
  | 'docker'
  | 'python'
  | 'typescript'
  | 'nextjs'
  | 'react'
  | 'pytorch'
  | 'deep-learning'
  | 'computer-vision'
  | 'diffusion'
  | 'nlp'
  | 'pyspark'
  | 'neo4j'
  | 'swift'
  | 'kotlin'
  | 'csharp'
  | 'java'
  | 'open-source';

export interface Skill {
  id: SkillId;
  label: string;
  group: 'AI' | 'ML' | 'Cloud' | 'Data' | 'Languages' | 'Web' | 'Community';
}

export interface TimelineEntry {
  id: string;
  kind: 'role' | 'education' | 'certification' | 'publication';
  title: string;
  org: string;
  location?: string;
  start: string; // YYYY-MM, or YYYY when only the year is known
  end?: string; // YYYY-MM, missing means present
  highlights: string[];
  skills: SkillId[];
  url?: string;
}

export interface ProjectMetricsSource {
  /** owner/name on GitHub, for stars, forks and last push */
  githubRepo?: string;
  /** owner/name whose GitHub release assets count as downloads */
  releaseRepo?: string;
  /** npm package name, for weekly, monthly and yearly downloads */
  npmPackage?: string;
  /** PyPI package name, for weekly and monthly downloads from pypistats.org */
  pypiPackage?: string;
}

/** Projects are listed in the order visitors should see them; featured ones lead. */
export interface Project {
  id: string;
  title: string;
  summary: string;
  highlights: string[];
  skills: SkillId[];
  /** Timeline entries this project came out of */
  relatedTo: string[];
  tags: string[];
  url?: string;
  demoUrl?: string;
  metrics: ProjectMetricsSource;
  featured?: boolean;
}

export const profile = {
  name: 'Deepratna Awale',
  nickname: 'Deep',
  headline: 'Senior Software Engineer, Agentic AI @ Nasdaq',
  location: "St. John's, Newfoundland and Labrador, Canada",
  summary:
    'I build AI agents and the systems they run on: the agents themselves, plus the pipelines, prompt engineering, evaluation and cloud infrastructure that let other engineers ship agents safely.',
  links: {
    portfolio: 'https://deepratna-awale.dev',
    github: 'https://github.com/deepratna-awale',
    linkedin: 'https://www.linkedin.com/in/deepratna-awale/',
    resume: '/Resume.pdf',
    email: 'awale.deep@gmail.com',
  },
};

export const skills: Skill[] = [
  { id: 'agents', label: 'AI agents', group: 'AI' },
  { id: 'llm', label: 'LLM apps', group: 'AI' },
  { id: 'rag', label: 'RAG', group: 'AI' },
  { id: 'prompt', label: 'Prompt engineering', group: 'AI' },
  { id: 'evals', label: 'Evals', group: 'AI' },
  { id: 'pytorch', label: 'PyTorch', group: 'ML' },
  { id: 'deep-learning', label: 'Deep learning', group: 'ML' },
  { id: 'computer-vision', label: 'Computer vision', group: 'ML' },
  { id: 'diffusion', label: 'Stable Diffusion', group: 'ML' },
  { id: 'nlp', label: 'NLP', group: 'ML' },
  { id: 'aws', label: 'AWS', group: 'Cloud' },
  { id: 'terraform', label: 'Terraform', group: 'Cloud' },
  { id: 'docker', label: 'Docker and CI/CD', group: 'Cloud' },
  { id: 'pyspark', label: 'PySpark / ETL', group: 'Data' },
  { id: 'neo4j', label: 'Neo4j', group: 'Data' },
  { id: 'python', label: 'Python', group: 'Languages' },
  { id: 'typescript', label: 'TypeScript', group: 'Languages' },
  { id: 'swift', label: 'Swift', group: 'Languages' },
  { id: 'kotlin', label: 'Kotlin', group: 'Languages' },
  { id: 'csharp', label: 'C#', group: 'Languages' },
  { id: 'java', label: 'Java', group: 'Languages' },
  { id: 'nextjs', label: 'Next.js', group: 'Web' },
  { id: 'react', label: 'React', group: 'Web' },
  { id: 'open-source', label: 'Open source', group: 'Community' },
];

export const timeline: TimelineEntry[] = [
  {
    id: 'nasdaq',
    kind: 'role',
    title: 'Senior Software Engineer, Agentic AI',
    org: 'Nasdaq',
    location: "St. John's, NL",
    start: '2026-05',
    highlights: [
      'Build production AI agents, and the shared pipeline other developers use to build and ship their own.',
      'Work across tools and skills for agents, reliable outputs, prompt engineering, evaluation, performance and CI/CD.',
      'Improved a production agent’s specificity and recall while cutting its response time in half.',
    ],
    skills: [
      'agents',
      'llm',
      'prompt',
      'evals',
      'aws',
      'python',
      'kotlin',
      'java',
    ],
    url: 'https://www.nasdaq.com/',
  },
  {
    id: 'innodata',
    kind: 'role',
    title: 'Generative AI Associate',
    org: 'Innodata Inc.',
    location: 'Toronto, ON',
    start: '2025-08',
    end: '2026-05',
    highlights: [
      'Evaluated and rated AI model outputs for quality, relevance and accuracy for Meta.',
      'Contributed to open-source tooling like Redlite for toxicity testing and benchmark metrics.',
      'Supported dataset development through data collection and augmentation to reduce overfitting.',
    ],
    skills: ['evals', 'llm', 'python', 'open-source'],
  },
  {
    id: 'aws-mle',
    kind: 'certification',
    title: 'AWS Certified Machine Learning Engineer, Associate',
    org: 'Amazon Web Services',
    start: '2025',
    end: '2025',
    highlights: [],
    skills: ['aws'],
  },
  {
    id: 'mun',
    kind: 'education',
    title: 'MASc, Computer Engineering',
    org: 'Memorial University of Newfoundland',
    location: "St. John's, NL",
    start: '2022',
    end: '2024',
    highlights: [
      'Thesis: a hybrid CNN + MLP that estimates ocean wave height from Wamos II radar images.',
    ],
    skills: ['deep-learning', 'computer-vision', 'pytorch', 'python'],
  },
  {
    id: 'taes',
    kind: 'publication',
    title: 'Theoretical Answer Evaluation System [T.A.E.S]',
    org: 'IJSRP',
    start: '2022',
    end: '2022',
    highlights: [
      'Automated scoring of theory answers with plagiarism detection and grammar penalties.',
    ],
    skills: ['nlp', 'python'],
  },
  {
    id: 'semantic-analysis',
    kind: 'publication',
    title: 'Semantic Analysis of Long Answers',
    org: 'IRJCS',
    start: '2021',
    end: '2021',
    highlights: [
      'Grades long-form exam answers by encoding sentences with a Deep Averaging Network and comparing them to an answer key.',
    ],
    skills: ['nlp', 'deep-learning', 'python'],
  },
  {
    id: 'rgcer',
    kind: 'education',
    title: 'BEng, Information Technology',
    org: 'RGCER',
    location: 'Nagpur, India',
    start: '2017',
    end: '2021',
    highlights: [],
    skills: ['python'],
  },
];

export const projects: Project[] = [
  {
    id: '3t-chat',
    title: '3T Chat',
    summary:
      'This site: a serverless Next.js LLM chat with my personality, deployed on Vercel.',
    highlights: [
      'The About page is an agent that picks which views to show you',
      'Live GitHub and npm data, refreshed automatically',
    ],
    skills: ['llm', 'agents', 'typescript', 'nextjs', 'react'],
    relatedTo: [],
    tags: ['agents', 'web'],
    url: 'https://github.com/deepratna-awale/3t-chatbot',
    metrics: { githubRepo: 'deepratna-awale/3t-chatbot' },
    featured: true,
  },
  {
    id: 'terminal-portfolio',
    title: 'Terminal portfolio',
    summary:
      'My main portfolio: a terminal-style React site on AWS Lightsail with an assistant on Amazon Bedrock.',
    highlights: [
      'Provisioned with Terraform, deployed by GitHub Actions',
      'Assistant runs on Amazon Bedrock',
    ],
    skills: ['react', 'typescript', 'aws', 'terraform', 'docker', 'llm'],
    relatedTo: [],
    tags: ['web', 'infrastructure'],
    url: 'https://deepratna-awale.dev',
    metrics: {},
    featured: true,
  },
  {
    id: 'open-wallpaper-engine',
    title: 'Open Wallpaper Engine for macOS',
    summary:
      'An actively maintained player for Wallpaper Engine wallpapers on the Mac.',
    highlights: [
      'Brings Wallpaper Engine wallpapers to macOS',
      'Actively maintained fork',
    ],
    skills: ['swift', 'open-source'],
    relatedTo: [],
    tags: ['macos', 'open source', 'graphics'],
    url: 'https://github.com/deepratna-awale/open-wallpaper-engine-mac',
    demoUrl: 'https://openwallpaperengine.app/',
    metrics: {
      githubRepo: 'deepratna-awale/open-wallpaper-engine-mac',
      releaseRepo: 'deepratna-awale/open-wallpaper-engine-mac',
    },
    featured: true,
  },
  {
    id: 'emotica',
    title: 'Emotica',
    summary:
      "Emotica (formerly AutoExpress) repaints a character's face with 28 emotions and keeps everything else the same: pose, outfit, background and art style.",
    highlights: [
      '28 expressions from a single character image',
      'YOLOv8 finds the face, Stable Diffusion inpaints only that region',
      'Made for expression sprites, such as SillyTavern character cards and visual novels',
    ],
    skills: ['diffusion', 'computer-vision', 'python'],
    relatedTo: [],
    tags: ['generative ai', 'computer vision'],
    url: 'https://github.com/deepratna-awale/Emotica',
    metrics: { githubRepo: 'deepratna-awale/Emotica' },
    featured: true,
  },
  {
    id: 'sd-parsers',
    title: 'sd-parsers',
    summary:
      'Open-source packages for npm (sd-parsers) and PyPI (sd-parse), with a live API and demo site, that extract AI image generation metadata from images.',
    highlights: [
      'Reads metadata from AUTOMATIC1111, ComfyUI, Fooocus, InvokeAI, NovelAI and more',
      'Works in the browser',
      'Published from GitHub Actions with npm trusted publishing',
    ],
    skills: ['typescript', 'python', 'diffusion', 'open-source'],
    relatedTo: [],
    tags: ['generative ai', 'npm', 'open source'],
    url: 'https://github.com/deepratna-awale/sd-parsers',
    demoUrl: 'https://sd-parsers.vercel.app/',
    metrics: {
      githubRepo: 'deepratna-awale/sd-parsers',
      npmPackage: 'sd-parsers',
      pypiPackage: 'sd-parse',
    },
  },
  {
    id: 'stability-matrix',
    title: 'Stability Matrix (contributor)',
    summary:
      'Open-source contributions to Stability Matrix by LykosAI, a desktop app for installing and running Stable Diffusion tools. It is their project; these are my pull requests.',
    highlights: [
      'Merged: fixed the CivitAI model browser failing on images with no width or height',
      'Merged: fixed a crash when searching in the Python Packages dialog',
      'Merged: added a log level setting for the log file and console, and quieted noisy ComfyUI websocket logs',
      'Open: read cover images and model info from safetensors headers, and detect generation data from more generators',
    ],
    skills: ['csharp', 'diffusion', 'open-source'],
    relatedTo: [],
    tags: ['open source', 'contribution', 'generative ai'],
    url: 'https://github.com/LykosAI/StabilityMatrix/pulls?q=author%3Adeepratna-awale',
    metrics: {},
  },
  {
    id: 'agentcore-tf',
    title: 'AgentCore-TF',
    summary:
      'A Terraform module for multi-agent (A2A) setups on AWS Bedrock AgentCore.',
    highlights: [
      'Provisions agent-to-agent setups on Bedrock AgentCore as code',
    ],
    skills: ['agents', 'aws', 'terraform'],
    relatedTo: [],
    tags: ['agents', 'infrastructure', 'aws'],
    url: 'https://github.com/deepratna-awale/AgentCore-TF',
    metrics: { githubRepo: 'deepratna-awale/AgentCore-TF' },
  },
  {
    id: 'fraud-detection',
    title: 'Fraud Detection',
    summary:
      'PySpark ETL and Neo4j graph features for fraud detection on synthetic transaction data.',
    highlights: ['89% precision and 84% recall', 'Graph features from Neo4j'],
    skills: ['pyspark', 'neo4j', 'python'],
    relatedTo: [],
    tags: ['data', 'fraud'],
    metrics: {},
  },
  {
    id: 'wave-height',
    title: 'Ocean Wave Height Estimation',
    summary:
      'A hybrid CNN + MLP trained on Wamos II radar data. My thesis work.',
    highlights: ['Estimates wave height from marine radar images'],
    skills: ['deep-learning', 'computer-vision', 'pytorch', 'python'],
    relatedTo: ['mun'],
    tags: ['research', 'computer vision'],
    metrics: {},
  },
  {
    id: 'surface-reconstruction',
    title: '3D Surface Reconstruction',
    summary:
      'COLMAP and OpenCV reconstruction of surfaces from images of the Brutus rig.',
    highlights: ['Multi-view reconstruction with COLMAP'],
    skills: ['computer-vision', 'python'],
    relatedTo: ['mun'],
    tags: ['research', 'computer vision'],
    metrics: {},
  },
];

export const skillById = new Map(skills.map((s) => [s.id, s]));
export const projectById = new Map(projects.map((p) => [p.id, p]));
export const timelineById = new Map(timeline.map((t) => [t.id, t]));

/** Every id a tool or component can point at */
export type ItemRef =
  | { kind: 'project'; id: string }
  | { kind: 'timeline'; id: string }
  | { kind: 'skill'; id: SkillId };

export function findItem(id: string): ItemRef | null {
  if (projectById.has(id)) return { kind: 'project', id };
  if (timelineById.has(id)) return { kind: 'timeline', id };
  if (skillById.has(id as SkillId)) return { kind: 'skill', id: id as SkillId };
  return null;
}

export function itemLabel(id: string) {
  return (
    projectById.get(id)?.title ??
    timelineById.get(id)?.title ??
    skillById.get(id as SkillId)?.label ??
    id
  );
}

/** Ids connected to an item: its skills, and the projects and timeline entries that share them */
export function connectionsOf(id: string): string[] {
  const out = new Set<string>();
  const project = projectById.get(id);
  const entry = timelineById.get(id);
  const skill = skillById.get(id as SkillId);
  if (project) {
    for (const s of project.skills) out.add(s);
    for (const r of project.relatedTo) out.add(r);
  }
  if (entry) {
    for (const s of entry.skills) out.add(s);
    for (const p of projects) if (p.relatedTo.includes(entry.id)) out.add(p.id);
  }
  if (skill) {
    for (const p of projects) if (p.skills.includes(skill.id)) out.add(p.id);
    for (const t of timeline) if (t.skills.includes(skill.id)) out.add(t.id);
  }
  out.delete(id);
  return [...out];
}

/** A plain-text copy for the system prompt */
export function contentForPrompt() {
  const lines: string[] = [];
  lines.push('TIMELINE (id: title, org, dates)');
  for (const t of timeline) {
    lines.push(
      `- ${t.id} [${t.kind}]: ${t.title}, ${t.org}, ${t.start} to ${t.end ?? 'present'}`,
    );
    for (const h of t.highlights) lines.push(`    * ${h}`);
  }
  lines.push('', 'PROJECTS (id: title)');
  for (const p of projects) {
    const link = p.demoUrl ?? p.url;
    lines.push(
      `- ${p.id}: ${p.title}. ${p.summary}${link ? ` Link: ${link}` : ''}`,
    );
    for (const h of p.highlights) lines.push(`    * ${h}`);
  }
  lines.push('', 'SKILLS (id: label)');
  lines.push(skills.map((s) => `${s.id}: ${s.label}`).join('; '));
  return lines.join('\n');
}
