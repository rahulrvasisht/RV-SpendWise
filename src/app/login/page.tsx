"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Wallet, Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setMessage("");

    console.log("RV SpendWise: Authentication form submitted");

    try {
      const supabase = createClient();

      console.log("RV SpendWise: Supabase client initialized");

      const cleanEmail = email.trim().toLowerCase();

      if (!cleanEmail || !password) {
        throw new Error("Please enter your email and password.");
      }

      if (isSignup) {
        console.log("RV SpendWise: Creating account");

        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });

        if (error) throw error;

        console.log("RV SpendWise: Signup response received");

        if (!data.session) {
          setMessage(
            "Account created successfully! Please check your email to confirm your account, then sign in.",
          );

          setIsSignup(false);
          setPassword("");
          return;
        }

        console.log("RV SpendWise: Signup session created");
      } else {
        console.log("RV SpendWise: Signing in");

        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) throw error;

        if (!data.session || !data.user) {
          throw new Error(
            "Login completed but no authentication session was returned.",
          );
        }

        console.log("RV SpendWise: Login successful");
      }

      setMessage("Login successful! Opening your dashboard...");

      window.location.assign("/");
    } catch (error: unknown) {
      console.error("RV SpendWise authentication error:", error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.";

      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  function toggleAuthMode() {
    if (loading) return;

    setIsSignup((previous) => !previous);
    setMessage("");
    setPassword("");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090f] px-4 py-8 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#13131d] p-8 shadow-2xl">
        {/* Logo and Heading */}

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 text-xl font-bold shadow-lg shadow-violet-600/20">
            RV
          </div>

          <h1 className="text-2xl font-bold">RV SpendWise</h1>

          <p className="mt-2 text-sm text-gray-400">
            {isSignup
              ? "Create your account"
              : "Welcome back! Sign in to continue"}
          </p>
        </div>

        {/* Authentication Form */}

        <form onSubmit={handleAuth} className="space-y-5">
          {/* Email */}

          <div>
            <label htmlFor="email" className="mb-2 block text-sm text-gray-300">
              Email address
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#09090f] px-4 transition focus-within:border-violet-500">
              <Mail size={18} className="shrink-0 text-gray-400" />

              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                disabled={loading}
                className="w-full bg-transparent py-3 text-white outline-none placeholder:text-gray-600"
              />
            </div>
          </div>

          {/* Password */}

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm text-gray-300"
            >
              Password
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#09090f] px-4 transition focus-within:border-violet-500">
              <Lock size={18} className="shrink-0 text-gray-400" />

              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={isSignup ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 6 characters"
                disabled={loading}
                className="w-full bg-transparent py-3 text-white outline-none placeholder:text-gray-600"
              />

              <button
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                className="text-gray-400 transition hover:text-white"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Status Message */}

          {message && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg border border-violet-500/20 bg-violet-500/10 p-3 text-sm text-violet-300 break-words"
            >
              {message}
            </div>
          )}

          {/* Submit Button */}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-3 font-semibold text-white transition hover:bg-violet-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={19} className="animate-spin" />
                Please wait...
              </>
            ) : (
              <>
                <Wallet size={19} />

                {isSignup ? "Create Account" : "Sign In"}
              </>
            )}
          </button>
        </form>

        {/* Switch Login / Signup */}

        <p className="mt-6 text-center text-sm text-gray-400">
          {isSignup ? "Already have an account?" : "New to RV SpendWise?"}

          <button
            type="button"
            disabled={loading}
            onClick={toggleAuthMode}
            className="ml-2 font-semibold text-violet-400 transition hover:text-violet-300 disabled:opacity-50"
          >
            {isSignup ? "Sign In" : "Create Account"}
          </button>
        </p>

        {/* Footer */}

        <p className="mt-8 text-center text-xs text-gray-600">
          RV SpendWise · Manage your money smarter
        </p>
      </div>
    </main>
  );
}
