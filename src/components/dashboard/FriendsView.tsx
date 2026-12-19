import { useEffect, useMemo, useState, useCallback } from "react";
import {
  Users,
  UserPlus,
  Search,
  Check,
  X,
  Eye,
  Trash2,
  Activity,
  BarChart3,
  Clock,
  Lock,
  Github,
  Linkedin,
  Globe,
  Trophy,
  Flame,
  Brain,
  Loader2,
  AtSign,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  searchUsers,
  sendFriendRequest,
  respondFriendRequest,
  removeFriend,
  fetchFriendRequests,
  fetchAcceptedFriends,
  fetchFriendProfile,
  fetchSocialFeed,
  fetchFriendsComparison,
  type DiscoverUser,
  type FriendRequestItem,
  type AcceptedFriend,
  type FriendProfileDetail,
  type SocialFeedEvent,
  type FriendComparisonRow,
} from "@/lib/api/friends";
import { normalizeExternalUrl } from "@/lib/api/portfolio";

type FriendsTab = "friends" | "find" | "requests" | "feed" | "compare";

export function FriendsView({
  userId,
  onCountsChange,
}: {
  userId: string;
  onCountsChange?: (pendingReceived: number) => void;
}) {
  const [tab, setTab] = useState<FriendsTab>("friends");
  const [loading, setLoading] = useState(true);
  const [migrationMissing, setMigrationMissing] = useState(false);

  const [friends, setFriends] = useState<AcceptedFriend[]>([]);
  const [friendFilter, setFriendFilter] = useState("");
  const [receivedReqs, setReceivedReqs] = useState<FriendRequestItem[]>([]);
  const [sentReqs, setSentReqs] = useState<FriendRequestItem[]>([]);
  const [discoverQuery, setDiscoverQuery] = useState("");
  const [discoverResults, setDiscoverResults] = useState<DiscoverUser[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [feed, setFeed] = useState<SocialFeedEvent[]>([]);
  const [comparison, setComparison] = useState<FriendComparisonRow[]>([]);

  const [profileModal, setProfileModal] = useState<FriendProfileDetail | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<AcceptedFriend | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const [accRes, reqRes, feedRes, compRes] = await Promise.all([
      fetchAcceptedFriends(userId),
      fetchFriendRequests(userId),
      fetchSocialFeed(),
      fetchFriendsComparison(),
    ]);
    if (
      accRes.error?.includes("does not exist") ||
      reqRes.error?.includes("does not exist") ||
      accRes.error?.includes("schema cache")
    ) {
      setMigrationMissing(true);
    } else {
      setMigrationMissing(false);
    }
    setFriends(accRes.data);
    setReceivedReqs(reqRes.received);
    setSentReqs(reqRes.sent);
    setFeed(feedRes);
    setComparison(compRes);
    onCountsChange?.(reqRes.received.length);
    setLoading(false);
  }, [userId, onCountsChange]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const runUserSearch = useCallback(async (q: string) => {
    setSearchingUsers(true);
    const res = await searchUsers(q);
    setSearchingUsers(false);
    if (res.error) {
      if (res.error.includes("does not exist") || res.error.includes("Could not find the function")) {
        setMigrationMissing(true);
      } else {
        toast.error(res.error);
      }
      return;
    }
    setDiscoverResults(res.data);
  }, []);

  useEffect(() => {
    if (tab === "find") {
      const t = setTimeout(() => runUserSearch(discoverQuery), 220);
      return () => clearTimeout(t);
    }
  }, [tab, discoverQuery, runUserSearch]);

  async function handleSendRequest(targetId: string) {
    setBusyId(targetId);
    const res = await sendFriendRequest(targetId);
    setBusyId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Friend request sent!");
    await Promise.all([runUserSearch(discoverQuery), loadAll()]);
  }

  async function handleRespond(requestId: string, action: "accept" | "reject" | "cancel") {
    setBusyId(requestId);
    const res = await respondFriendRequest(requestId, action);
    setBusyId(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(
      action === "accept"
        ? "Friend request accepted!"
        : action === "reject"
          ? "Request declined"
          : "Request cancelled",
    );
    await loadAll();
    if (tab === "find") runUserSearch(discoverQuery);
  }

  async function handleRemoveFriend(friend: AcceptedFriend) {
    setBusyId(friend.id);
    const res = await removeFriend(friend.id);
    setBusyId(null);
    setConfirmRemove(null);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success(`Removed ${friend.display_name || friend.username || "friend"}`);
    await loadAll();
  }

  async function openProfile(targetUserId: string) {
    setLoadingProfile(true);
    const res = await fetchFriendProfile(targetUserId);
    setLoadingProfile(false);
    if (res.error || !res.data) {
      toast.error(res.error || "Profile unavailable");
      return;
    }
    setProfileModal(res.data);
  }

  const filteredFriends = useMemo(() => {
    const q = friendFilter.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter((f) =>
      `${f.display_name ?? ""} ${f.username ?? ""} ${f.headline ?? ""}`
        .toLowerCase()
        .includes(q),
    );
  }, [friends, friendFilter]);

  return (
    <div className="space-y-6">
      {migrationMissing && (
        <div className="glass-strong rounded-3xl p-4 border border-amber-400/50 text-xs sm:text-sm">
          <p className="font-bold text-amber-600 dark:text-amber-300">
            Database Migration Required for Multi-User Social Features
          </p>
          <p className="text-muted-foreground mt-1">
            Run <code>supabase/migrations/20261219000000_workflow_upgrade.sql</code> in your
            Supabase SQL Editor to enable live user search, friend requests, social feeds, and
            progress comparison.
          </p>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="glass-strong rounded-3xl p-3 flex flex-wrap gap-2">
        {[
          { id: "friends" as FriendsTab, label: `My Friends (${friends.length})`, icon: Users },
          { id: "find" as FriendsTab, label: "Find Friends", icon: UserPlus },
          {
            id: "requests" as FriendsTab,
            label: `Requests (${receivedReqs.length + sentReqs.length})`,
            icon: Send,
            badge: receivedReqs.length,
          },
          { id: "feed" as FriendsTab, label: "Social Activity", icon: Activity },
          { id: "compare" as FriendsTab, label: "Compare Progress", icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 rounded-2xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
                active ? "gradient-primary text-white shadow" : "glass hover:bg-white/50"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {item.badge ? (
                <span className="rounded-full bg-[oklch(0.65_0.24_25)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MY FRIENDS */}
      {tab === "friends" && (
        <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold">My Friends ({friends.length})</h3>
              <p className="text-xs text-muted-foreground">
                View profiles, portfolios, and learning milestones
              </p>
            </div>
            <div className="glass relative w-full sm:w-64 rounded-2xl">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={friendFilter}
                onChange={(e) => setFriendFilter(e.target.value)}
                placeholder="Search friends..."
                className="border-none bg-transparent pl-9 h-9 text-sm focus-visible:ring-0"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading friends...
            </div>
          ) : filteredFriends.length === 0 ? (
            <div className="glass rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm font-semibold">
                {friends.length === 0 ? "No friends connected yet" : "No friends match your search"}
              </p>
              {friends.length === 0 && (
                <Button onClick={() => setTab("find")} className="gradient-primary text-white">
                  <UserPlus className="mr-1.5 h-4 w-4" /> Find Friends
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredFriends.map((f) => (
                <div key={f.id} className="glass rounded-3xl p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="relative shrink-0">
                      {f.avatar_url ? (
                        <img
                          src={normalizeExternalUrl(f.avatar_url)}
                          alt={f.display_name || "Friend"}
                          className="h-12 w-12 rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl gradient-coral text-white font-bold">
                          {(f.display_name || f.username || "F").slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <span
                        title={f.online ? "Online" : "Offline"}
                        className={`absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white ${
                          f.online ? "bg-[oklch(0.7_0.2_155)]" : "bg-muted-foreground/50"
                        }`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold truncate">
                        {f.display_name || f.username || "Learner"}
                      </p>
                      {f.username && (
                        <p className="text-xs text-primary flex items-center gap-0.5 truncate">
                          <AtSign className="h-3 w-3" />
                          {f.username}
                        </p>
                      )}
                      {f.headline && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {f.headline}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{f.online ? "Online now" : "Offline"}</span>
                    {f.location && <span className="truncate max-w-[140px]">{f.location}</span>}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => openProfile(f.id)}
                      className="flex-1 gradient-primary text-white h-9 text-xs"
                    >
                      <Eye className="mr-1 h-3.5 w-3.5" /> View Profile
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirmRemove(f)}
                      className="glass-soft border-none text-red-500 hover:bg-red-500/10 h-9 px-3"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FIND FRIENDS */}
      {tab === "find" && (
        <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="text-lg font-bold">Find Friends</h3>
            <p className="text-xs text-muted-foreground">
              Search TaskFlow learners by username or display name. Private emails are never shown.
            </p>
          </div>

          <div className="glass relative max-w-lg rounded-2xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={discoverQuery}
              onChange={(e) => setDiscoverQuery(e.target.value)}
              placeholder="Search by username or display name..."
              className="border-none bg-transparent pl-9 h-10 text-sm focus-visible:ring-0"
            />
          </div>

          {searchingUsers ? (
            <div className="py-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Searching profiles...
            </div>
          ) : discoverResults.length === 0 ? (
            <div className="glass rounded-2xl p-8 text-center text-sm text-muted-foreground">
              No matching users found.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {discoverResults.map((u) => (
                <div key={u.id} className="glass rounded-3xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start gap-3">
                    {u.avatar_url ? (
                      <img
                        src={normalizeExternalUrl(u.avatar_url)}
                        alt={u.display_name || "User"}
                        className="h-12 w-12 rounded-2xl object-cover shrink-0"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl gradient-primary text-white font-bold">
                        {(u.display_name || u.username || "U").slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-bold truncate">{u.display_name || u.username || "User"}</p>
                      {u.username && (
                        <p className="text-xs text-primary flex items-center gap-0.5 truncate">
                          <AtSign className="h-3 w-3" />
                          {u.username}
                        </p>
                      )}
                      {u.headline && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                          {u.headline}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openProfile(u.id)}
                      className="glass-soft border-none h-9 text-xs"
                    >
                      <Eye className="mr-1 h-3.5 w-3.5" /> Profile
                    </Button>

                    {u.is_friend ? (
                      <span className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[oklch(0.78_0.16_155/0.3)] text-[oklch(0.35_0.15_155)] text-xs font-semibold h-9">
                        <Check className="h-3.5 w-3.5" /> Friends
                      </span>
                    ) : u.request_direction === "sent" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === u.request_id}
                        onClick={() => u.request_id && handleRespond(u.request_id, "cancel")}
                        className="flex-1 glass-soft border-none h-9 text-xs"
                      >
                        Cancel Request
                      </Button>
                    ) : u.request_direction === "received" ? (
                      <Button
                        size="sm"
                        disabled={busyId === u.request_id}
                        onClick={() => u.request_id && handleRespond(u.request_id, "accept")}
                        className="flex-1 gradient-primary text-white h-9 text-xs"
                      >
                        Accept Request
                      </Button>
                    ) : !u.allow_friend_requests ? (
                      <span className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl glass text-xs text-muted-foreground h-9">
                        <Lock className="h-3 w-3" /> Requests Off
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        disabled={busyId === u.id}
                        onClick={() => handleSendRequest(u.id)}
                        className="flex-1 gradient-primary text-white h-9 text-xs"
                      >
                        <UserPlus className="mr-1 h-3.5 w-3.5" /> Add Friend
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FRIEND REQUESTS */}
      {tab === "requests" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Received Requests */}
          <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-4">
            <h3 className="text-lg font-bold">Received Requests ({receivedReqs.length})</h3>
            {receivedReqs.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center glass rounded-2xl">
                No incoming friend requests right now.
              </p>
            ) : (
              <div className="space-y-3">
                {receivedReqs.map((r) => (
                  <div key={r.id} className="glass rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl gradient-coral text-white font-bold">
                        {(r.other_user.display_name || r.other_user.username || "U")
                          .slice(0, 1)
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm truncate">
                          {r.other_user.display_name || r.other_user.username}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          @{r.other_user.username} ·{" "}
                          {new Date(r.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        disabled={busyId === r.id}
                        onClick={() => handleRespond(r.id, "accept")}
                        className="gradient-primary text-white h-8 text-xs"
                      >
                        <Check className="mr-1 h-3.5 w-3.5" /> Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === r.id}
                        onClick={() => handleRespond(r.id, "reject")}
                        className="glass-soft border-none h-8 text-xs text-red-500"
                      >
                        <X className="mr-1 h-3.5 w-3.5" /> Reject
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openProfile(r.other_user.id)}
                        className="glass-soft border-none h-8 text-xs"
                      >
                        <Eye className="mr-1 h-3.5 w-3.5" /> View Profile
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sent Requests */}
          <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-4">
            <h3 className="text-lg font-bold">Sent Requests ({sentReqs.length})</h3>
            {sentReqs.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center glass rounded-2xl">
                No pending sent requests.
              </p>
            ) : (
              <div className="space-y-3">
                {sentReqs.map((r) => (
                  <div key={r.id} className="glass rounded-2xl p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl gradient-primary text-white font-bold">
                        {(r.other_user.display_name || r.other_user.username || "U")
                          .slice(0, 1)
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">
                          {r.other_user.display_name || r.other_user.username}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          Pending · {new Date(r.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openProfile(r.other_user.id)}
                        className="glass-soft border-none h-8 text-xs"
                      >
                        Profile
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === r.id}
                        onClick={() => handleRespond(r.id, "cancel")}
                        className="glass-soft border-none h-8 text-xs text-red-500"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SOCIAL ACTIVITY FEED */}
      {tab === "feed" && (
        <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-lg font-bold">Social Activity Feed</h3>
            <p className="text-xs text-muted-foreground">
              Recent quiz results, project milestones, and badges from your friends (respecting
              privacy settings)
            </p>
          </div>
          {feed.length === 0 ? (
            <div className="glass rounded-2xl p-8 text-center text-sm text-muted-foreground">
              No recent friend activity yet. Add friends to see their milestones here!
            </div>
          ) : (
            <div className="space-y-3">
              {feed.map((ev, i) => (
                <div key={i} className="glass rounded-2xl p-4 flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl gradient-primary text-white">
                    {ev.event_type === "achievement" ? (
                      <Trophy className="h-5 w-5" />
                    ) : ev.event_type === "quiz" ? (
                      <Brain className="h-5 w-5" />
                    ) : (
                      <Activity className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      <button
                        onClick={() => openProfile(ev.user_id)}
                        className="text-primary hover:underline mr-1"
                      >
                        {ev.actor_name}
                      </button>
                      {ev.summary}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                      <Clock className="h-3 w-3" />
                      {new Date(ev.occurred_at).toLocaleString()}
                      {ev.detail ? ` · ${ev.detail}` : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: FRIEND COMPARISON */}
      {tab === "compare" && (
        <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-lg font-bold">Learning Progress Comparison</h3>
            <p className="text-xs text-muted-foreground">
              Compare quiz averages, completed quizzes, badges, and streaks with your friends
            </p>
          </div>
          {comparison.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              Comparison data will appear once you connect with friends.
            </p>
          ) : (
            <div className="overflow-x-auto table-scroll">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="pb-3 pl-2">Learner</th>
                    <th className="pb-3">Quiz Avg</th>
                    <th className="pb-3">Quizzes</th>
                    <th className="pb-3">Achievements</th>
                    <th className="pb-3 pr-2">Streak Days</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((row) => (
                    <tr
                      key={row.user_id}
                      className={`border-t border-white/30 ${
                        row.is_self ? "bg-primary/10 font-semibold" : ""
                      }`}
                    >
                      <td className="py-3 pl-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full gradient-coral text-xs font-bold text-white">
                            {row.display_name.slice(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm">
                              {row.display_name} {row.is_self && "(You)"}
                            </p>
                            {row.username && (
                              <p className="text-[11px] text-muted-foreground">@{row.username}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        {row.quiz_visible ? `${row.avg_score ?? 0}%` : <span className="text-xs text-muted-foreground">Private</span>}
                      </td>
                      <td className="py-3">
                        {row.quiz_visible ? row.quizzes_completed ?? 0 : <span className="text-xs text-muted-foreground">Private</span>}
                      </td>
                      <td className="py-3">
                        {row.achievements_visible ? row.achievements_count ?? 0 : <span className="text-xs text-muted-foreground">Private</span>}
                      </td>
                      <td className="py-3 pr-2">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3.5 w-3.5 text-[oklch(0.68_0.22_25)]" />
                          {row.streak_days}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Friend Profile Modal */}
      <Dialog open={!!profileModal || loadingProfile} onOpenChange={(o) => !o && setProfileModal(null)}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-2xl">
          {loadingProfile ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading profile...
            </div>
          ) : (
            profileModal && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    {profileModal.profile.avatar_url ? (
                      <img
                        src={normalizeExternalUrl(profileModal.profile.avatar_url)}
                        alt={profileModal.profile.display_name || "User"}
                        className="h-12 w-12 rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl gradient-coral text-white font-bold">
                        {(profileModal.profile.display_name || "U").slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p>{profileModal.profile.display_name || profileModal.profile.username}</p>
                      <p className="text-xs font-normal text-muted-foreground">
                        @{profileModal.profile.username}
                        {profileModal.profile.headline ? ` · ${profileModal.profile.headline}` : ""}
                      </p>
                    </div>
                  </DialogTitle>
                  <DialogDescription>
                    {profileModal.profile.bio || "Developer & learner on TaskFlow."}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1 py-2">
                  {/* Social links */}
                  <div className="flex flex-wrap gap-2 text-xs">
                    {profileModal.profile.github && (
                      <a
                        href={normalizeExternalUrl(profileModal.profile.github, "https://github.com/")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="glass inline-flex items-center gap-1 rounded-full px-3 py-1 hover:bg-white/50"
                      >
                        <Github className="h-3.5 w-3.5" /> GitHub
                      </a>
                    )}
                    {profileModal.profile.linkedin && (
                      <a
                        href={normalizeExternalUrl(
                          profileModal.profile.linkedin,
                          "https://linkedin.com/in/",
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="glass inline-flex items-center gap-1 rounded-full px-3 py-1 hover:bg-white/50"
                      >
                        <Linkedin className="h-3.5 w-3.5" /> LinkedIn
                      </a>
                    )}
                    {profileModal.profile.website && (
                      <a
                        href={normalizeExternalUrl(profileModal.profile.website)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="glass inline-flex items-center gap-1 rounded-full px-3 py-1 hover:bg-white/50"
                      >
                        <Globe className="h-3.5 w-3.5" /> Website
                      </a>
                    )}
                  </div>

                  {/* Quiz Summary (only when visible) */}
                  {profileModal.quiz_summary.visible ? (
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="glass rounded-2xl p-3">
                        <p className="text-[11px] text-muted-foreground">Quizzes</p>
                        <p className="text-base font-bold">
                          {profileModal.quiz_summary.total_quizzes}
                        </p>
                      </div>
                      <div className="glass rounded-2xl p-3">
                        <p className="text-[11px] text-muted-foreground">Avg Score</p>
                        <p className="text-base font-bold">
                          {profileModal.quiz_summary.avg_percentage}%
                        </p>
                      </div>
                      <div className="glass rounded-2xl p-3">
                        <p className="text-[11px] text-muted-foreground">Best Score</p>
                        <p className="text-base font-bold">
                          {profileModal.quiz_summary.best_percentage}%
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="glass rounded-2xl p-3 text-xs text-muted-foreground flex items-center gap-2">
                      <Lock className="h-3.5 w-3.5" /> Quiz statistics are private for this user.
                    </div>
                  )}

                  {/* Skills */}
                  {profileModal.skills.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Skills
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {profileModal.skills.map((s) => (
                          <span
                            key={s.id}
                            className="glass rounded-full px-3 py-1 text-xs font-medium"
                          >
                            {s.name} · {s.level}%
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Projects */}
                  {profileModal.projects.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Projects
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {profileModal.projects.map((p) => (
                          <div key={p.id} className="glass rounded-2xl p-3 space-y-1">
                            <p className="text-sm font-bold">{p.title}</p>
                            {p.description && (
                              <p className="text-xs text-muted-foreground line-clamp-2">
                                {p.description}
                              </p>
                            )}
                            <span className="inline-block text-[10px] font-semibold text-primary">
                              {p.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Achievements */}
                  {profileModal.achievements.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Achievements ({profileModal.achievements.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {profileModal.achievements.map((a) => (
                          <span
                            key={a.achievement_id}
                            className="inline-flex items-center gap-1 rounded-full bg-primary/15 text-primary px-3 py-1 text-xs font-semibold"
                          >
                            <Trophy className="h-3 w-3" /> {a.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <DialogFooter>
                  <Button
                    onClick={() => setProfileModal(null)}
                    className="gradient-primary text-white"
                  >
                    Close
                  </Button>
                </DialogFooter>
              </>
            )
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm Remove Friend */}
      <Dialog open={!!confirmRemove} onOpenChange={(o) => !o && setConfirmRemove(null)}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Remove Friend</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove{" "}
              {confirmRemove?.display_name || confirmRemove?.username} from your friends list?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmRemove(null)}
              className="glass-soft border-none"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => confirmRemove && handleRemoveFriend(confirmRemove)}
            >
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
