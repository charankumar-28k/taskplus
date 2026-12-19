import { useState } from "react";
import {
  Mail,
  MapPin,
  Globe,
  Github,
  Linkedin,
  Pencil,
  CheckSquare,
  Flame,
  Rocket,
  Award,
  Briefcase,
  AtSign,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  normalizeExternalUrl,
  type PortfolioProfile,
  type SkillItem,
  type ProjectItem,
  type ExperienceItem,
  type AchievementStatus,
} from "@/lib/api/portfolio";
import { Cube3D, StatCard, type Section } from "./types";
import { SkillsSection } from "./SkillsSection";
import { ProjectsSection } from "./ProjectsSection";
import { ExperienceSection } from "./ExperienceSection";
import { AchievementsSection } from "./AchievementsSection";

interface PortfolioViewProps {
  userId: string;
  email: string;
  profile: PortfolioProfile;
  onProfileChange: (next: PortfolioProfile) => void;
  skills: SkillItem[];
  onSkillsChange: (next: SkillItem[]) => void;
  projects: ProjectItem[];
  onProjectsChange: (next: ProjectItem[]) => void;
  experiences: ExperienceItem[];
  onExperiencesChange: (next: ExperienceItem[]) => void;
  achievements: AchievementStatus[];
  completedTasks: number;
  totalTasks: number;
  currentStreak: number;
  onNavigate: (s: Section) => void;
}

export function PortfolioView({
  userId,
  email,
  profile,
  onProfileChange,
  skills,
  onSkillsChange,
  projects,
  onProjectsChange,
  experiences,
  onExperiencesChange,
  achievements,
  completedTasks,
  totalTasks,
  currentStreak,
  onNavigate,
}: PortfolioViewProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState<PortfolioProfile>(profile);
  const [saving, setSaving] = useState(false);

  const shippedProjects = projects.filter((p) => p.status === "Completed").length;
  const earnedCount = achievements.filter((a) => a.earned).length;

  function openEdit() {
    setDraft(profile);
    setEditOpen(true);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await savePortfolioProfile(userId, draft);
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error ?? "Failed to update profile");
      return;
    }
    onProfileChange({
      ...draft,
      username: draft.username.trim().toLowerCase(),
      display_name: draft.display_name.trim(),
    });
    setEditOpen(false);
    toast.success("Portfolio profile updated");
  }

  return (
    <div className="space-y-6">
      {/* Profile Hero Card */}
      <div className="glass-strong overflow-hidden rounded-3xl">
        <div className="relative h-40 sm:h-44 gradient-primary overflow-hidden">
          <div className="absolute right-8 top-2 animate-float-y">
            <Cube3D />
          </div>
        </div>

        <div className="px-5 sm:px-8 pt-5 pb-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
              {profile.avatar_url ? (
                <img
                  src={normalizeExternalUrl(profile.avatar_url)}
                  alt={profile.display_name}
                  className="h-20 w-20 shrink-0 rounded-3xl object-cover shadow-lg ring-4 ring-white/60"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl gradient-coral text-3xl font-bold text-white shadow-lg ring-4 ring-white/60 animate-logo-glow">
                  {(profile.display_name || "U").slice(0, 1).toUpperCase()}
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl md:text-3xl font-bold truncate">
                    {profile.display_name}
                  </h2>
                  {profile.username && (
                    <span className="glass inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium text-primary">
                      <AtSign className="h-3 w-3" />
                      {profile.username}
                    </span>
                  )}
                </div>
                {profile.headline && (
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 shrink-0" />
                    {profile.headline}
                  </p>
                )}
                {profile.bio && (
                  <p className="text-sm text-foreground/80 max-w-2xl">{profile.bio}</p>
                )}
              </div>
            </div>

            <Button onClick={openEdit} className="gradient-primary text-white shrink-0 self-start md:self-center">
              <Pencil className="mr-1.5 h-4 w-4" /> Edit Profile
            </Button>
          </div>

          {/* Contact & Social Links */}
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <span className="glass flex items-center gap-2 rounded-full px-3 py-1.5">
              <Mail className="h-4 w-4 shrink-0 text-primary" />
              {email}
            </span>
            {profile.location && (
              <span className="glass flex items-center gap-2 rounded-full px-3 py-1.5">
                <MapPin className="h-4 w-4 shrink-0 text-primary" />
                {profile.location}
              </span>
            )}
            {profile.github && (
              <a
                href={normalizeExternalUrl(profile.github, "https://github.com/")}
                target="_blank"
                rel="noopener noreferrer"
                className="glass flex items-center gap-2 rounded-full px-3 py-1.5 hover:bg-white/50 transition"
              >
                <Github className="h-4 w-4 shrink-0" />
                GitHub
              </a>
            )}
            {profile.linkedin && (
              <a
                href={normalizeExternalUrl(profile.linkedin, "https://linkedin.com/in/")}
                target="_blank"
                rel="noopener noreferrer"
                className="glass flex items-center gap-2 rounded-full px-3 py-1.5 hover:bg-white/50 transition"
              >
                <Linkedin className="h-4 w-4 shrink-0" />
                LinkedIn
              </a>
            )}
            {profile.website && (
              <a
                href={normalizeExternalUrl(profile.website)}
                target="_blank"
                rel="noopener noreferrer"
                className="glass flex items-center gap-2 rounded-full px-3 py-1.5 hover:bg-white/50 transition"
              >
                <Globe className="h-4 w-4 shrink-0" />
                Website
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Real Portfolio Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Tasks Completed"
          value={completedTasks}
          sub={`of ${totalTasks} total tasks`}
          tone="success"
          icon={<CheckSquare className="h-5 w-5" />}
        />
        <StatCard
          label="Current Streak"
          value={currentStreak}
          sub={currentStreak === 1 ? "consecutive day" : "consecutive days"}
          tone="coral"
          icon={<Flame className="h-5 w-5" />}
        />
        <StatCard
          label="Projects Shipped"
          value={shippedProjects}
          sub={`of ${projects.length} total projects`}
          tone="primary"
          icon={<Rocket className="h-5 w-5" />}
        />
        <StatCard
          label="Achievements Unlocked"
          value={earnedCount}
          sub={`of ${achievements.length} badges`}
          tone="warning"
          icon={<Award className="h-5 w-5" />}
        />
      </div>

      {/* Skills + Experience */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SkillsSection
          userId={userId}
          skills={skills}
          onSkillsChange={onSkillsChange}
          compact
          onOpenFull={() => onNavigate("skills")}
        />
        <ExperienceSection
          userId={userId}
          experiences={experiences}
          onExperiencesChange={onExperiencesChange}
          compact
          onOpenFull={() => onNavigate("experience")}
        />
      </div>

      {/* Projects */}
      <ProjectsSection
        userId={userId}
        projects={projects}
        onProjectsChange={onProjectsChange}
        compact
        onOpenFull={() => onNavigate("projects")}
      />

      {/* Achievements */}
      <AchievementsSection
        achievements={achievements}
        compact
        onOpenFull={() => onNavigate("achievements")}
      />

      {/* Edit Profile Modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Developer Profile</DialogTitle>
            <DialogDescription>
              Update your avatar, username, headline, bio, and social links.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveProfile} className="space-y-3 py-2 max-h-[70vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Display Name</Label>
                <Input
                  className="glass-soft mt-1"
                  value={draft.display_name}
                  onChange={(e) => setDraft({ ...draft, display_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>Username</Label>
                <Input
                  className="glass-soft mt-1"
                  value={draft.username}
                  onChange={(e) => setDraft({ ...draft, username: e.target.value })}
                  placeholder="charan_dev"
                  required
                />
              </div>
            </div>
            <div>
              <Label>Professional Headline</Label>
              <Input
                className="glass-soft mt-1"
                value={draft.headline}
                onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                placeholder="e.g. Full-Stack Developer · React & Java"
              />
            </div>
            <div>
              <Label>Avatar Image URL (optional)</Label>
              <Input
                className="glass-soft mt-1"
                value={draft.avatar_url}
                onChange={(e) => setDraft({ ...draft, avatar_url: e.target.value })}
                placeholder="https://avatars.githubusercontent.com/..."
              />
            </div>
            <div>
              <Label>Bio</Label>
              <textarea
                rows={3}
                className="glass-soft mt-1 w-full rounded-xl border border-white/30 bg-white/25 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={draft.bio}
                onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                placeholder="Tell peers about what you build and learn..."
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Location</Label>
                <Input
                  className="glass-soft mt-1"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  placeholder="Bengaluru, India"
                />
              </div>
              <div>
                <Label>Personal Website</Label>
                <Input
                  className="glass-soft mt-1"
                  value={draft.website}
                  onChange={(e) => setDraft({ ...draft, website: e.target.value })}
                  placeholder="https://yoursite.dev"
                />
              </div>
              <div>
                <Label>GitHub Username or URL</Label>
                <Input
                  className="glass-soft mt-1"
                  value={draft.github}
                  onChange={(e) => setDraft({ ...draft, github: e.target.value })}
                  placeholder="username or https://github.com/..."
                />
              </div>
              <div>
                <Label>LinkedIn Username or URL</Label>
                <Input
                  className="glass-soft mt-1"
                  value={draft.linkedin}
                  onChange={(e) => setDraft({ ...draft, linkedin: e.target.value })}
                  placeholder="username or https://linkedin.com/in/..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditOpen(false)}
                className="glass-soft border-none"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gradient-primary text-white">
                {saving ? "Saving..." : "Save Profile"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
