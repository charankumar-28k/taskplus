import { useState } from "react";
import { Briefcase, Award, GraduationCap, Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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
  saveExperience,
  removeExperience,
  type ExperienceItem,
  type ExperienceType,
} from "@/lib/api/portfolio";

interface ExperienceSectionProps {
  userId: string;
  experiences: ExperienceItem[];
  onExperiencesChange: (next: ExperienceItem[]) => void;
  compact?: boolean;
  onOpenFull?: () => void;
}

const TYPE_META: Record<ExperienceType, { badge: string; icon: any }> = {
  Job: {
    badge: "bg-[oklch(0.75_0.15_250/0.35)] text-[oklch(0.38_0.18_250)] dark:text-[oklch(0.86_0.12_250)]",
    icon: Briefcase,
  },
  Internship: {
    badge: "bg-[oklch(0.78_0.16_155/0.35)] text-[oklch(0.35_0.15_155)] dark:text-[oklch(0.86_0.14_155)]",
    icon: GraduationCap,
  },
  Certification: {
    badge: "bg-[oklch(0.82_0.16_65/0.4)] text-[oklch(0.45_0.18_60)] dark:text-[oklch(0.88_0.14_65)]",
    icon: Award,
  },
};

export function ExperienceSection({
  userId,
  experiences,
  onExperiencesChange,
  compact = false,
  onOpenFull,
}: ExperienceSectionProps) {
  const [filterType, setFilterType] = useState<string>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [entryType, setEntryType] = useState<ExperienceType>("Job");
  const [position, setPosition] = useState("");
  const [company, setCompany] = useState("");
  const [duration, setDuration] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isCurrent, setIsCurrent] = useState(false);
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ExperienceItem | null>(null);

  function openAdd() {
    setEditingId(undefined);
    setEntryType("Job");
    setPosition("");
    setCompany("");
    setDuration("");
    setStartDate("");
    setEndDate("");
    setIsCurrent(false);
    setDescription("");
    setModalOpen(true);
  }

  function openEdit(item: ExperienceItem) {
    setEditingId(item.id);
    setEntryType(item.entry_type);
    setPosition(item.position);
    setCompany(item.company);
    setDuration(item.duration);
    setStartDate(item.start_date);
    setEndDate(item.end_date);
    setIsCurrent(item.is_current);
    setDescription(item.description);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await saveExperience(userId, experiences, {
      id: editingId,
      entry_type: entryType,
      company,
      position,
      duration,
      start_date: startDate,
      end_date: endDate,
      is_current: isCurrent,
      description,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    if (res.data) onExperiencesChange(res.data);
    setModalOpen(false);
    toast.success(editingId ? "Experience updated" : "Experience added");
  }

  async function handleDelete(item: ExperienceItem) {
    const next = await removeExperience(userId, experiences, item.id);
    onExperiencesChange(next);
    setConfirmDelete(null);
    toast.success("Experience entry deleted");
  }

  const filtered =
    filterType === "All" ? experiences : experiences.filter((e) => e.entry_type === filterType);

  return (
    <div className="space-y-6">
      <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-primary" /> Experience & Certifications
            </h3>
            <p className="text-xs text-muted-foreground">
              Chronological timeline of jobs, internships, and certifications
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
              <Plus className="mr-1 h-4 w-4" /> Add Entry
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["All", "Job", "Internship", "Certification"].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                filterType === t
                  ? "gradient-primary text-white shadow-sm"
                  : "glass hover:bg-white/50 text-muted-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="glass rounded-2xl p-8 text-center">
            <p className="text-sm font-medium">No experience entries yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Add internships, jobs, or certifications to build your career timeline.
            </p>
          </div>
        ) : (
          <div className="relative space-y-4 border-l-2 border-white/40 pl-5">
            {filtered.map((item) => {
              const meta = TYPE_META[item.entry_type];
              const Icon = meta.icon;
              return (
                <div key={item.id} className="relative glass rounded-2xl p-4 space-y-2">
                  <span className="absolute -left-[27px] top-5 h-3 w-3 rounded-full gradient-primary ring-4 ring-white/40" />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                        >
                          <Icon className="h-3 w-3" /> {item.entry_type}
                        </span>
                        {item.duration && (
                          <span className="text-xs text-muted-foreground">{item.duration}</span>
                        )}
                      </div>
                      <h4 className="mt-1 font-bold text-sm sm:text-base">{item.position}</h4>
                      <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                        {item.company}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.position}`}
                        className="rounded-lg p-1.5 hover:bg-white/40 text-muted-foreground hover:text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setConfirmDelete(item)}
                        aria-label={`Delete ${item.position}`}
                        className="rounded-lg p-1.5 hover:bg-red-100/50 text-muted-foreground hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {item.description && (
                    <p className="text-xs sm:text-sm text-foreground/80 whitespace-pre-wrap">
                      {item.description}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Experience" : "Add Experience"}</DialogTitle>
            <DialogDescription>
              Record jobs, internships, or certifications in chronological order.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3 py-2 max-h-[70vh] overflow-y-auto pr-1">
            <div>
              <Label>Type</Label>
              <Select value={entryType} onValueChange={(v) => setEntryType(v as ExperienceType)}>
                <SelectTrigger className="glass-soft mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["Job", "Internship", "Certification"].map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Position / Title</Label>
                <Input
                  className="glass-soft mt-1"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="e.g. Software Engineer Intern"
                  required
                />
              </div>
              <div>
                <Label>Company / Issuer</Label>
                <Input
                  className="glass-soft mt-1"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Acme Corp / AWS"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start Date</Label>
                <Input
                  type="date"
                  className="glass-soft mt-1"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <Label>End Date</Label>
                <Input
                  type="date"
                  className="glass-soft mt-1"
                  value={endDate}
                  disabled={isCurrent}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <div className="glass flex items-center justify-between rounded-2xl px-4 py-2.5">
              <span className="text-sm font-medium">Currently active / Present</span>
              <Checkbox checked={isCurrent} onCheckedChange={(v) => setIsCurrent(!!v)} />
            </div>
            <div>
              <Label>Duration Label (optional override)</Label>
              <Input
                className="glass-soft mt-1"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. Jun 2025 — Aug 2025"
              />
            </div>
            <div>
              <Label>Description</Label>
              <textarea
                rows={3}
                className="glass-soft mt-1 w-full rounded-xl border border-white/30 bg-white/25 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Key responsibilities, achievements, or credential ID..."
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
                {saving ? "Saving..." : "Save Entry"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete */}
      <Dialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Experience</DialogTitle>
            <DialogDescription>
              Remove "{confirmDelete?.position}" at {confirmDelete?.company}?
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
