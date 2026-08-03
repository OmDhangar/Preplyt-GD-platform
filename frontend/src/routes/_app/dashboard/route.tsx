import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { apiGet, apiDelete } from "@/lib/api";
import { PageHeader } from "@/components/brand/PageHeader";
import { LoadingPage } from "@/components/brand/LoadingState";
import { StatCard } from "@/components/brand/StatCard";
import { IconCircle } from "@/components/brand/IconCircle";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Subscription } from "@/lib/types";
import {
  Users,
  ClipboardList,
  CheckCircle2,
  Clock,
  Award,
  CreditCard,
  Calendar,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export const Route = createFileRoute("/_app/dashboard")({
  ssr: false,
  component: DashboardPage,
});

function DashboardPage() {
  const { role } = useAuth();
  return role === "student" ? <StudentDashboard /> : <InstructorDashboard />;
}

interface InstructorStats {
  sessions?: { active: number; completed: number; draft: number; total: number };
  templates?: { total: number; published: number };
  unreadNotifications?: number;
  googleConnected?: boolean;
  upcoming?: { _id: string; title: string; scheduledAt?: string }[];
  recent?: {
    _id: string;
    title: string;
    status: string;
    endedAt?: string;
    avgScore?: number;
  }[];
  chart?: { label: string; sessions: number }[];
}

function InstructorDashboard() {
  const { role } = useAuth();
  const qc = useQueryClient();
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data === "google-connected") {
        qc.invalidateQueries({ queryKey: ["dashboard", "instructor"] });
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [qc]);

  const connectGoogleCalendar = async () => {
    setGoogleLoading(true);
    try {
      const redirectUri = window.location.origin + "/auth/google/callback";
      const { data: resp } = await apiGet<{ authUrl: string }>(`/auth/google/connect-url?redirectUri=${encodeURIComponent(redirectUri)}`);
      
      const width = 550;
      const height = 650;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;
      
      window.open(
        resp.authUrl,
        "Connect Google Calendar",
        `width=${width},height=${height},top=${top},left=${left}`
      );
    } catch (e) {
      toast.error("Failed to initiate Google Calendar connection.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const disconnectGoogleCalendar = async () => {
    if (!confirm("Are you sure you want to disconnect Google Calendar? This will disable automated Google Meet link generation.")) return;
    setGoogleLoading(true);
    try {
      await apiDelete("/auth/google/disconnect");
      toast.success("Google Calendar disconnected successfully.");
      qc.invalidateQueries({ queryKey: ["dashboard", "instructor"] });
    } catch (e) {
      toast.error("Failed to disconnect Google Calendar.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", "instructor"],
    queryFn: async () => (await apiGet<InstructorStats>("/dashboard/instructor")).data,
  });
  if (isLoading) {
    return <LoadingPage title="Loading dashboard" subtitle="Collecting your sessions and stats" />;
  }
  const s = data || {};

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="your sessions at a glance"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={<IconCircle><Users className="h-5 w-5" /></IconCircle>}
          label="Active sessions"
          value={s.sessions?.active ?? 0}
        />
        <StatCard
          icon={<IconCircle tone="amber"><Clock className="h-5 w-5" /></IconCircle>}
          label="Drafts"
          value={s.sessions?.draft ?? 0}
          accent="amber"
        />
        <StatCard
          icon={<IconCircle><CheckCircle2 className="h-5 w-5" /></IconCircle>}
          label="Completed"
          value={s.sessions?.completed ?? 0}
        />
        <StatCard
          icon={<IconCircle><ClipboardList className="h-5 w-5" /></IconCircle>}
          label="Templates"
          value={s.templates?.total ?? 0}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white rounded-2xl border p-5">
          <h2 className="font-display text-lg font-semibold mb-4">
            Sessions overview
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.chart ?? []}>
                <defs>
                  <linearGradient id="barTeal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5eead4" stopOpacity={1} />
                    <stop offset="100%" stopColor="#0d9488" stopOpacity={0.9} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" stroke="#64748b" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis stroke="#64748b" tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip
                  cursor={{ fill: "rgba(20,184,166,0.06)" }}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 8px 24px -12px rgba(15,23,42,0.18)",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="sessions" fill="url(#barTeal)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white rounded-2xl border p-5">
          <h2 className="font-display text-lg font-semibold mb-4">Upcoming</h2>
          <ul className="space-y-3">
            {(s.upcoming ?? []).slice(0, 5).map((u) => (
              <li key={u._id} className="flex items-center gap-3">
                <IconCircle size="sm"><Clock className="h-4 w-4" /></IconCircle>
                <div className="flex-1 min-w-0">
                  <Link
                    to="/sessions/$id"
                    params={{ id: u._id }}
                    className="text-sm font-medium hover:text-accent-teal truncate block"
                  >
                    {u.title}
                  </Link>
                  {u.scheduledAt && (
                    <div className="text-xs text-text-muted-light">
                      {new Date(u.scheduledAt).toLocaleString()}
                    </div>
                  )}
                </div>
              </li>
            ))}
            {!s.upcoming?.length && (
              <li className="text-sm text-text-muted-light">Nothing scheduled.</li>
            )}
          </ul>
        </section>

        <section className="lg:col-span-3 bg-white rounded-2xl border p-5">
          <h2 className="font-display text-lg font-semibold mb-4">Recent sessions</h2>
          <div className="overflow-x-auto w-full">
            <table className="w-full text-sm min-w-[550px]">
              <thead className="text-left text-xs uppercase tracking-wider text-text-muted-light">
                <tr>
                  <th className="py-2">Title</th>
                  <th>Status</th>
                  <th>Ended</th>
                  <th className="text-right">Avg score</th>
                </tr>
              </thead>
              <tbody>
                {(s.recent ?? []).map((r) => (
                  <tr key={r._id} className="border-t">
                    <td className="py-3">
                      <Link to="/sessions/$id" params={{ id: r._id }}
                        className="hover:text-accent-teal">{r.title}</Link>
                    </td>
                    <td className="capitalize">{r.status}</td>
                    <td>{r.endedAt ? new Date(r.endedAt).toLocaleDateString() : "—"}</td>
                    <td className="text-right font-semibold text-accent-teal">
                      {r.avgScore != null ? `${r.avgScore}%` : "—"}
                    </td>
                  </tr>
                ))}
                {!s.recent?.length && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-text-muted-light">
                      No sessions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-3 bg-white rounded-2xl border border-hairline-light p-6 shadow-elegant space-y-4">
          <div className="flex items-center gap-3">
            <IconCircle><Calendar className="h-5 w-5" /></IconCircle>
            <div className="text-left">
              <h2 className="font-display text-lg font-semibold text-text-on-light">Google Meet Integration</h2>
              <p className="text-xs text-text-muted-light">
                Automate Group Discussion meeting generation through the central Google Calendar account.
              </p>
            </div>
          </div>

          <div className="border border-hairline-light rounded-xl p-4 bg-surface-light flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-left">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-text-on-light">Status:</span>
                {s.googleConnected ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ● Connected & Active
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                    ● Disconnected / Inactive
                  </span>
                )}
              </div>
              <p className="text-xs text-text-muted-light">
                {s.googleConnected
                  ? "Central Google Calendar integration is fully active. Meeting links will be generated automatically when GDs start."
                  : "Central Google Calendar integration is currently inactive. Default placeholders will be used."}
              </p>
            </div>

            {role === "admin" && (
              <div className="flex-shrink-0">
                {s.googleConnected ? (
                  <Button
                    variant="outline"
                    onClick={disconnectGoogleCalendar}
                    disabled={googleLoading}
                    className="text-accent-red hover:bg-red-50 hover:text-accent-red border-red-200 text-sm"
                  >
                    {googleLoading ? "Disconnecting..." : "Disconnect Calendar"}
                  </Button>
                ) : (
                  <Button
                    onClick={connectGoogleCalendar}
                    disabled={googleLoading}
                    className="bg-accent-teal hover:bg-accent-teal-bright text-white text-sm"
                  >
                    {googleLoading ? "Connecting..." : "Connect Google Calendar"}
                  </Button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

interface StudentStats {
  assigned?: {
    _id: string;
    title: string;
    status: string;
    paymentStatus?: string;
    scheduledAt?: string;
  }[];
  results?: { sessionId: string; title: string; percentScore: number }[];
  avgScore?: number;
  unreadNotifications?: number;
}

function StudentDashboard() {
  const { data, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard", "student"],
    queryFn: async () => (await apiGet<StudentStats>("/dashboard/student")).data,
  });

  const { data: subData, isLoading: subLoading } = useQuery({
    queryKey: ["subscription", "me"],
    queryFn: async () => {
      try {
        const resp = await apiGet<{ subscription: Subscription }>("/subscriptions/me");
        return resp.data.subscription;
      } catch {
        return null;
      }
    }
  });

  if (statsLoading || subLoading) {
    return <LoadingPage title="Loading dashboard" subtitle="Fetching assigned sessions and results" />;
  }

  const s = data || {};
  const sub = subData || {
    planKey: "free_trial",
    gdCredits: 0,
    piCredits: 0,
    resumeReviewCredits: 0,
    companyIntelAccess: false,
    priorityBooking: false,
    extendedQaAccess: false,
  };

  const planNames: Record<string, string> = {
    free_trial: "Free Trial (No Active Plan)",
    starter: "Starter Package",
    placement_crack: "Placement Crack",
    pro: "Pro Ultimate Pack",
    single_gd: "Single GD Session Pack",
  };

  return (
    <div>
      <PageHeader title="Your dashboard" subtitle="your group discussions" />

      {/* ─── Subscription & Credits Ledger ─── */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 mb-8 border border-white/10 shadow-glow-teal flex flex-col md:flex-row justify-between items-stretch gap-6 relative overflow-hidden text-left">
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-accent-teal/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex-1 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-teal/20 border border-accent-teal/30 text-xs font-semibold text-accent-teal-glow">
              <Sparkles className="h-3.5 w-3.5 text-accent-teal-bright" />
              Active Plan: {planNames[sub.planKey] || sub.planKey}
            </span>
            <h2 className="font-display text-2xl font-bold tracking-tight">Your Prep Credits</h2>
            <p className="text-xs text-slate-300 max-w-md leading-relaxed">
              Use these credits to register for mock GDs and 1-on-1 Personal Interviews with top hiring managers and IIM/IIT mentors.
            </p>
          </div>

          <div className="flex gap-4 sm:gap-6 flex-wrap">
            <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 min-w-[120px] text-center backdrop-blur-sm shadow-inner">
              <span className="block text-2xl font-extrabold text-white">{sub.gdCredits}</span>
              <span className="text-[10px] uppercase font-semibold text-slate-400">GD Mock Credits</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 min-w-[120px] text-center backdrop-blur-sm shadow-inner">
              <span className="block text-2xl font-extrabold text-white">{sub.piCredits}</span>
              <span className="text-[10px] uppercase font-semibold text-slate-400">PI Mock Credits</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3 min-w-[120px] text-center backdrop-blur-sm shadow-inner">
              <span className="block text-2xl font-extrabold text-white">{sub.resumeReviewCredits}</span>
              <span className="text-[10px] uppercase font-semibold text-slate-400">Resume Reviews</span>
            </div>
          </div>
        </div>

        <div className="border-t md:border-t-0 md:border-l border-white/10 pt-6 md:pt-0 md:pl-6 flex flex-col justify-between items-start md:w-80 shrink-0 gap-4">
          <div className="w-full space-y-2.5">
            <span className="text-[10px] font-extrabold text-white/40 uppercase tracking-wider block">
              Plan Features Included
            </span>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center gap-2">
                <span className={sub.companyIntelAccess ? "text-accent-teal-bright" : "text-white/20"}>●</span>
                <span className={sub.companyIntelAccess ? "text-slate-100" : "text-white/40 line-through"}>Company Intel Sessions</span>
              </li>
              <li className="flex items-center gap-2">
                <span className={sub.priorityBooking ? "text-accent-teal-bright" : "text-white/20"}>●</span>
                <span className={sub.priorityBooking ? "text-slate-100" : "text-white/40 line-through"}>Priority Slot Booking</span>
              </li>
              <li className="flex items-center gap-2">
                <span className={sub.extendedQaAccess ? "text-accent-teal-bright" : "text-white/20"}>●</span>
                <span className={sub.extendedQaAccess ? "text-slate-100" : "text-white/40 line-through"}>Extended Mentor Q&A</span>
              </li>
            </ul>
          </div>
          <Link to="/pricing" className="w-full">
            <Button className="w-full bg-accent-teal hover:bg-accent-teal-bright text-white font-semibold text-xs py-5 rounded-xl transition-all duration-300 shadow-glow-teal cursor-pointer">
              Buy / Upgrade Plan
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard
          icon={<IconCircle><Users className="h-5 w-5" /></IconCircle>}
          label="Assigned sessions"
          value={s.assigned?.length ?? 0}
        />
        <StatCard
          icon={<IconCircle><Award className="h-5 w-5" /></IconCircle>}
          label="Average score"
          value={`${s.avgScore ?? 0}%`}
        />
        <StatCard
          icon={<IconCircle tone="amber"><CreditCard className="h-5 w-5" /></IconCircle>}
          label="Pending payments"
          value={s.assigned?.filter((a) => a.paymentStatus === "pending").length ?? 0}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border p-5">
          <h2 className="font-display text-lg font-semibold mb-4">Your sessions</h2>
          <ul className="space-y-3">
            {(s.assigned ?? []).map((a) => (
              <li key={a._id} className="flex items-center gap-3">
                <IconCircle size="sm"><Users className="h-4 w-4" /></IconCircle>
                <div className="flex-1 min-w-0">
                  <Link to="/sessions/$id" params={{ id: a._id }}
                    className="text-sm font-medium hover:text-accent-teal block truncate">
                    {a.title}
                  </Link>
                  <div className="text-xs text-text-muted-light capitalize">
                    {a.status}
                    {a.paymentStatus === "pending" && (
                      <span className="ml-2 inline-block px-2 py-0.5 rounded-full bg-accent-amber/10 text-accent-amber">
                        payment pending
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
            {!s.assigned?.length && (
              <li className="text-sm text-text-muted-light">No sessions yet.</li>
            )}
          </ul>
        </section>
        <section className="bg-white rounded-2xl border p-5">
          <h2 className="font-display text-lg font-semibold mb-4">Published results</h2>
          <ul className="space-y-3">
            {(s.results ?? []).map((r) => (
              <li key={r.sessionId} className="flex items-center gap-3">
                <IconCircle size="sm"><Award className="h-4 w-4" /></IconCircle>
                <div className="flex-1 min-w-0">
                  <Link to="/results/$sessionId" params={{ sessionId: r.sessionId }}
                    className="text-sm font-medium hover:text-accent-teal block truncate">
                    {r.title}
                  </Link>
                </div>
                <span className="font-semibold text-accent-teal">{r.percentScore}%</span>
              </li>
            ))}
            {!s.results?.length && (
              <li className="text-sm text-text-muted-light">No published results yet.</li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
