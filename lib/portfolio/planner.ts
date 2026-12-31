import 'server-only';
import { generateObject, type LanguageModel, type UIMessage } from 'ai';
import { z } from 'zod';

/**
 * Planner step: before the main agent answers, a small, fast call reads the
 * question and what the visitor has already seen, and picks the view that
 * fits best. The main agent then builds its answer in that format.
 */

export const VIEWS = {
  'project-cards': {
    tool: 'showProjects',
    use: 'a few concrete projects to look at',
  },
  'custom-cards': {
    tool: 'drawCards',
    use: 'side-by-side points, a comparison, a short list, a greeting or a pitch',
  },
  timeline: {
    tool: 'showTimeline',
    use: 'career history, roles, what came when',
  },
  'custom-timeline': {
    tool: 'drawTimeline',
    use: 'steps of a process, how one project evolved, a story over time',
  },
  graph: {
    tool: 'showGraph',
    use: 'how skills, projects and roles connect',
  },
  'custom-graph': {
    tool: 'drawGraph',
    use: 'an architecture, a pipeline or a flow drawn from public facts',
  },
  metrics: {
    tool: 'showMetrics',
    use: 'numbers: downloads, stars, visitors, traction',
  },
  focus: {
    tool: 'focusItem',
    use: 'a deep dive on one project, skill or role',
  },
  'fit-report': {
    tool: 'analyzeJobFit',
    use: 'a job description or "am I a fit for role X"',
  },
} as const;

export type ViewId = keyof typeof VIEWS;
const viewIds = Object.keys(VIEWS) as [ViewId, ...ViewId[]];

export const planSchema = z.object({
  intent: z
    .string()
    .describe('What the visitor really wants to know, in under 12 words'),
  view: z.enum(viewIds).describe('The main view to build'),
  secondary: z
    .enum(viewIds)
    .nullable()
    .describe('An optional second view, only if it adds something new'),
  why: z
    .string()
    .describe('Why this view suits the question, one short sentence'),
  angle: z
    .string()
    .describe(
      'What to emphasise for this question, and what to skip because the visitor has already seen it',
    ),
});

export type AnswerPlan = z.infer<typeof planSchema> & { ms: number };

const textOf = (m: UIMessage) =>
  m.parts
    .map((p) => (p.type === 'text' ? (p as { text: string }).text : ''))
    .join(' ')
    .trim();

/** What the visitor already asked and saw earlier in this conversation */
export function priorContext(messages: UIMessage[]) {
  const earlier = messages.slice(0, -1).slice(-8);
  const asked: string[] = [];
  const shown: string[] = [];
  for (const m of earlier) {
    if (m.role === 'user') asked.push(textOf(m).slice(0, 160));
    for (const p of m.parts) {
      if (!p.type.startsWith('tool-')) continue;
      const input = (p as { input?: unknown }).input;
      shown.push(
        `${p.type.slice(5)} ${input ? JSON.stringify(input).slice(0, 100) : ''}`,
      );
    }
  }
  return { asked, shown };
}

export async function planAnswer({
  model,
  messages,
  catalog,
}: {
  model: LanguageModel;
  messages: UIMessage[];
  catalog: string;
}): Promise<AnswerPlan | null> {
  const last = messages.at(-1);
  if (!last) return null;
  const question = textOf(last).slice(0, 1500);
  const { asked, shown } = priorContext(messages);
  const startedAt = Date.now();
  try {
    const { object } = await generateObject({
      model,
      schema: planSchema,
      abortSignal: AbortSignal.timeout(6000),
      system: `You plan how a portfolio agent presents its answer. Do not answer the question. Pick the view that shows the answer best.
Views:
${viewIds.map((id) => `- ${id}: ${VIEWS[id].use}`).join('\n')}
Rules: prefer a view the visitor has not just seen when another one fits; never pick a view only for variety if it fits worse. Use fit-report only for job descriptions or role-fit questions. Keep every field short.
What exists to show: ${catalog}`,
      prompt: `Earlier questions: ${asked.length ? asked.join(' | ') : 'none'}
Views already shown: ${shown.length ? shown.join(' | ') : 'none'}
New question: ${question}`,
    });
    return { ...object, ms: Date.now() - startedAt };
  } catch {
    return null;
  }
}

export function planForPrompt(plan: AnswerPlan | null) {
  if (!plan) return '';
  const main = VIEWS[plan.view].tool;
  const second = plan.secondary ? VIEWS[plan.secondary].tool : null;
  return `

PLAN FOR THIS ANSWER (from your planner)
- The visitor wants: ${plan.intent}
- Build the answer with ${main}${second ? `, then ${second} if it adds something new` : ''}. You may load the matching skill first.
- Angle: ${plan.angle}
- Fit the content and wording to this exact question. Do not repeat views, items or phrasing the visitor has already seen; open your narration differently from earlier answers. Facts only from your content.`;
}
