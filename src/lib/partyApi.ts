import type { PartyDetails, QueueItem } from "../domain/types";
import { visitContext, type VisitSource } from "../domain/visit";
import i18n from "../i18n";
import { readClientKey } from "../storage/clientKey";
import { getOrganizerAccessToken } from "./organizerAuth";
import { supabase } from "./supabase";

function currentLocale(): "es" | "en" {
  return i18n.language === "en" ? "en" : "es";
}

async function postUsageApi(
  path: string,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): Promise<unknown | null> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json", ...extraHeaders },
      body: JSON.stringify(body),
    });
    const contentType = response.headers.get("content-type") ?? "";
    if (
      response.status === 404 ||
      response.status === 405 ||
      !contentType.includes("application/json")
    ) {
      return null;
    }
    const payload = (await response.json()) as { message?: string; error?: string };
    if (response.status >= 500 && payload.error === "missing supabase env") {
      return null;
    }
    if (!response.ok) {
      throw new Error(payload.message || payload.error || "generic");
    }
    return payload;
  } catch (err) {
    if (err instanceof Error && err.message !== "Failed to fetch") {
      throw err;
    }
    return null;
  }
}

type QueueRow = {
  id: string;
  party_id: string;
  guest_id: string;
  display_name: string;
  title: string;
  artist: string;
  position: number;
  status: "waiting" | "current" | "done";
  added_at?: string | null;
  current_at?: string | null;
};

type CreatePartyRow = {
  party_id: string;
  code: string;
  guest_id: string;
  organizer_secret: string;
};

type JoinPartyRow = {
  party_id: string;
  code: string;
  guest_id: string;
};

type PartyRow = {
  id: string;
  code: string;
  organizer_name?: string | null;
  closed_at?: string | null;
  created_at?: string | null;
  is_closed?: boolean | null;
};

function throwOnError(error: { message: string } | null): void {
  if (error) {
    throw new Error(error.message);
  }
}

function missingRpc(error: { message: string } | null): boolean {
  const message = error?.message.toLowerCase() ?? "";
  return (
    message.includes("could not find the function") ||
    message.includes("schema cache") ||
    message.includes("does not exist")
  );
}

function firstRow<T>(data: T | T[] | null): T {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new Error("empty rpc result");
  }
  return row;
}

function partyClosed(row: PartyRow): boolean {
  if (typeof row.is_closed === "boolean") {
    return row.is_closed;
  }
  if (row.closed_at) {
    return true;
  }
  if (!row.created_at) {
    return false;
  }
  return Date.now() - new Date(row.created_at).getTime() > 36 * 60 * 60 * 1000;
}

function mapParty(row: PartyRow): PartyDetails {
  return {
    id: row.id,
    code: String(row.code).trim(),
    organizerName: row.organizer_name?.trim() ?? "",
    closedAt: row.closed_at ?? null,
    createdAt: row.created_at ?? null,
    isClosed: partyClosed(row),
  };
}

function mapQueueItem(row: QueueRow): QueueItem {
  return {
    id: row.id,
    partyId: row.party_id,
    guestId: row.guest_id,
    displayName: row.display_name,
    title: row.title,
    artist: row.artist,
    position: row.position,
    status: row.status,
    addedAt: row.added_at ?? undefined,
    currentAt: row.current_at ?? null,
  };
}

export async function createParty(
  displayName: string,
  website = "",
): Promise<{ partyId: string; code: string; guestId: string; organizerSecret: string }> {
  const visit = visitContext("create");
  const accessToken = await getOrganizerAccessToken();
  if (!accessToken) {
    throw new Error("organizer login required");
  }
  const usageBody = {
    displayName,
    clientKey: readClientKey(),
    website,
    locale: currentLocale(),
    device: visit.device,
    timezone: visit.timezone,
    source: visit.source,
  };
  const apiResult = await postUsageApi("/api/create-party", usageBody, {
    authorization: `Bearer ${accessToken}`,
  });
  if (apiResult) {
    const row = firstRow(apiResult as CreatePartyRow | CreatePartyRow[] | null);
    return {
      partyId: row.party_id,
      code: row.code,
      guestId: row.guest_id,
      organizerSecret: row.organizer_secret,
    };
  }

  let { data, error } = await supabase.rpc("create_party", {
    p_display_name: displayName,
    p_client_key: readClientKey(),
    p_website: website,
    p_locale: currentLocale(),
    p_device: visit.device,
    p_timezone: visit.timezone,
    p_source: visit.source,
  });
  if (missingRpc(error)) {
    ({ data, error } = await supabase.rpc("create_party", {
      p_display_name: displayName,
      p_client_key: readClientKey(),
      p_website: website,
      p_locale: currentLocale(),
    }));
  }
  if (missingRpc(error)) {
    ({ data, error } = await supabase.rpc("create_party", {
      p_display_name: displayName,
      p_client_key: readClientKey(),
      p_website: website,
    }));
  }
  if (missingRpc(error)) {
    ({ data, error } = await supabase.rpc("create_party", {
      p_display_name: displayName,
    }));
  }
  throwOnError(error);
  const row = firstRow(data as CreatePartyRow | CreatePartyRow[] | null);
  return {
    partyId: row.party_id,
    code: row.code,
    guestId: row.guest_id,
    organizerSecret: row.organizer_secret,
  };
}

export async function joinParty(
  code: string,
  displayName: string,
  website = "",
  source: VisitSource = "typed_code",
): Promise<{ partyId: string; code: string; guestId: string }> {
  const visit = visitContext(source === "create" ? "typed_code" : source);
  const usageBody = {
    code,
    displayName,
    clientKey: readClientKey(),
    website,
    locale: currentLocale(),
    device: visit.device,
    timezone: visit.timezone,
    source: visit.source,
  };
  const apiResult = await postUsageApi("/api/join-party", usageBody);
  if (apiResult) {
    const row = firstRow(apiResult as JoinPartyRow | JoinPartyRow[] | null);
    return {
      partyId: row.party_id,
      code: row.code,
      guestId: row.guest_id,
    };
  }

  let { data, error } = await supabase.rpc("join_party", {
    p_code: code,
    p_display_name: displayName,
    p_client_key: readClientKey(),
    p_website: website,
    p_locale: currentLocale(),
    p_device: visit.device,
    p_timezone: visit.timezone,
    p_source: visit.source,
  });
  if (missingRpc(error)) {
    ({ data, error } = await supabase.rpc("join_party", {
      p_code: code,
      p_display_name: displayName,
      p_client_key: readClientKey(),
      p_website: website,
      p_locale: currentLocale(),
    }));
  }
  if (missingRpc(error)) {
    ({ data, error } = await supabase.rpc("join_party", {
      p_code: code,
      p_display_name: displayName,
      p_client_key: readClientKey(),
      p_website: website,
    }));
  }
  if (missingRpc(error)) {
    ({ data, error } = await supabase.rpc("join_party", {
      p_code: code,
      p_display_name: displayName,
    }));
  }
  throwOnError(error);
  const row = firstRow(data as JoinPartyRow | JoinPartyRow[] | null);
  return {
    partyId: row.party_id,
    code: row.code,
    guestId: row.guest_id,
  };
}

export async function fetchPartyByCode(code: string): Promise<PartyDetails> {
  const rpc = await supabase.rpc("get_party_by_code", {
    p_code: code,
  });
  if (!missingRpc(rpc.error)) {
    throwOnError(rpc.error);
    return mapParty(firstRow(rpc.data as PartyRow | PartyRow[] | null));
  }

  const { data, error } = await supabase
    .from("parties")
    .select("id, code, organizer_name, closed_at, created_at")
    .eq("code", code)
    .maybeSingle();
  throwOnError(error);
  if (!data) {
    throw new Error("party not found");
  }
  return mapParty(data as PartyRow);
}

export async function fetchQueue(partyId: string): Promise<QueueItem[]> {
  const { data, error } = await supabase
    .from("queue_items")
    .select(
      "id, party_id, guest_id, display_name, title, artist, position, status, added_at, current_at",
    )
    .eq("party_id", partyId)
    .order("position", { ascending: true });
  throwOnError(error);
  return ((data ?? []) as QueueRow[]).map(mapQueueItem);
}

export async function addQueueItem(input: {
  partyId: string;
  guestId: string;
  displayName: string;
  title: string;
  artist: string;
  website?: string;
}): Promise<void> {
  let { error } = await supabase.rpc("add_queue_item", {
    p_party_id: input.partyId,
    p_guest_id: input.guestId,
    p_display_name: input.displayName,
    p_title: input.title,
    p_artist: input.artist,
    p_client_key: readClientKey(),
    p_website: input.website ?? "",
  });
  if (missingRpc(error)) {
    ({ error } = await supabase.rpc("add_queue_item", {
      p_party_id: input.partyId,
      p_guest_id: input.guestId,
      p_display_name: input.displayName,
      p_title: input.title,
      p_artist: input.artist,
    }));
  }
  throwOnError(error);
}

export async function moveQueueItem(input: {
  partyId: string;
  itemId: string;
  direction: "up" | "down";
  organizerSecret: string;
}): Promise<void> {
  const { error } = await supabase.rpc("move_queue_item", {
    p_party_id: input.partyId,
    p_item_id: input.itemId,
    p_direction: input.direction,
    p_secret: input.organizerSecret,
  });
  throwOnError(error);
}

export async function markCurrent(input: {
  partyId: string;
  itemId: string;
  organizerSecret: string;
}): Promise<void> {
  const { error } = await supabase.rpc("mark_current", {
    p_party_id: input.partyId,
    p_item_id: input.itemId,
    p_secret: input.organizerSecret,
  });
  throwOnError(error);
}

export async function markDone(input: {
  partyId: string;
  organizerSecret: string;
}): Promise<void> {
  const { error } = await supabase.rpc("mark_done", {
    p_party_id: input.partyId,
    p_secret: input.organizerSecret,
  });
  throwOnError(error);
}

export async function closeParty(input: {
  partyId: string;
  organizerSecret: string;
}): Promise<void> {
  const { error } = await supabase.rpc("close_party", {
    p_party_id: input.partyId,
    p_secret: input.organizerSecret,
  });
  throwOnError(error);
}

export function subscribeQueue(
  partyId: string,
  onChange: () => void,
): () => void {
  const channel = supabase
    .channel(`party-queue-${partyId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "queue_items", filter: `party_id=eq.${partyId}` },
      () => onChange(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export function subscribeParty(
  partyId: string,
  onChange: () => void,
): () => void {
  const channel = supabase
    .channel(`party-row-${partyId}`)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "parties", filter: `id=eq.${partyId}` },
      () => onChange(),
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
