# Portfolio content

Everything the About page knows about its owner lives in this folder, so you can fork the repo and swap in your own.

- `portfolio.ts`: structured data for the views: profile, timeline (roles, degrees, certifications, publications), projects with their live-metric sources, and skills. Ids here are what the agent's tools and the page's components point at.
- `knowledge/*.md`: the knowledge base for retrieval (RAG). Each note is split into chunks by heading, embedded, and searched with the `searchKnowledge` tool. Front matter: `title`, and `related` (ids from `portfolio.ts`) so a cited passage can light up the matching card, node or timeline entry.
- `skills/<name>/SKILL.md`: agent skills. The agent sees only each skill's `name` and `description`, and loads the full instructions with the `loadSkill` tool when a question needs them.

Only put things here that you're happy to be public.
