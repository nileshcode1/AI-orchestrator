import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AuthFlow from "../features/auth/AuthFlow";
import SiteShell from "../components/SiteShell";
import { API_URL } from "../lib/api";

export default function LoginSignup() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = window.localStorage.getItem("aga_token");
    if (!token) {
      setLoading(false);
      return;
    }

    fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setCurrentUser(data.user);
          router.replace("/account");
        } else {
          setLoading(false);
        }
      })
      .catch(() => {
        window.localStorage.removeItem("aga_token");
        setLoading(false);
      });
  }, []);

  if (loading) return null;

  if (currentUser) {
    return (
      <SiteShell>
        <section className="section-block" style={{ marginTop: 100 }}>
          <div
            className="detail-card authCard authCardSuccess"
            style={{ maxWidth: 400, margin: "auto" }}
          >
            <span
              className="eyebrow"
              style={{ display: "block", marginBottom: 10 }}
            >
              Redirecting…
            </span>
            <p style={{ marginBottom: 20 }}>
              You are already signed in. Taking you to your account…
            </p>
            <a className="btn btn--primary" href="/account">
              Go now
            </a>
          </div>
        </section>
      </SiteShell>
    );
  }

  return <AuthFlow />;
}
