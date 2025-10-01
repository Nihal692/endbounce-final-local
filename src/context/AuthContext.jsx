import React, { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();
const API_BASE =
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.DEV ? "https://bouncelessemail.com/api" : "/api");

function normalizeUser(u = {}) {
  return {
    id: u.id,
    email: u.email,
    firstName: u.first_name ?? u.firstName,
    lastName: u.last_name ?? u.lastName,
    role: u.role,
    credits: u.credits ?? 0,
  };
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  // 1) Bootstrap on first load: ask server who I am (cookie-based session)
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        const res = await fetch(`${API_BASE}/auth/me`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          const normalized = normalizeUser(data.user);
          if (!cancelled) {
            setUser(normalized);
            localStorage.setItem("user", JSON.stringify(normalized));
          }
        } else {
          // Optional fallback to localStorage if you want “soft offline” behavior
          const storedUser = localStorage.getItem("user");
          if (storedUser && !cancelled) setUser(JSON.parse(storedUser));
        }
      } catch {
        const storedUser = localStorage.getItem("user");
        if (storedUser && !cancelled) setUser(JSON.parse(storedUser));
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const expiry = localStorage.getItem("sessionExpiry");
      if (expiry && Date.now() > parseInt(expiry, 10)) {
        logout();
      }
    }, 60 * 1000); // check every 1 min
    return () => clearInterval(interval);
  }, []);

  const login = (userData) => {
    const parsedUser = normalizeUser(userData || {});
    const expiry = Date.now() + 3 * 60 * 60 * 1000; // 3h expiry
    localStorage.setItem("user", JSON.stringify(parsedUser));
    localStorage.setItem("sessionExpiry", expiry);
    setUser(parsedUser);
  };

  // 3) Server logout + cross-tab broadcast (no CSRF)
  const logout = async () => {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // ignore network errors; clear client state anyway
    } finally {
      localStorage.removeItem("user");
      try {
        localStorage.setItem("app:logout", String(Date.now()));
      } catch {}
      setUser(null);
    }
  };

  // 4) Keep localStorage in sync with in-memory user
  useEffect(() => {
    if (user) localStorage.setItem("user", JSON.stringify(user));
  }, [user]);

  // 5) Cross-tab logout listener
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "app:logout") setUser(null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, setUser, login, logout, bootstrapping }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
