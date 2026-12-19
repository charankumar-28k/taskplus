import {
  Home,
  Briefcase,
  Brain,
  History,
  UserPlus,
  Trophy,
  Settings,
  Code2,
  Rocket,
  Layers,
  Bell,
  Sparkles,
  CheckSquare,
  Calendar as CalIcon,
  FolderKanban,
  Users,
  BarChart3,
  LogOut,
  X,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import type { Section } from "./types";

interface GlobalSidebarProps {
  section: Section;
  onSelect: (s: Section) => void;
  navOpen: boolean;
  onCloseMobile: () => void;
  profileName: string;
  avatarUrl?: string;
  email: string;
  role: string;
  unreadNotifications: number;
  pendingFriendRequests: number;
  onSignOut: () => void;
}

const PRIMARY_NAV: { id: Section; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "portfolio", label: "Portfolio", icon: Briefcase },
  { id: "quiz", label: "Daily Quiz", icon: Brain },
  { id: "quiz-history", label: "Quiz History", icon: History },
  { id: "friends", label: "Friends", icon: UserPlus },
  { id: "achievements", label: "Achievements", icon: Trophy },
  { id: "settings", label: "Settings", icon: Settings },
];

const PORTFOLIO_SUB_NAV: { id: Section; label: string; icon: any }[] = [
  { id: "skills", label: "Skills", icon: Code2 },
  { id: "projects", label: "Projects", icon: Rocket },
  { id: "experience", label: "Experience", icon: Layers },
];

const WORKSPACE_NAV: { id: Section; label: string; icon: any }[] = [
  { id: "ai-assistant", label: "AI Assistant", icon: Sparkles },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "calendar", label: "Calendar", icon: CalIcon },
  { id: "categories", label: "Categories", icon: FolderKanban },
  { id: "teams", label: "Teams", icon: Users },
  { id: "statistics", label: "Statistics", icon: BarChart3 },
];

export function GlobalSidebar({
  section,
  onSelect,
  navOpen,
  onCloseMobile,
  profileName,
  avatarUrl,
  email,
  role,
  unreadNotifications,
  pendingFriendRequests,
  onSignOut,
}: GlobalSidebarProps) {
  function handlePick(id: Section) {
    onSelect(id);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      onCloseMobile();
    }
  }

  function renderNavItem(item: { id: Section; label: string; icon: any }) {
    const Icon = item.icon;
    const active =
      section === item.id ||
      (item.id === "tasks" && section === "tasks-all") ||
      (item.id === "dashboard" && section === "schedule-all");
    const badgeCount =
      item.id === "notifications"
        ? unreadNotifications
        : item.id === "friends"
          ? pendingFriendRequests
          : 0;

    return (
      <button
        key={item.id}
        onClick={() => handlePick(item.id)}
        className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${
          active
            ? "gradient-primary text-white shadow-md"
            : "text-foreground/75 hover:bg-white/35 dark:hover:bg-white/10"
        }`}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" />
        <span className="flex-1 truncate text-left">{item.label}</span>
        {badgeCount > 0 && (
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
              active ? "bg-white/25 text-white" : "bg-[oklch(0.65_0.24_25)] text-white"
            }`}
          >
            {badgeCount}
          </span>
        )}
      </button>
    );
  }

  return (
    <>
      {navOpen && (
        <button
          aria-label="Close menu"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`glass-strong fixed z-40 top-3 bottom-3 left-3 flex w-64 flex-col rounded-3xl p-4 transition-all duration-300 md:sticky md:top-3 md:my-3 md:ml-3 md:h-[calc(100vh-1.5rem)] ${
          navOpen
            ? "translate-x-0"
            : "-translate-x-[115%] md:hidden"
        }`}
      >
        <div className="mb-4 flex items-center justify-between gap-3 px-2">
          <button
            onClick={() => handlePick("dashboard")}
            className="flex items-center gap-3 text-left"
          >
            <Logo size={34} />
            <span className="text-xl font-bold text-gradient">TaskFlow</span>
          </button>
          <button
            onClick={onCloseMobile}
            className="md:hidden rounded-full p-1.5 hover:bg-white/40"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto pr-1 -mr-1">
          <div className="space-y-1">{PRIMARY_NAV.map(renderNavItem)}</div>

          <div>
            <p className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Portfolio Sections
            </p>
            <div className="space-y-1">{PORTFOLIO_SUB_NAV.map(renderNavItem)}</div>
          </div>

          <div>
            <p className="px-3.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Workspace
            </p>
            <div className="space-y-1">{WORKSPACE_NAV.map(renderNavItem)}</div>
          </div>
        </nav>

        <div className="mt-3 space-y-2.5 pt-2 border-t border-white/25">
          <button
            onClick={() => handlePick("portfolio")}
            className="glass w-full rounded-2xl p-2.5 flex items-center gap-3 hover:bg-white/40 transition"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={profileName}
                className="h-9 w-9 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full gradient-coral text-white font-semibold text-sm">
                {profileName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-semibold">{profileName}</p>
              <p className="truncate text-[11px] text-muted-foreground">{email}</p>
            </div>
            <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary capitalize">
              {role}
            </span>
          </button>

          <button
            onClick={onSignOut}
            className="flex w-full items-center justify-center gap-2 rounded-2xl glass-soft px-4 py-2.5 text-sm font-semibold hover:bg-white/50 transition"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
