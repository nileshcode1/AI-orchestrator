import { useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import styles from "./Navbar.module.css";

const NAV_LINKS = [
  { href: "/", label: "Home", exact: true },
  { href: "/find", label: "Find grants" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/resources", label: "Resources" },
];

function isActiveLink(pathname, href, exact) {
  if (exact) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navbar({ currentUser }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const accountHref = currentUser ? "/account" : "/login-signup";
  const accountLabel = currentUser ? "Account" : "Sign in";

  // Check if we are on an auth screen
  const isAuthScreen = [
    "/login-signup",
    "/forgot-password",
    "/reset-password",
  ].includes(router.pathname);

  function handleCloseMenu() {
    setMenuOpen(false);
  }

  return (
    <header className={styles.navbar}>
      <div className={styles.container}>
        <Link href="/" className={styles.brand} onClick={handleCloseMenu}>
          <span className={styles.brandMark}>GA</span>
          <span className={styles.brandText}>Grant Anchor</span>
        </Link>

        {isAuthScreen ? (
          <div className={styles.ctaGroup}>
            {router.pathname === "/login-signup" ? (
              <Link
                href="/"
                className={`${styles.cta} ${styles.signIn}`}
                onClick={handleCloseMenu}
              >
                Back to site
              </Link>
            ) : (
              <Link
                href="/login-signup?mode=login"
                className={`${styles.cta} ${styles.signIn}`}
                onClick={handleCloseMenu}
              >
                Back to sign in
              </Link>
            )}
          </div>
        ) : (
          <>
            <nav
              id="primary-navigation"
              className={`${styles.navLinks} ${menuOpen ? styles.navLinksOpen : ""}`}
            >
              <div className={styles.links}>
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`${styles.link} ${
                      isActiveLink(router.pathname, link.href, link.exact)
                        ? styles.linkActive
                        : ""
                    }`}
                    onClick={handleCloseMenu}
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              <div className={styles.ctaGroup}>
                <Link
                  href={accountHref}
                  className={`${styles.cta} ${styles.signIn}`}
                  onClick={handleCloseMenu}
                >
                  {accountLabel}
                </Link>
                <Link
                  href="/check-eligibility"
                  className={`${styles.cta} ${styles.getStarted}`}
                  onClick={handleCloseMenu}
                >
                  Get started
                </Link>
              </div>
            </nav>

            <button
              className={`${styles.menuButton} ${menuOpen ? styles.menuButtonOpen : ""}`}
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              onClick={() => setMenuOpen((value) => !value)}
            >
              <span />
              <span />
              <span />
            </button>
          </>
        )}
      </div>
    </header>
  );
}
