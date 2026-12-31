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
  | 'langgraph'
  | 'local-llms'
  | 'fastapi'
  | 'postgres'
  | 'video-diffusion'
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
  { id: 'langgraph', label: 'LangChain / LangGraph', group: 'AI' },
  { id: 'local-llms', label: 'Local LLMs (Ollama)', group: 'AI' },
  { id: 'pytorch', label: 'PyTorch', group: 'ML' },
  { id: 'deep-learning', label: 'Deep learning', group: 'ML' },
  { id: 'computer-vision', label: 'Computer vision', group: 'ML' },
  { id: 'diffusion', label: 'Stable Diffusion', group: 'ML' },
  { id: 'nlp', label: 'NLP', group: 'ML' },
  { id: 'video-diffusion', label: 'Video diffusion', group: 'ML' },
  { id: 'aws', label: 'AWS', group: 'Cloud' },
  { id: 'terraform', label: 'Terraform', group: 'Cloud' },
  { id: 'docker', label: 'Docker and CI/CD', group: 'Cloud' },
  { id: 'pyspark', label: 'PySpark / ETL', group: 'Data' },
  { id: 'neo4j', label: 'Neo4j', group: 'Data' },
  { id: 'postgres', label: 'Postgres', group: 'Data' },
  { id: 'python', label: 'Python', group: 'Languages' },
  { id: 'typescript', label: 'TypeScript', group: 'Languages' },
  { id: 'swift', label: 'Swift', group: 'Languages' },
  { id: 'kotlin', label: 'Kotlin', group: 'Languages' },
  { id: 'csharp', label: 'C#', group: 'Languages' },
  { id: 'java', label: 'Java', group: 'Languages' },
  { id: 'nextjs', label: 'Next.js', group: 'Web' },
  { id: 'react', label: 'React', group: 'Web' },
  { id: 'fastapi', label: 'FastAPI', group: 'Web' },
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
      'terraform',
      'docker',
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
      'Automated scoring of theory answers by semantic similarity, with RAKE keyword extraction (NLTK), plagiarism detection and grammar penalties. Built at RGCER.',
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
    highlights: [
      'Built T.A.E.S, an NLP system that grades theory answers by semantic similarity to an answer key: RAKE keyword extraction with NLTK, sentence encodings from a Deep Averaging Network, plus plagiarism and grammar checks.',
      'Published the work in IRJCS (2021) and IJSRP (2022), and later rebuilt it with LLMs and RAG as T.E.A.S 2.',
    ],
    skills: ['nlp', 'deep-learning', 'python'],
  },
];

export const projects: Project[] = [
  {
    id: '3t-chat',
    title: '3T Chat',
    summary:
      'This site. An agent-written portfolio: ask a question and an AI agent answers as me by drawing cards, timelines, graphs and live stats, using RAG, tools and skills.',
    highlights: [
      'A planner step picks the best view for each question, then the agent builds it with typed tools',
      'RAG over my notes and READMEs, agent skills, and live GitHub, npm, PyPI and visitor numbers',
      'Open source: fork it, swap one content file, and it becomes your portfolio',
    ],
    skills: [
      'agents',
      'llm',
      'rag',
      'typescript',
      'nextjs',
      'react',
      'open-source',
    ],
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
    skills: [
      'react',
      'typescript',
      'aws',
      'terraform',
      'docker',
      'llm',
      'open-source',
    ],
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
    skills: ['diffusion', 'computer-vision', 'python', 'open-source'],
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
    id: 'instaembroid',
    title: 'InstaEmbroid',
    summary:
      'My SaaS: Canada’s first online auto-digitizing service. Upload a picture and get an embroidery file your machine can stitch, in about a minute.',
    highlights: [
      'Turns a PNG, JPG, SVG or PDF (a logo, a cartoon, a pet portrait) into PES, JEF, DST, EXP, VP3 or XXX files',
      'Four guided steps with sensible defaults: add a picture, pick your machine and hoop, choose threads, download',
      'Works with Janome, Brother, Singer, Bernina, Pfaff and more, on Mac, PC and phone, with no digitizing software',
    ],
    skills: [],
    relatedTo: [],
    tags: ['saas'],
    url: 'https://instaembroid.com',
    demoUrl: 'https://instaembroid.com',
    metrics: {},
  },
  {
    id: 'taes-2',
    title: 'T.E.A.S 2',
    summary:
      'The LLM-era rebuild of my college answer-grading system: evaluates theory answers with LLMs and RAG, from before agents were the norm.',
    highlights: [
      'Grades student answers with GPT, Claude, Gemini or local models through Ollama',
      'Uses RAG, with Postgres for storage',
      'Parses question papers from PDF and DOCX, batch evaluation, Gradio UI, Docker',
      'Grew out of T.A.E.S, my classic NLP version from RGCER',
    ],
    skills: [
      'llm',
      'rag',
      'local-llms',
      'postgres',
      'nlp',
      'docker',
      'python',
      'open-source',
    ],
    relatedTo: ['rgcer'],
    tags: ['education', 'llm', 'rag'],
    url: 'https://github.com/deepratna-awale/TAES2',
    metrics: { githubRepo: 'deepratna-awale/TAES2' },
  },
  {
    id: 'eda-assist',
    title: 'EDA-Assist',
    summary:
      'A multi-agent workflow on LangChain and LangGraph that automates the repetitive steps of exploratory data analysis.',
    highlights: [
      'Specialised agents survey the data, work out its types and run the routine analysis steps',
      'Built in 2024 as an early agent-orchestration project',
    ],
    skills: ['agents', 'langgraph', 'llm', 'python', 'open-source'],
    relatedTo: [],
    tags: ['agents', 'data'],
    url: 'https://github.com/deepratna-awale/EDA-Assist',
    metrics: { githubRepo: 'deepratna-awale/EDA-Assist' },
  },
  {
    id: 'image-tools',
    title: 'Image Tools',
    summary:
      'Free image tools that run in the browser: background removal and replacement, sky swap, resize and convert, passport photos and more. No sign-up, no watermarks.',
    highlights: [
      'Next.js front end with a FastAPI image service (rembg and more)',
      'Self-hostable with Docker, with a public API',
    ],
    skills: [
      'nextjs',
      'typescript',
      'fastapi',
      'computer-vision',
      'docker',
      'python',
      'open-source',
    ],
    relatedTo: [],
    tags: ['web', 'image processing'],
    url: 'https://github.com/deepratna-awale/image-tools',
    demoUrl: 'https://imagetools.top',
    metrics: { githubRepo: 'deepratna-awale/image-tools' },
  },
  {
    id: 'sdmux',
    title: 'sdmux',
    summary:
      'One Python client for every local Stable Diffusion backend (ComfyUI, A1111, Forge, SD.Next, SwarmUI, InvokeAI, Draw Things, sd.cpp), with checkpoint and LoRA identification from safetensors headers.',
    highlights: [
      'One vocabulary in, each backend’s native API out',
      'Published on PyPI',
    ],
    skills: ['diffusion', 'python', 'open-source'],
    relatedTo: [],
    tags: ['generative ai', 'pypi', 'open source'],
    url: 'https://github.com/deepratna-awale/sdmux',
    demoUrl: 'https://pypi.org/project/sdmux/',
    metrics: { githubRepo: 'deepratna-awale/sdmux' },
  },
  {
    id: 'shotwright',
    title: 'shotwright',
    summary:
      'Plans, runs and stitches long videos across open-weight video diffusion models (Wan 2.1, LTX-2, HunyuanVideo), carrying continuity across shots and correcting drift at the seams. Early development.',
    highlights: [
      'Handles each model’s frame-count, frame-rate and resolution rules',
      'Runners for diffusers, ComfyUI and hosted backends',
    ],
    skills: ['video-diffusion', 'diffusion', 'python', 'docker', 'open-source'],
    relatedTo: [],
    tags: ['generative ai', 'video'],
    url: 'https://github.com/deepratna-awale/shotwright',
    metrics: { githubRepo: 'deepratna-awale/shotwright' },
  },
  {
    id: 'polar-image-inspector',
    title: 'Polar Image Inspector',
    summary:
      'A desktop app from my Master’s capstone that opens Wamos II polar radar images, shows their metadata and renders a cartesian image from the raw bytes.',
    highlights: ['PyQt5 viewer for 8-bit and 16-bit radar data'],
    skills: ['computer-vision', 'python', 'open-source'],
    relatedTo: ['mun'],
    tags: ['research', 'radar', 'desktop'],
    url: 'https://github.com/deepratna-awale/Polar-Image-Inspector',
    metrics: { githubRepo: 'deepratna-awale/Polar-Image-Inspector' },
  },
  {
    id: 'civitai-bulk-downloader',
    title: 'CivitAI bulk downloader',
    summary:
      'A CLI that downloads Civitai models in parallel from CSV, text, URLs or model names, handy for setting up cloud GPU boxes such as Runpod.',
    highlights: ['Parallel downloads with a simple list as input'],
    skills: ['diffusion', 'python', 'open-source'],
    relatedTo: [],
    tags: ['generative ai', 'cli'],
    url: 'https://github.com/deepratna-awale/civitai-bulk-downloader',
    metrics: { githubRepo: 'deepratna-awale/civitai-bulk-downloader' },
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
