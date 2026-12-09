import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Mail, Lock, User as UserIcon, ArrowRight, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in to TaskFlow" },
      { name: "description", content: "Sign in or create your TaskFlow account." },
    ],
  }),
  component: AuthPage,
});

type Mode = "login" | "signup" | "forgot";

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [showLogo, setShowLogo] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowLogo(true), 80);
    return () => clearTimeout(t);
  }, []);

  if (loading) return null;
  if (user) return <Navigate to="/" />;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user) {
          supabase
            .from("sign_in_logs")
            .insert({
              user_id: data.user.id,
              email: data.user.email ?? email,
              ip_address: null,
              user_agent: navigator.userAgent,
            })
            .then(() => {});
        }
        toast.success("Welcome back!");
        navigate({ to: "/" });
      } else if (mode === "signup") {
        const { data: signUpData, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name || email.split("@")[0] } },
        });
        if (error) throw error;
        // If session is null, email confirmation is required
        if (!signUpData.session) {
          toast.success("Check your email and click the confirmation link, then sign in.");
          setMode("login");
        } else {
          toast.success("Account created! Welcome to TaskFlow.");
          navigate({ to: "/" });
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success("Password reset email sent.");
        setMode("login");
      }
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message ?? "Something went wrong.";
      const sanitized = msg.replace(/[\r\n]/g, " ");
      const friendly: Record<string, string> = {
        "Invalid login credentials": "Incorrect email or password.",
        "Email not confirmed": "Please confirm your email first.",
        "User already registered": "An account with this email already exists.",
        "Password should be at least 6 characters": "Password must be at least 6 characters.",
      };
      toast.error(friendly[sanitized] ?? sanitized);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
      <div className="pointer-events-none absolute -top-20 -left-20 h-96 w-96 rounded-full bg-[oklch(0.78_0.2_320/0.55)] blur-3xl animate-blob" />
      <div
        className="pointer-events-none absolute -bottom-32 -right-20 h-[28rem] w-[28rem] rounded-full bg-[oklch(0.7_0.22_265/0.5)] blur-3xl animate-blob"
        style={{ animationDelay: "3s" }}
      />
      <div
        className="pointer-events-none absolute top-1/3 right-1/4 h-72 w-72 rounded-full bg-[oklch(0.8_0.16_25/0.45)] blur-3xl animate-blob"
        style={{ animationDelay: "6s" }}
      />

      <div className="pointer-events-none absolute inset-0 hidden md:flex items-center justify-center opacity-60">
        <div className="scene-carousel">
          <div className="carousel-3d">
            {[
              { label: "Focus", t: "rotateY(0deg) translateZ(340px)" },
              { label: "Flow", t: "rotateY(60deg) translateZ(340px)" },
              { label: "Plan", t: "rotateY(120deg) translateZ(340px)" },
              { label: "Ship", t: "rotateY(180deg) translateZ(340px)" },
              { label: "Grow", t: "rotateY(240deg) translateZ(340px)" },
              { label: "Win", t: "rotateY(300deg) translateZ(340px)" },
            ].map((c) => (
              <div key={c.label} className="card-face" style={{ transform: c.t }}>
                {c.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-6 sm:mb-8 flex flex-col items-center text-center">
          {showLogo && <Logo size={72} animated />}
          <h1
            className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight animate-float-up"
            style={{ animationDelay: "0.4s" }}
          >
            <span className="text-gradient">TaskFlow</span>
          </h1>
          <p
            className="mt-2 text-sm text-muted-foreground animate-float-up"
            style={{ animationDelay: "0.55s" }}
          >
            {mode === "login" && "Welcome back. Sign in to continue."}
            {mode === "signup" && "Create your account to get started."}
            {mode === "forgot" && "Enter your email to reset your password."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-strong rounded-3xl p-5 sm:p-7 shadow-xl animate-float-up"
          style={{ animationDelay: "0.7s" }}
        >
          {mode !== "forgot" && (
            <div className="flex rounded-2xl glass-soft p-1 mb-6 gap-1">
              {(["login", "signup"] as Mode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`flex-1 rounded-xl py-2 text-sm font-medium transition ${mode === m ? "gradient-primary text-white shadow" : "hover:bg-white/40"}`}
                >
                  {m === "login" ? "Sign In" : "Sign Up"}
                </button>
              ))}
            </div>
          )}

          {mode === "signup" && (
            <div className="mb-4">
              <Label htmlFor="name" className="text-foreground/80">
                Name
              </Label>
              <div className="relative mt-1.5">
                <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="glass-soft pl-9 text-base"
                />
              </div>
            </div>
          )}

          <div className="mb-4">
            <Label htmlFor="email" className="text-foreground/80">
              Email
            </Label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="glass-soft pl-9 text-base"
                autoComplete="email"
              />
            </div>
          </div>

          {mode !== "forgot" && (
            <div className="mb-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-foreground/80">
                  Password
                </Label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => setMode("forgot")}
                    className="text-xs text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="glass-soft pl-9 text-base"
                  autoComplete="current-password"
                />
              </div>
            </div>
          )}

          <Button
            type="submit"
            disabled={busy}
            className="mt-2 w-full gradient-primary text-white hover:opacity-90 min-h-[44px]"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                {mode === "login" && "Sign In"}
                {mode === "signup" && "Create Account"}
                {mode === "forgot" && "Send Reset Link"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>

          {mode === "forgot" && (
            <div className="mt-4 text-center text-sm">
              <button
                type="button"
                onClick={() => setMode("login")}
                className="font-medium text-primary hover:underline"
              >
                Back to sign in
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
