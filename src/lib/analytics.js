import posthog from "posthog-js";

const APP_NAME = "asha-web";
const INGEST_ENDPOINT = "https://workspace.asha-ng.workers.dev/api/analytics/ingest";
const POSTHOG_KEY =
  import.meta.env.VITE_POSTHOG_KEY || "phc_wYWsqev2gLLip4oMX4SxBDaoKLcU62qnPhUQZ5LgPRFg";
const SESSION_KEY = "asha_analytics_sid";

const KNOWN_PATHS = new Set([
  "/",
  "/idia",
  "/wall",
  "/wall/shame",
  "/wall/fame",
  "/stats",
]);

let initialized = false;

function getSessionId() {
  try {
    let sid = sessionStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_KEY, sid);
    }
    return sid;
  } catch {
    return `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function normalizePath(rawPathname) {
  const clean = (rawPathname || "/").split("?")[0].replace(/\/+$/, "") || "/";
  if (KNOWN_PATHS.has(clean)) return clean;
  if (clean.startsWith("/wall/")) return "/wall/:kind";
  return clean;
}

function sendEvent(path, durationSeconds, preferBeacon = false) {
  const payload = JSON.stringify({
    sessionId: getSessionId(),
    appName: APP_NAME,
    path,
    durationSeconds: Math.max(0, Math.round(durationSeconds)),
  });

  if (preferBeacon && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    try {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon(INGEST_ENDPOINT, blob)) return;
    } catch {
      // fall through to fetch
    }
  }

  try {
    fetch(INGEST_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore analytics errors
  }
}

export function initAnalytics() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  // 1. Initialize PostHog via first-party /ingest reverse proxy
  try {
    posthog.init(POSTHOG_KEY, {
      api_host: "/ingest",
      ui_host: "https://us.posthog.com",
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: true,
      person_profiles: "identified_only",
    });
  } catch {
    // ignore PostHog init errors
  }

  // 2. First-party page & duration tracker -> Asha Workspace Supabase
  let currentPath = normalizePath(window.location.pathname);
  let enteredAt = Date.now();

  const flush = (nextPathname, preferBeacon = false) => {
    const now = Date.now();
    const durationSeconds = (now - enteredAt) / 1000;
    if (durationSeconds >= 1) {
      sendEvent(currentPath, durationSeconds, preferBeacon);
    }
    if (typeof nextPathname === "string") {
      currentPath = normalizePath(nextPathname);
    }
    enteredAt = now;
  };

  const wrapHistory = (method) => {
    const original = window.history[method];
    if (typeof original !== "function") return;
    window.history[method] = function (...args) {
      const result = original.apply(this, args);
      const next = window.location.pathname;
      if (normalizePath(next) !== currentPath) {
        flush(next, false);
      }
      return result;
    };
  };

  wrapHistory("pushState");
  wrapHistory("replaceState");

  window.addEventListener("popstate", () => {
    const next = window.location.pathname;
    if (normalizePath(next) !== currentPath) {
      flush(next, false);
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      flush(undefined, true);
    } else if (document.visibilityState === "visible") {
      enteredAt = Date.now();
    }
  });

  window.addEventListener("pagehide", () => {
    flush(undefined, true);
  });
}
