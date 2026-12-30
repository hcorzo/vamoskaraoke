import { defaultLocaleForHost, donateUrlForLocale } from "./site";

test("letsdokaraoke hosts default to English", () => {
  expect(defaultLocaleForHost("letsdokaraoke.com")).toBe("en");
  expect(defaultLocaleForHost("www.letsdokaraoke.com")).toBe("en");
});

test("vamoskaraoke and local hosts default to Spanish", () => {
  expect(defaultLocaleForHost("vamoskaraoke.com")).toBe("es");
  expect(defaultLocaleForHost("localhost")).toBe("es");
});

test("donate buttons follow the site language", () => {
  expect(donateUrlForLocale("es")).toBe(
    "https://www.paypal.com/donate/?hosted_button_id=MQNYEN6LY3KPQ",
  );
  expect(donateUrlForLocale("en")).toBe(
    "https://www.paypal.com/donate/?hosted_button_id=EDJUT4EGNUYJW",
  );
});
