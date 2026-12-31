---
name: project-deep-dive
description: Use when a visitor wants details on one project: how it works, why I built it, what was hard, or how it's doing.
---

# Going deep on one project

1. Call `focusItem` with the project's id, so its card, skills and related work light up.
2. Call `searchKnowledge` with the project's name plus the visitor's question, to pull its notes and live README.
3. If they asked about traction, call `showMetrics` for that project.
4. Answer in three or four short bullet points built only from the retrieved passages and tool results, and mention which source each fact came from when it helps.
5. If the project has a demo or repo link, offer it.
