import { useEffect, useState } from 'react';
import { fetchTasks } from '@/modules/tasks/services/tasks.api';
import { PageTitle } from '@/shared/components/page-title';
import { Card } from '@/shared/ui/card';
import { Task } from '@/shared/types/api';
import { cn } from '@/shared/lib/utils';

const statusStyles: Record<string, string> = {
  Done: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  InProgress: 'bg-sky-50 text-sky-800 ring-sky-600/15',
  Todo: 'bg-slate-50 text-slate-700 ring-slate-600/10',
  Blocked: 'bg-amber-50 text-amber-900 ring-amber-600/20',
};

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchTasks()
      .then(setTasks)
      .catch(() => setTasks([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <PageTitle
        title="Taches"
        subtitle="Consultation optimisee mobile : cartes lisibles, statut visible, scroll fluide."
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : (
        <ul className="grid list-none gap-3 p-0">
          {tasks.map((task) => (
            <li key={task.id}>
              <Card className="border-slate-200/80 p-4 shadow-sm transition-shadow hover:shadow-md active:scale-[0.99]">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <p className="text-base font-semibold leading-snug text-slate-900">{task.title}</p>
                  <span
                    className={cn(
                      'inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset',
                      statusStyles[task.status] ?? 'bg-muted text-muted-foreground',
                    )}
                  >
                    {task.status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  Priorite {task.priority} · Ecart planning {task.planningGapDays} j
                </p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
