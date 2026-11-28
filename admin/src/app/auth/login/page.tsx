"use client";

import { Post } from "@/hooks/apiUtils";
import { toast } from "react-toastify";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  IoEye,
  IoEyeOff,
  IoLogInOutline,
  IoShieldCheckmark,
  IoSparkles,
} from "react-icons/io5";

const Login: React.FC = () => {
  const router = useRouter();
  const { token, login } = useAuth();

  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [hasMounted, setHasMounted] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  useEffect(() => {
    setHasMounted(true);
    router.prefetch("/dashboard");
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const url = "/api/admin/login";
      const body = { email, password };
      const response: any = await Post(url, body);
      if (response?.success) {
        const token = response?.token;
        const details = response?.user;
        if (token && details) login(token, details);
      } else {
        toast.warn("Access denied. Please contact the administrator.");
      }
    } catch (error: any) {
      console.log("Login error:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!hasMounted || token) return null;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#04060f] text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "radial-gradient(circle at 5% 20%, rgba(135, 122, 255, 0.25), transparent 32%), radial-gradient(circle at 85% 15%, rgba(255, 125, 196, 0.3), transparent 30%), radial-gradient(circle at 40% 70%, rgba(42, 217, 255, 0.18), transparent 35%)",
        }}
      />
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-12 sm:py-20">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 md:flex-row">
          <div className="flex-1 space-y-8 rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur-3xl">
            <div className="flex items-center gap-3">
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.32em] text-white/70">
                Collab Admin
              </span>
              <span className="flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/70">
                <IoShieldCheckmark size={14} />
                Device Trust Lock
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
                Celebrity & Brand Collaboration Control Room
              </h1>
              <p className="max-w-xl text-base text-white/70">
                Enter the command center that keeps influencer drops, VIP brand
                campaigns, payouts, and backstage approvals synchronized in one
                calm view. Purpose-built for producers who manage fast-moving
                collabs.
              </p>
              <div className="flex flex-wrap gap-3 text-sm text-white/70">
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">
                  NDAs & clearances
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">
                  Talent response heatmaps
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">
                  Brand safety rules
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/15 via-white/5 to-transparent p-4 shadow-lg">
                <div className="flex items-center justify-between text-sm text-white/70">
                  <span>Live Deals</span>
                  <span className="text-emerald-300">+18%</span>
                </div>
                <p className="mt-2 text-3xl font-semibold tracking-tight">
                  124
                </p>
                <p className="text-xs text-white/60">
                  Active drops across 42 cities
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-[#2ad9ff14] via-[#ff7dc41a] to-transparent p-4 shadow-lg">
                <div className="flex items-center justify-between text-sm text-white/70">
                  <span>Talent SLA</span>
                  <span className="text-amber-200">22m median</span>
                </div>
                <p className="mt-2 text-3xl font-semibold tracking-tight">
                  98.4%
                </p>
                <p className="text-xs text-white/60">
                  replies under the agreed response time
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.24em] text-white/60">
              <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                SSO + OTP enforced
              </span>
              <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                Audit-ready session trails
              </span>
            </div>
          </div>

          <div className="relative flex-1">
            <div className="absolute inset-4 -z-10 rounded-3xl bg-gradient-to-br from-[#ff7dc4]/15 via-transparent to-[#2ad9ff]/25 blur-3xl" />
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-black/60 p-8 shadow-2xl backdrop-blur-2xl">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_0%,rgba(255,255,255,0.08),transparent_35%),radial-gradient(circle_at_80%_20%,rgba(42,217,255,0.1),transparent_30%)]" />

              <div className="relative flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.28em] text-white/60">
                      Log In
                    </p>
                    <h2 className="text-2xl font-semibold">
                      Access the Collab Console
                    </h2>
                  </div>
                  <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
                    <IoSparkles size={14} />
                    VIP workflow
                  </span>
                </div>
                <p className="text-sm text-white/65">
                  Secure entry for producers and brand partners managing live
                  drops.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="relative mt-8 space-y-6">
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="text-xs font-semibold uppercase tracking-[0.3em] text-white/70"
                  >
                    Email
                  </label>
                  <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition focus-within:border-white/40">
                    <input
                      required
                      id="email"
                      type="email"
                      autoComplete="off"
                      placeholder="producer@collab.studio"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-transparent text-white placeholder:text-white/50 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="password"
                    className="text-xs font-semibold uppercase tracking-[0.3em] text-white/70"
                  >
                    Password
                  </label>
                  <div className="relative rounded-2xl border border-white/10 bg-white/5 px-4 py-3 transition focus-within:border-white/40">
                    <input
                      required
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="off"
                      placeholder="Enter your passphrase"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-transparent pr-10 text-white placeholder:text-white/50 focus:outline-none"
                    />
                    <span
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 cursor-pointer text-white/70 transition hover:text-white"
                    >
                      {showPassword ? (
                        <IoEye size={20} />
                      ) : (
                        <IoEyeOff size={20} />
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-white/60">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-white/30 bg-transparent text-primary focus:ring-offset-0"
                    />
                    Remember this device
                  </label>
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
                    Session encrypted & mirrored
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-[#ff7dc4] via-[#7f5af0] to-[#2ad9ff] px-5 py-3 text-base font-semibold text-white shadow-lg transition duration-200 ${
                    loading ? "opacity-70" : "hover:brightness-110"
                  }`}
                >
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(255,255,255,0.25),transparent_30%)] opacity-60" />
                  <IoLogInOutline size={22} />
                  <span className="relative">
                    {loading ? "Authenticating..." : "Enter Command Center"}
                  </span>
                </button>
              </form>

              <div className="relative mt-6 flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-white/60">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
                  Device fingerprint locked for this session.
                </div>
                <span className="hidden text-white/50 sm:block">
                  Need access? Speak with the showrunner.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
