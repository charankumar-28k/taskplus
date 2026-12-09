import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Lock, Loader2 } from "lucide-react";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — TaskFlow" },
      { name: "description", content: "Set a new password for your TaskFlow account." },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false); // true once recovery session is established
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    // Supabase puts the recovery token in the URL hash.
    // onAuthStateChange fires with event=PASSWORD_RECOVERY once it's exchanged.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true);
      }
    });

    // Also check if there's already an active recovery session
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });

    // If no hash token present at all after a short delay, mark invalid
    const timer = setTimeout(() => {
      if (!window.location.hash.includes("access_token") && !ready) {
        setInvalid(true);
      }
    }, 3000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Password updated. Welcome back!");
      navigate({ to: "/" });
    } catch (err: unknown) {
      toast.error((err as Error).message ?? "Could not update password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="pointer-events-none absolute -top-20 -left-20 h-96 w-96 rounded-full bg-[oklch(0.78_0.2_320/0.5)] blur-3xl animate-blob" />
      <div className="pointer-events-none absolute -bottom-32 -right-20 h-[28rem] w-[28rem] rounded-full bg-[oklch(0.7_0.22_265/0.45)] blur-3xl animate-blob" />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex flex-col items-center">
          <Logo size={72} animated />
          <h1 className="mt-5 text-2xl font-bold text-gradient">Set a new password</h1>
        </div>

        {invalid ? (
          <div className="glass-strong rounded-3xl p-7 text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              This reset link is invalid or has expired. Please request a new one.
            </p>
            <Button onClick={() => navigate({ to: "/auth" })} className="gradient-primary text-white w-full">
              Back to Sign In
            </Button>
          </div>
        ) : !ready ? (
          <div className="glass-strong rounded-3xl p-7 flex items-center justify-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span className="text-sm text-muted-foreground">Verifying reset link…</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="glass-strong rounded-3xl p-7">
            <Label htmlFor="pwd" className="text-foreground/80">New password</Label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="pwd"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="glass-soft pl-9"
                placeholder="New password (min 6 chars)"
              />
            </div>
            <Button type="submit" disabled={busy} className="mt-5 w-full gradient-primary text-white">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update password"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
