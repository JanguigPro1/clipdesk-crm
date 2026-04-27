import { useState } from "react";
import { useApp } from "../store/AppContext";
import { Button, Input } from "../components/ui";
import { Icon } from "../components/Icons";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@clipdesk.io", password: "admin123" },
  { label: "Manager", email: "manager@clipdesk.io", password: "manager123" },
  { label: "Editor", email: "youssef@clipdesk.io", password: "editor123" },
];

export default function Login() {
  const { login } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const r = await login(email, password);
    setLoading(false);
    if (!r.ok) setError(r.error || "Login failed");
  };

  const quickFill = (a: typeof DEMO_ACCOUNTS[number]) => {
    setEmail(a.email);
    setPassword(a.password);
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex items-center justify-center p-4">
      {/* Decorative background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950" />
        <div className="absolute -top-32 -left-20 h-96 w-96 rounded-full bg-blue-400/30 blur-3xl dark:bg-blue-600/20" />
        <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/10" />
        <div
          className="absolute inset-0 opacity-[0.04] dark:opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
      </div>

      <div className="w-full max-w-5xl grid lg:grid-cols-2 gap-8 items-center">
        {/* Left: Branding */}
        <div className="hidden lg:block fade-in">
          <div className="flex items-center gap-2.5 mb-8">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
              <Icon.Logo width={22} height={22} />
            </div>
            <div>
              <div className="text-xl font-semibold tracking-tight text-slate-900 dark:text-white">
                ClipDesk
              </div>
              <div className="text-xs text-slate-500">
                Video editing agency CRM
              </div>
            </div>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
            Run your Fiverr video studio like a{" "}
            <span className="bg-gradient-to-r from-blue-600 to-emerald-500 bg-clip-text text-transparent">
              real agency.
            </span>
          </h1>
          <p className="mt-4 text-slate-600 dark:text-slate-300 max-w-md">
            Track every order, every editor, every deadline. Catch delays before
            clients do — and grow revenue with confidence.
          </p>

          <div className="mt-8 space-y-3">
            {[
              "Real-time order pipeline & delay alerts",
              "Editor performance & workload analytics",
              "Role-based access for your whole team",
            ].map((f) => (
              <div key={f} className="flex items-start gap-2.5 text-sm">
                <span className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                  <Icon.Check width={12} height={12} />
                </span>
                <span className="text-slate-700 dark:text-slate-200">{f}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Login form */}
        <div className="glass-strong rounded-2xl shadow-xl p-8 fade-in">
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
              <Icon.Logo width={20} height={20} />
            </div>
            <span className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              ClipDesk
            </span>
          </div>

          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
            Sign in to your workspace
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Accounts are provisioned by your admin.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <Input
              label="Email"
              type="email"
              placeholder="you@studio.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            {error && (
              <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-lg px-3 py-2">
                {error}
              </div>
            )}
            <Button type="submit" loading={loading} className="w-full" size="lg">
              Sign in
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200/70 dark:border-slate-700/60">
            <p className="text-xs uppercase tracking-wider text-slate-500 mb-2.5">
              Demo accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  onClick={() => quickFill(a)}
                  className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all text-left group"
                >
                  <div className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    {a.label}
                  </div>
                  <div className="text-slate-500 truncate">{a.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
