import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ApiError,
  api,
  message,
  useQuery,
  type Catalog,
  type Role,
  type User,
} from "./api";
import { Auth, Brand } from "./Auth";
import { Booking, Schedule } from "./Bookings";
import { FollowUps, Manager, StaffAccounts } from "./Staff";
import "./styles.css";

const roles: Record<Role, string> = {
  patient: "Patient",
  receptionist: "Reception",
  clinician: "Clinician",
  manager: "Clinic manager",
  admin: "Administration",
};
const menus: Record<Role, string[]> = {
  patient: ["Book an appointment", "My appointments"],
  receptionist: ["Daily schedule", "Follow-ups"],
  clinician: ["My schedule", "Follow-ups"],
  manager: ["Clinic overview"],
  admin: ["Staff accounts"],
};

function Workspace({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [view, setView] = useState(menus[user.role][0]);
  const [error, setError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [revision, setRevision] = useState(0);
  const catalog = useQuery<Catalog>("/catalog", revision);
  async function logout() {
    setLoggingOut(true);
    setError("");
    try {
      await api("/auth/logout", { method: "POST" });
      onLogout();
    } catch (err) {
      setError(message(err));
    } finally {
      setLoggingOut(false);
    }
  }
  return (
    <div className="app-shell">
      <a className="skip" href="#workspace">
        Skip to workspace
      </a>
      <aside className="sidebar">
        <Brand />
        <div className="nav-block">
          <span className="eyebrow">{roles[user.role]} workspace</span>
          <nav aria-label="Workspace">
            {menus[user.role].map((item) => (
              <button
                key={item}
                aria-current={view === item ? "page" : undefined}
                onClick={() => setView(item)}
              >
                {item}
              </button>
            ))}
          </nav>
        </div>
        <footer>
          <span>{user.email}</span>
          <button className="logout" disabled={loggingOut} onClick={logout}>
            Sign out
          </button>
        </footer>
      </aside>
      <main id="workspace" className="workspace">
        <header>
          <span className="eyebrow">{roles[user.role]} portal</span>
          <h1>{view}</h1>
        </header>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {catalog.error ? (
          <div className="panel" role="alert">
            <p>{catalog.error}</p>
            <button
              className="secondary"
              onClick={() => setRevision((v) => v + 1)}
            >
              Try again
            </button>
          </div>
        ) : !catalog.data ? (
          <p role="status">Loading workspace…</p>
        ) : view === "Book an appointment" ? (
          <Booking
            catalog={catalog.data}
            onMyVisits={() => setView("My appointments")}
          />
        ) : view === "Follow-ups" ? (
          <FollowUps />
        ) : view === "Clinic overview" ? (
          <Manager />
        ) : view === "Staff accounts" ? (
          <StaffAccounts catalog={catalog.data} />
        ) : (
          <Schedule user={user} catalog={catalog.data} />
        )}
      </main>
    </div>
  );
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    api<{ user: User }>("/auth/me")
      .then((result) => {
        if (active) setUser(result.user);
      })
      .catch((err) => {
        if (active && !(err instanceof ApiError && err.status === 401))
          setError(message(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);
  useEffect(() => {
    const expire = () => {
      setUser(null);
      setNotice("Your session expired. Sign in to continue.");
    };
    window.addEventListener("session-expired", expire);
    return () => window.removeEventListener("session-expired", expire);
  }, []);
  if (loading || error)
    return (
      <main className="startup">
        <Brand />
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button
              className="primary"
              onClick={() => {
                setError("");
                setLoading(true);
                setRevision((v) => v + 1);
              }}
            >
              Retry connection
            </button>
          </>
        ) : (
          <p role="status">Connecting to the clinic…</p>
        )}
      </main>
    );
  return user ? (
    <Workspace
      key={user.id}
      user={user}
      onLogout={() => {
        setUser(null);
        setNotice("You have signed out.");
      }}
    />
  ) : (
    <Auth onLogin={setUser} notice={notice} />
  );
}

createRoot(document.getElementById("root")!).render(<App />);
