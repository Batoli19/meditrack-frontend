import { FormEvent, useState } from "react";
import { api, message, type User } from "./api";

export function Brand() {
  return (
    <span className="brand">
      <span aria-hidden="true" className="brand-mark">
        ✚
      </span>
      MediClinicTrack
    </span>
  );
}

export function Auth({
  onLogin,
  notice,
}: {
  onLogin: (user: User) => void;
  notice: string;
}) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState(notice);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    setInfo("");
    try {
      const result = await api<{ user: User }>(
        register ? "/auth/register" : "/auth/login",
        { method: "POST", body: JSON.stringify(data) },
      );
      if (register) {
        setRegister(false);
        setInfo("Your account is ready. Sign in to book an appointment.");
      } else onLogin(result.user);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-cover">
        <Brand />
        <div className="cover-copy">
          <span className="eyebrow">Community clinics</span>
          <h1>
            Appointments
            <br />
            &amp; care.
          </h1>
          <p>Access your appointments and clinic schedule in one place.</p>
        </div>
        <div aria-hidden="true" className="cover-art">
          <i />
          <i />
          <i />
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-card">
          <span className="eyebrow">Clinic portal</span>
          <h2>{register ? "Create a patient account" : "Welcome back"}</h2>
          <p>
            {register
              ? "Enter your details to register with the clinic."
              : "Sign in to your patient or staff workspace."}
          </p>
          {info && (
            <p className="notice" role="status">
              {info}
            </p>
          )}
          <form key={register ? "register" : "login"} onSubmit={submit}>
            {register && (
              <>
                <label>
                  Full name
                  <input name="displayName" autoComplete="name" required />
                </label>
                <div className="two-fields">
                  <label>
                    Phone number
                    <input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      required
                    />
                  </label>
                  <label>
                    National ID
                    <input name="nationalId" required />
                  </label>
                </div>
              </>
            )}
            <label>
              Email address
              <input
                type="email"
                name="email"
                autoComplete="username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                minLength={register ? 12 : undefined}
                autoComplete={register ? "new-password" : "current-password"}
                required
              />
            </label>
            {register && <small>Use at least 12 characters.</small>}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="primary wide" disabled={busy}>
              {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
            </button>
          </form>
          <div className="auth-switch">
            {register ? "Already registered? " : "New patient? "}
            <button
              className="text-button"
              disabled={busy}
              onClick={() => {
                setRegister(!register);
                setError("");
                setInfo("");
              }}
            >
              {register ? "Sign in" : "Create an account"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
