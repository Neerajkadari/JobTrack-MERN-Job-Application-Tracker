/**
 * auth.jsx
 * -----------------------------------------------------------------------------
 * Purpose: hold the signed-in user for the whole app, so every page can ask
 * "who is signed in?" without passing props down.
 */

import { createContext, useContext, useEffect, useState } from "react";
import { api, session, setExpiredHandler } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(session.user());
  const [ready, setReady] = useState(false);

  // On first load, ask the server who this token belongs to. If the token is no
  // longer valid, api() clears the session and we stay signed out.
  useEffect(() => {
    if (!session.token()) {
      setReady(true);
      return;
    }
    api("/api/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);

  // When any request comes back 401, drop the user so the app shows sign-in.
  useEffect(() => {
    setExpiredHandler(() => setUser(null));
  }, []);

  async function signIn(email, password) {
    const data = await api("/api/auth/login", { method: "POST", body: { email, password }, auth: false });
    session.save(data.token, data.user);
    setUser(data.user);
    return data.user;
  }

  async function signUp(fullName, email, password) {
    const data = await api("/api/auth/register", { method: "POST", body: { fullName, email, password }, auth: false });
    session.save(data.token, data.user);
    setUser(data.user);
    return data.user;
  }

  function signOut() {
    session.clear();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, ready, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
