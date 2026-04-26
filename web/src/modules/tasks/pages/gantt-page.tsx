import { useEffect, useMemo, useState } from 'react';
import {
  fetchTaskCriticalPath,
  fetchTasks,
  planShiftTask,
  updateTask,
} from '@/modules/tasks/services/tasks.api';
import { PageTitle } from '@/shared/components/page-title';
import { Card } from '@/shared/ui/card';
import type { CriticalPathResponse, Task } from '@/shared/types/api';

function diffDays(start: string, end: string) {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return Math.max(1, Math.ceil((e - s) / 86400000));
}

export function GanttPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [cascade, setCascade] = useState(false);
  const [cp, setCp] = useState<CriticalPathResponse | null>(null);

  const projectId = tasks[0]?.projectId;

  useEffect(() => {
    fetchTasks().then(setTasks).catch(() => setTasks([]));
  }, []);

  useEffect(() => {
    if (!projectId) {
      setCp(null);
      return;
    }
    fetchTaskCriticalPath(projectId)
      .then(setCp)
      .catch(() => setCp(null));
  }, [projectId]);

  const rows = useMemo(
    () =>
      tasks.map((task) => ({
        ...task,
        duration: diffDays(task.plannedStartDate, task.plannedEndDate),
      })),
    [tasks],
  );

  const criticalSet = useMemo(() => new Set(cp?.criticalPathTaskIds ?? []), [cp]);

  const shiftTask = async (task: Task, direction: -1 | 1) => {
    try {
      const res = await planShiftTask(task.id, { deltaDays: direction, cascade });
      const map = new Map(res.updated.map((u) => [u.id, u]));
      setTasks((prev) =>
        prev.map((item) => {
          const u = map.get(item.id);
          if (!u) return item;
          return { ...item, plannedStartDate: u.plannedStartDate, plannedEndDate: u.plannedEndDate };
        }),
      );
      if (projectId) {
        fetchTaskCriticalPath(projectId).then(setCp).catch(() => setCp(null));
      }
    } catch {
      const start = new Date(task.plannedStartDate);
      const end = new Date(task.plannedEndDate);
      start.setDate(start.getDate() + direction);
      end.setDate(end.getDate() + direction);
      const payload = {
        plannedStartDate: start.toISOString().slice(0, 10),
        plannedEndDate: end.toISOString().slice(0, 10),
      };
      const updated = await updateTask(task.id, payload);
      setTasks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    }
  };

  return (
    <div>
      <PageTitle
        title="Gantt professionnel"
        subtitle="Baseline, dépendances, chemin critique (API), décalage avec impact en cascade."
      />

      <Card className="mb-4 space-y-2 text-sm">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={cascade} onChange={(e) => setCascade(e.target.checked)} />
          Déplacer avec impact cascade (successeurs du graphe de dépendances)
        </label>
        {cp && !cp.hasCycle ? (
          <p className="text-muted-foreground">
            Chemin critique : durée longest path {cp.longestDurationDays} j. ·{' '}
            {cp.criticalPathTaskIds.length} tâche(s) critiques.
          </p>
        ) : cp?.hasCycle ? (
          <p className="text-destructive text-sm">Cycle détecté : chemin critique indisponible.</p>
        ) : null}
      </Card>

      <Card>
        <div className="space-y-3">
          {rows.map((task) => (
            <div key={task.id} className="rounded-md border bg-card p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{task.title}</p>
                <div className="flex flex-wrap gap-1 text-xs">
                  {criticalSet.has(task.id) ? (
                    <span className="rounded bg-orange-500/20 px-2 py-0.5 text-orange-900">Chemin critique</span>
                  ) : null}
                  <span className="text-muted-foreground">Dépendance: {task.dependsOnTaskId ?? 'Aucune'}</span>
                  {task.workflowStateKey ? (
                    <span className="rounded bg-muted px-2 py-0.5">Workflow: {task.workflowStateKey}</span>
                  ) : null}
                </div>
              </div>
              {(task.baselinePlannedStartDate || task.baselinePlannedEndDate) && (
                <p className="mb-2 text-xs text-muted-foreground">
                  Baseline : {task.baselinePlannedStartDate ?? '—'} → {task.baselinePlannedEndDate ?? '—'}
                </p>
              )}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  className="rounded border px-2 py-1 text-xs"
                  onClick={() => shiftTask(task, -1)}
                >
                  -1j
                </button>
                <div className="h-4 flex-1 rounded bg-muted">
                  <div
                    className="h-4 rounded bg-primary"
                    style={{ width: `${Math.min(100, task.duration * 10)}%` }}
                  />
                </div>
                <button
                  type="button"
                  className="rounded border px-2 py-1 text-xs"
                  onClick={() => shiftTask(task, 1)}
                >
                  +1j
                </button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {task.plannedStartDate} {'->'} {task.plannedEndDate}
              </p>
            </div>
          ))}
        </div>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune tâche — filtrez par projet via l’API ou créez des tâches.</p>
        ) : null}
      </Card>
    </div>
  );
}
