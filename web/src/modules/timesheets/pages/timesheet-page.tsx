import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { authStore } from '@/modules/auth/store/auth.store';
import {
  fetchTimesheetAggregateWeek,
  fetchTimesheetWeek,
  getTimesheetReminder,
  submitWeeklyTimesheet,
} from '@/modules/timesheets/services/timesheets.api';
import { fetchProjects } from '@/modules/projects/services/projects.api';
import { PageTitle } from '@/shared/components/page-title';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { cn } from '@/shared/lib/utils';
import type { Project, TimesheetAggregateWeek, TimesheetReminder, TimesheetWeekView } from '@/shared/types/api';
import { Role } from '@/shared/types/rbac';

function mondayOfCurrentWeek(): string {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now);
  monday.setDate(diff);
  return monday.toISOString().slice(0, 10);
}

function shiftWeek(weekStartIso: string, deltaWeeks: number): string {
  const [y, m, d] = weekStartIso.slice(0, 10).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaWeeks * 7));
  return dt.toISOString().slice(0, 10);
}

function formatWeekRangeFr(weekStartIso: string): string {
  const [y, m, d] = weekStartIso.slice(0, 10).split('-').map(Number);
  const start = new Date(Date.UTC(y, m - 1, d));
  const end = new Date(Date.UTC(y, m - 1, d + 4));
  const opt: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };
  return `${start.toLocaleDateString('fr-FR', opt)} – ${end.toLocaleDateString('fr-FR', opt)}`;
}

const REMINDER_POLL_MS = 5 * 60 * 1000;

export function TimesheetPage() {
  const user = authStore((s) => s.user);
  const [weekStart, setWeekStart] = useState(mondayOfCurrentWeek);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState('');
  const [weekView, setWeekView] = useState<TimesheetWeekView | null>(null);
  const [reminder, setReminder] = useState<TimesheetReminder | null>(null);
  const [aggregate, setAggregate] = useState<TimesheetAggregateWeek | null>(null);
  const [values, setValues] = useState<Record<string, 0.5 | 1>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const canSeeAggregate = useMemo(() => {
    const r = user?.role;
    return r === Role.Admin || r === Role.Manager || r === Role.ChefProjet;
  }, [user?.role]);

  const loadWeek = useCallback(async () => {
    if (!user || !projectId) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const [w, r] = await Promise.all([
        fetchTimesheetWeek({ userId: user.id, weekStart, projectId }),
        getTimesheetReminder({ userId: user.id, weekStart, projectId }),
      ]);
      setWeekView(w);
      setReminder(r);
      const next: Record<string, 0.5 | 1> = {};
      for (const day of w.days) {
        next[day.workDate] = day.units === 0.5 || day.units === 1 ? day.units : 1;
      }
      setValues(next);
    } catch {
      setWeekView(null);
      setReminder(null);
      setError('Chargement impossible. Verifiez le reseau ou le projet selectionne.');
    } finally {
      setLoading(false);
    }
  }, [user, weekStart, projectId]);

  useEffect(() => {
    fetchProjects()
      .then((list) => {
        setProjects(list);
        setProjectId((prev) => prev || list[0]?.id || '');
      })
      .catch(() => setProjects([]));
  }, []);

  useEffect(() => {
    void loadWeek();
  }, [loadWeek]);

  useEffect(() => {
    if (!canSeeAggregate) {
      setAggregate(null);
      return;
    }
    let cancelled = false;
    fetchTimesheetAggregateWeek(weekStart)
      .then((a) => {
        if (!cancelled) setAggregate(a);
      })
      .catch(() => {
        if (!cancelled) setAggregate(null);
      });
    return () => {
      cancelled = true;
    };
  }, [weekStart, canSeeAggregate]);

  useEffect(() => {
    if (!user || !projectId) return;
    const tick = () => {
      getTimesheetReminder({ userId: user.id, weekStart, projectId })
        .then(setReminder)
        .catch(() => {});
    };
    const id = window.setInterval(tick, REMINDER_POLL_MS);
    const onFocus = () => tick();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, weekStart, projectId]);

  const quickSetAll = (value: 0.5 | 1) => {
    if (!weekView) return;
    const next: Record<string, 0.5 | 1> = {};
    for (const day of weekView.days) {
      next[day.workDate] = value;
    }
    setValues(next);
  };

  const onSubmit = async () => {
    if (!user || !projectId || !weekView) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await submitWeeklyTimesheet({
        userId: user.id,
        projectId,
        weekStart,
        entries: weekView.days.map((d) => ({
          workDate: d.workDate,
          units: values[d.workDate] ?? 1,
        })),
      });
      await loadWeek();
      setSuccess('Semaine validee et enregistree. Les totaux sont a jour.');
    } catch {
      setError('Validation refusee : verifiez les jours (lun-ven) et les unites (0,5 ou 1).');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageTitle
        title="Feuille de temps hebdomadaire"
        subtitle="Saisie par jour (0,5 ou 1 jour), validation de la semaine, rappels automatiques et pilotage agrege."
      />

      {reminder?.shouldRemind ? (
        <div
          className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-sm"
          role="status"
        >
          <p className="font-semibold">Rappel automatique</p>
          <p className="mt-1">{reminder.message}</p>
        </div>
      ) : reminder && !reminder.shouldRemind ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/90 px-4 py-2 text-sm text-emerald-950">
          {reminder.message}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{error}</div>
      ) : null}
      {success ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {success}
        </div>
      ) : null}

      <Card className="flex flex-col gap-4 border-slate-200/90 p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-end">
        <div className="flex flex-1 flex-col gap-1">
          <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Projet</label>
          <select
            className="min-h-11 w-full max-w-md rounded-md border border-input bg-background px-3 py-2 text-sm font-medium"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            {projects.length === 0 ? <option value="">Aucun projet</option> : null}
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-1 flex-col gap-2 sm:min-w-[280px]">
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Semaine</span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 w-11 shrink-0 p-0"
              aria-label="Semaine precedente"
              onClick={() => setWeekStart((w) => shiftWeek(w, -1))}
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <p className="min-w-0 flex-1 truncate text-center text-sm font-medium text-slate-900">
              {formatWeekRangeFr(weekStart)}
            </p>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-11 shrink-0 p-0"
              aria-label="Semaine suivante"
              onClick={() => setWeekStart((w) => shiftWeek(w, 1))}
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
            <Button type="button" variant="outline" className="hidden h-11 shrink-0 sm:inline-flex" onClick={() => setWeekStart(mondayOfCurrentWeek())}>
              Aujourd&apos;hui
            </Button>
          </div>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:justify-end">
          <Button type="button" variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={() => quickSetAll(1)}>
            Tout a 1 j.
          </Button>
          <Button type="button" variant="outline" className="min-h-11 flex-1 sm:flex-none" onClick={() => quickSetAll(0.5)}>
            Tout a 0,5 j.
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden border-slate-300 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-700">
                <th className="sticky left-0 z-10 border-r border-slate-300 bg-slate-100 px-3 py-2.5">Jour</th>
                <th className="border-r border-slate-300 px-3 py-2.5">Date</th>
                <th className="border-r border-slate-300 px-3 py-2.5">Unites (j)</th>
                <th className="border-r border-slate-300 px-3 py-2.5 text-right">Heures</th>
                <th className="px-3 py-2.5">Statut</th>
              </tr>
            </thead>
            <tbody>
              {loading || !weekView ? (
                <tr>
                  <td colSpan={5} className="px-3 py-10 text-center text-muted-foreground">
                    Chargement de la grille…
                  </td>
                </tr>
              ) : (
                weekView.days.map((day, idx) => {
                  const zebra = idx % 2 === 1 ? 'bg-slate-50' : 'bg-white';
                  return (
                  <tr key={day.workDate} className={cn('border-b border-slate-200', zebra)}>
                    <td
                      className={cn(
                        'sticky left-0 z-[1] border-r border-slate-200 px-3 py-2 font-medium capitalize text-slate-900',
                        zebra,
                      )}
                    >
                      {day.dayLabel}
                    </td>
                    <td className={cn('border-r border-slate-200 px-3 py-2 font-mono text-xs text-slate-700', zebra)}>
                      {day.workDate}
                    </td>
                    <td className={cn('border-r border-slate-200 px-2 py-1.5', zebra)}>
                      <select
                        className="h-10 w-full min-w-[5.5rem] rounded border border-slate-300 bg-white px-2 font-mono text-sm font-medium shadow-sm"
                        value={values[day.workDate] ?? 1}
                        onChange={(e) =>
                          setValues((v) => ({
                            ...v,
                            [day.workDate]: Number(e.target.value) as 0.5 | 1,
                          }))
                        }
                      >
                        <option value={0.5}>0,5</option>
                        <option value={1}>1</option>
                      </select>
                    </td>
                    <td
                      className={cn('border-r border-slate-200 px-3 py-2 text-right font-mono text-slate-800', zebra)}
                    >
                      {((values[day.workDate] ?? 1) * 8).toFixed(1)}
                    </td>
                    <td className={cn('px-3 py-2 text-xs', zebra)}>
                      {day.units === null ? (
                        <span className="rounded bg-amber-100 px-2 py-0.5 font-medium text-amber-900">A saisir</span>
                      ) : day.isValidated ? (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-900">Valide</span>
                      ) : (
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-800">Brouillon</span>
                      )}
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
            {weekView ? (
              <tfoot>
                <tr className="border-t-2 border-slate-400 bg-slate-100 font-semibold text-slate-900">
                  <td colSpan={2} className="sticky left-0 border-r border-slate-300 bg-slate-100 px-3 py-2.5">
                    Total semaine
                  </td>
                  <td className="border-r border-slate-300 px-3 py-2.5 font-mono">
                    {weekView.days.reduce((s, d) => s + (values[d.workDate] ?? 1), 0).toFixed(1)} j
                  </td>
                  <td className="border-r border-slate-300 px-3 py-2.5 text-right font-mono">
                    {(weekView.days.reduce((s, d) => s + (values[d.workDate] ?? 1), 0) * 8).toFixed(1)} h
                  </td>
                  <td className="px-3 py-2.5 text-xs font-normal text-muted-foreground">
                    {weekView.missingDays > 0
                      ? `${weekView.missingDays} jour(s) sans saisie en base avant validation`
                      : 'Complet en base'}
                  </td>
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </Card>

      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-card p-4 shadow-sm sm:flex-row sm:items-center">
        <Button type="button" className="min-h-12 w-full sm:w-auto" disabled={saving || !projectId || loading} onClick={() => void onSubmit()}>
          {saving ? 'Validation…' : 'Valider la semaine'}
        </Button>
        <p className="text-xs text-muted-foreground sm:max-w-xl">
          L&apos;envoi remplace les lignes existantes pour ce projet et cette semaine (lun–ven), puis marque les jours comme
          valides.
        </p>
      </div>

      {canSeeAggregate && aggregate ? (
        <Card className="border-slate-200/90 p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Pilotage — agregation semaine</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Total equipe : {aggregate.totalHours.toFixed(1)} h ({aggregate.totalUnits} j.) — {aggregate.entryRows}{' '}
            ligne(s) en base.
          </p>
          <div className="mt-3 overflow-x-auto rounded border border-slate-200">
            <table className="w-full min-w-[360px] border-collapse text-xs">
              <thead>
                <tr className="bg-muted text-left">
                  <th className="border-b px-2 py-2 font-medium">Utilisateur (id)</th>
                  <th className="border-b px-2 py-2 font-medium text-right">Heures</th>
                  <th className="border-b px-2 py-2 font-medium text-right">Jours</th>
                  <th className="border-b px-2 py-2 font-medium text-right">Unites</th>
                </tr>
              </thead>
              <tbody>
                {aggregate.byUser.map((row) => (
                  <tr key={row.userId} className="border-b border-slate-100">
                    <td className="px-2 py-1.5 font-mono text-[11px]">{row.userId}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{row.hours.toFixed(1)}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{row.daysWithEntries}</td>
                    <td className="px-2 py-1.5 text-right font-mono">{row.units.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
