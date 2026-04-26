import { Role } from '@/shared/types/rbac';

export type ApiAuthResponse = {
  accessToken: string;
  tokenType: string;
  expiresIn: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: Role;
  };
};

export type Project = {
  id: string;
  name: string;
  description: string;
  status: string;
  budgetPlanned: number;
  budgetConsumed: number;
  plannedStartDate: string;
  plannedEndDate: string;
  actualStartDate: string | null;
  actualEndDate: string | null;
};

/** Champs acceptés par `POST /projects` (aligné sur CreateProjectDto). */
export type CreateProjectPayload = {
  name: string;
  description?: string;
  status?: string;
  budgetPlanned?: number;
  budgetConsumed?: number;
  plannedStartDate: string;
  plannedEndDate: string;
  actualStartDate?: string;
  actualEndDate?: string;
};

export type Task = {
  id: string;
  title: string;
  description: string;
  status: 'Todo' | 'InProgress' | 'Blocked' | 'Done';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  projectId: string;
  assigneeId: string | null;
  dependsOnTaskId: string | null;
  /** Workflow dynamique (clé métier), ex. CodeReview */
  workflowStateKey?: string | null;
  plannedStartDate: string;
  plannedEndDate: string;
  baselinePlannedStartDate?: string | null;
  baselinePlannedEndDate?: string | null;
  actualStartDate: string | null;
  actualEndDate: string | null;
  planningGapDays: number;
};

export type SubTask = {
  id: string;
  title: string;
  description: string;
  status: Task['status'];
  sortOrder: number;
  assigneeId: string | null;
  plannedStartDate: string | null;
  plannedEndDate: string | null;
};

export type TaskWithSubtasks = Task & { subtasks: SubTask[] };

export type ProjectHierarchyStory = {
  id: string;
  title: string;
  description: string;
  tasks: TaskWithSubtasks[];
};

export type ProjectHierarchyEpic = {
  id: string;
  title: string;
  description: string;
  stories: ProjectHierarchyStory[];
};

/** Project → Epic → Story → Task → SubTask (+ tâches hors story). */
export type ProjectHierarchy = {
  project: Project;
  epics: ProjectHierarchyEpic[];
  orphanTasks: TaskWithSubtasks[];
};

export type TaskDependencyGraphEdge = {
  predecessorTaskId: string;
  successorTaskId: string;
  dependencyId: string | null;
  relation: string;
  edgeSource: 'dependency_table' | 'task_dependsOnTaskId';
  predecessorBlocksSuccessor: boolean;
  successorBlockedByPredecessor: boolean;
  predecessorTitle: string;
  successorTitle: string;
};

export type TaskDependencyGraph = {
  projectId: string;
  tasks: {
    id: string;
    title: string;
    storyId: string | null;
    plannedStartDate: string;
    plannedEndDate: string;
  }[];
  edges: TaskDependencyGraphEdge[];
};

export type CriticalPathRow = {
  taskId: string;
  title: string;
  durationDays: number;
  forward: number;
  backward: number;
  slack: number;
  onCriticalPath: boolean;
};

export type CriticalPathResponse = {
  projectId: string;
  longestDurationDays: number;
  criticalPathTaskIds: string[];
  rows: CriticalPathRow[];
  hasCycle: boolean;
};

export type ProjectHealth = {
  score: number;
  band: 'Healthy' | 'AtRisk' | 'Critical';
  label: string;
  factors: {
    progressPercent: number;
    delayPenalty: number;
    budgetConsumptionPercent: number;
    workloadPressure: number;
  };
};

export type TimesheetDay = {
  workDate: string;
  dayLabel: string;
  units: number | null;
  hours: number | null;
  isValidated: boolean;
};

/** Feuille hebdomadaire agregee (API /timesheets/week ou /summary). */
export type TimesheetWeekView = {
  weekStart: string;
  projectId: string;
  days: TimesheetDay[];
  totalUnits: number;
  totalHours: number;
  missingDays: number;
  isComplete: boolean;
  storedEntries: number;
};

export type TimesheetSummary = TimesheetWeekView;

export type TimesheetAggregateWeek = {
  weekStart: string;
  totalHours: number;
  totalUnits: number;
  entryRows: number;
  byUser: { userId: string; hours: number; units: number; daysWithEntries: number }[];
};

export type TimesheetReminder = {
  shouldRemind: boolean;
  message: string;
  summary: TimesheetWeekView;
};
