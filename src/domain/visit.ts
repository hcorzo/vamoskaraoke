export type DeviceClass = "phone" | "tablet" | "desktop";
export type VisitSource = "create" | "share_link" | "typed_code";

export type VisitContext = {
  source: VisitSource;
  device: DeviceClass;
  timezone: string;
};

export function deviceClass(userAgent: string): DeviceClass {
  const value = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(value) || (/android/.test(value) && !/mobile/.test(value))) {
    return "tablet";
  }
  if (/mobi|iphone|ipod|android/.test(value)) {
    return "phone";
  }
  return "desktop";
}

export function joinSource(search: string): VisitSource {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return params.get("code") ? "share_link" : "typed_code";
}

export function visitContext(
  source: VisitSource,
  userAgent = typeof navigator === "undefined" ? "" : navigator.userAgent,
  timezone = typeof Intl === "undefined"
    ? ""
    : Intl.DateTimeFormat().resolvedOptions().timeZone,
): VisitContext {
  return {
    source,
    device: deviceClass(userAgent),
    timezone: timezone.trim().slice(0, 80),
  };
}
