"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/redirect";
import {
  AuthCard,
  AuthField,
  AuthFooter,
  AuthLegal,
  AuthShell,
  ErrorBanner,
  FormHeading,
  GoogleButton,
  OrDivider,
  SubmitButton,
} from "@/components/auth/auth-ui";

export default function SignInPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [globalErr, setGlobal] = useState("");
  const [nextPath, setNextPath] = useState<string | null>(null);

  useEffect(() => {
    const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    setNextPath(next);
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) router.replace(next ?? "/dashboard");
    });
  }, [supabase, router]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!email) next.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) next.email = "Invalid email address";
    if (!password) next.password = "Password is required";
    else if (password.length < 6) next.password = "At least 6 characters required";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    setGlobal("");
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
      router.push(next ?? "/dashboard");
    } catch (e: unknown) {
      setGlobal(e instanceof Error ? e.message : "Sign in failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ""}`,
      },
    });
  };

  return (
    <AuthShell>
      <AuthCard>
        <FormHeading title="Sign in" subtitle="Sign in to your Subsight account" />
        {globalErr && <ErrorBanner msg={globalErr} />}
        <div className="flex flex-col gap-3">
          <AuthField
            label="Email address"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={setEmail}
            error={errors.email}
            autoComplete="email"
            inputMode="email"
          />
          <AuthField
            label="Password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={setPassword}
            error={errors.password}
            autoComplete="current-password"
          />
          <div className="-mt-1 text-right">
            <Link
              href="/forgot-password"
              className="text-[12.5px] underline-offset-2 hover:underline"
              style={{ color: "var(--green-ink)" }}
            >
              Forgot password?
            </Link>
          </div>
          <SubmitButton label="Sign in" loading={loading} onClick={handleSubmit} />
          <OrDivider />
          <GoogleButton onClick={handleGoogle} />
        </div>
        <AuthFooter>
          <p className="text-center text-[13px]" style={{ color: "var(--text3)" }}>
            Don&apos;t have an account?{" "}
            <Link
              href={nextPath ? `/sign-up?next=${encodeURIComponent(nextPath)}` : "/sign-up"}
              className="font-medium"
              style={{ color: "var(--green-ink)" }}
            >
              Sign up free
            </Link>
          </p>
          <AuthLegal />
        </AuthFooter>
      </AuthCard>
    </AuthShell>
  );
}
