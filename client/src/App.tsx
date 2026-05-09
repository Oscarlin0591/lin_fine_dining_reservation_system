import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/common/ProtectedRoute';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import SearchPage from './pages/SearchPage';
import ReservationFormPage from './pages/ReservationFormPage';
import ConfirmationPage from './pages/ConfirmationPage';
import MyReservationsPage from './pages/MyReservationsPage';
import HostDashboardPage from './pages/HostDashboardPage';
import TableManagerPage from './pages/TableManagerPage';
import OperatingHoursPage from './pages/OperatingHoursPage';
import GuestDirectoryPage from './pages/GuestDirectoryPage';
import GuestHistoryPage from './pages/GuestHistoryPage';

const App: React.FC = () => (
  <BrowserRouter>
    <AuthProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/search" element={<SearchPage />} />

          <Route
            path="/profile"
            element={<ProtectedRoute role="guest"><ProfilePage /></ProtectedRoute>}
          />
          <Route
            path="/reservations/new"
            element={<ProtectedRoute role="guest"><ReservationFormPage /></ProtectedRoute>}
          />
          <Route
            path="/reservations/confirmation/:number"
            element={<ProtectedRoute><ConfirmationPage /></ProtectedRoute>}
          />
          <Route
            path="/reservations"
            element={<ProtectedRoute role="guest"><MyReservationsPage /></ProtectedRoute>}
          />

          <Route
            path="/host"
            element={<ProtectedRoute role="host"><HostDashboardPage /></ProtectedRoute>}
          />
          <Route
            path="/host/tables"
            element={<ProtectedRoute role="host"><TableManagerPage /></ProtectedRoute>}
          />
          <Route
            path="/host/hours"
            element={<ProtectedRoute role="host"><OperatingHoursPage /></ProtectedRoute>}
          />
          <Route
            path="/host/guests"
            element={<ProtectedRoute role="host"><GuestDirectoryPage /></ProtectedRoute>}
          />
          <Route
            path="/host/guests/:userId"
            element={<ProtectedRoute role="host"><GuestHistoryPage /></ProtectedRoute>}
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
