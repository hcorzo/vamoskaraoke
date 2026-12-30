import i18n from "../i18n";
import { supabase } from "./supabase";

function currentLocale(): "es" | "en" {
  return i18n.language === "en" ? "en" : "es";
}

export type OrganizerSession = {
  email: string;
  confirmed: boolean;
};

function mapAuthError(message: string): Error {
  const value = message.toLowerCase();
  if (value.includes("email not confirmed")) {
    return new Error("email not confirmed");
  }
  if (value.includes("invalid login")) {
    return new Error("invalid login");
  }
  if (value.includes("already registered") || value.includes("already been registered")) {
    return new Error("email taken");
  }
  if (value.includes("password")) {
    return new Error("weak password");
  }
  if (
    value.includes("rate limit") ||
    value.includes("only request this after") ||
    value.includes("email rate")
  ) {
    return new Error("rate limited");
  }
  return new Error(message || "generic");
}

function sessionFromUser(user: {
  email?: string | null;
  email_confirmed_at?: string | null;
  confirmed_at?: string | null;
} | null): OrganizerSession | null {
  const email = user?.email?.trim();
  if (!email) {
    return null;
  }
  return {
    email,
    confirmed: Boolean(user?.email_confirmed_at || user?.confirmed_at),
  };
}

export async function getOrganizerSession(): Promise<OrganizerSession | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw mapAuthError(error.message);
  }
  return sessionFromUser(data.session?.user ?? null);
}

export async function getOrganizerAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export function subscribeOrganizerSession(
  onChange: (session: OrganizerSession | null, event: string) => void,
): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    onChange(sessionFromUser(session?.user ?? null), event);
  });
  return () => {
    data.subscription.unsubscribe();
  };
}

export async function signUpOrganizer(
  email: string,
  password: string,
): Promise<"signed_in" | "confirm_email"> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/organize`,
      data: { locale: currentLocale() },
    },
  });
  if (error) {
    throw mapAuthError(error.message);
  }
  return data.session ? "signed_in" : "confirm_email";
}

export async function signInOrganizer(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    throw mapAuthError(error.message);
  }
}

export async function signOutOrganizer(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw mapAuthError(error.message);
  }
}

export async function resendOrganizerConfirmation(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${window.location.origin}/organize` },
  });
  if (error) {
    throw mapAuthError(error.message);
  }
}

export async function requestOrganizerPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/organize`,
  });
  if (error) {
    throw mapAuthError(error.message);
  }
}

export async function updateOrganizerPassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    throw mapAuthError(error.message);
  }
}
