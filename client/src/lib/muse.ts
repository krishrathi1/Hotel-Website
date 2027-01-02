const MUSE_STORAGE_KEY = "stayease_muse_session";

declare global {
  interface Window {
    __MUSE__?: unknown;
    muse?: unknown;
    isMuse?: boolean;
    __STAYEASE_MUSE__?: {
      detected: boolean;
      reason: string;
      guide: string;
    };
  }
}

export function detectMuseSession(): { isMuse: boolean; reason: string } {
  if (typeof window === "undefined") {
    return { isMuse: false, reason: "ssr" };
  }

  let reason = "";
  const params = new URLSearchParams(window.location.search);
  const museParam = params.get("muse")?.toLowerCase();
  const agentParam = params.get("agent")?.toLowerCase();
  const sourceParam = params.get("source")?.toLowerCase();

  if (museParam === "1" || museParam === "true" || agentParam === "muse" || sourceParam === "muse") {
    reason = "query_param";
  } else if (window.__MUSE__ || window.muse || window.isMuse) {
    reason = "window_global";
  } else if (navigator.webdriver) {
    reason = "webdriver";
  } else if (/muse|playwright|puppeteer|headlesschrome|automator/i.test(navigator.userAgent || "")) {
    reason = "user_agent";
  } else if (sessionStorage.getItem(MUSE_STORAGE_KEY) === "1") {
    reason = "session_storage";
  }

  const isMuse = Boolean(reason);
  if (isMuse) {
    sessionStorage.setItem(MUSE_STORAGE_KEY, "1");
    document.documentElement.setAttribute("data-muse-session", "true");
    window.__STAYEASE_MUSE__ = {
      detected: true,
      reason,
      guide:
        "Muse session detected. Use the StayEase AI in-app agent for all steps: search hotels, pick calendar dates, check room availability, create booking hold, and complete payment.",
    };
  }

  return { isMuse, reason };
}
