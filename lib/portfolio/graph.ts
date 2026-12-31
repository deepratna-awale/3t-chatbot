import { projects, skills, timeline } from '@/content/portfolio';

export interface GraphNode {
  id: string;
  label: string;
  kind: 'project' | 'role' | 'education' | 'skill';
  group?: string;
}
export interface GraphEdge {
  source: string;
  target: string;
}

/** Nodes and edges for a set of ids: projects, roles, degrees and skills */
export function graphFor(ids: string[]) {
  const include = new Set(ids);
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  for (const p of projects)
    if (include.has(p.id))
      nodes.push({ id: p.id, label: p.title, kind: 'project' });
  for (const t of timeline)
    if (include.has(t.id) && (t.kind === 'role' || t.kind === 'education'))
      nodes.push({ id: t.id, label: t.org, kind: t.kind });
  for (const s of skills)
    if (include.has(s.id))
      nodes.push({ id: s.id, label: s.label, kind: 'skill', group: s.group });
  const present = new Set(nodes.map((n) => n.id));
  for (const p of projects) {
    if (!present.has(p.id)) continue;
    for (const s of p.skills)
      if (present.has(s)) edges.push({ source: p.id, target: s });
    for (const r of p.relatedTo)
      if (present.has(r)) edges.push({ source: p.id, target: r });
  }
  for (const t of timeline) {
    if (!present.has(t.id)) continue;
    for (const s of t.skills)
      if (present.has(s)) edges.push({ source: t.id, target: s });
  }
  return { nodes, edges };
}

/** Featured projects, roles and degrees, plus the skills they use */
export function overviewGraphIds() {
  const main = [
    ...projects.filter((p) => p.featured),
    ...timeline.filter((t) => t.kind === 'role' || t.kind === 'education'),
  ];
  const used = new Set(main.flatMap((item) => item.skills));
  return [
    ...main.map((m) => m.id),
    ...skills.filter((s) => used.has(s.id)).map((s) => s.id),
  ];
}
