import { useMemo, useState } from "react";
import {
  Rocket,
  Plus,
  Pencil,
  Trash2,
  Github,
  ExternalLink,
  Search,
  Sparkles,
  Loader2,
  CheckCircle2,
  Clock,
  Compass,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  saveProject,
  removeProject,
  normalizeExternalUrl,
  type ProjectItem,
  type ProjectStatus,
} from "@/lib/api/portfolio";
import { writeProjectDescription } from "@/lib/api/ai";
import { StatCard } from "./types";

interface ProjectsSectionProps {
  userId: string;
  projects: ProjectItem[];
  onProjectsChange: (next: ProjectItem[]) => void;
  compact?: boolean;
  onOpenFull?: () => void;
}

const STATUS_BADGE: Record<ProjectStatus, string> = {
  Planning: "bg-[oklch(0.82_0.16_65/0.4)] text-[oklch(0.45_0.18_60)] dark:text-[oklch(0.88_0.14_65)]",
  "In Progress":
    "bg-[oklch(0.78_0.14_250/0.45)] text-[oklch(0.38_0.18_250)] dark:text-[oklch(0.88_0.12_250)]",
  Completed:
    "bg-[oklch(0.78_0.16_155/0.45)] text-[oklch(0.35_0.15_155)] dark:text-[oklch(0.86_0.14_155)]",
};

export function ProjectsSection({
  userId,
  projects,
  onProjectsChange,
  compact = false,
  onOpenFull,
}: ProjectsSectionProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [techInput, setTechInput] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("In Progress");
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ProjectItem | null>(null);

  const stats = useMemo(
    () => ({
      total: projects.length,
      completed: projects.filter((p) => p.status === "Completed").length,
      inProgress: projects.filter((p) => p.status === "In Progress").length,
      planning: projects.filter((p) => p.status === "Planning").length,
    }),
    [projects],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesStatus = statusFilter === "All" || p.status === statusFilter;
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tech_stack.some((t) => t.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [projects, query, statusFilter]);

  function openAdd() {
    setEditingId(undefined);
    setTitle("");
    setDescription("");
    setTechInput("");
    setImageUrl("");
    setGithubUrl("");
    setLiveUrl("");
    setStatus("In Progress");
    setModalOpen(true);
  }

  function openEdit(p: ProjectItem) {
    setEditingId(p.id);
    setTitle(p.title);
    setDescription(p.description);
    setTechInput(p.tech_stack.join(", "));
    setImageUrl(p.image_url);
    setGithubUrl(p.github_url);
    setLiveUrl(p.live_url);
    setStatus(p.status);
    setModalOpen(true);
  }

  async function handleAiDescribe() {
    if (!title.trim()) {
      toast.error("Enter a project title first");
      return;
    }
    setAiBusy(true);
    try {
      const stack = techInput
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const text = await writeProjectDescription({
        title: title.trim(),
        techStack: stack,
        status,
        notes: description.trim() || undefined,
      });
      setDescription(text);
      toast.success("Generated project description");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI request failed");
    } finally {
      setAiBusy(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const tech_stack = techInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await saveProject(userId, projects, {
      id: editingId,
      title,
      description,
      tech_stack,
      image_url: imageUrl,
      github_url: githubUrl,
      live_url: liveUrl,
      status,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    if (res.data) onProjectsChange(res.data);
    setModalOpen(false);
    toast.success(editingId ? "Project updated" : "Project added");
  }

  async function handleDelete(item: ProjectItem) {
    const next = await removeProject(userId, projects, item.id);
    onProjectsChange(next);
    setConfirmDelete(null);
    toast.success(`Deleted "${item.title}"`);
  }

  return (
    <div className="space-y-6">
      {!compact && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard
            label="Total Projects"
            value={stats.total}
            sub="in portfolio"
            tone="primary"
            icon={<Rocket className="h-5 w-5" />}
          />
          <StatCard
            label="Shipped"
            value={stats.completed}
            sub="completed"
            tone="success"
            icon={<CheckCircle2 className="h-5 w-5" />}
          />
          <StatCard
            label="In Progress"
            value={stats.inProgress}
            sub="building"
            tone="info"
            icon={<Clock className="h-5 w-5" />}
          />
          <StatCard
            label="Planning"
            value={stats.planning}
            sub="upcoming"
            tone="warning"
            icon={<Compass className="h-5 w-5" />}
          />
        </div>
      )}

      <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Rocket className="h-5 w-5 text-primary" /> Projects
            </h3>
            <p className="text-xs text-muted-foreground">
              {stats.completed} completed · {stats.inProgress} in progress · {stats.planning}{" "}
              planning
            </p>
          </div>
          <div className="flex items-center gap-2">
            {compact && onOpenFull && (
              <button
                onClick={onOpenFull}
                className="glass rounded-full px-3 py-1.5 text-xs font-medium text-primary hover:bg-white/50"
              >
                Manage All
              </button>
            )}
            <Button size="sm" onClick={openAdd} className="gradient-primary text-white">
              <Plus className="mr-1 h-4 w-4" /> Add Project
            </Button>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="glass relative flex-1 max-w-sm rounded-2xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects or tech stack..."
              className="border-none bg-transparent pl-9 h-9 text-sm focus-visible:ring-0"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["All", "Completed", "In Progress", "Planning"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  statusFilter === s
                    ? "gradient-primary text-white shadow-sm"
                    : "glass hover:bg-white/50 text-muted-foreground"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="glass rounded-2xl p-8 text-center">
            <p className="text-sm font-medium">
              {projects.length === 0 ? "No projects yet" : "No projects match your filter"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {projects.length === 0
                ? "Add your first project with tech stack, status, GitHub, and live links."
                : "Try clearing your search or selecting another status."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((p) => (
              <div
                key={p.id}
                className="glass rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4 hover:bg-white/40 dark:hover:bg-white/5 transition"
              >
                <div className="space-y-3">
                  {p.image_url && (
                    <img
                      src={normalizeExternalUrl(p.image_url)}
                      alt={p.title}
                      className="h-36 w-full rounded-2xl object-cover border border-white/30"
                    />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-base truncate">{p.title}</h4>
                      <span
                        className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          STATUS_BADGE[p.status]
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEdit(p)}
                        aria-label={`Edit ${p.title}`}
                        className="rounded-lg p-1.5 hover:bg-white/40 text-muted-foreground hover:text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setConfirmDelete(p)}
                        aria-label={`Delete ${p.title}`}
                        className="rounded-lg p-1.5 hover:bg-red-100/50 text-muted-foreground hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {p.description && (
                    <p className="text-xs sm:text-sm text-muted-foreground line-clamp-3">
                      {p.description}
                    </p>
                  )}

                  {p.tech_stack.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {p.tech_stack.map((tech, idx) => (
                        <span
                          key={idx}
                          className="rounded-full bg-white/40 dark:bg-white/10 px-2.5 py-0.5 text-[11px] font-medium"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {(p.github_url || p.live_url) && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/25">
                    {p.github_url && (
                      <a
                        href={normalizeExternalUrl(p.github_url, "https://github.com/")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="glass inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold hover:bg-white/60 transition"
                      >
                        <Github className="h-3.5 w-3.5" /> GitHub
                      </a>
                    )}
                    {p.live_url && (
                      <a
                        href={normalizeExternalUrl(p.live_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                      </a>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Project" : "Add Project"}</DialogTitle>
            <DialogDescription>
              Showcase your work with stack tags, status, and live links.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3 py-2 max-h-[70vh] overflow-y-auto pr-1">
            <div>
              <Label>Project Title</Label>
              <Input
                className="glass-soft mt-1"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. TaskFlow AI Workspace"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
                  <SelectTrigger className="glass-soft mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Planning", "In Progress", "Completed"].map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tech Stack (comma-separated)</Label>
                <Input
                  className="glass-soft mt-1"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  placeholder="React, TypeScript, Supabase"
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label>Description</Label>
                <button
                  type="button"
                  onClick={handleAiDescribe}
                  disabled={aiBusy}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  {aiBusy ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  Write with AI
                </button>
              </div>
              <textarea
                rows={3}
                className="glass-soft w-full rounded-xl border border-white/30 bg-white/25 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What does this project solve and how did you build it?"
              />
            </div>
            <div>
              <Label>Preview Image URL (optional)</Label>
              <Input
                className="glass-soft mt-1"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>GitHub URL</Label>
                <Input
                  className="glass-soft mt-1"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/user/repo"
                />
              </div>
              <div>
                <Label>Live Demo URL</Label>
                <Input
                  className="glass-soft mt-1"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://myapp.vercel.app"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="glass-soft border-none"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gradient-primary text-white">
                {saving ? "Saving..." : "Save Project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete */}
      <Dialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Project</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{confirmDelete?.title}"? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDelete(null)}
              className="glass-soft border-none"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => confirmDelete && handleDelete(confirmDelete)}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
