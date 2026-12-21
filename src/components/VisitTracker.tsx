"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const KEY = "elayono_visitor";
let entry = true;
let visitor = "";

/** A random number kept in this browser, so repeat visits count as one person. */
function visitorId() {
  if (visitor) return visitor;
  try {
    visitor = localStorage.getItem(KEY) ?? "";
    if (!visitor) {
      visitor = crypto.randomUUID();
      localStorage.setItem(KEY, visitor);
    }
  } catch {
    visitor ||= crypto.randomUUID();
  }
  return visitor;
}

function referrerHost() {
  try {
    const { host } = new URL(document.referrer);
    return host === window.location.host ? "" : host;
  } catch {
    return "";
  }
}

export default function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    // Articles change their own address just after opening, so wait for it to settle.
    const timer = setTimeout(() => {
      const body = JSON.stringify({
        visitor: visitorId(),
        path: pathname,
        entry,
        referrer: entry ? referrerHost() : "",
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      entry = false;
      fetch("/api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}
