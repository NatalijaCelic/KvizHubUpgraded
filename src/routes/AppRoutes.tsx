// src/routes/AppRoutes.tsx
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "./AppLayout";
import AdminRoute from "./AdminRoute";

import Login from "../components/Auth/Login";
import Register from "../components/Auth/Register";
import QuizListPage from "../components/Quizzes/QuizListPage";
import PlayPage from "../components/Play/PlayPage";
import MyResultsPage from "../components/Results/MyResultsPage";
import ResultDetailsPage from "../components/Results/ResultDetailsPage";
import LeaderboardPage from "../components/Leaderboard/LeaderboardPage";
import CreateQuizPage from "../components/Quizzes/CreateQuizPage";
import AdminQuizListPage from "../components/Quizzes/AdminListQuizPage";
import { useAuth } from "../context/AuthContext";
import AdminEditQuizPage from "../components/Quizzes/AdminEditQuizPage";
import AllResultsPage from "../components/Results/AllResultsPage";
import LiveDuelPage from "../components/Live/LiveDuelPage";
import LiveRoomsPage from "../components/Live/LiveRoomsPage";
// src/routes/AppRoutes.tsx
import LiveMatchesPage from "../components/Live/LiveMatchesPage";
import LiveMatchDetailsPage from "../components/Live/LiveMatchDetailsPage";




function RootRedirect() {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const isAdmin = typeof role === "string" && /admin/i.test(role);
  return <Navigate to={isAdmin ? "/admin/quizzes" : "/quizzes"} replace />;
}


export default function AppRoutes() {
  return (
    <Routes>
      {/* public */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* protected + layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          {/*umjesto Home: automatski redirect po ulozi */}
          <Route index element={<RootRedirect />} />

          {/* user rute */}
          <Route path="quizzes" element={<QuizListPage />} />
          <Route path="play/:attemptId" element={<PlayPage />} />
          <Route path="results" element={<MyResultsPage />} />
          <Route path="results/:id" element={<ResultDetailsPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/duel/rooms" element={<LiveRoomsPage />} />
          <Route path="duel" element={<LiveDuelPage />} />
          <Route path="duel/:code" element={<LiveDuelPage />} />
          <Route path="live/results" element={<LiveMatchesPage />} />
          <Route path="live/results/:id" element={<LiveMatchDetailsPage />} />

          {/* admin rute */}
          <Route element={<AdminRoute />}>
            <Route path="admin/quizzes" element={<AdminQuizListPage />} />
            <Route path="admin/quizzes/new" element={<CreateQuizPage />} />
            <Route path="admin/quizzes/:id/edit" element={<AdminEditQuizPage />} /> 
            <Route path="admin/results" element={<AllResultsPage />} /> 
          </Route>

        </Route>
      </Route>

      {/* fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
