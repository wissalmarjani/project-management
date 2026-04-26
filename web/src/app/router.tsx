import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/app/layout/app-shell';
import { ProtectedRoute } from '@/modules/auth/routes/protected-route';
import { LoginPage } from '@/modules/auth/pages/login-page';

const DashboardPage = lazy(() =>
  import('@/modules/dashboard/pages/dashboard-page').then((m) => ({ default: m.DashboardPage })),
);
const ProjectsPage = lazy(() =>
  import('@/modules/projects/pages/projects-page').then((m) => ({ default: m.ProjectsPage })),
);
const ProjectDetailPage = lazy(() =>
  import('@/modules/projects/pages/project-detail-page').then((m) => ({ default: m.ProjectDetailPage })),
);
const TasksPage = lazy(() => import('@/modules/tasks/pages/tasks-page').then((m) => ({ default: m.TasksPage })));
const KanbanPage = lazy(() => import('@/modules/tasks/pages/kanban-page').then((m) => ({ default: m.KanbanPage })));
const GanttPage = lazy(() => import('@/modules/tasks/pages/gantt-page').then((m) => ({ default: m.GanttPage })));
const TimesheetPage = lazy(() =>
  import('@/modules/timesheets/pages/timesheet-page').then((m) => ({ default: m.TimesheetPage })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">
      Chargement du module…
    </div>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route
          path="dashboard"
          element={
            <Suspense fallback={<RouteFallback />}>
              <DashboardPage />
            </Suspense>
          }
        />
        <Route
          path="projects"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ProjectsPage />
            </Suspense>
          }
        />
        <Route
          path="projects/:projectId"
          element={
            <Suspense fallback={<RouteFallback />}>
              <ProjectDetailPage />
            </Suspense>
          }
        />
        <Route
          path="tasks"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TasksPage />
            </Suspense>
          }
        />
        <Route
          path="tasks/kanban"
          element={
            <Suspense fallback={<RouteFallback />}>
              <KanbanPage />
            </Suspense>
          }
        />
        <Route
          path="tasks/gantt"
          element={
            <Suspense fallback={<RouteFallback />}>
              <GanttPage />
            </Suspense>
          }
        />
        <Route
          path="timesheets"
          element={
            <Suspense fallback={<RouteFallback />}>
              <TimesheetPage />
            </Suspense>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
