import {
  createFileRoute,
  Link,
  Outlet,
  useRouterState,
} from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/store/auth";
import { useHydrated } from "@/hooks/use-hydrated";
import { findModuleForPath, hasModuleAccess } from "@/lib/modules";
import { isStaffRole } from "@/lib/authorization";
import { usePermissions } from "@/store/permissions";
import { ForbiddenPage } from "@/components/shared/ForbiddenPage";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Staff Console — PINDI CRUST" },
      {
        name: "description",
        content:
          "Operate PINDI CRUST: orders, POS, menu, promotions, brand CMS, analytics and store settings.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Staff Console — PINDI CRUST" },
      {
        property: "og:description",
        content:
          "The PINDI CRUST staff console for orders, POS, menu and brand management.",
      },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const hydrated = useHydrated();
  const role = useAuth((s) => s.role);
  const authLoading = useAuth((s) => s.isLoading);
  const userId = useAuth((s) => s.userId);
  const authError = useAuth((s) => s.profileUnavailable);
  const modulePermissions = usePermissions((s) => s.modulePermissions);
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  // Not hydrated yet, or still restoring the Supabase session — show loading.
  // Without the authLoading check, a real staff session would flash the
  // "Staff access only" screen for a moment on every page refresh.
  if (!hydrated || authLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-surface">
        <div className="text-center" role="status">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="mt-3 text-sm text-muted-foreground">Loading console…</p>
        </div>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="grid min-h-screen place-items-center bg-surface px-4">
        <div className="text-center">
          <h1 className="font-display text-2xl font-bold">
            Staff access unavailable
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your profile could not be loaded.
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => window.location.reload()}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  // 401 — Not authenticated
  if (role === "guest") {
    return (
      <div className="grid min-h-screen place-items-center bg-surface px-4">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-lift">
          <span className="bg-primary-soft grid size-14 place-items-center rounded-2xl text-primary mx-auto">
            <ShieldAlert className="size-7" />
          </span>
          <h1 className="font-display mt-5 text-2xl font-bold">
            Staff access only
          </h1>
          <p className="mt-2 text-sm text-muted-foreground text-pretty">
            This console is reserved for staff members. Sign in with a staff
            account to continue.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button asChild variant="hero">
              <Link to="/login">Staff sign in</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/">Back to store</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 403 — Authenticated but not staff
  if (!isStaffRole(role)) {
    return (
      <div className="grid min-h-screen place-items-center bg-surface px-4">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-lift">
          <span className="bg-destructive/12 grid size-14 place-items-center rounded-2xl text-destructive mx-auto">
            <ShieldAlert className="size-7" />
          </span>
          <h1 className="font-display mt-5 text-2xl font-bold">
            Access Denied
          </h1>
          <p className="mt-2 text-sm text-muted-foreground text-pretty">
            Customer accounts cannot access the staff console.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline">
              <Link to="/">Back to store</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const module = findModuleForPath(pathname);
  if (!module) return <ForbiddenPage />;
  if (!hasModuleAccess(role, module.id, modulePermissions)) {
    return <ForbiddenPage module={module.label} />;
  }

  return (
    <AdminShell key={userId}>
      <Outlet />
    </AdminShell>
  );
}
