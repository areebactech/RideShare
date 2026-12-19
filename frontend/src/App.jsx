import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  clearAuthSession,
  fetchCurrentUser,
  getStoredUser,
  getToken,
  setAuthSession,
} from './api';
import Navbar from './components/Navbar';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [checkingAuth, setCheckingAuth] = useState(() => Boolean(getToken()));

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }

    fetchCurrentUser()
      .then((data) => {
        setUser(data.user);
        setAuthSession(token, data.user);
      })
      .catch(() => {
        clearAuthSession();
        setUser(null);
      })
      .finally(() => {
        setCheckingAuth(false);
      });
  }, []);

  const handleLogout = () => {
    clearAuthSession();
    setUser(null);
  };

  if (checkingAuth) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center text-muted">
        Loading CampusRide AI...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-vh-100 d-flex flex-column">
        <Navbar user={user} onLogout={handleLogout} />
        <main className="flex-grow-1">
          <Routes>
            <Route
              path="/login"
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <AuthPage mode="login" onAuthSuccess={setUser} />
                )
              }
            />
            <Route
              path="/register"
              element={
                user ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <AuthPage mode="register" onAuthSuccess={setUser} />
                )
              }
            />
            <Route
              path="/dashboard"
              element={
                user ? (
                  <Dashboard user={user} />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route
              path="*"
              element={<Navigate to={user ? '/dashboard' : '/login'} replace />}
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
