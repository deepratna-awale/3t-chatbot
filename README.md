<a href="https://deep-3t.vercel.app/">
  <h1 align="center">3T Chat: an agent-written portfolio</h1>
</a>

<p align="center">
  An agent-written portfolio: ask a question and an AI agent answers as Deepratna Awale by drawing cards, timelines, graphs and live stats, using RAG, tools and skills.
</p>

<p align="center">
  <a href="https://deep-3t.vercel.app/"><strong>Live site</strong></a> ·
  <a href="#how-it-works"><strong>How it works</strong></a> ·
  <a href="#make-it-yours"><strong>Make it yours</strong></a> ·
  <a href="#running-locally"><strong>Running locally</strong></a>
</p>
<br/>

The home page is not a chat log. It is a canvas: the agent picks which of the site's own components to show for each question, and its text is a short caption of **bold-keyword bullets**. A "See how this site works" button on the page opens an interactive diagram of the same flow described below, and "show agent trace" lists every step behind an answer.

The original chat is still there at `/chat`.

## How it works

1. **Ask bar.** A visitor types a question, picks a suggestion, or pastes a job description.
2. **Chat API** (`app/about/api/chat/route.ts`). Checks the request, gives the visitor a guest session, applies fair-use rate limits and keeps the history short. Model keys live only in server environment variables.
3. **Planner** (`lib/portfolio/planner.ts`). A small, fast model call reads the question and what the visitor has already seen, and picks the best view: project cards, a timeline, a graph, live numbers, a deep dive or a job-fit report. Its choice is streamed to the page and shown as step 0 in the trace.
4. **Agent.** The main model (xAI Grok through the [AI SDK](https://ai-sdk.dev)) follows the plan and calls tools in a loop of up to six steps.
5. **Skills** (`content/skills/*/SKILL.md`). Short markdown playbooks (draw a graph, a timeline, cards, a recruiter pitch) that the agent loads only when it needs one.
6. **Knowledge search / RAG** (`lib/portfolio/rag.ts`, `lib/portfolio/sources/`). Retrieval over markdown notes, project READMEs from GitHub, optional web pages and an optional S3 bucket. It uses a Postgres + pgvector index once you have ingested it, otherwise an in-memory index of the same files. Vector search runs when an embedding model is available, keyword (BM25) search otherwise.
7. **Live data** (`lib/portfolio/metrics.ts`). GitHub stars and release downloads, npm and PyPI downloads, and visitors from Vercel Web Analytics, fetched on the server and cached.
8. **View tools** (`lib/portfolio/tools.ts`). Every tool returns typed, validated JSON, never HTML. Links are checked before they render.
9. **Components** (`components/portfolio/`). The browser renders each tool result with the site's own React components: animated cards, timelines, a live force-directed skill graph, metric tiles and a Jarvis-style WebGL orb that reacts to what the agent is doing.

## Make it yours

Fork the repo and replace the content. The page, the agent and the graph all read from these files:

- `content/portfolio.ts`: profile, skills, timeline and projects (typed).
- `content/knowledge/*.md`: longer notes the agent can search.
- `content/skills/*/SKILL.md`: the agent's playbooks.
- `public/Resume.pdf` and `public/images/`: your résumé and images.

The system prompt in `app/about/api/chat/route.ts` describes who the agent speaks as, so update it too.

## Stack

- [Next.js](https://nextjs.org) App Router on [Vercel](https://vercel.com)
- [AI SDK](https://ai-sdk.dev) with [xAI](https://x.ai) Grok (direct with `XAI_API_KEY`, or through the Vercel AI Gateway)
- [Neon](https://neon.tech) Postgres with pgvector, [Drizzle ORM](https://orm.drizzle.team), [Auth.js](https://authjs.dev)
- [shadcn/ui](https://ui.shadcn.com), [Tailwind CSS](https://tailwindcss.com), [Framer Motion](https://www.framer.com/motion/)
- The neural orb is adapted from [OpenUltron](https://github.com/codeWithNitish01/OpenUltron) (Apache-2.0, see `components/portfolio/orb/NOTICE`)

## Running locally

Copy `.env.example` to `.env.local` and fill it in. Never commit it.

| Variable | Needed for |
| --- | --- |
| `AUTH_SECRET` | sessions (required) |
| `POSTGRES_URL` | chat history, rate limits and the optional vector index (required) |
| `XAI_API_KEY` or `AI_GATEWAY_API_KEY` | the model |
| `GITHUB_TOKEN` | higher GitHub API limits for live data and READMEs (optional) |
| `VERCEL_ANALYTICS_TOKEN`, `VERCEL_ANALYTICS_PROJECT`, `VERCEL_ANALYTICS_TEAM` | the visitors number (optional) |
| `KNOWLEDGE_URLS`, `KNOWLEDGE_S3_BUCKET`, `KNOWLEDGE_S3_PREFIX`, `AWS_REGION` | extra knowledge sources (optional) |
| `EMBEDDING_MODEL` | vector search instead of keyword search (optional) |
| `CRON_SECRET` | the daily profile refresh (optional) |
| `RATE_LIMIT_*` | tuning the fair-use limits (optional) |

```bash
pnpm install
pnpm db:migrate
pnpm knowledge:ingest   # optional: builds the Postgres knowledge index
pnpm dev
```

The site runs on [localhost:3000](http://localhost:3000).

## License

Apache-2.0. See [LICENSE](LICENSE).
