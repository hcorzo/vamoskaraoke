import { beforeEach, vi } from "vitest";

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  resend: vi.fn(),
  resetPasswordForEmail: vi.fn(),
}));

vi.mock("./supabase", () => ({
  supabase: { auth },
}));

import {
  getOrganizerAccessToken,
  getOrganizerSession,
  requestOrganizerPasswordReset,
  signInOrganizer,
  signUpOrganizer,
} from "./organizerAuth";

beforeEach(() => {
  vi.clearAllMocks();
  auth.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  });
});

test("reads a confirmed organizer session", async () => {
  auth.getSession.mockResolvedValue({
    data: {
      session: {
        access_token: "token-1",
        user: { email: "ana@example.com", email_confirmed_at: "2026-12-29T00:00:00Z" },
      },
    },
    error: null,
  });

  await expect(getOrganizerSession()).resolves.toEqual({
    email: "ana@example.com",
    confirmed: true,
  });
  await expect(getOrganizerAccessToken()).resolves.toBe("token-1");
});

test("sign up without a session asks the organizer to confirm email", async () => {
  auth.signUp.mockResolvedValue({
    data: { session: null, user: { email: "ana@example.com" } },
    error: null,
  });

  await expect(signUpOrganizer("ana@example.com", "secret123")).resolves.toBe("confirm_email");
  expect(auth.signUp).toHaveBeenCalledWith({
    email: "ana@example.com",
    password: "secret123",
    options: {
      emailRedirectTo: "http://localhost:3000/organize",
      data: { locale: "es" },
    },
  });
});

test("password reset keeps the current site as the return address", async () => {
  auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });

  await requestOrganizerPasswordReset("ana@example.com");
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("ana@example.com", {
    redirectTo: "http://localhost:3000/organize",
  });
});

test("sign in maps an unconfirmed email", async () => {
  auth.signInWithPassword.mockResolvedValue({
    data: { session: null },
    error: { message: "Email not confirmed" },
  });

  await expect(signInOrganizer("ana@example.com", "secret123")).rejects.toThrow(
    "email not confirmed",
  );
});
