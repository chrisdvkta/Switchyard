import { lazy, Suspense } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { AppShell } from "@/components/AppShell";
import { Logo } from "@/components/Logo";
import { ErrorMessage } from "@/components/StateMessage";
import { AuthPage } from "@/features/auth/AuthPage";
import { LandingPage } from "@/features/landing/LandingPage";
import { NotFoundPage } from "@/features/NotFoundPage";
import { ProjectsPage } from "@/features/projects/ProjectsPage";
import { RealtimeProvider } from "@/session/RealtimeProvider";
import { useSession } from "@/session/SessionProvider";

const ProjectPage = lazy(() => import("@/features/projects/ProjectPage"));
const SettingsPage = lazy(() => import("@/features/settings/SettingsPage"));
const AccountPage = lazy(() => import("@/features/account/AccountPage"));

export function App() {
  const { user, error, retry } = useSession();

  if (user === undefined) {
    return error ? (
      <main className="mx-auto max-w-xl p-6 pt-24">
        <ErrorMessage error={error} onRetry={retry} />
      </main>
    ) : (
      <div className="grid min-h-dvh place-items-center" aria-busy="true">
        <Logo className="animate-pulse" />
      </div>
    );
  }

  return (
    <Routes>
      <Route element={<SignedOutOnly />}>
        <Route index element={<LandingPage />} />
        <Route path="login" element={<AuthPage mode="sign-in" />} />
        <Route path="register" element={<AuthPage mode="sign-up" />} />
      </Route>
      <Route element={<SignedInOnly />}>
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="projects/:projectId" element={<ProjectPage />} />
        <Route path="projects/:projectId/settings" element={<SettingsPage />} />
        <Route path="account" element={<AccountPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

function SignedOutOnly() {
  const { user } = useSession();
  const { state } = useLocation();
  // Returns to the page that asked for the sign-in.
  return user ? (
    <Navigate to={state?.from ?? "/projects"} replace />
  ) : (
    <Outlet />
  );
}

function SignedInOnly() {
  const { user } = useSession();
  const { pathname, search } = useLocation();
  if (!user) {
    return (
      <Navigate to="/login" replace state={{ from: `${pathname}${search}` }} />
    );
  }
  return (
    <RealtimeProvider>
      <AppShell>
        <Suspense fallback={<div className="flex-1" aria-busy="true" />}>
          <Outlet />
        </Suspense>
      </AppShell>
    </RealtimeProvider>
  );
}
