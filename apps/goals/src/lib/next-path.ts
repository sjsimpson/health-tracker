import { useSyncExternalStore } from "react";

const fallback = "/dashboard";

export function safeNextPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/")) return fallback;
  const base = "http://same.invalid";
  const url = new URL(value, base);
  if (url.origin !== base || /[\s\\]/.test(value)) return fallback;
  return value;
}

const noSubscription = () => () => {};

export function useNextPath() {
  const search = useSyncExternalStore(
    noSubscription,
    () => window.location.search,
    () => ""
  );
  return safeNextPath(new URLSearchParams(search).get("next"));
}

export function withNext(href: string, next: string) {
  return next === fallback ? href : `${href}?next=${encodeURIComponent(next)}`;
}
