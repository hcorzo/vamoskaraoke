export function defaultLocaleForHost(hostname: string): "es" | "en" {
  const host = hostname.trim().toLowerCase();
  if (host === "letsdokaraoke.com" || host === "www.letsdokaraoke.com") {
    return "en";
  }
  return "es";
}

export function donateUrlForLocale(locale: string): string {
  return locale === "en"
    ? "https://www.paypal.com/donate/?hosted_button_id=EDJUT4EGNUYJW"
    : "https://www.paypal.com/donate/?hosted_button_id=MQNYEN6LY3KPQ";
}
