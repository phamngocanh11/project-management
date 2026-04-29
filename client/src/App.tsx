import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Provider } from "react-redux";
import { lazy, Suspense, useEffect, useState } from "react";
import { store } from "./store";
import { setUser, setToken } from "./store/authSlice";
import { authAPI } from "./api/auth";
import { PrivateRoute } from "./components/Auth/PrivateRoute";
import { GlobalSearch } from "./components/Search/GlobalSearch";

const LoginPage = lazy(() =>
  import("./pages/Login").then((module) => ({ default: module.LoginPage }))
);
const SignupPage = lazy(() =>
  import("./pages/Signup").then((module) => ({ default: module.SignupPage }))
);
const DashboardPage = lazy(() =>
  import("./pages/Dashboard").then((module) => ({ default: module.DashboardPage }))
);
const MyTasksPage = lazy(() =>
  import("./pages/MyTasks").then((module) => ({ default: module.MyTasksPage }))
);
const CreatedByMePage = lazy(() =>
  import("./pages/CreatedByMe").then((module) => ({ default: module.CreatedByMePage }))
);
const WorkspacesPage = lazy(() =>
  import("./pages/Workspaces").then((module) => ({ default: module.WorkspacesPage }))
);
const WorkspaceDetailPage = lazy(() =>
  import("./pages/WorkspaceDetail").then((module) => ({ default: module.WorkspaceDetailPage }))
);
const ProjectsPage = lazy(() =>
  import("./pages/Projects").then((module) => ({ default: module.ProjectsPage }))
);
const ProjectDetailPage = lazy(() =>
  import("./pages/ProjectDetail").then((module) => ({ default: module.ProjectDetailPage }))
);
const AnalyticsDashboardPage = lazy(() => import("./pages/AnalyticsDashboard"));
const ReportsPage = lazy(() =>
  import("./pages/Reports").then((module) => ({ default: module.ReportsPage }))
);
const SettingsPage = lazy(() =>
  import("./pages/Settings").then((module) => ({ default: module.SettingsPage }))
);
const ProfilePage = lazy(() =>
  import("./pages/Profile").then((module) => ({ default: module.ProfilePage }))
);
const PeoplePage = lazy(() =>
  import("./pages/People").then((module) => ({ default: module.PeoplePage }))
);
const ForgotPasswordPage = lazy(() =>
  import("./pages/ForgotPassword").then((module) => ({ default: module.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import("./pages/ResetPassword").then((module) => ({ default: module.ResetPasswordPage }))
);

function AppRoutes() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      // Restore user from token
      authAPI
        .getMe()
        .then((user) => {
          store.dispatch(setUser(user));
          store.dispatch(setToken(token));
        })
        .catch(() => {
          // Token invalid, clear it
          localStorage.removeItem("token");
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setIsLoading(false);
    }
  }, []);

  // Global keyboard shortcut for search (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const openSearch = () => setIsSearchOpen(true);
    window.addEventListener("app:open-global-search", openSearch);
    return () =>
      window.removeEventListener("app:open-global-search", openSearch);
  }, []);

  return (
    <Router>
      {isLoading ? (
        <div className="flex h-screen items-center justify-center bg-background">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <Suspense
          fallback={
            <div className="flex h-screen items-center justify-center bg-background">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          }
        >
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <DashboardPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/workspaces"
              element={
                <PrivateRoute>
                  <WorkspacesPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/workspaces/:workspaceId"
              element={
                <PrivateRoute>
                  <WorkspaceDetailPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/projects"
              element={
                <PrivateRoute>
                  <ProjectsPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/workspaces/:workspaceId/projects"
              element={
                <PrivateRoute>
                  <ProjectsPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/projects/:projectId"
              element={
                <PrivateRoute>
                  <ProjectDetailPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/my-tasks"
              element={
                <PrivateRoute>
                  <MyTasksPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/created-by-me"
              element={
                <PrivateRoute>
                  <CreatedByMePage />
                </PrivateRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <PrivateRoute>
                  <AnalyticsDashboardPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <PrivateRoute>
                  <ReportsPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <PrivateRoute>
                  <SettingsPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <ProfilePage />
                </PrivateRoute>
              }
            />
            <Route
              path="/people"
              element={
                <PrivateRoute>
                  <PeoplePage />
                </PrivateRoute>
              }
            />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      )}
      <GlobalSearch isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </Router>
  );
}

function App() {
  return (
    <Provider store={store}>
      <AppRoutes />
    </Provider>
  );
}

export default App;
