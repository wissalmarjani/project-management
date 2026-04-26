import { BarChart3, ClipboardList, FolderKanban, LayoutGrid, Menu, Timer } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useUiStore } from '@/app/store/ui.store';
import { authStore } from '@/modules/auth/store/auth.store';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/lib/utils';

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
  { to: '/projects', label: 'Projets', icon: FolderKanban },
  { to: '/tasks', label: 'Taches', icon: ClipboardList },
  { to: '/tasks/kanban', label: 'Kanban', icon: LayoutGrid },
  { to: '/tasks/gantt', label: 'Gantt', icon: BarChart3 },
  { to: '/timesheets', label: 'Temps', icon: Timer },
];

const mobileDock = [
  { to: '/dashboard', label: 'Accueil', icon: BarChart3 },
  { to: '/tasks', label: 'Taches', icon: ClipboardList },
  { to: '/timesheets', label: 'Temps', icon: Timer },
  { to: '/projects', label: 'Projets', icon: FolderKanban },
];

export function AppShell() {
  const { sidebarOpen, toggleSidebar, setSidebarOpen } = useUiStore();
  const user = authStore((s) => s.user);
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-card/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-card/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" className="h-9 w-9 shrink-0 p-0 lg:hidden" onClick={toggleSidebar} aria-label="Menu">
              <Menu className="h-5 w-5" />
            </Button>
            <Link to="/dashboard" className="text-lg font-semibold tracking-tight text-slate-900">
              SI Project Manager
            </Link>
          </div>
          <div className="text-right text-sm">
            <p className="font-medium text-slate-900">{user?.name}</p>
            <p className="text-muted-foreground">{user?.role}</p>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 pb-28 lg:px-6 lg:pb-6">
        <aside
          className={cn(
            'fixed left-0 top-0 z-30 h-full w-64 border-r border-slate-200/80 bg-card p-4 shadow-lg transition-transform lg:static lg:shadow-none',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          )}
        >
          <div className="mt-16 space-y-1 lg:mt-0">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive ? 'bg-primary/10 text-primary' : 'text-slate-700 hover:bg-muted',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0 opacity-80" />
                  {item.label}
                </NavLink>
              );
            })}
          </div>
        </aside>

        {sidebarOpen ? (
          <button
            type="button"
            className="fixed inset-0 z-20 bg-black/40 lg:hidden"
            aria-label="Fermer le menu"
            onClick={() => setSidebarOpen(false)}
          />
        ) : null}

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-card/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_30px_-18px_rgba(15,23,42,0.35)] backdrop-blur lg:hidden"
        aria-label="Navigation mobile"
      >
        <div className="mx-auto flex max-w-lg justify-around px-2">
          {mobileDock.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex min-w-[4.25rem] flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium',
                    isActive ? 'text-primary' : 'text-slate-600',
                  )
                }
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
