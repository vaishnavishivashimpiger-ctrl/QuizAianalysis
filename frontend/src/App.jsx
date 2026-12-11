import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LandingPage from './pages/LandingPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import PdfUploadPage from './pages/PdfUploadPage';
import PdfAnalysisPage from './pages/PdfAnalysisPage';
import QuizConfigPage from './pages/QuizConfigPage';
import MyQuizzesPage from './pages/MyQuizzesPage';
import QuizExamPage from './pages/QuizExamPage';
import QuizResultsPage from './pages/QuizResultsPage';
import PerformanceAnalysisPage from './pages/PerformanceAnalysisPage';
import StudyHistoryPage from './pages/StudyHistoryPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/pdfs" element={<PdfUploadPage />} />
              <Route path="/pdfs/:id/analysis" element={<PdfAnalysisPage />} />
              <Route path="/generate-quiz" element={<QuizConfigPage />} />
              <Route path="/quizzes" element={<MyQuizzesPage />} />
              <Route path="/quizzes/:id/attempt" element={<QuizExamPage />} />
              <Route path="/quizzes/:id/results" element={<QuizResultsPage />} />
              <Route path="/performance" element={<PerformanceAnalysisPage />} />
              <Route path="/history" element={<StudyHistoryPage />} />
              <Route path="/profile" element={<ProfileSettingsPage key="profile" defaultTab="profile" />} />
              <Route path="/settings" element={<ProfileSettingsPage key="settings" defaultTab="settings" />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
