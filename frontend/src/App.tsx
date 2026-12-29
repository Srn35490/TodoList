
import {
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { useAuth } from "./hooks/useAuth";

import LoadingSpinner from "./components/LoadingSpinner";

import ProtectedRoute from "./components/ProtectedRoute";

import LoginPage from "./pages/LoginPage";

import RegisterPage from "./pages/RegisterPage";

import TasksPage from "./pages/TasksPage";

import { useParams } from "react-router-dom";
import TaskDetailPage from "./pages/TaskDetailPage";

export default function App() {

  const {
    user,
    isLoading,
    sessionError,
    refreshSession
  } = useAuth();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (sessionError) {

    return (
      <main className="flex min-h-screen items-center justify-center p-4">

        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center">

          <h1 className="text-xl font-semibold">
            Connection unavailable
          </h1>

          <p role="alert" className="my-4 text-sm text-slate-600">
            {sessionError}
          </p>

          <button
            onClick={() => void refreshSession()}
            className="btn-primary"
          >
            Try again
          </button>

        </div>

      </main>
    );
  }

  return (
    <Routes>

      <Route
        path="/"
        element={
          <Navigate
            to={user ? "/tasks" : "/login"}
            replace
          />
        }
      />

      <Route
        path="/login"
        element={<LoginPage />}
      />

      <Route
        path="/register"
        element={<RegisterPage />}
      />

      
    <Route element={<ProtectedRoute />}>

      <Route
        path="/tasks"
        element={<TasksPage />}
      />

      <Route
        path="/tasks/new"
        element={<TaskDetailPage key="new" />}
      />

      <Route
        path="/tasks/:id"
        element={<EditTaskRoute />}
      />

    </Route>


      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}

function EditTaskRoute() {
  const { id } = useParams();

  return <TaskDetailPage key={id} />;
}
