/** Arête du graphe de dépendances (prédécesseur → successeur, FS). */
export type TaskEdge = { predecessorId: string; successorId: string; dependencyId?: string };

export function mergeLegacyDependencyEdges(
  tasks: { id: string; dependsOnTaskId: string | null }[],
  edges: TaskEdge[],
): TaskEdge[] {
  const seen = new Set(edges.map((e) => `${e.predecessorId}->${e.successorId}`));
  const out = [...edges];
  for (const t of tasks) {
    if (!t.dependsOnTaskId) continue;
    const k = `${t.dependsOnTaskId}->${t.id}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push({ predecessorId: t.dependsOnTaskId, successorId: t.id });
    }
  }
  return out;
}

/** true si le graphe contient un cycle (Kahn). */
export function hasCycle(nodeIds: string[], edges: TaskEdge[]): boolean {
  const ids = [...new Set(nodeIds)];
  const adj = new Map<string, string[]>();
  const indeg = new Map<string, number>();
  for (const id of ids) {
    adj.set(id, []);
    indeg.set(id, 0);
  }
  for (const e of edges) {
    if (!ids.includes(e.predecessorId) || !ids.includes(e.successorId)) continue;
    adj.get(e.predecessorId)!.push(e.successorId);
    indeg.set(e.successorId, (indeg.get(e.successorId) ?? 0) + 1);
  }
  const q = ids.filter((id) => (indeg.get(id) ?? 0) === 0);
  let seenCount = 0;
  while (q.length) {
    const v = q.pop()!;
    seenCount++;
    for (const w of adj.get(v) ?? []) {
      indeg.set(w, (indeg.get(w) ?? 0) - 1);
      if ((indeg.get(w) ?? 0) === 0) q.push(w);
    }
  }
  return seenCount !== ids.length;
}

export function taskDurationDays(plannedStart: string, plannedEnd: string): number {
  const a = new Date(`${plannedStart.slice(0, 10)}T12:00:00Z`).getTime();
  const b = new Date(`${plannedEnd.slice(0, 10)}T12:00:00Z`).getTime();
  return Math.max(1, Math.ceil((b - a) / 86400000) + 1);
}

export type CriticalPathRow = {
  taskId: string;
  title: string;
  durationDays: number;
  forward: number;
  backward: number;
  slack: number;
  onCriticalPath: boolean;
};

/**
 * Chemin critique (sommets pondérés) : forward[v] = D[v]+max forward[p],
 * backward[v] = D[v]+max backward[s] sur graphe inverse.
 * Noeud critique si forward[v]+backward[v]-D[v] === maxVal.
 */
export function computeCriticalPathAnalysis(
  tasks: { id: string; title: string; plannedStartDate: string; plannedEndDate: string }[],
  edges: TaskEdge[],
): { rows: CriticalPathRow[]; criticalPathTaskIds: string[]; longestDurationDays: number; hasCycle: boolean } {
  const ids = tasks.map((t) => t.id);
  const idSet = new Set(ids);
  const D = new Map(tasks.map((t) => [t.id, taskDurationDays(t.plannedStartDate, t.plannedEndDate)]));
  const title = new Map(tasks.map((t) => [t.id, t.title]));

  const E = edges.filter((e) => idSet.has(e.predecessorId) && idSet.has(e.successorId));
  if (hasCycle(ids, E)) {
    return { rows: [], criticalPathTaskIds: [], longestDurationDays: 0, hasCycle: true };
  }

  const preds = new Map<string, string[]>();
  const succs = new Map<string, string[]>();
  for (const id of ids) {
    preds.set(id, []);
    succs.set(id, []);
  }
  for (const e of E) {
    succs.get(e.predecessorId)!.push(e.successorId);
    preds.get(e.successorId)!.push(e.predecessorId);
  }

  const indeg = new Map<string, number>();
  for (const id of ids) indeg.set(id, 0);
  for (const e of E) indeg.set(e.successorId, (indeg.get(e.successorId) ?? 0) + 1);
  const q = ids.filter((id) => (indeg.get(id) ?? 0) === 0);
  const topo: string[] = [];
  const indeg2 = new Map(indeg);
  while (q.length) {
    const v = q.shift()!;
    topo.push(v);
    for (const w of succs.get(v) ?? []) {
      indeg2.set(w, (indeg2.get(w) ?? 0) - 1);
      if ((indeg2.get(w) ?? 0) === 0) q.push(w);
    }
  }

  const forward = new Map<string, number>();
  for (const v of topo) {
    const dv = D.get(v) ?? 1;
    const pm = (preds.get(v) ?? []).map((p) => forward.get(p) ?? 0);
    const base = pm.length ? Math.max(...pm) : 0;
    forward.set(v, dv + base);
  }

  const backward = new Map<string, number>();
  for (const v of [...topo].reverse()) {
    const dv = D.get(v) ?? 1;
    const sm = (succs.get(v) ?? []).map((s) => backward.get(s) ?? 0);
    const base = sm.length ? Math.max(...sm) : 0;
    backward.set(v, dv + base);
  }

  let maxVal = 0;
  for (const v of ids) {
    const dv = D.get(v) ?? 1;
    const fv = forward.get(v) ?? 0;
    const bv = backward.get(v) ?? 0;
    maxVal = Math.max(maxVal, fv + bv - dv);
  }

  const rows: CriticalPathRow[] = [];
  const criticalPathTaskIds: string[] = [];
  for (const v of ids) {
    const dv = D.get(v) ?? 1;
    const fv = forward.get(v) ?? 0;
    const bv = backward.get(v) ?? 0;
    const total = fv + bv - dv;
    const slack = maxVal - total;
    const onCritical = slack === 0;
    rows.push({
      taskId: v,
      title: title.get(v) ?? v,
      durationDays: dv,
      forward: fv,
      backward: bv,
      slack,
      onCriticalPath: onCritical,
    });
    if (onCritical) criticalPathTaskIds.push(v);
  }

  return {
    rows,
    criticalPathTaskIds,
    longestDurationDays: maxVal,
    hasCycle: false,
  };
}
