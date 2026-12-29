import type { QueueItem } from "../domain/types";
import { supabase } from "./supabase";

type QueueRow = {
  id: string;
  party_id: string;
  guest_id: string;
  display_name: string;
  title: string;
  artist: string;
  position: number;
  status: "waiting" | "current" | "done";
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

function throwOnError(error: { message: string } | null): void {
  if (error) {
    throw new Error(error.message);
  }
}

function firstRow<T>(data: T | T[] | null): T {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    throw new Error("empty rpc result");
  }
  return row;
}

function mapQueueItem(row: {
  id: string;
  party_id: string;
  guest_id: string;
  display_name: string;
  title: string;
  artist: string;
  position: number;
  status: "waiting" | "current" | "done";
}): QueueItem {
  return {
    id: row.id,
    partyId: row.party_id,
    guestId: row.guest_id,
    displayName: row.display_name,
    title: row.title,
    artist: row.artist,
    position: row.position,
    status: row.status,
  };
}

export async function createParty(
  displayName: string,
): Promise<{ partyId: string; code: string; guestId: string; organizerSecret: string }> {
  const { data, error } = await supabase.rpc("create_party", {
    p_display_name: displayName,
  });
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
): Promise<{ partyId: string; code: string; guestId: string }> {
  const { data, error } = await supabase.rpc("join_party", {
    p_code: code,
    p_display_name: displayName,
  });
  throwOnError(error);
  const row = firstRow(data as JoinPartyRow | JoinPartyRow[] | null);
  return {
    partyId: row.party_id,
    code: row.code,
    guestId: row.guest_id,
  };
}

export async function fetchPartyByCode(
  code: string,
): Promise<{ id: string; code: string }> {
  const { data, error } = await supabase
    .from("parties")
    .select("id, code")
    .eq("code", code)
    .maybeSingle();
  throwOnError(error);
  if (!data) {
    throw new Error("party not found");
  }
  return { id: data.id, code: String(data.code).trim() };
}

export async function fetchQueue(partyId: string): Promise<QueueItem[]> {
  const { data, error } = await supabase
    .from("queue_items")
    .select(
      "id, party_id, guest_id, display_name, title, artist, position, status",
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
}): Promise<void> {
  const { error } = await supabase.rpc("add_queue_item", {
    p_party_id: input.partyId,
    p_guest_id: input.guestId,
    p_display_name: input.displayName,
    p_title: input.title,
    p_artist: input.artist,
  });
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
