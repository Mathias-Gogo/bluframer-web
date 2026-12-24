// Sends each page visited, and the seconds spent on it, to the team workspace.
const ENDPOINT = "https://workspace.asha-ng.workers.dev/api/analytics/ingest";

if (location.hostname !== "localhost") { // keep your own testing out of the numbers
    const sid = sessionStorage.getItem("asha_sid") || crypto.randomUUID();
    sessionStorage.setItem("asha_sid", sid);
    let start = Date.now();
    let path = location.pathname;

    // report the time since the last report, then start counting again
    const flush = () => {
        if (start === null) return; // already reported
        const seconds = Math.round((Date.now() - start) / 1000);
        start = null;
        if (seconds < 1) return;
        navigator.sendBeacon(ENDPOINT, JSON.stringify({
            sessionId: sid, appName: location.hostname, path, durationSeconds: seconds,
        }));
    };

    // apps that change page without reloading need this to record the right path
    const moved = () => {
        if (location.pathname === path) return;
        flush();
        path = location.pathname;
        start = Date.now();
    };
    for (const name of ["pushState", "replaceState"]) {
        const original = history[name];
        history[name] = function (...args) {
            original.apply(this, args);
            moved();
        };
    }
    addEventListener("popstate", moved);

    addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") flush();
        else start = Date.now();
    });
    addEventListener("pagehide", flush);
}