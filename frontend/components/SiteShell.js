import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { API_URL } from "../lib/api";
import Navbar from "./Navbar";

export default function SiteShell({ children }) {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const token = window.localStorage.getItem("aga_token");
    if (!token) {
      setCurrentUser(null);
      return;
    }
    fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setCurrentUser(d.user || null))
      .catch(() => setCurrentUser(null));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const refreshFromToken = () => {
      const token = window.localStorage.getItem("aga_token");
      if (!token) return setCurrentUser(null);
      fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d) => setCurrentUser(d.user || null))
        .catch(() => setCurrentUser(null));
    };
    const onStorage = (e) => {
      if (e.key === "aga_token") refreshFromToken();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshFromToken();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("aga-auth-changed", refreshFromToken);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("aga-auth-changed", refreshFromToken);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div className="site-shell">
      <div className="site-shell__glow site-shell__glow--left" />
      <div className="site-shell__glow site-shell__glow--right" />

      <Navbar currentUser={currentUser} />

      <main
        className={`site-shell__content ${router?.pathname?.startsWith?.("/find") ? "site-shell__content--wide" : ""}`}
      >
        {children}
      </main>
    </div>
  );
}
