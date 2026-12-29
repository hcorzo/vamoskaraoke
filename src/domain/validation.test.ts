import { requireTrimmed } from "./validation";

test("rejects blank song titles and names", () => {
  expect(requireTrimmed("   ")).toBeNull();
  expect(requireTrimmed(" Ana ")).toBe("Ana");
});
