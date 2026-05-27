import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import SiteShell from "../../components/SiteShell";
import styles from "./AuthFlow.module.css";
import { apiFetch } from "../../lib/api";

function EyeIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function EnvelopeIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function LockCheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      <polyline points="9 16 11 18 15 14" />
    </svg>
  );
}

function BigCheckmarkIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function getStrength(password) {
  let score = 0;
  if (!password) return score;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^a-zA-Z\d]/.test(password)) score += 1;
  return score;
}

export default function AuthFlow({ initialMode = "login" }) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode); // "login", "signup", "forgot-password"
  const [forgotStep, setForgotStep] = useState(1); // 1: Email, 2: OTP, 3: New Pass, 4: Success
  const [status, setStatus] = useState("");
  const [statusKind, setStatusKind] = useState("success");
  const [busy, setBusy] = useState(false);

  // Forms
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpCells, setOtpCells] = useState(Array(6).fill(""));
  const otpRefs = useRef([]);

  // States
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [resendTimer, setResendTimer] = useState(0);

  // Strength check
  const strengthScore = getStrength(mode === "signup" ? password : newPassword);

  useEffect(() => {
    if (!router.isReady) return;
    const qp = router.query;
    if (qp.mode === "login" || qp.mode === "signup") {
      setMode(qp.mode);
    }
    if (qp.email) setEmail(qp.email);
  }, [router.isReady, router.query.mode, router.query.email]);

  useEffect(() => {
    let interval = null;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((t) => t - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    const { ok, data } = await apiFetch(`/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setBusy(false);
    if (!ok) {
      setStatusKind("error");
      setStatus((data && (data.error || data.message)) || "Login failed.");
      return;
    }
    window.localStorage.setItem("aga_token", data.token);
    if (typeof window !== "undefined")
      window.dispatchEvent(new Event("aga-auth-changed"));
    router.push("/account");
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    if (!acceptedTerms) {
      setStatusKind("error");
      setStatus("You must agree to the Terms and Privacy Policy.");
      return;
    }
    setBusy(true);
    setStatus("");
    const { ok, data } = await apiFetch(`/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    setBusy(false);
    if (!ok) {
      setStatusKind("error");
      setStatus((data && (data.error || data.message)) || "Signup failed.");
      return;
    }
    window.localStorage.setItem("aga_token", data.token);
    if (typeof window !== "undefined")
      window.dispatchEvent(new Event("aga-auth-changed"));
    router.push("/account");
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    const { ok, data } = await apiFetch(`/auth/forgot-password-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setBusy(false);
    if (!ok) {
      setStatusKind("error");
      setStatus(
        data?.error === "user_not_found"
          ? "No user found with that email."
          : "Could not send OTP.",
      );
      return;
    }
    setForgotStep(2);
    setResendTimer(30);
  };

  const handleOtpChange = (idx, val) => {
    if (!/^\d?$/.test(val)) return;
    const newCells = [...otpCells];
    newCells[idx] = val;
    setOtpCells(newCells);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKeyDown = (idx, e) => {
    if (e.key === "Backspace" && !otpCells[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (pasted) {
      const newCells = [...otpCells];
      for (let i = 0; i < pasted.length; i++) newCells[i] = pasted[i];
      setOtpCells(newCells);
      otpRefs.current[Math.min(pasted.length, 5)]?.focus();
    }
  };

  const [resetSession, setResetSession] = useState("");

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otp = otpCells.join("");
    if (otp.length < 6) return;
    setBusy(true);
    setStatus("");
    const { ok, data } = await apiFetch(`/auth/verify-reset-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });
    setBusy(false);
    if (!ok) {
      setStatusKind("error");
      setStatus(data?.error || "Invalid code.");
      return;
    }
    setResetSession(data.reset_session);
    setForgotStep(3);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword || strengthScore < 2) return;
    setBusy(true);
    setStatus("");
    const { ok, data } = await apiFetch(`/auth/reset-password-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reset_session: resetSession,
        new_password: newPassword,
      }),
    });
    setBusy(false);
    if (!ok) {
      setStatusKind("error");
      setStatus(data?.error || "Reset failed.");
      return;
    }
    setForgotStep(4);
  };

  return (
    <SiteShell>
      <div className={styles.container}>
        <style
          dangerouslySetInnerHTML={{
            __html:
              "@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap');",
          }}
        />

        <main>
          {mode !== "forgot-password" ? (
            <section className={styles.hero}>
              <span className={styles.eyebrow}>Login / Signup</span>
              {mode === "login" ? (
                <>
                  <h1 className={styles.title}>
                    Access your <em>grant discovery</em> account.
                  </h1>
                  <p className={styles.subhead}>
                    One clean screen — sign in with email and password, or
                    create your account in under a minute.
                  </p>
                </>
              ) : (
                <>
                  <h1 className={styles.title}>
                    Start finding <em>grants that fit</em> your mission.
                  </h1>
                  <p className={styles.subhead}>
                    Free tier — 20 grants/month, basic search and filters. No
                    credit card required.
                  </p>
                </>
              )}
            </section>
          ) : (
            <section className={styles.hero}>
              <span className={styles.eyebrow}>Account recovery</span>
              <h1 className={styles.title}>
                Reset your <em>password</em> in three quick steps.
              </h1>
              <p className={styles.subhead}>
                Follow the steps to regain access to your account securely.
              </p>
            </section>
          )}

          <div className={styles.authCard}>
            {mode !== "forgot-password" ? (
              <>
                <div className={styles.togglePill}>
                  <button
                    type="button"
                    className={`${styles.toggleButton} ${mode === "login" ? styles.toggleButtonActive : ""}`}
                    onClick={() => setMode("login")}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    className={`${styles.toggleButton} ${mode === "signup" ? styles.toggleButtonActive : ""}`}
                    onClick={() => setMode("signup")}
                  >
                    Create account
                  </button>
                </div>

                {status && (
                  <div
                    className={`${styles.statusAlert} ${statusKind === "error" ? styles.statusError : styles.statusSuccess}`}
                  >
                    {status}
                  </div>
                )}

                {mode === "login" ? (
                  <form
                    onSubmit={handleLoginSubmit}
                    className={styles.formStack}
                  >
                    <label className={styles.fieldLabel}>
                      Email
                      <div className={styles.inputWrapper}>
                        <div className={styles.inputIcon}>
                          <EnvelopeIcon />
                        </div>
                        <input
                          type="email"
                          placeholder="you@example.com"
                          className={`${styles.input} ${styles.inputWithIcon}`}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                    </label>

                    <label className={styles.fieldLabel}>
                      Password
                      <button
                        type="button"
                        className={styles.fieldHint}
                        onClick={() => setMode("forgot-password")}
                      >
                        Forgot password?
                      </button>
                      <div className={styles.inputWrapper}>
                        <div className={styles.inputIcon}>
                          <LockIcon />
                        </div>
                        <input
                          type={showPassword ? "text" : "password"}
                          placeholder="Your password"
                          className={`${styles.input} ${styles.inputWithIcon} ${styles.inputWithToggle}`}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                        <button
                          type="button"
                          className={styles.passwordToggle}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                      </div>
                    </label>

                    <label className={styles.checkboxRow}>
                      <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={keepSignedIn}
                        onChange={(e) => setKeepSignedIn(e.target.checked)}
                      />
                      Keep me signed in
                    </label>

                    <button
                      className={styles.primaryCTA}
                      type="submit"
                      disabled={busy || !email || !password}
                    >
                      {busy ? "Signing in..." : "Sign in"}
                      <ArrowRightIcon />
                    </button>
                  </form>
                ) : (
                  <form
                    onSubmit={handleSignupSubmit}
                    className={styles.formStack}
                  >
                    <label className={styles.fieldLabel}>
                      Full name
                      <div className={styles.inputWrapper}>
                        <div className={styles.inputIcon}>
                          <UserIcon />
                        </div>
                        <input
                          type="text"
                          placeholder="Full name"
                          className={`${styles.input} ${styles.inputWithIcon}`}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                        />
                      </div>
                    </label>

                    <label className={styles.fieldLabel}>
                      Work email
                      <div className={styles.inputWrapper}>
                        <div className={styles.inputIcon}>
                          <EnvelopeIcon />
                        </div>
                        <input
                          type="email"
                          placeholder="you@example.com"
                          className={`${styles.input} ${styles.inputWithIcon}`}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                    </label>

                    <label className={styles.fieldLabel}>
                      Password
                      <div className={styles.inputWrapper}>
                        <div className={styles.inputIcon}>
                          <LockIcon />
                        </div>
                        <input
                          type={showPassword ? "text" : "password"}
                          placeholder="Create a password"
                          className={`${styles.input} ${styles.inputWithIcon} ${styles.inputWithToggle}`}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                        <button
                          type="button"
                          className={styles.passwordToggle}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                      </div>
                      <div className={styles.strengthMeter}>
                        {[0, 1, 2, 3].map((i) => {
                          let bg = "#EDEEF1"; // default
                          let strColors = [
                            "#D43B3B",
                            "#D43B3B",
                            "#E17509",
                            "#0A9B57",
                            "#0A9B57",
                          ]; // 0 to 4 score
                          if (
                            i < strengthScore ||
                            (strengthScore === 0 &&
                              password.length > 0 &&
                              i < 1)
                          )
                            bg = strColors[strengthScore];
                          return (
                            <div
                              key={i}
                              className={styles.strengthBar}
                              style={{ backgroundColor: bg }}
                            ></div>
                          );
                        })}
                      </div>
                      <div className={styles.strengthText}>
                        Strength:{" "}
                        <strong>
                          {strengthScore < 2
                            ? password
                              ? "Weak"
                              : "Poor"
                            : strengthScore === 2
                              ? "Fair"
                              : "Good"}
                        </strong>{" "}
                        · Use 8+ characters with a number & symbol.
                      </div>
                    </label>

                    <label className={styles.checkboxRow}>
                      <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                      />
                      <span>
                        I agree to the{" "}
                        <Link
                          href="/legal"
                          style={{ color: "#1561B8", fontWeight: 600 }}
                        >
                          Terms
                        </Link>{" "}
                        and{" "}
                        <Link
                          href="/privacy"
                          style={{ color: "#1561B8", fontWeight: 600 }}
                        >
                          Privacy Policy
                        </Link>
                      </span>
                    </label>

                    <button
                      className={styles.primaryCTA}
                      type="submit"
                      disabled={busy || !email || !password || !name}
                    >
                      {busy ? "Creating account..." : "Create account"}
                      <ArrowRightIcon />
                    </button>
                  </form>
                )}
              </>
            ) : (
              <>
                {forgotStep < 4 && (
                  <div className={styles.stepIndicator}>
                    {[1, 2, 3].map((s) => (
                      <div
                        key={s}
                        style={{ display: "flex", alignItems: "center" }}
                      >
                        <div
                          className={`${styles.stepDot} ${s === forgotStep ? styles.stepDotActive : s < forgotStep ? styles.stepDotCompleted : ""}`}
                        >
                          {s}
                        </div>
                        {s < 3 && (
                          <div
                            className={`${styles.stepLine} ${s < forgotStep ? styles.stepLineCompleted : ""}`}
                          ></div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {status && (
                  <div
                    className={`${styles.statusAlert} ${statusKind === "error" ? styles.statusError : styles.statusSuccess}`}
                  >
                    {status}
                  </div>
                )}

                {forgotStep === 1 && (
                  <form onSubmit={handleSendOtp} className={styles.formStack}>
                    <div className={styles.stepIcon}>
                      <EnvelopeIcon />
                    </div>
                    <h2 className={styles.stepTitle}>Forgot your password?</h2>
                    <p className={styles.stepSub}>
                      No problem. Enter the email you signed up with and we'll
                      send a 6-digit code.
                    </p>

                    <label className={styles.fieldLabel}>
                      Email
                      <div className={styles.inputWrapper}>
                        <div className={styles.inputIcon}>
                          <EnvelopeIcon />
                        </div>
                        <input
                          type="email"
                          placeholder="you@example.com"
                          className={`${styles.input} ${styles.inputWithIcon}`}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                    </label>
                    <button
                      className={styles.primaryCTA}
                      type="submit"
                      disabled={busy || !email}
                    >
                      {busy ? "Sending..." : "Send verification code"}
                      <ArrowRightIcon />
                    </button>
                    <div className={styles.footerLink}>
                      Remembered your password?{" "}
                      <button onClick={() => setMode("login")}>Sign in</button>
                    </div>
                  </form>
                )}

                {forgotStep === 2 && (
                  <form onSubmit={handleVerifyOtp} className={styles.formStack}>
                    <div className={styles.stepIcon}>
                      <LockCheckIcon />
                    </div>
                    <h2 className={styles.stepTitle}>Check your inbox</h2>
                    <p className={styles.stepSub}>
                      We sent a 6-digit code to <span>{email}</span>. It expires
                      in 10 minutes.
                    </p>

                    <div className={styles.codeGrid}>
                      {otpCells.map((val, idx) => (
                        <input
                          key={idx}
                          ref={(el) => (otpRefs.current[idx] = el)}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          className={`${styles.codeCell} ${val ? styles.codeCellFilled : ""}`}
                          value={val}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          onPaste={handleOtpPaste}
                          required
                        />
                      ))}
                    </div>

                    <button
                      className={styles.primaryCTA}
                      type="submit"
                      disabled={busy || otpCells.join("").length < 6}
                    >
                      {busy ? "Verifying..." : "Verify code"}
                      <ArrowRightIcon />
                    </button>
                    <div className={styles.resendRow}>
                      {resendTimer > 0 ? (
                        <>
                          Didn't get the code? Resend in{" "}
                          <span className={styles.resendTimer}>
                            0:
                            {resendTimer < 10 ? `0${resendTimer}` : resendTimer}
                          </span>
                        </>
                      ) : (
                        <button
                          type="button"
                          className={styles.resendLink}
                          onClick={handleSendOtp}
                        >
                          Resend code
                        </button>
                      )}
                    </div>
                    <div className={styles.footerLink}>
                      Wrong email?{" "}
                      <button onClick={() => setForgotStep(1)}>
                        Change email
                      </button>
                    </div>
                  </form>
                )}

                {forgotStep === 3 && (
                  <form
                    onSubmit={handleResetPassword}
                    className={styles.formStack}
                  >
                    <div className={styles.stepIcon}>
                      <LockCheckIcon />
                    </div>
                    <h2 className={styles.stepTitle}>Set a new password</h2>
                    <p className={styles.stepSub}>
                      Choose something memorable — at least 8 characters with a
                      number and a symbol.
                    </p>

                    <label className={styles.fieldLabel}>
                      New password
                      <div className={styles.inputWrapper}>
                        <div className={styles.inputIcon}>
                          <LockIcon />
                        </div>
                        <input
                          type={showPassword ? "text" : "password"}
                          placeholder="New password"
                          className={`${styles.input} ${styles.inputWithIcon} ${styles.inputWithToggle}`}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          required
                        />
                        <button
                          type="button"
                          className={styles.passwordToggle}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                      </div>
                      <div className={styles.strengthMeter}>
                        {[0, 1, 2, 3].map((i) => {
                          let bg = "#EDEEF1"; // default
                          let strColors = [
                            "#D43B3B",
                            "#D43B3B",
                            "#E17509",
                            "#0A9B57",
                            "#0A9B57",
                          ]; // 0 to 4 score
                          if (
                            i < strengthScore ||
                            (strengthScore === 0 &&
                              newPassword.length > 0 &&
                              i < 1)
                          )
                            bg = strColors[strengthScore];
                          return (
                            <div
                              key={i}
                              className={styles.strengthBar}
                              style={{ backgroundColor: bg }}
                            ></div>
                          );
                        })}
                      </div>
                    </label>

                    <label className={styles.fieldLabel}>
                      Confirm new password
                      <div className={styles.inputWrapper}>
                        <div className={styles.inputIcon}>
                          <LockCheckIcon />
                        </div>
                        <input
                          type={showPassword ? "text" : "password"}
                          placeholder="Confirm password"
                          className={`${styles.input} ${styles.inputWithIcon} ${styles.inputWithToggle}`}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                        />
                        <button
                          type="button"
                          className={styles.passwordToggle}
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                      </div>
                      <div
                        className={`${styles.matchLine} ${confirmPassword === "" ? styles.matchDefault : newPassword !== confirmPassword ? styles.matchMismatch : styles.matchSuccess}`}
                      >
                        {confirmPassword === ""
                          ? "Passwords must match."
                          : newPassword !== confirmPassword
                            ? "Passwords don't match yet."
                            : "Passwords match."}
                      </div>
                    </label>

                    <button
                      className={styles.primaryCTA}
                      type="submit"
                      disabled={
                        busy ||
                        newPassword !== confirmPassword ||
                        strengthScore < 2
                      }
                    >
                      {busy ? "Resetting..." : "Reset password"}
                      <ArrowRightIcon />
                    </button>
                  </form>
                )}

                {forgotStep === 4 && (
                  <div className={styles.formStack}>
                    <div
                      className={`${styles.stepIcon} ${styles.stepIconSuccess}`}
                    >
                      <BigCheckmarkIcon />
                    </div>
                    <h2 className={styles.stepTitle}>Password updated</h2>
                    <p className={styles.stepSub}>
                      Your password has been reset. You can sign in with the new
                      password now.
                    </p>

                    <button
                      className={styles.primaryCTA}
                      onClick={() => {
                        setMode("login");
                        setForgotStep(1);
                        setNewPassword("");
                        setConfirmPassword("");
                        setPassword("");
                      }}
                    >
                      Continue to sign in
                      <ArrowRightIcon />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </SiteShell>
  );
}
