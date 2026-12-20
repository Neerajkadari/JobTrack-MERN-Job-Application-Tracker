/**
 * App.jsx
 * -----------------------------------------------------------------------------
 * Purpose: the three pages and the rule that the tracker needs a signed-in user.
 */

import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";

export default function App() {
  const { user, ready } = useAuth();

  // One short moment while the saved token is checked.
  if (!ready) {
    return <div className="centered muted">Loading…</div>;
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
      <Route path="/" element={user ? <Dashboard /> : <Navigate to="/login" replace />} />
      <Route
        path="*"
        element={
          <div className="centered">
            <h1>Page not found</h1>
            <a className="btn btn-primary" href="/">Go to my applications</a>
          </div>
        }
      />
    </Routes>
  );
}
