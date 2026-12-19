import { useState, useRef, useEffect } from "react";
import {
  Menu,
  Search,
  Sun,
  Moon,
  Bell,
  X,
  Briefcase,
  Award,
  Settings,
  Sparkles,
  LogOut,
  CheckCheck,
  ChevronDown,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import type { RealtimeStatus } from "@/hooks/use-realtime-tasks";
import type { AppNotification } from "@/lib/api/notifications";
import {
  sectionTitle,
  sectionSubtitle,
  WsStatusBadge,
  type Section,
  type GlobalSearchHit,
} from "./types";

interface GlobalHeaderProps {
  section: Section;
  profileName: string;
  avatarUrl?: string;
  email: string;
  role: string;
  onToggleSidebar: () => void;
  search: string;
  onSearchChange: (val: string) => void;
  searchResults: GlobalSearchHit[];
  onNavigate: (s: Section) => void;
  wsStatus: RealtimeStatus;
  dark: boolean;
  onToggleDark: () => void;
  notifications: AppNotification[];
  unreadCount: number;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSignOut: () => void;
}

export function GlobalHeader({
  section,
  profileName,
  avatarUrl,
  email,
  role,
  onToggleSidebar,
  search,
  onSearchChange,
  searchResults,
  onNavigate,
  wsStatus,
  dark,
  onToggleDark,
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  onSignOut,
}: GlobalHeaderProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchFocused(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const showSearchDropdown = searchFocused && search.trim().length > 0;

  return (
    <header className="mb-4 md:mb-6 flex flex-wrap items-center gap-2 md:gap-3 relative z-20">
      <button
        onClick={onToggleSidebar}
        className="glass rounded-full p-2.5 hover:bg-white/50 touch-target"
        aria-label="Toggle sidebar"
        title="Toggle sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex-1 min-w-0">
        <h1 className="text-lg sm:text-xl md:text-3xl font-bold flex items-center gap-2 truncate">
          <span className="truncate">{sectionTitle(section, profileName)}</span>
          {section === "dashboard" && (
            <Sun className="h-5 w-5 md:h-7 md:w-7 shrink-0 text-[oklch(0.8_0.16_75)]" />
          )}
        </h1>
        <p className="hidden sm:block text-xs md:text-sm text-muted-foreground truncate">
          {sectionSubtitle(section)}
        </p>
      </div>

      {/* Global Search */}
      <div
        ref={searchRef}
        className="glass relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-xs rounded-2xl order-last sm:order-none"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onFocus={() => setSearchFocused(true)}
          onChange={(e) => {
            onSearchChange(e.target.value);
            setSearchFocused(true);
          }}
          placeholder="Search tasks, skills, projects, quizzes..."
          className="border-none bg-transparent pl-9 pr-8 focus-visible:ring-0 h-10 text-sm"
        />
        {search && (
          <button
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 hover:bg-white/40 text-muted-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {showSearchDropdown && (
          <div className="glass-strong absolute left-0 right-0 top-12 z-50 max-h-80 overflow-y-auto rounded-2xl p-2 shadow-2xl border border-white/40">
            {searchResults.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                No matches for "{search.trim()}"
              </p>
            ) : (
              <div className="space-y-1">
                {searchResults.slice(0, 12).map((hit) => (
                  <button
                    key={hit.id}
                    onClick={() => {
                      onNavigate(hit.section);
                      setSearchFocused(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left hover:bg-white/50 dark:hover:bg-white/10 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{hit.label}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{hit.sub}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary/15 text-primary px-2 py-0.5 text-[10px] font-semibold">
                      {hit.group}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-1.5">
        <WsStatusBadge status={wsStatus} />

        <button
          onClick={onToggleDark}
          title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label="Toggle dark mode"
          className="glass rounded-full p-2.5 hover:bg-white/50 touch-target"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications dropdown */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="glass relative rounded-full p-2.5 hover:bg-white/50 touch-target"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[oklch(0.65_0.24_25)] px-1 text-[9px] font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="glass-strong absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-3xl p-4 shadow-2xl border border-white/40 animate-float-up">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-bold">Notifications ({unreadCount} unread)</p>
                {unreadCount > 0 && (
                  <button
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {notifications.length === 0 ? (
                  <p className="py-6 text-center text-xs text-muted-foreground">
                    You're all caught up!
                  </p>
                ) : (
                  notifications.slice(0, 6).map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        if (!n.read) onMarkRead(n.id);
                        setNotifOpen(false);
                        onNavigate((n.action_section as Section) || "notifications");
                      }}
                      className={`glass flex w-full items-start gap-2.5 rounded-2xl p-3 text-left hover:bg-white/50 transition ${
                        !n.read ? "ring-1 ring-primary/40" : "opacity-75"
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                          n.read ? "bg-muted-foreground/40" : "bg-primary"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{n.title}</p>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">{n.body}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
              <button
                onClick={() => {
                  setNotifOpen(false);
                  onNavigate("notifications");
                }}
                className="mt-3 w-full rounded-xl glass py-2 text-xs font-semibold text-primary hover:bg-white/50 transition"
              >
                View all notifications
              </button>
            </div>
          )}
        </div>

        {/* User profile menu */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-label="User menu"
            className="glass flex items-center gap-2 rounded-full p-1 pr-2.5 hover:bg-white/50 transition"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={profileName}
                className="h-8 w-8 md:h-9 md:w-9 rounded-full object-cover"
              />
            ) : (
              <div className="h-8 w-8 md:h-9 md:w-9 rounded-full gradient-coral flex items-center justify-center text-white font-semibold text-sm shrink-0">
                {profileName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-muted-foreground" />
          </button>

          {profileOpen && (
            <div className="glass-strong absolute right-0 top-12 z-50 w-60 rounded-3xl p-3 shadow-2xl border border-white/40 animate-float-up">
              <div className="border-b border-white/30 pb-2.5 mb-2 px-2">
                <p className="text-sm font-bold truncate">{profileName}</p>
                <p className="text-xs text-muted-foreground truncate">{email}</p>
                <span className="mt-1 inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary capitalize">
                  {role}
                </span>
              </div>
              <div className="space-y-1">
                {[
                  { label: "My Portfolio", icon: Briefcase, target: "portfolio" as Section },
                  { label: "Achievements", icon: Award, target: "achievements" as Section },
                  { label: "AI Assistant", icon: Sparkles, target: "ai-assistant" as Section },
                  { label: "Settings", icon: Settings, target: "settings" as Section },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.target}
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate(item.target);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-white/50 dark:hover:bg-white/10 transition"
                    >
                      <Icon className="h-4 w-4 text-primary" />
                      {item.label}
                    </button>
                  );
                })}
                <button
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10 transition"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
