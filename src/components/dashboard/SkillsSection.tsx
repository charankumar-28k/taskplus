import { useState } from "react";
import { Plus, Pencil, Trash2, Code2, Sparkles, Loader2 } from "lucide-react";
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
  SKILL_CATEGORIES,
  upsertSkill,
  deleteSkill,
  type SkillCategory,
  type SkillItem,
} from "@/lib/api/portfolio";
import { callGroqChat } from "@/lib/api/ai";

interface SkillsSectionProps {
  userId: string;
  skills: SkillItem[];
  onSkillsChange: (next: SkillItem[]) => void;
  compact?: boolean;
  onOpenFull?: () => void;
}

export function SkillsSection({
  userId,
  skills,
  onSkillsChange,
  compact = false,
  onOpenFull,
}: SkillsSectionProps) {
  const [activeCat, setActiveCat] = useState<string>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<SkillCategory>("Programming Languages");
  const [level, setLevel] = useState(80);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<SkillItem | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState("");

  function openAdd() {
    setEditingId(undefined);
    setName("");
    setCategory("Programming Languages");
    setLevel(80);
    setModalOpen(true);
  }

  function openEdit(s: SkillItem) {
    setEditingId(s.id);
    setName(s.name);
    setCategory(s.category);
    setLevel(s.level);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await upsertSkill(userId, skills, { id: editingId, name, category, level });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    if (res.data) onSkillsChange(res.data);
    setModalOpen(false);
    toast.success(editingId ? "Skill updated" : "Skill added");
  }

  async function handleDelete(item: SkillItem) {
    const next = await deleteSkill(userId, skills, item.id);
    onSkillsChange(next);
    setConfirmDelete(null);
    toast.success(`Removed "${item.name}"`);
  }

  async function suggestSkillsWithAI() {
    setAiLoading(true);
    try {
      const currentList = skills.map((s) => `${s.name} (${s.category}, ${s.level}%)`).join(", ");
      const reply = await callGroqChat([
        {
          role: "user",
          content: `Based on my current skills (${currentList || "none added yet"}), recommend 5 high-impact developer skills to learn next and explain briefly why each complements my profile.`,
        },
      ]);
      setAiSuggestion(reply);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not fetch AI suggestions");
    } finally {
      setAiLoading(false);
    }
  }

  const filtered =
    activeCat === "All" ? skills : skills.filter((s) => s.category === activeCat);

  const grouped = SKILL_CATEGORIES.map((cat) => ({
    cat,
    items: filtered.filter((s) => s.category === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="glass-strong rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Code2 className="h-5 w-5 text-primary" /> Skills & Proficiency
            </h3>
            <p className="text-xs text-muted-foreground">
              {skills.length} skill{skills.length === 1 ? "" : "s"} across{" "}
              {new Set(skills.map((s) => s.category)).size} categories
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!compact && (
              <Button
                variant="outline"
                size="sm"
                onClick={suggestSkillsWithAI}
                disabled={aiLoading}
                className="glass-soft border-none"
              >
                {aiLoading ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="mr-1.5 h-3.5 w-3.5 text-primary" />
                )}
                AI Suggest Skills
              </Button>
            )}
            {compact && onOpenFull && (
              <button
                onClick={onOpenFull}
                className="glass rounded-full px-3 py-1.5 text-xs font-medium text-primary hover:bg-white/50"
              >
                Manage All
              </button>
            )}
            <Button size="sm" onClick={openAdd} className="gradient-primary text-white">
              <Plus className="mr-1 h-4 w-4" /> Add Skill
            </Button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-5 flex flex-wrap gap-1.5">
          {["All", ...SKILL_CATEGORIES].map((c) => (
            <button
              key={c}
              onClick={() => setActiveCat(c)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                activeCat === c
                  ? "gradient-primary text-white shadow-sm"
                  : "glass hover:bg-white/50 text-muted-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {aiSuggestion && (
          <div className="mb-5 glass rounded-2xl p-4 border border-primary/25 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-primary flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> AI Skill Recommendations
              </p>
              <button
                onClick={() => setAiSuggestion("")}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Dismiss
              </button>
            </div>
            <p className="text-xs sm:text-sm whitespace-pre-wrap text-foreground/90">
              {aiSuggestion}
            </p>
          </div>
        )}

        {skills.length === 0 ? (
          <div className="glass rounded-2xl p-8 text-center">
            <p className="text-sm font-medium">No skills added yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Add your programming languages, frameworks, databases, tools, or soft skills.
            </p>
          </div>
        ) : grouped.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            No skills in "{activeCat}" yet.
          </p>
        ) : (
          <div className="space-y-5">
            {grouped.map(({ cat, items }) => (
              <div key={cat} className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {cat} ({items.length})
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {items.map((s) => (
                    <div key={s.id} className="glass rounded-2xl p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm truncate">{s.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-xs font-bold text-primary mr-1">{s.level}%</span>
                          <button
                            onClick={() => openEdit(s)}
                            aria-label={`Edit ${s.name}`}
                            className="rounded-lg p-1.5 hover:bg-white/40 text-muted-foreground hover:text-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDelete(s)}
                            aria-label={`Delete ${s.name}`}
                            className="rounded-lg p-1.5 hover:bg-red-100/50 text-muted-foreground hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-white/30 overflow-hidden">
                        <div
                          className="h-full gradient-primary rounded-full transition-all"
                          style={{ width: `${s.level}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Skill" : "Add Skill"}</DialogTitle>
            <DialogDescription>
              Organize your skills by category and set your proficiency level.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 py-2">
            <div>
              <Label>Skill Name</Label>
              <Input
                className="glass-soft mt-1"
                placeholder="e.g. TypeScript, React, PostgreSQL"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as SkillCategory)}>
                <SelectTrigger className="glass-soft mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SKILL_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label>Proficiency Level</Label>
                <span className="text-sm font-bold text-primary">{level}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
                className="w-full accent-primary"
              />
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
                {saving ? "Saving..." : "Save Skill"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete */}
      <Dialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Skill</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove "{confirmDelete?.name}" from your portfolio?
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
