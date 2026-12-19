import { useEffect, useState } from "react";
import {
  User,
  ShieldCheck,
  Lock,
  Bell,
  Sun,
  Moon,
  Database,
  Download,
  Trash2,
  Eye,
  EyeOff,
  LogOut,
  Check,
  History,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  savePortfolioProfile,
  type PortfolioProfile,
} from "@/lib/api/portfolio";
import {
  fetchSignInLogs,
  exportAllUserData,
  type UserSettingsData,
} from "@/lib/api/settings";
import { clearAllQuizAttempts } from "@/lib/api/quiz";

interface SettingsViewProps {
  userId: string;
  email: string;
  role: string;
  profile: PortfolioProfile;
  onProfileChange: (next: PortfolioProfile) => void;
  settings: UserSettingsData;
  onUpdateSettings: (patch: Partial<UserSettingsData>) => Promise<void>;
  onUpdatePassword: (pwd: string) => Promise<void>;
  onQuizHistoryCleared: () => void;
  onSignOut: () => Promise<void>;
}

type SettingsTab =
  | "profile"
  | "account"
  | "privacy"
  | "notifications"
  | "theme"
  | "security"
  | "data";

export function SettingsView({
  userId,
  email,
  role,
  profile,
  onProfileChange,
  settings,
  onUpdateSettings,
  onUpdatePassword,
  onQuizHistoryCleared,
  onSignOut,
}: SettingsViewProps) {
  const [tab, setTab] = useState<SettingsTab>("profile");
  const [profDraft, setProfDraft] = useState<PortfolioProfile>(profile);
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [signInLogs, setSignInLogs] = useState<
    { id: string; signed_in_at: string; user_agent: string | null }[]
  >([]);
  const [exporting, setExporting] = useState(false);
  const [confirmClearQuiz, setConfirmClearQuiz] = useState(false);

  useEffect(() => {
    setProfDraft(profile);
  }, [profile]);

  useEffect(() => {
    if (tab === "security" && userId) {
      fetchSignInLogs(userId).then(setSignInLogs);
    }
  }, [tab, userId]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    const res = await savePortfolioProfile(userId, profDraft);
    setSavingProfile(false);
    if (!res.ok) {
      toast.error(res.error ?? "Could not save profile");
      return;
    }
    onProfileChange({
      ...profDraft,
      username: profDraft.username.trim().toLowerCase(),
      display_name: profDraft.display_name.trim(),
    });
    toast.success("Profile settings saved");
  }

  async function handleSavePwd(e: React.FormEvent) {
    e.preventDefault();
    if (newPwd.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPwd !== confirmPwd) {
      toast.error("Passwords do not match");
      return;
    }
    setSavingPwd(true);
    try {
      await onUpdatePassword(newPwd);
      setNewPwd("");
      setConfirmPwd("");
      toast.success("Password updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update password");
    } finally {
      setSavingPwd(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const payload = await exportAllUserData(userId, email);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `taskflow-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Data exported");
    } finally {
      setExporting(false);
    }
  }

  async function handleClearQuiz() {
    await clearAllQuizAttempts(userId);
    onQuizHistoryCleared();
    setConfirmClearQuiz(false);
    toast.success("Quiz history cleared");
  }

  const TABS: { id: SettingsTab; label: string; icon: any }[] = [
    { id: "profile", label: "Profile", icon: User },
    { id: "account", label: "Account", icon: ShieldCheck },
    { id: "privacy", label: "Privacy", icon: Lock },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "theme", label: "Theme", icon: Sun },
    { id: "security", label: "Security", icon: History },
    { id: "data", label: "Data", icon: Database },
  ];

  return (
    <div className="mx-auto max-w-5xl grid gap-6 md:grid-cols-[220px_1fr]">
      {/* Settings Nav */}
      <div className="glass-strong rounded-3xl p-3 h-fit flex md:flex-col gap-1 overflow-x-auto">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                active ? "gradient-primary text-white shadow" : "hover:bg-white/40 text-foreground/75"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Settings Content */}
      <div className="space-y-6">
        {tab === "profile" && (
          <form onSubmit={handleSaveProfile} className="glass-strong rounded-3xl p-6 space-y-4">
            <h3 className="text-lg font-bold">Profile Settings</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Display Name</Label>
                <Input
                  className="glass-soft mt-1"
                  value={profDraft.display_name}
                  onChange={(e) => setProfDraft({ ...profDraft, display_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>Username</Label>
                <Input
                  className="glass-soft mt-1"
                  value={profDraft.username}
                  onChange={(e) => setProfDraft({ ...profDraft, username: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <Label>Professional Headline</Label>
              <Input
                className="glass-soft mt-1"
                value={profDraft.headline}
                onChange={(e) => setProfDraft({ ...profDraft, headline: e.target.value })}
                placeholder="e.g. Software Engineer & Java Developer"
              />
            </div>
            <div>
              <Label>Location</Label>
              <Input
                className="glass-soft mt-1"
                value={profDraft.location}
                onChange={(e) => setProfDraft({ ...profDraft, location: e.target.value })}
                placeholder="City, Country"
              />
            </div>
            <div>
              <Label>Bio</Label>
              <textarea
                rows={3}
                className="glass-soft mt-1 w-full rounded-xl border border-white/30 bg-white/25 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={profDraft.bio}
                onChange={(e) => setProfDraft({ ...profDraft, bio: e.target.value })}
              />
            </div>
            <Button type="submit" disabled={savingProfile} className="gradient-primary text-white">
              {savingProfile ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        )}

        {tab === "account" && (
          <div className="glass-strong rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Account Settings</h3>
              <span className="rounded-full bg-primary/15 text-primary px-3 py-1 text-xs font-semibold capitalize">
                {role} account
              </span>
            </div>
            <div>
              <Label>Email Address (Private)</Label>
              <Input className="glass-soft mt-1" value={email} readOnly />
              <p className="text-xs text-muted-foreground mt-1">
                Your email is used for authentication only and is never shared on public or friend
                profiles.
              </p>
            </div>
            <div>
              <Label>User ID</Label>
              <Input className="glass-soft mt-1 font-mono text-xs" value={userId} readOnly />
            </div>
            <div className="pt-2 border-t border-white/25">
              <Button
                variant="outline"
                onClick={onSignOut}
                className="border-red-400/50 text-red-500 hover:bg-red-500/10"
              >
                <LogOut className="mr-2 h-4 w-4" /> Sign Out of Device
              </Button>
            </div>
          </div>
        )}

        {tab === "privacy" && (
          <div className="glass-strong rounded-3xl p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold">Privacy Controls</h3>
              <p className="text-xs text-muted-foreground">
                Control what friends and learners can view on your profile and activity feeds.
              </p>
            </div>
            {(
              [
                {
                  key: "is_portfolio_public",
                  title: "Public Portfolio",
                  desc: "Allow authenticated learners to view your bio, skills, and projects.",
                },
                {
                  key: "allow_friend_requests",
                  title: "Allow Friend Requests",
                  desc: "Let other users send you friend invitations.",
                },
                {
                  key: "show_achievements",
                  title: "Show Achievements",
                  desc: "Display unlocked badges to friends and in progress comparisons.",
                },
                {
                  key: "show_quiz_stats",
                  title: "Show Quiz Statistics",
                  desc: "Share your quiz average, count, and best score with friends.",
                },
                {
                  key: "show_activity_feed",
                  title: "Activity Feed Visibility",
                  desc: "Share milestone updates on your friends' social activity feed.",
                },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className="glass flex items-center justify-between gap-4 rounded-2xl p-4"
              >
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <Checkbox
                  checked={settings[item.key]}
                  onCheckedChange={async (v) => {
                    await onUpdateSettings({ [item.key]: !!v });
                    toast.success("Privacy preference updated");
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {tab === "notifications" && (
          <div className="glass-strong rounded-3xl p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold">Notification Preferences</h3>
              <p className="text-xs text-muted-foreground">
                Choose which reminders and alerts appear in your notification center.
              </p>
            </div>
            {(
              [
                {
                  key: "quiz_reminders",
                  title: "Daily Quiz Reminders",
                  desc: "Remind me if I haven't completed a quiz today.",
                },
                {
                  key: "streak_reminders",
                  title: "Streak Reminders",
                  desc: "Alert me to keep my daily learning streak active.",
                },
                {
                  key: "friend_notif",
                  title: "Friend Request & Social Alerts",
                  desc: "Notify me when someone sends or accepts a friend request.",
                },
                {
                  key: "achievement_notif",
                  title: "Achievement Unlocks",
                  desc: "Notify me whenever I unlock a new badge.",
                },
                {
                  key: "email_notif",
                  title: "Email Digest Preference",
                  desc: "Store preference for email summaries.",
                },
                {
                  key: "daily_reminder",
                  title: "Daily Task Reminders",
                  desc: "Keep daily task reminders active on dashboard.",
                },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className="glass flex items-center justify-between gap-4 rounded-2xl p-4"
              >
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <Checkbox
                  checked={settings[item.key]}
                  onCheckedChange={async (v) => {
                    await onUpdateSettings({ [item.key]: !!v });
                    toast.success("Notification preference saved");
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {tab === "theme" && (
          <div className="glass-strong rounded-3xl p-6 space-y-4">
            <h3 className="text-lg font-bold">Theme Preferences</h3>
            <p className="text-xs text-muted-foreground">
              Choose your preferred glassmorphic appearance. Synced to your account.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {(["light", "dark"] as const).map((mode) => {
                const active = settings.theme === mode;
                return (
                  <button
                    key={mode}
                    onClick={async () => {
                      await onUpdateSettings({ theme: mode });
                      toast.success(`Switched to ${mode} theme`);
                    }}
                    className={`glass rounded-3xl p-5 text-left flex items-center justify-between transition ${
                      active ? "ring-2 ring-primary bg-white/45 dark:bg-white/10" : "hover:bg-white/40"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl gradient-primary text-white">
                        {mode === "light" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                      </div>
                      <div>
                        <p className="font-bold capitalize">{mode} Mode</p>
                        <p className="text-xs text-muted-foreground">
                          {mode === "light"
                            ? "Lavender & pastel glassmorphism"
                            : "Deep twilight violet glass"}
                        </p>
                      </div>
                    </div>
                    {active && <Check className="h-5 w-5 text-primary" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === "security" && (
          <div className="space-y-6">
            {role !== "demo" && (
              <form onSubmit={handleSavePwd} className="glass-strong rounded-3xl p-6 space-y-4">
                <h3 className="text-lg font-bold">Password & Security</h3>
                <div>
                  <Label>New Password</Label>
                  <div className="relative mt-1">
                    <Input
                      type={showPwd ? "text" : "password"}
                      className="glass-soft pr-10"
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      placeholder="Min. 6 characters"
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <Label>Confirm New Password</Label>
                  <Input
                    type="password"
                    className="glass-soft mt-1"
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    placeholder="Repeat password"
                  />
                </div>
                <Button type="submit" disabled={savingPwd} className="gradient-primary text-white">
                  {savingPwd ? "Updating..." : "Update Password"}
                </Button>
              </form>
            )}

            <div className="glass-strong rounded-3xl p-6 space-y-3">
              <h4 className="text-base font-bold">Recent Sign-In Activity</h4>
              {signInLogs.length === 0 ? (
                <p className="text-xs text-muted-foreground">No sign-in logs recorded yet.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {signInLogs.map((l) => (
                    <div key={l.id} className="glass rounded-2xl p-3 text-xs space-y-0.5">
                      <p className="font-semibold">
                        {new Date(l.signed_in_at).toLocaleString()}
                      </p>
                      <p className="text-muted-foreground truncate">
                        {l.user_agent || "Browser session"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "data" && (
          <div className="glass-strong rounded-3xl p-6 space-y-5">
            <h3 className="text-lg font-bold">Data Management</h3>
            <div className="glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">Export My Workspace Data</p>
                <p className="text-xs text-muted-foreground">
                  Download your profile, tasks, skills, projects, experience, and quiz history as
                  JSON.
                </p>
              </div>
              <Button
                onClick={handleExport}
                disabled={exporting}
                className="gradient-primary text-white shrink-0"
              >
                <Download className="mr-1.5 h-4 w-4" />
                {exporting ? "Exporting..." : "Export JSON"}
              </Button>
            </div>

            <div className="glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-red-400/30">
              <div>
                <p className="text-sm font-semibold text-red-500">Clear Quiz History</p>
                <p className="text-xs text-muted-foreground">
                  Permanently remove all recorded quiz attempts and answer logs.
                </p>
              </div>
              <Button
                variant="outline"
                onClick={() => setConfirmClearQuiz(true)}
                className="border-red-400/50 text-red-500 hover:bg-red-500/10 shrink-0"
              >
                <Trash2 className="mr-1.5 h-4 w-4" /> Clear Quiz History
              </Button>
            </div>
          </div>
        )}
      </div>

      <Dialog open={confirmClearQuiz} onOpenChange={setConfirmClearQuiz}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Clear Quiz History?</DialogTitle>
            <DialogDescription>
              This permanently removes all your quiz attempts and analytics.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmClearQuiz(false)}
              className="glass-soft border-none"
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleClearQuiz}>
              Confirm Clear
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
