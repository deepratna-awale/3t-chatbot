import 'server-only';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseFrontMatter } from './sources/types';

export interface AgentSkill {
  name: string;
  description: string;
  instructions: string;
}

const SKILLS_DIR = path.join(process.cwd(), 'content', 'skills');
let cache: AgentSkill[] | null = null;

/** Skills in content/skills/<name>/SKILL.md. Only names and descriptions go in the prompt. */
export async function listSkills(): Promise<AgentSkill[]> {
  if (cache) return cache;
  try {
    const dirs = await readdir(SKILLS_DIR, { withFileTypes: true });
    const skills = await Promise.all(
      dirs
        .filter((d) => d.isDirectory())
        .map(async (d) => {
          const { data, body } = parseFrontMatter(
            await readFile(path.join(SKILLS_DIR, d.name, 'SKILL.md'), 'utf8'),
          );
          return {
            name: typeof data.name === 'string' ? data.name : d.name,
            description:
              typeof data.description === 'string' ? data.description : '',
            instructions: body.trim(),
          };
        }),
    );
    cache = skills;
  } catch (error) {
    console.error('Could not read agent skills:', error);
    cache = [];
  }
  return cache;
}

export async function skillsForPrompt() {
  const skills = await listSkills();
  if (!skills.length) return 'No skills are installed.';
  return skills.map((s) => `- ${s.name}: ${s.description}`).join('\n');
}
