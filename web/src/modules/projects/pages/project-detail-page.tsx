import { isAxiosError } from 'axios';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  assignProjectMember,
  fetchProjectDetail,
  fetchProjectHealth,
  fetchProjectMembers,
  removeProjectMember,
} from '@/modules/projects/services/projects.api';
import { createTask, fetchTasks } from '@/modules/tasks/services/tasks.api';
import { fetchUsers } from '@/modules/users/services/users.api';
import { authStore } from '@/modules/auth/store/auth.store';
import { PageTitle } from '@/shared/components/page-title';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Role } from '@/shared/types/rbac';
import type { ProjectMemberRow } from '@/modules/projects/services/projects.api';
import type { Project, ProjectHealth, Task } from '@/shared/types/api';
import type { UserListItem } from '@/modules/users/services/users.api';

export function ProjectDetailPage() {
  const { projectId = '' } = useParams();
  const role = authStore((s) => s.user?.role);
  const isAdmin = role === Role.Admin;

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<ProjectMemberRow[]>([]);
  const [allUsers, setAllUsers] = useState<UserListItem[]>([]);
  const [title, setTitle] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [accessError, setAccessError] = useState<string | null>(null);
  const [memberMessage, setMemberMessage] = useState<string | null>(null);
  const [health, setHealth] = useState<ProjectHealth | null>(null);

  const load = useCallback(() => {
    if (!projectId) return;
    setAccessError(null);
    fetchProjectDetail(projectId)
      .then(setProject)
      .catch((e) => {
        if (isAxiosError(e) && e.response?.status === 403) {
          setAccessError(
            'Accès refusé : vous devez être affecté à ce projet par un administrateur pour voir le détail.',
          );
          setProject(null);
          return;
        }
        setAccessError('Impossible de charger le projet.');
        setProject(null);
      });
    fetchTasks(projectId)
      .then(setTasks)
      .catch(() => setTasks([]));
    fetchProjectMembers(projectId)
      .then(setMembers)
      .catch(() => setMembers([]));
    fetchProjectHealth(projectId)
      .then(setHealth)
      .catch(() => setHealth(null));
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchUsers()
      .then(setAllUsers)
      .catch(() => setAllUsers([]));
  }, [isAdmin]);

  const assignableUsers = useMemo(() => {
    const memberIds = new Set(members.map((m) => m.userId));
    return allUsers.filter((u) => !memberIds.has(u.id));
  }, [allUsers, members]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!projectId || !title) return;
    await createTask({
      projectId,
      title,
      description: 'Tache creee depuis le frontend',
      status: 'Todo',
      priority: 'Medium',
      plannedStartDate: new Date().toISOString().slice(0, 10),
      plannedEndDate: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10),
    });
    setTitle('');
    load();
  };

  const onAssignMember = async (event: FormEvent) => {
    event.preventDefault();
    setMemberMessage(null);
    if (!projectId || !selectedUserId) return;
    try {
      await assignProjectMember(projectId, selectedUserId);
      setSelectedUserId('');
      load();
    } catch {
      setMemberMessage("Impossible d'ajouter le membre (droits ou utilisateur invalide).");
    }
  };

  const onRemoveMember = async (userId: string) => {
    if (!projectId) return;
    setMemberMessage(null);
    try {
      await removeProjectMember(projectId, userId);
      load();
    } catch {
      setMemberMessage('Impossible de retirer ce membre.');
    }
  };

  if (accessError) {
    return (
      <div>
        <PageTitle title="Projet" subtitle="Accès" />
        <Card className="border-destructive/50 text-destructive">{accessError}</Card>
      </div>
    );
  }

  return (
    <div>
      <PageTitle title={project?.name ?? 'Détail projet'} subtitle="Backlog, équipe et écarts planning." />
      {health ? (
        <Card className="mb-4 border-2 border-dashed border-muted-foreground/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Project health score</p>
              <p className="text-2xl font-bold">{health.score}/100</p>
              <p className="text-sm text-muted-foreground">{health.label}</p>
            </div>
            <div
              className={
                health.band === 'Healthy'
                  ? 'rounded-full bg-emerald-500/20 px-3 py-1 text-sm font-medium text-emerald-700'
                  : health.band === 'AtRisk'
                    ? 'rounded-full bg-amber-500/20 px-3 py-1 text-sm font-medium text-amber-800'
                    : 'rounded-full bg-red-500/20 px-3 py-1 text-sm font-medium text-red-800'
              }
            >
              {health.band === 'Healthy' ? 'Healthy' : health.band === 'AtRisk' ? 'At risk' : 'Critical'}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Facteurs : avancement {health.factors.progressPercent}% · pression charge {health.factors.workloadPressure} ·
            retard {health.factors.delayPenalty} · budget {health.factors.budgetConsumptionPercent}%
          </p>
        </Card>
      ) : null}

      <Card className="mb-4">
        <p className="text-sm text-muted-foreground">Statut: {project?.status ?? '-'}</p>
        <p className="mt-2">{project?.description ?? ''}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          Les rôles Chef de projet, Manager et Admin voient tous les projets. Les autres utilisateurs ne voient que les
          projets auxquels un administrateur les a affectés.
        </p>
      </Card>

      {isAdmin ? (
        <Card className="mb-4">
          <h3 className="mb-2 text-sm font-semibold">Affectations au projet</h3>
          <p className="mb-3 text-xs text-muted-foreground">
            Ajoutez des comptes utilisateurs pour leur donner accès au détail, aux tâches et à la feuille de temps sur ce
            projet.
          </p>
          {memberMessage ? <p className="mb-2 text-sm text-destructive">{memberMessage}</p> : null}
          <form className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={onAssignMember}>
            <div className="min-w-[200px] flex-1">
              <label className="mb-1 block text-xs text-muted-foreground">Utilisateur</label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">— Choisir —</option>
                {assignableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} ({u.email}) — {u.role}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" disabled={!selectedUserId}>
              Affecter
            </Button>
          </form>
          <ul className="space-y-2 text-sm">
            {members.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 last:border-0">
                <span>
                  <span className="font-medium">{m.fullName}</span>
                  <span className="text-muted-foreground"> — {m.email}</span>
                  <span className="text-xs text-muted-foreground"> ({m.role})</span>
                </span>
                <Button type="button" variant="outline" className="py-1 text-xs" onClick={() => onRemoveMember(m.userId)}>
                  Retirer
                </Button>
              </li>
            ))}
            {members.length === 0 ? <li className="text-muted-foreground">Aucun membre affecté (hors rôles pilotage).</li> : null}
          </ul>
        </Card>
      ) : null}

      {!isAdmin && members.length > 0 ? (
        <Card className="mb-4">
          <h3 className="mb-2 text-sm font-semibold">Équipe</h3>
          <ul className="text-sm text-muted-foreground">
            {members.map((m) => (
              <li key={m.id}>
                {m.fullName} ({m.role})
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="mb-4">
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={onSubmit}>
          <input
            className="w-full rounded-md border bg-card px-3 py-2 text-sm"
            placeholder="Nouvelle tâche"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Button type="submit">Ajouter</Button>
        </form>
      </Card>

      <div className="grid gap-3">
        {tasks.map((task) => (
          <Card key={task.id}>
            <div className="flex items-center justify-between">
              <h4 className="font-medium">{task.title}</h4>
              <p className="text-sm text-muted-foreground">
                {task.status} / {task.priority}
              </p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Écart planning: {task.planningGapDays} jours</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
