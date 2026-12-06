import { useCallback, useEffect, useState } from "react";
import { apiFetch, hasRemoteBackend, setCsrfToken } from "./api/client";
import { FALLBACK_PORTFOLIO } from "./data/fallbackPortfolio";
import { AboutSection } from "./components/AboutSection";
import { AdminDashboard } from "./components/AdminDashboard";
import { AdminLogin } from "./components/AdminLogin";
import { CertificatesSection } from "./components/CertificatesSection";
import { ContactSection } from "./components/ContactSection";
import { Footer } from "./components/Footer";
import { HeroSection } from "./components/HeroSection";
import { Navbar } from "./components/Navbar";
import { ProjectsSection } from "./components/ProjectsSection";
import { ShieldLoader } from "./components/ShieldLoader";
import { SkillsSection } from "./components/SkillsSection";
import { SocialProfilesSection } from "./components/SocialProfilesSection";
import { TimelineSection } from "./components/TimelineSection";

function resolveRouteFromLocation() {
  if (window.location.hash.startsWith("#/admin") || window.location.pathname === "/admin") {
    return "admin";
  }
  return "home";
}

export default function App() {
  const [route, setRoute] = useState(resolveRouteFromLocation);
  const [showLoader, setShowLoader] = useState(() => resolveRouteFromLocation() !== "admin");
  const [portfolio, setPortfolio] = useState(FALLBACK_PORTFOLIO);
  const [adminUser, setAdminUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(() => resolveRouteFromLocation() === "admin");

  const loadPortfolio = useCallback(async () => {
    if (!hasRemoteBackend) return;
    try {
      const data = await apiFetch("/api/portfolio");
      setPortfolio(data);
    } catch {
      // Static fallback ensures public viewing stays readable even without an active backend
    }
  }, []);

  const verifyAdminSession = useCallback(async () => {
    if (!hasRemoteBackend) {
      setAdminUser(null);
      setCheckingSession(false);
      return;
    }
    setCheckingSession(true);
    try {
      const me = await apiFetch("/api/auth/me");
      if (me?.authenticated) {
        setAdminUser({ username: me.username });
        setCsrfToken(me.csrf_token);
      } else {
        setAdminUser(null);
      }
    } catch {
      setAdminUser(null);
    } finally {
      setCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolio();
    const hasCsrfHint = document.cookie.includes("portfolio_csrf_token=");
    if (hasRemoteBackend && (resolveRouteFromLocation() === "admin" || hasCsrfHint)) {
      verifyAdminSession();
    } else {
      setCheckingSession(false);
    }
  }, [loadPortfolio, verifyAdminSession]);

  useEffect(() => {
    const onHashOrPop = () => setRoute(resolveRouteFromLocation());
    window.addEventListener("hashchange", onHashOrPop);
    window.addEventListener("popstate", onHashOrPop);
    return () => {
      window.removeEventListener("hashchange", onHashOrPop);
      window.removeEventListener("popstate", onHashOrPop);
    };
  }, []);

  const navigateToAdmin = () => {
    window.location.hash = "#/admin";
    setRoute("admin");
    verifyAdminSession();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navigateHome = (anchor = "#top") => {
    if (window.location.hash.startsWith("#/admin") || window.location.pathname === "/admin") {
      window.history.replaceState(null, "", "./");
    }
    setRoute("home");
    requestAnimationFrame(() => {
      if (anchor === "#top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.querySelector(anchor)?.scrollIntoView({ behavior: "smooth" });
      }
    });
  };

  return (
    <>
      {showLoader && <ShieldLoader onFinish={() => setShowLoader(false)} />}

      <Navbar
        route={route}
        onNavigateAdmin={navigateToAdmin}
        onNavigateHome={navigateHome}
      />

      <main>
        {route === "admin" ? (
          checkingSession ? (
            <section className="admin-shell">
              <div className="container" style={{ textAlign: "center", paddingTop: "4rem", color: "var(--text-silver)" }}>
                Verifying server session...
              </div>
            </section>
          ) : adminUser ? (
            <AdminDashboard
              portfolio={portfolio}
              adminUser={adminUser}
              onRefreshPortfolio={loadPortfolio}
              onLogout={() => setAdminUser(null)}
              onBackHome={() => navigateHome("#top")}
            />
          ) : (
            <AdminLogin
              onAuthenticated={(user) => setAdminUser(user)}
              onBackHome={() => navigateHome("#top")}
            />
          )
        ) : (
          <>
            <HeroSection profile={portfolio.profile} />
            <AboutSection profile={portfolio.profile} />
            <ProjectsSection projects={portfolio.projects} />
            <CertificatesSection
              certificates={portfolio.certificates}
              achievements={portfolio.achievements}
            />
            <SkillsSection skills={portfolio.skills} />
            <TimelineSection
              activities={portfolio.activities}
              linkedinUrl={portfolio.profile.linkedin_url}
            />
            <SocialProfilesSection
              profile={portfolio.profile}
              repositories={portfolio.github_repositories}
            />
            <ContactSection profile={portfolio.profile} />
          </>
        )}
      </main>

      <Footer onNavigateAdmin={navigateToAdmin} />
    </>
  );
}
