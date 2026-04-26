import { isAxiosError } from 'axios';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createProject, fetchProjects } from '@/modules/projects/services/projects.api';
import { PageTitle } from '@/shared/components/page-title';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Project } from '@/shared/types/api';

const PROJECT_STATUSES = ['Planned', 'Active', 'OnHold', 'Closed'] as const;

function extractApiErrorMessage(e: unknown): string {
  if (!isAxiosError(e)) return 'Impossible de créer le projet.';
  const data = e.response?.data as Record<string, unknown> | undefined;
  if (!data) return 'Impossible de créer le projet.';
  const errObj = data.error;
  if (typeof errObj === 'string') return errObj;
  if (errObj && typeof errObj === 'object' && 'message' in errObj) {
    const m = (errObj as { message: unknown }).message;
    if (Array.isArray(m)) return m.filter((x): x is string => typeof x === 'string').join(', ');
    if (typeof m === 'string') return m;
  }
  if (Array.isArray(data.message)) return (data.message as string[]).join(', ');
  if (typeof data.message === 'string') return data.message;
  return 'Impossible de créer le projet (droits ou données invalides).';
}

function defaultPlannedRange() {
  const start = new Date();
  const end = new Date(start.getTime() + 30 * 86400000);
  return {
    plannedStartDate: start.toISOString().slice(0, 10),
    plannedEndDate: end.toISOString().slice(0, 10),
  };
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const defaults = useMemo(() => defaultPlannedRange(), []);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<string>('Planned');
  const [budgetPlanned, setBudgetPlanned] = useState('');
  const [budgetConsumed, setBudgetConsumed] = useState('');
  const [plannedStartDate, setPlannedStartDate] = useState(defaults.plannedStartDate);
  const [plannedEndDate, setPlannedEndDate] = useState(defaults.plannedEndDate);
  const [actualStartDate, setActualStartDate] = useState('');
  const [actualEndDate, setActualEndDate] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    fetchProjects().then(setProjects).catch(() => setProjects([]));
  };

  useEffect(() => {
    load();
  }, []);

  const inputClass =
    'w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  const onCreateProject = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (trimmed.length < 3) {
      setError('Le nom doit contenir au moins 3 caractères.');
      return;
    }
    setSubmitting(true);
    try {
      const bp = budgetPlanned.trim() === '' ? undefined : Number(budgetPlanned);
      const bc = budgetConsumed.trim() === '' ? undefined : Number(budgetConsumed);
      if (bp !== undefined && (Number.isNaN(bp) || bp < 0)) {
        setError('Budget prévu invalide.');
        setSubmitting(false);
        return;
      }
      if (bc !== undefined && (Number.isNaN(bc) || bc < 0)) {
        setError('Budget consommé invalide.');
        setSubmitting(false);
        return;
      }

      const created = await createProject({
        name: trimmed,
        description: description.trim() || undefined,
        status: status || undefined,
        budgetPlanned: bp ?? 0,
        budgetConsumed: bc ?? 0,
        plannedStartDate,
        plannedEndDate,
        actualStartDate: actualStartDate.trim() || undefined,
        actualEndDate: actualEndDate.trim() || undefined,
      });
      setName('');
      setDescription('');
      setStatus('Planned');
      setBudgetPlanned('');
      setBudgetConsumed('');
      setPlannedStartDate(defaults.plannedStartDate);
      setPlannedEndDate(defaults.plannedEndDate);
      setActualStartDate('');
      setActualEndDate('');
      load();
      navigate(`/projects/${created.id}`);
    } catch (e: unknown) {
      setError(extractApiErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageTitle title="Projets" subtitle="Portfolio SI et avancement global." />

      <Card className="mb-6 p-4">
        <h2 className="mb-3 text-sm font-semibold">Nouveau projet</h2>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={onCreateProject}>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs text-muted-foreground">Nom *</label>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required minLength={3} />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs text-muted-foreground">Description</label>
            <textarea
              className={inputClass + ' min-h-[72px]'}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Statut</label>
            <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Budget prévu</label>
              <input
                className={inputClass}
                type="number"
                min={0}
                step="0.01"
                value={budgetPlanned}
                onChange={(e) => setBudgetPlanned(e.target.value)}
                placeholder="0"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted-foreground">Budget consommé</label>
              <input
                className={inputClass}
                type="number"
                min={0}
                step="0.01"
                value={budgetConsumed}
                onChange={(e) => setBudgetConsumed(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Début planifié *</label>
            <input
              className={inputClass}
              type="date"
              value={plannedStartDate}
              onChange={(e) => setPlannedStartDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Fin planifiée *</label>
            <input
              className={inputClass}
              type="date"
              value={plannedEndDate}
              onChange={(e) => setPlannedEndDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Début réel</label>
            <input className={inputClass} type="date" value={actualStartDate} onChange={(e) => setActualStartDate(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">Fin réelle</label>
            <input className={inputClass} type="date" value={actualEndDate} onChange={(e) => setActualEndDate(e.target.value)} />
          </div>
          {error ? <p className="md:col-span-2 text-sm text-destructive">{error}</p> : null}
          <div className="md:col-span-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Création…' : 'Créer le projet'}
            </Button>
          </div>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">
          Réservé aux rôles Admin, Manager ou Chef de projet. Les champs marqués * sont obligatoires côté API.
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {projects.map((project) => (
          <Link to={`/projects/${project.id}`} key={project.id}>
            <Card>
              <h3 className="font-semibold">{project.name}</h3>
              <p className="text-sm text-muted-foreground">{project.status}</p>
              <p className="mt-2 text-sm">{project.description}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Budget consommé / prévu : {(project.budgetConsumed ?? 0).toLocaleString('fr-FR')} /{' '}
                {(project.budgetPlanned ?? 0).toLocaleString('fr-FR')}
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
