import { deviceClass, joinSource, visitContext } from "./visit";

test("classifies phones, tablets, and desktops", () => {
  expect(deviceClass("Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile")).toBe("phone");
  expect(deviceClass("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)")).toBe("tablet");
  expect(deviceClass("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("desktop");
});

test("marks join arrival from a shared code link", () => {
  expect(joinSource("?code=123456")).toBe("share_link");
  expect(joinSource("")).toBe("typed_code");
});

test("builds a visit context with timezone and device", () => {
  const context = visitContext("create", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "America/Mexico_City");
  expect(context).toEqual({
    source: "create",
    device: "desktop",
    timezone: "America/Mexico_City",
  });
});
