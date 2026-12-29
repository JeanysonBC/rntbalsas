import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";

import logoAsset from "@/assets/logo-nosso-tempero.webp.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — Restaurante Nosso Tempero" },
      { name: "description", content: "Acesso à área administrativa do Restaurante Nosso Tempero." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function GoogleLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ width: 18, height: 18 }}
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

// Google's light theme, required by its branding rules.
const PROVIDER_BUTTON_STYLE = {
  backgroundColor: "#FFFFFF",
  border: "1px solid #747775",
  color: "#1F1F1F",
} as const;

function AuthPage() {
  const navigate = useNavigate();
  const { loading, session } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && session) void navigate({ to: "/admin" });
  }, [loading, session, navigate]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) toast.error("E-mail ou senha incorretos.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (error) toast.error("Não foi possível criar a conta.", { description: error.message });
        else if (!data.session) {
          setNotice("Enviamos um link de confirmação para o seu e-mail. Abra-o para ativar a conta.");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) toast.error("Não foi possível enviar o e-mail.", { description: error.message });
        else setNotice("Enviamos um link para redefinir a senha. Confira o seu e-mail.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleOAuth(provider: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) toast.error("Não foi possível entrar. Tente novamente.");
  }

  const title =
    mode === "signin" ? "Entrar" : mode === "signup" ? "Criar conta" : "Recuperar senha";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-warm">
        <Link to="/" className="mx-auto block w-fit">
          <img src={logoAsset.url} alt="Restaurante Nosso Tempero" width={112} height={112} className="size-28" />
        </Link>
        <h1 className="mt-4 text-center text-2xl font-bold text-primary">{title}</h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">Área administrativa</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {mode !== "forgot" ? (
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          ) : null}
          {notice ? (
            <p role="status" className="rounded-md bg-secondary p-3 text-sm">
              {notice}
            </p>
          ) : null}
          <Button type="submit" className="w-full" disabled={busy}>
            {mode === "signin" ? "Entrar" : mode === "signup" ? "Criar conta" : "Enviar link"}
          </Button>
        </form>

        <div className="mt-4 flex flex-col items-center gap-2 text-sm">
          {mode === "signin" ? (
            <>
              <button type="button" className="text-primary hover:underline" onClick={() => setMode("forgot")}>
                Esqueci minha senha
              </button>
              <button type="button" className="text-primary hover:underline" onClick={() => setMode("signup")}>
                Criar uma conta
              </button>
            </>
          ) : (
            <button type="button" className="text-primary hover:underline" onClick={() => setMode("signin")}>
              Já tenho conta
            </button>
          )}
        </div>

        {!import.meta.env.VITE_STATIC && (
          <>
        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          ou
          <span className="h-px flex-1 bg-border" />
        </div>

        <div className="space-y-3">
          <Button
            type="button"
            variant="outline"
            className="h-10 w-full gap-2.5 px-3 hover:opacity-90"
            style={PROVIDER_BUTTON_STYLE}
            onClick={() => handleOAuth("google")}
          >
            <GoogleLogo />
            Continuar com o Google
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-10 w-full gap-2.5 px-3 hover:opacity-90"
            style={PROVIDER_BUTTON_STYLE}
            onClick={() => handleOAuth("lovable")}
          >
            <LovableMark className="size-[18px]" />
            Continuar com Lovable
          </Button>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
