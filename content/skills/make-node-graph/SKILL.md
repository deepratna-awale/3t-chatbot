---
name: make-node-graph
description: Use when a question is about how things relate or connect, and the relationships are not just my skills, projects and roles (which showGraph already draws).
---

# Making a node graph for this page

Use `showGraph` for the standard picture of my skills, projects, roles and degrees. Use `drawGraph` when you need a custom set of nodes and edges, for example the parts of one project, or how two areas of my work feed each other.

1. Decide the story the graph tells in one sentence before drawing it.
2. Nodes: 4 to 20 is readable, 40 at most. Each needs an `id` (short, unique, kebab-case), a `label` of a few words, and a `kind`:
   - `project` (blue) for things I built,
   - `role` (green) for jobs and teams,
   - `education` (amber) for degrees and research,
   - `skill` (grey) for tools, techniques and topics.
3. Edges connect node ids. Only draw a connection the content supports. Add a short `label` only when the relationship isn't obvious.
4. Set `focusId` to the node the question is about; it is pinned in the centre.
5. Narrate in one sentence: what the graph shows and the one connection worth noticing.
