import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard } from '@/shared/components/kpi-card';
import { PageTitle } from '@/shared/components/page-title';
import { Card } from '@/shared/ui/card';
import { fetchDashboardOverview, type DashboardOverview } from '@/modules/dashboard/services/dashboard.api';
import { cn } from '@/shared/lib/utils';

const emptyData: DashboardOverview = {
  kpis: { projectsCount: 0, tasksCount: 0, budgetConsumptionPercent: 0, weeklyHours: 0 },
  projectProgress: [],
  userLoad: [],
  budget: [],
  burndown: [],
};

const burndownPlaceholder: DashboardOverview['burndown'] = Array.from({ length: 7 }).map((_, i) => ({
  day: String(i),
  label: ['J-6', 'J-5', 'J-4', 'J-3', 'J-2', 'J-1', 'J'][i] ?? `J${i}`,
  remaining: 0,
  ideal: 0,
}));

const CHART_COLORS = {
  primary: '#2563eb',
  accent: '#0ea5e9',
  success: '#16a34a',
  warning: '#f59e0b',
  danger: '#ef4444',
  muted: '#94a3b8',
  violet: '#6366f1',
};

const chartTooltip = {
  contentStyle: {
    borderRadius: 10,
    border: '1px solid rgb(226 232 240)',
    boxShadow: '0 10px 40px -12px rgb(15 23 42 / 0.2)',
    fontSize: 12,
  },
  labelStyle: { fontWeight: 600, marginBottom: 4 },
};

function ChartShell({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        'flex flex-col border-slate-200/80 bg-white shadow-sm ring-1 ring-slate-900/5',
        className,
      )}
    >
      <div className="border-b border-slate-100 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
      </div>
      <div className="min-h-[220px] flex-1 p-3 sm:min-h-[260px] sm:p-4">{children}</div>
    </Card>
  );
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardOverview>(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchDashboardOverview()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch(() => {
        if (!cancelled) {
          setData(emptyData);
          setError('Impossible de charger le reporting. Verifiez la connexion ou reessayez.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const budgetTotal = useMemo(() => data.budget.reduce((s, b) => s + b.value, 0), [data.budget]);
  const budgetDonutData = useMemo(
    () =>
      data.budget.map((b) => ({
        ...b,
        pct: budgetTotal > 0 ? Math.round((b.value / budgetTotal) * 100) : 0,
      })),
    [data.budget, budgetTotal],
  );

  const burndownSeries = useMemo(
    () => (data.burndown.length >= 2 ? data.burndown : burndownPlaceholder),
    [data.burndown],
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      <PageTitle
        title="Dashboard & reporting"
        subtitle="Avancement projets, charge equipe, budget et burndown — donnees connectees au backend en temps reel."
      />

      {error ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{error}</div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Projets actifs" value={String(data.kpis.projectsCount)} hint="Portefeuille suivi" />
        <KpiCard label="Taches" value={String(data.kpis.tasksCount)} hint="Volume global" />
        <KpiCard
          label="Budget consomme"
          value={`${data.kpis.budgetConsumptionPercent}%`}
          hint="Rapport au budget planifie"
        />
        <KpiCard label="Temps saisi" value={`${data.kpis.weeklyHours} h`} hint="Cumul timesheets" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartShell
          title="Avancement projet"
          description="Pourcentage de taches terminees par projet."
          className="min-h-[320px] lg:min-h-[380px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={data.projectProgress}
              margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal className="stroke-slate-100" vertical={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} />
              <YAxis
                type="category"
                dataKey="project"
                width={100}
                tick={{ fill: '#475569', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip {...chartTooltip} formatter={(v: number) => [`${v}%`, 'Avancement']} />
              <Bar dataKey="progress" name="Avancement" radius={[0, 6, 6, 0]} maxBarSize={22}>
                {data.projectProgress.map((_, i) => (
                  <Cell key={i} fill={i % 2 === 0 ? CHART_COLORS.primary : CHART_COLORS.accent} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell
          title="Charge utilisateur"
          description="Charge allouee / capacite declaree (workload)."
          className="min-h-[320px] lg:min-h-[380px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.userLoad} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100" />
              <XAxis
                dataKey="name"
                tick={{ fill: '#64748b', fontSize: 10 }}
                interval={0}
                angle={-18}
                textAnchor="end"
                height={56}
                axisLine={false}
                tickLine={false}
              />
              <YAxis domain={[0, 120]} tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip {...chartTooltip} formatter={(v: number) => [`${v}%`, 'Charge']} />
              <Bar dataKey="loadPercent" name="Charge %" radius={[6, 6, 0, 0]} maxBarSize={40}>
                {data.userLoad.map((entry) => (
                  <Cell
                    key={entry.userId}
                    fill={entry.loadPercent > 100 ? CHART_COLORS.danger : entry.loadPercent > 85 ? CHART_COLORS.warning : CHART_COLORS.accent}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartShell>

        <ChartShell
          title="Consommation budget"
          description="Planifie vs consomme (tous projets)."
          className="min-h-[320px] lg:min-h-[380px]"
        >
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-4 sm:flex-row sm:items-stretch">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={budgetDonutData.length ? budgetDonutData : [{ name: '—', value: 1, pct: 0 }]}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={68}
                  outerRadius={96}
                  paddingAngle={2}
                >
                  {(budgetDonutData.length ? budgetDonutData : [{ name: '—', value: 1, pct: 0 }]).map((_, i) => (
                    <Cell key={i} fill={i === 0 ? CHART_COLORS.violet : CHART_COLORS.success} />
                  ))}
                </Pie>
                <Tooltip {...chartTooltip} formatter={(v: number) => [`${v.toLocaleString('fr-FR')} €`, '']} />
                <text x="50%" y="46%" textAnchor="middle" fill="#0f172a" fontSize={22} fontWeight={700}>
                  {`${data.kpis.budgetConsumptionPercent}%`}
                </text>
                <text x="50%" y="56%" textAnchor="middle" fill="#64748b" fontSize={11}>
                  consomme
                </text>
              </PieChart>
            </ResponsiveContainer>
            <ul className="flex w-full flex-col justify-center gap-2 rounded-lg border border-slate-100 bg-slate-50/80 p-3 text-xs text-slate-600 sm:max-w-[200px]">
              {budgetDonutData.length ? (
                budgetDonutData.map((b, i) => (
                  <li key={b.name} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: i === 0 ? CHART_COLORS.violet : CHART_COLORS.success }}
                    />
                    <span className="font-medium text-slate-800">{b.name}</span>
                    <span className="ml-auto tabular-nums text-slate-500">
                      {b.value.toLocaleString('fr-FR')} € ({b.pct}%)
                    </span>
                  </li>
                ))
              ) : (
                <li className="text-muted-foreground">Aucune donnee budget.</li>
              )}
            </ul>
          </div>
        </ChartShell>

        <ChartShell
          title="Burndown (7 jours)"
          description="Taches restantes vs ligne ideale lineaire sur la fenetre glissante."
          className="min-h-[320px] lg:min-h-[380px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={burndownSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="burndownFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_COLORS.danger} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={CHART_COLORS.danger} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-100" />
              <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} allowDecimals={false} axisLine={false} tickLine={false} />
              <Tooltip {...chartTooltip} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area
                type="monotone"
                dataKey="remaining"
                name="Restant"
                stroke={CHART_COLORS.danger}
                strokeWidth={2}
                fill="url(#burndownFill)"
              />
              <Line
                type="monotone"
                dataKey="ideal"
                name="Ideal"
                stroke={CHART_COLORS.muted}
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartShell>
      </div>
    </div>
  );
}
