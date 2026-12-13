import { Navigate, Route, Routes } from 'react-router';
import { LoginPage } from './pages/LoginPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/events" element={<h1>Upcoming events</h1>} />
      <Route path="*" element={<Navigate to="/events" replace />} />
    </Routes>
  );
}
