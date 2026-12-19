import { supabase } from "@/integrations/supabase/client";

export interface DiscoverUser {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  headline: string | null;
  location: string | null;
  allow_friend_requests: boolean;
  is_friend: boolean;
  request_direction: "sent" | "received" | null;
  request_id: string | null;
}

export interface FriendRequestItem {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: string;
  created_at: string;
  other_user: {
    id: string;
    username: string | null;
    display_name: string | null;
    avatar_url: string | null;
    headline: string | null;
  };
}

export interface AcceptedFriend {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  headline: string | null;
  location: string | null;
  last_seen_at: string;
  online: boolean;
}

export interface FriendProfileDetail {
  profile: {
    id: string;
    username: string | null;
    display_name: string | null;
    avatar_url: string | null;
    headline: string | null;
    bio: string | null;
    location: string | null;
    website: string | null;
    github: string | null;
    linkedin: string | null;
    last_seen_at: string;
    is_portfolio_public: boolean;
    is_friend: boolean;
  };
  skills: { id: string; name: string; category: string; level: number }[];
  projects: {
    id: string;
    title: string;
    description: string;
    tech_stack: string[];
    image_url: string | null;
    github_url: string | null;
    live_url: string | null;
    status: string;
  }[];
  achievements: {
    achievement_id: string;
    title: string;
    description: string;
    unlocked_at: string;
  }[];
  quiz_summary: {
    visible: boolean;
    total_quizzes: number;
    avg_percentage: number;
    best_percentage: number;
  };
}

export interface SocialFeedEvent {
  event_type: "achievement" | "project" | "quiz";
  user_id: string;
  actor_name: string;
  actor_avatar: string | null;
  summary: string;
  detail: string | null;
  occurred_at: string;
}

export interface FriendComparisonRow {
  user_id: string;
  is_self: boolean;
  display_name: string;
  username: string | null;
  avatar_url: string | null;
  quiz_visible: boolean;
  achievements_visible: boolean;
  quizzes_completed: number | null;
  avg_score: number | null;
  achievements_count: number | null;
  streak_days: number;
}

export async function pingPresence(userId: string): Promise<void> {
  if (!userId) return;
  await supabase
    .from("profiles")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", userId);
}

export async function searchUsers(query: string): Promise<{ data: DiscoverUser[]; error: string | null }> {
  const { data, error } = await supabase.rpc("search_discoverable_users", {
    query_text: query.trim(),
  });
  if (error) {
    return { data: [], error: error.message };
  }
  return {
    data: (data ?? []).map((u) => ({
      ...u,
      request_direction: (u.request_direction as "sent" | "received" | null) ?? null,
    })),
    error: null,
  };
}

export async function sendFriendRequest(targetUserId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc("send_friend_request", {
    target_user_id: targetUserId,
  });
  return { error: error ? error.message : null };
}

export async function respondFriendRequest(
  requestId: string,
  action: "accept" | "reject" | "cancel",
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc("respond_friend_request", {
    request_id: requestId,
    action,
  });
  return { error: error ? error.message : null };
}

export async function removeFriend(targetFriendId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc("remove_friend", {
    target_friend_id: targetFriendId,
  });
  return { error: error ? error.message : null };
}

export async function fetchFriendRequests(userId: string): Promise<{
  received: FriendRequestItem[];
  sent: FriendRequestItem[];
  error: string | null;
}> {
  if (!userId) return { received: [], sent: [], error: null };
  const { data: reqs, error } = await supabase
    .from("friend_requests")
    .select("*")
    .eq("status", "pending")
    .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
    .order("created_at", { ascending: false });

  if (error) {
    return { received: [], sent: [], error: error.message };
  }

  const otherIds = Array.from(
    new Set((reqs ?? []).map((r) => (r.sender_id === userId ? r.receiver_id : r.sender_id))),
  );

  const profileMap = new Map<
    string,
    { id: string; username: string | null; display_name: string | null; avatar_url: string | null; headline: string | null }
  >();

  if (otherIds.length > 0) {
    const { data: profs } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url, headline")
      .in("id", otherIds);
    for (const p of profs ?? []) {
      profileMap.set(p.id, p);
    }
  }

  const received: FriendRequestItem[] = [];
  const sent: FriendRequestItem[] = [];

  for (const r of reqs ?? []) {
    const isReceived = r.receiver_id === userId;
    const otherId = isReceived ? r.sender_id : r.receiver_id;
    const other = profileMap.get(otherId) ?? {
      id: otherId,
      username: null,
      display_name: "TaskFlow User",
      avatar_url: null,
      headline: null,
    };
    const item: FriendRequestItem = {
      id: r.id,
      sender_id: r.sender_id,
      receiver_id: r.receiver_id,
      status: r.status,
      created_at: r.created_at,
      other_user: other,
    };
    if (isReceived) received.push(item);
    else sent.push(item);
  }

  return { received, sent, error: null };
}

export async function fetchAcceptedFriends(userId: string): Promise<{
  data: AcceptedFriend[];
  error: string | null;
}> {
  if (!userId) return { data: [], error: null };
  const { data: links, error } = await supabase
    .from("friendships")
    .select("friend_id")
    .eq("user_id", userId);

  if (error) return { data: [], error: error.message };
  const ids = (links ?? []).map((l) => l.friend_id);
  if (ids.length === 0) return { data: [], error: null };

  const { data: profs, error: profErr } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url, headline, location, last_seen_at")
    .in("id", ids);

  if (profErr) return { data: [], error: profErr.message };
  const now = Date.now();
  return {
    data: (profs ?? []).map((p) => {
      const seenMs = p.last_seen_at ? new Date(p.last_seen_at).getTime() : 0;
      return {
        ...p,
        online: now - seenMs < 5 * 60 * 1000,
      };
    }),
    error: null,
  };
}

export async function fetchFriendProfile(
  targetUserId: string,
): Promise<{ data: FriendProfileDetail | null; error: string | null }> {
  const { data, error } = await supabase.rpc("get_friend_profile", {
    target_user_id: targetUserId,
  });
  if (error) return { data: null, error: error.message };
  return { data: (data as unknown as FriendProfileDetail) ?? null, error: null };
}

export async function fetchSocialFeed(): Promise<SocialFeedEvent[]> {
  const { data, error } = await supabase.rpc("get_friends_social_feed");
  if (error || !Array.isArray(data)) return [];
  return data as unknown as SocialFeedEvent[];
}

export async function fetchFriendsComparison(): Promise<FriendComparisonRow[]> {
  const { data, error } = await supabase.rpc("get_friends_comparison");
  if (error || !Array.isArray(data)) return [];
  return data as unknown as FriendComparisonRow[];
}
