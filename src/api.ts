import { useEffect, useState } from "react";

export type Role =
  "patient" | "receptionist" | "clinician" | "manager" | "admin";
export interface User {
  id: number;
  email: string;
  role: Role;
  clinicId: number | null;
}
export interface Clinic {
  id: number;
  name: string;
  timezone: string;
}
export interface VisitType {
  id: number;
  name: string;
  durationMinutes: number;
  requiresApproval: boolean;
}
export interface Catalog {
  clinics: Clinic[];
  appointmentTypes: VisitType[];
}
export interface Slot {
  id: number;
  startsAt: string;
  endsAt: string;
  clinicianId: number;
  clinicianName: string;
}
export interface Appointment {
  id: number;
  status: string;
  startsAt: string;
  endsAt: string;
  clinicId: number;
  clinicName: string;
  clinicianName: string;
  appointmentTypeName: string;
  patientName?: string;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    credentials: "same-origin",
    headers: options.body
      ? { "Content-Type": "application/json", ...options.headers }
      : options.headers,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    if (
      response.status === 401 &&
      !["/auth/login", "/auth/me", "/auth/register"].includes(path)
    ) {
      window.dispatchEvent(new Event("session-expired"));
    }
    throw new ApiError(
      response.status,
      payload.error || `Request failed (${response.status}).`,
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export function message(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Unable to reach the clinic service. Check your connection and try again.";
}

export function useQuery<T>(path: string | null, revision = 0) {
  const key = `${path}-${revision}`;
  const [result, setResult] = useState<{
    key: string;
    data?: T;
    error?: string;
  }>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult({ key, error: message(error) });
      });
    return () => controller.abort();
  }, [key, path]);
  return result?.key === key ? result : { data: undefined, error: undefined };
}

export function clock(stamp: string, zone?: string) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zone,
  }).format(new Date(stamp));
}

export function clinicDay(zone?: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: zone,
  }).formatToParts(new Date());
  return ["year", "month", "day"]
    .map((key) => parts.find((p) => p.type === key)?.value)
    .join("-");
}

export function dayLabel(stamp: string, zone?: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: zone,
  }).format(new Date(stamp));
}

export function params(values: Record<string, string | number>) {
  return new URLSearchParams(
    Object.entries(values).map(([key, val]) => [key, String(val)]),
  ).toString();
}
