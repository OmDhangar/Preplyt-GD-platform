import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Footer } from "@/components/layout/Footer";
import { useAuthStore } from "@/lib/auth-store";
import { apiGet } from "@/lib/api";
import type { Session } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { CornerPillBadge } from "@/components/brand/CornerPillBadge";
import { useState, useEffect } from "react";
import { useSubscriptionStore } from "@/lib/subscription-store";
import { getMediaUrl } from "@/lib/utils";
import {
  ArrowRight,
  CheckCircle2,
  Users,
  Award,
  Sparkles,
  Star,
  MessageSquare,
  Calendar,
  ChevronDown,
  Clock,
  User,
  Tag,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LayoutDashboard,
  LogIn,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { NotificationBell } from "@/components/layout/NotificationBell";

export const Route = createFileRoute("/")({
  ssr: false,
  component: LandingPage,
});

const getInitials = (name: string) => {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const mentors = [
  {
    name: "Mr. Abhishek Rishi",
    image: "/instructors/abhishek.png",
    role: "Senior Engineer",
    description: "Mercedes-Benz",
    tags: ["Senior Engineer", "Mercedes-Benz"],
  },
  {
    name: "Ms. Anjali Soni",
    image: "/instructors/anjali.png",
    role: "Associate Manager in Lead Export",
    description: "Vedanta Limited - Sterlite Copper | WESCHOOL Alumni",
    tags: ["Lead Export", "WESCHOOL"],
  },
  {
    name: "Mr. Rushikesh Arande",
    image: "/instructors/rushikesh.png",
    role: "Sr. Manager Strategic Alliances",
    description: "HDFC ERGO | JBIMS Alumni",
    tags: ["Strategic Alliances", "JBIMS"],
  },
  {
    name: "Mr. Yash Sipani",
    image: "/instructors/yash.png",
    role: "Lead Product Manager",
    description: "NPCI | JBIMS Alumni",
    tags: ["Product Manager", "JBIMS"],
  },
  {
    name: "Mr. Medhansh Singh",
    image: "/instructors/medhansh.png",
    role: "Software Engineer",
    description: "Samsung | IIT Alumni",
    tags: ["Software Engineer", "IIT"],
  },
  {
    name: "Mr. Ananth Pai",
    image: "",
    role: "FACTSET",
    description: "Ex-BSE",
    tags: ["GD Facilitation", "MBA Admissions"],
  },
  {
    name: "Mr. Harsh Vakharia",
    image: "",
    role: "APOLLO GLOBAL",
    description: "Financial Analyst",
    tags: ["Leadership", "Personality"],
  },
];

const testimonials = [
  {
    name: "Rohan Sharma",
    college: "Welingkar Institute of Management, Mumbai",
    quote: "The Mock GD was extremely practical and the personalized feedback helped me understand exactly what I needed to improve before placements.",
    rating: 5,
  },
  {
    name: "Priya Patel",
    college: "K J Somaiya Institute of Management",
    quote: "Unlike generic webinars, this session was interactive and every participant received actionable feedback. It genuinely boosted my confidence.",
    rating: 5,
  },
  {
    name: "Amit Verma",
    college: "LBSIM, New Delhi",
    quote: "The mentor’s perspective on interviews and GDs was something I hadn’t experienced before. It felt like actual placement preparation.",
    rating: 5,
  },
  {
    name: "Sneha Iyer",
    college: "NMIMS Mumbai",
    quote: "The mock interview highlighted small mistakes that could have cost me during placements. The feedback was specific and immediately useful.",
    rating: 5,
  },
  {
    name: "Divya Nair",
    college: "IIM Student",
    quote: "The structured feedback after the GD was the biggest differentiator. I left with a clear roadmap instead of generic advice.",
    rating: 5,
  },
];

function LandingPage() {
  const { user, logout } = useAuth();
  const { accessToken } = useAuthStore();
  const navigate = useNavigate();
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const limit = 3;
  const { subscription, fetchSubscription } = useSubscriptionStore();

  useEffect(() => {
    if (user && user.role === "student" && !subscription) {
      fetchSubscription();
    }
  }, [user, subscription, fetchSubscription]);

  const [mentorIndex, setMentorIndex] = useState(0);
  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const [itemsPerView, setItemsPerView] = useState(3);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setItemsPerView(3);
      } else if (window.innerWidth >= 640) {
        setItemsPerView(2);
      } else {
        setItemsPerView(1);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const nextMentor = () => {
    setMentorIndex((prev) => Math.min(prev + 1, mentors.length - itemsPerView));
  };

  const prevMentor = () => {
    setMentorIndex((prev) => Math.max(prev - 1, 0));
  };

  const nextTestimonial = () => {
    setTestimonialIndex((prev) => Math.min(prev + 1, testimonials.length - itemsPerView));
  };

  const prevTestimonial = () => {
    setTestimonialIndex((prev) => Math.max(prev - 1, 0));
  };

  const { data: upcomingData, isLoading: isUpcomingLoading } = useQuery({
    queryKey: ["public-upcoming-sessions", page],
    queryFn: async () => {
      return await apiGet<Session[]>("/sessions/public/upcoming", {
        params: { page, limit, order: "asc" },
      });
    },
  });

  const sessions = upcomingData?.data || [];
  const meta = upcomingData?.meta;
  const totalPages = meta?.totalPages || 1;

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const handleJoinGD = () => {
    navigate({ to: "/upcoming-gds" });
  };

  const handleLogout = async () => {
    await logout();
    navigate({ to: "/auth/login" });
  };

  const handleRegister = (joinCode: string) => {
    if (accessToken) {
      navigate({ to: "/sessions/join/$code", params: { code: joinCode } });
    } else {
      navigate({
        to: "/auth/login",
        search: { redirect: `/sessions/join/${joinCode}` },
      });
    }
  };

  return (
    <div className="min-h-screen bg-bg-dark text-text-on-dark selection:bg-accent-teal/30 select-none">
      {/* ─── Header ─── */}
      <header className="sticky top-0 z-50 bg-bg-dark md:bg-bg-dark/90 md:backdrop-blur-xl text-text-on-dark border-b border-hairline-dark transition-all">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden p-2 -ml-2 rounded-lg text-text-muted-dark hover:text-text-on-dark hover:bg-surface-dark transition cursor-pointer"
              title="Toggle menu"
              aria-label="Toggle menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 group">
              <div className="h-9 w-9 rounded-full bg-gradient-teal flex items-center justify-center font-display text-base font-bold text-white shadow-glow-teal shrink-0">
                PL
              </div>
              <span className="hidden sm:inline-block font-display text-lg tracking-tight">
                Preplyt <span className="text-gradient-teal font-semibold">PL</span>
              </span>
            </Link>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-text-muted-dark">
            <Link to="/upcoming-gds" className="hover:text-text-on-dark transition">Upcoming GDs</Link>
            <Link to="/pricing" className="hover:text-text-on-dark transition">Pricing</Link>
            <Link to="/about-us" className="hover:text-text-on-dark transition">About Us</Link>
            <Link to="/b2b" className="hover:text-text-on-dark transition">For Institutes</Link>
            <a href="#how-it-works" className="hover:text-text-on-dark transition">How it works</a>
            <a href="#mentors" className="hover:text-text-on-dark transition">Meet Mentors</a>
            <a href="#testimonials" className="hover:text-text-on-dark transition">Testimonials</a>
            <a href="#faq" className="hover:text-text-on-dark transition">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                {user.role && (
                  <CornerPillBadge tone="teal" className="hidden sm:inline-flex">{user.role}</CornerPillBadge>
                )}
                <NotificationBell />
                <div className="relative shrink-0">
                  <Link
                    to="/dashboard"
                    className={`h-8 w-8 rounded-full overflow-hidden flex items-center justify-center border bg-surface-dark hover:border-accent-teal transition cursor-pointer shrink-0 ${
                      subscription && subscription.planKey !== "free_trial"
                        ? "ring-2 ring-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)] border-amber-400"
                        : "border-hairline-dark"
                    }`}
                    title="Dashboard"
                  >
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="text-xs font-bold text-text-on-dark font-display">
                        {getInitials(user.name)}
                      </span>
                    )}
                  </Link>
                  {subscription && subscription.planKey !== "free_trial" && (
                    <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 bg-amber-500 rounded-full border border-bg-dark flex items-center justify-center text-[8px] text-white font-extrabold shadow-glow-teal pointer-events-none" title={`${subscription.planKey.toUpperCase()} Member`}>
                      ★
                    </span>
                  )}
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-text-muted-dark hover:text-text-on-dark hover:bg-surface-dark transition cursor-pointer"
                  title="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <Link to="/auth/login">
                <Button variant="outline" className="border-white/10 hover:border-white/20 text-white bg-white/5 hover:bg-white/10 px-3 py-3 sm:px-5 sm:py-5 text-sm font-medium flex items-center justify-center gap-2">
                  <span className="hidden sm:inline">Login / Register</span>
                  <LogIn className="h-4 w-4 shrink-0 sm:hidden" />
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {menuOpen && (
          <div className="fixed inset-0 z-50 flex justify-end md:hidden">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setMenuOpen(false)}
            />
            {/* Drawer */}
            <div className="relative w-64 max-w-xs bg-bg-dark h-full p-6 border-l border-hairline-dark flex flex-col gap-6 text-left shadow-2xl animate-in slide-in-from-right duration-200">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-white text-lg">Menu</span>
                <button
                  onClick={() => setMenuOpen(false)}
                  className="p-1 rounded-lg text-text-muted-dark hover:text-text-on-dark hover:bg-surface-dark cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex flex-col gap-4 text-base font-medium text-text-muted-dark">
                <Link to="/" onClick={() => setMenuOpen(false)} className="hover:text-text-on-dark transition">Home</Link>
                <Link to="/upcoming-gds" onClick={() => setMenuOpen(false)} className="hover:text-text-on-dark transition">Upcoming GDs</Link>
                <Link to="/pricing" onClick={() => setMenuOpen(false)} className="hover:text-text-on-dark transition">Pricing</Link>
                <Link to="/about-us" onClick={() => setMenuOpen(false)} className="hover:text-text-on-dark transition">About Us</Link>
                <Link to="/b2b" onClick={() => setMenuOpen(false)} className="hover:text-text-on-dark transition">For Institutes</Link>
                <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="hover:text-text-on-dark transition">How it works</a>
                <a href="#mentors" onClick={() => setMenuOpen(false)} className="hover:text-text-on-dark transition">Meet Mentors</a>
                <a href="#testimonials" onClick={() => setMenuOpen(false)} className="hover:text-text-on-dark transition">Testimonials</a>
                <a href="#faq" onClick={() => setMenuOpen(false)} className="hover:text-text-on-dark transition">FAQ</a>
              </nav>
            </div>
          </div>
        )}
      </header>

      {/* ─── Hero Section ─── */}
      <section className="relative pt-10 pb-20 lg:pt-20 lg:pb-32 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(20,184,166,0.15),transparent_45%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent-teal/10 border border-accent-teal/20 text-accent-teal text-xs font-semibold uppercase tracking-wider animate-pulse">
              <Sparkles className="h-3.5 w-3.5" /> LIVE GD Practice Session Room
            </div>
            <h1 className="font-display text-5xl sm:text-6xl font-bold text-white tracking-tight leading-[1.1]">
              Practice GDs +<br />
              Mock PIs with<br />
              <span className="text-gradient-teal font-extrabold">Industry Mentors.</span>
            </h1>
            <p className="text-base sm:text-lg text-text-muted-dark max-w-xl leading-relaxed">
              Practice Group Discussions and Mock Personal Interviews with senior business leaders. Receive real-time evaluations, customized scorecards, and structured feedback metrics.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Button onClick={handleJoinGD} className="bg-accent-teal hover:bg-accent-teal-bright text-white shadow-glow-teal px-8 py-6 text-base font-semibold">
                Join Upcoming GD
              </Button>
              <Link to="/b2b">
                <Button variant="outline" className="border-white/10 text-white bg-white/5 hover:bg-white/10 px-8 py-6 text-base font-semibold">
                  Partner with us
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="absolute -inset-1 rounded-2xl bg-gradient-teal/30 opacity-70 blur-xl pointer-events-none" />
            <div className="relative bg-surface-dark/70 border border-white/10 rounded-2xl p-6 shadow-2xl backdrop-blur-xl space-y-6 text-left">
              <div className="flex items-center justify-between border-b border-white/5 pb-4">
                <div>
                  <h3 className="font-display font-semibold text-white">Feedback Report</h3>
                  <p className="text-xs text-text-muted-dark">MBA GD Admission Practice</p>
                </div>
                <span className="px-2 py-1 rounded bg-accent-teal/20 text-accent-teal text-[10px] font-bold uppercase tracking-wider">
                  Live Status
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-white/80">Communication Skills</span>
                    <span className="text-accent-teal font-semibold">9.0/10</span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-accent-teal rounded-full" style={{ width: "90%" }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-white/80">Leadership & Initiative</span>
                    <span className="text-accent-teal font-semibold">8.5/10</span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-accent-teal rounded-full" style={{ width: "85%" }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-white/80">Active Listening</span>
                    <span className="text-accent-teal font-semibold">9.5/10</span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-accent-teal rounded-full" style={{ width: "95%" }}></div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4">
                <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                  <div className="text-xs text-text-muted-dark">Current Score</div>
                  <div className="text-2xl font-bold text-white mt-1">45/50</div>
                </div>
                <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                  <div className="text-xs text-text-muted-dark">Confidence Level</div>
                  <div className="text-2xl font-bold text-white mt-1">92%</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ─── Stats Bar ─── */}
      <section className="bg-surface-dark border-y border-white/5 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap justify-center gap-12 sm:gap-24 text-center">
          <div className="space-y-1 min-w-[150px]">
            <div className="text-4xl font-extrabold text-white">400+</div>
            <div className="text-xs text-text-muted-dark uppercase tracking-wider font-semibold">Active Students</div>
          </div>
          <div className="space-y-1 min-w-[150px]">
            <div className="text-4xl font-extrabold text-white">4.8★</div>
            <div className="text-xs text-text-muted-dark uppercase tracking-wider font-semibold">Mentor Ratings</div>
          </div>
        </div>
      </section>

      {/* ─── How it works Section ─── */}
      <section id="how-it-works" className="py-20 lg:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-16">
          <div className="space-y-4">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              How it works
            </h2>
            <p className="text-text-muted-dark max-w-xl mx-auto">
              PrepLyt offers a structured approach to master Group Discussions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-surface-dark/40 border border-white/5 rounded-2xl p-8 space-y-4 hover:border-accent-teal/20 transition text-left relative overflow-hidden group">
              <div className="absolute right-6 top-6 text-6xl font-extrabold text-white/5 group-hover:text-accent-teal/5 transition">01</div>
              <div className="h-12 w-12 rounded-xl bg-accent-teal/10 flex items-center justify-center text-accent-teal">
                <Calendar className="h-6 w-6" />
              </div>
              <h3 className="font-display font-semibold text-lg text-white">Book a Live Slot</h3>
              <p className="text-sm text-text-muted-dark">
                Choose from a range of upcoming topics scheduled by industry mentors. Complete payment to secure your seat.
              </p>
            </div>

            <div className="bg-surface-dark/40 border border-white/5 rounded-2xl p-8 space-y-4 hover:border-accent-teal/20 transition text-left relative overflow-hidden group">
              <div className="absolute right-6 top-6 text-6xl font-extrabold text-white/5 group-hover:text-accent-teal/5 transition">02</div>
              <div className="h-12 w-12 rounded-xl bg-accent-teal/10 flex items-center justify-center text-accent-teal">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="font-display font-semibold text-lg text-white">Participate & Perform</h3>
              <p className="text-sm text-text-muted-dark">
                Join the live Google Meet room with your peers. Take part in the discussions while your mentor moderates.
              </p>
            </div>

            <div className="bg-surface-dark/40 border border-white/5 rounded-2xl p-8 space-y-4 hover:border-accent-teal/20 transition text-left relative overflow-hidden group">
              <div className="absolute right-6 top-6 text-6xl font-extrabold text-white/5 group-hover:text-accent-teal/5 transition">03</div>
              <div className="h-12 w-12 rounded-xl bg-accent-teal/10 flex items-center justify-center text-accent-teal">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="font-display font-semibold text-lg text-white">Improve with Feedback</h3>
              <p className="text-sm text-text-muted-dark">
                Get a comprehensive scorecard with custom rubric parameters, numeric grades, and overall written feedback notes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Upcoming Live GD Sessions (Swapped to be above Mentors) ─── */}
      <section id="live-gds" className="py-20 bg-surface-dark/30 border-y border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-16">
          <div className="space-y-4">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              Upcoming Live GD Sessions
            </h2>
            <p className="text-text-muted-dark max-w-xl mx-auto">
              Book a live seat in our upcoming sessions to practice under real testing environments.
            </p>
          </div>

          {isUpcomingLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-surface-dark/40 border border-white/5 rounded-2xl p-6 space-y-4 animate-pulse h-80 text-left">
                  <div className="h-4 bg-white/10 rounded w-1/3" />
                  <div className="h-6 bg-white/10 rounded w-3/4" />
                  <div className="h-4 bg-white/10 rounded w-5/6" />
                  <div className="h-10 bg-white/10 rounded-xl w-full mt-6" />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {sessions.map((s) => (
                  <div
                    key={s._id}
                    className="bg-surface-dark/40 border border-white/5 rounded-2xl p-6 flex flex-col justify-between hover:border-accent-teal/40 transition duration-300 shadow-xl relative"
                  >
                    <div className="space-y-4 text-left">
                      <div className="flex items-start justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${s.status === "active"
                          ? "bg-accent-teal/10 text-accent-teal"
                          : s.status === "completed"
                            ? "bg-white/10 text-text-muted-dark"
                            : "bg-amber-500/10 text-amber-500"
                          }`}>
                          {s.status === "active" ? "LIVE NOW" : s.status === "completed" ? "Completed" : "Upcoming"}
                        </span>
                        <CornerPillBadge tone={s.requiresPayment ? "amber" : "teal"}>
                          {s.requiresPayment && s.sessionFee ? `${s.sessionFee.currency} ${s.sessionFee.amount}` : "Free"}
                        </CornerPillBadge>
                      </div>

                      {s.posterUrl && (
                        <div className="w-full h-auto rounded-xl overflow-hidden mb-4 border border-white/10 shrink-0">
                          <img src={getMediaUrl(s.posterUrl)} alt={s.title} className="w-full h-auto animate-fade-in" />
                        </div>
                      )}

                      <div className="space-y-1">
                        <h3 className="font-display font-bold text-xl text-white line-clamp-1">
                          {s.title}
                        </h3>
                        {s.topic && (
                          <p className="text-xs text-accent-teal font-medium line-clamp-1">
                            Topic: {s.topic}
                          </p>
                        )}
                      </div>

                      {s.description && (
                        <p className="text-sm text-text-muted-dark line-clamp-2 leading-relaxed">
                          {s.description}
                        </p>
                      )}

                      <div className="text-xs text-text-muted-dark space-y-2 pt-2 border-t border-white/5">
                        {s.scheduledAt && (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-accent-teal" />
                            <span>{new Date(s.scheduledAt).toLocaleString()}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-accent-teal" />
                          <span>{s.durationMins || 30} Mins Duration</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <User className="h-3.5 w-3.5 text-accent-teal" />
                          <span>Facilitator: {s.instructorId?.name || "Expert Mentor"}</span>
                        </div>
                        {s.tags && s.tags.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap pt-1">
                            <Tag className="h-3 w-3 text-accent-teal shrink-0" />
                            <div className="flex gap-1 flex-wrap">
                              {s.tags.map((tag: string) => (
                                <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-white/70">
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-6 mt-6 border-t border-white/5">
                      {s.status === "completed" ? (
                        <Button
                          disabled
                          className="w-full bg-white/5 text-white/30 border border-white/5 cursor-not-allowed font-semibold py-5"
                        >
                          Completed
                        </Button>
                      ) : (
                        <Button
                          onClick={() => handleRegister(s.joinCode || "")}
                          className="w-full bg-accent-teal hover:bg-accent-teal-bright text-white shadow-glow-teal font-semibold py-5 cursor-pointer"
                        >
                          Register to Join
                        </Button>
                      )}
                    </div>
                  </div>
                ))}

                {!sessions.length && (
                  <div className="col-span-full text-center py-16 bg-surface-dark/20 border border-white/5 border-dashed rounded-2xl">
                    <p className="text-text-muted-dark">No live or upcoming GD sessions currently scheduled.</p>
                  </div>
                )}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                    disabled={page === 1}
                    className="border-white/10 hover:border-white/20 text-white bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-white/5 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                  </Button>
                  <span className="text-sm font-medium text-text-muted-dark">
                    Page <span className="text-white">{page}</span> of <span className="text-white">{totalPages}</span>
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                    disabled={page === totalPages || !meta?.hasNext}
                    className="border-white/10 hover:border-white/20 text-white bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-white/5 cursor-pointer"
                  >
                    Next <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ─── Meet Your Mentors (Swapped to be below live-gds) ─── */}
      <section id="mentors" className="py-20 lg:py-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div className="space-y-4 text-left">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Meet Your Mentors
              </h2>
              <p className="text-text-muted-dark max-w-xl">
                Our sessions are moderated by seasoned facilitators and academic experts.
              </p>
            </div>
            {/* Carousel Navigation Buttons */}
            <div className="flex items-center gap-2 self-end">
              <button
                type="button"
                onClick={prevMentor}
                disabled={mentorIndex === 0}
                className="p-3 rounded-xl border border-white/5 bg-surface-dark hover:border-accent-teal/40 disabled:opacity-40 disabled:hover:border-white/5 transition text-white cursor-pointer"
                aria-label="Previous mentor"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={nextMentor}
                disabled={mentorIndex >= mentors.length - itemsPerView}
                className="p-3 rounded-xl border border-white/5 bg-surface-dark hover:border-accent-teal/40 disabled:opacity-40 disabled:hover:border-white/5 transition text-white cursor-pointer"
                aria-label="Next mentor"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden w-full px-1">
            <div
              className="flex transition-transform duration-500 ease-in-out"
              style={{
                transform: `translateX(-${mentorIndex * (100 / itemsPerView)}%)`,
              }}
            >
              {mentors.map((mentor, idx) => (
                <div
                  key={idx}
                  style={{ width: `${100 / itemsPerView}%` }}
                  className="shrink-0 px-3"
                >
                  <div className="bg-surface-dark/40 border border-white/5 rounded-2xl overflow-hidden hover:border-accent-teal/40 transition duration-300 shadow-xl flex flex-col h-full text-center p-6 space-y-6">
                    {/* Avatar */}
                    <div className="flex justify-center shrink-0">
                      {mentor.image ? (
                        <div className="h-28 w-28 rounded-full overflow-hidden border-2 border-accent-teal/30 bg-bg-dark shadow-lg">
                          <img
                            src={mentor.image}
                            alt={mentor.name}
                            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                          />
                        </div>
                      ) : (
                        <div className="h-28 w-28 rounded-full bg-gradient-teal flex items-center justify-center text-3xl font-bold text-white shadow-glow-teal font-display shadow-lg animate-fade-in">
                          {getInitials(mentor.name)}
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <h4 className="font-display font-bold text-lg text-white">
                          {mentor.name}
                        </h4>
                        <p className="text-xs text-accent-teal font-semibold">
                          {mentor.role}
                        </p>
                        <p className="text-sm text-text-muted-dark leading-relaxed line-clamp-3">
                          {mentor.description}
                        </p>
                      </div>

                      <div className="flex gap-2 flex-wrap justify-center">
                        {mentor.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] px-2.5 py-1 rounded bg-white/5 text-white/70"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── Testimonials Section ─── */}
      <section id="testimonials" className="py-20 bg-surface-dark/10 border-t border-white/5 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div className="space-y-4 text-left">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Loved by Students
              </h2>
              <p className="text-text-muted-dark max-w-xl">
                See how PrepLyt has helped students crack their group discussions and placement interviews.
              </p>
            </div>
            {/* Carousel Navigation Buttons */}
            <div className="flex items-center gap-2 self-end">
              <button
                type="button"
                onClick={prevTestimonial}
                disabled={testimonialIndex === 0}
                className="p-3 rounded-xl border border-white/5 bg-surface-dark hover:border-accent-teal/40 disabled:opacity-40 disabled:hover:border-white/5 transition text-white cursor-pointer"
                aria-label="Previous testimonial"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={nextTestimonial}
                disabled={testimonialIndex >= testimonials.length - itemsPerView}
                className="p-3 rounded-xl border border-white/5 bg-surface-dark hover:border-accent-teal/40 disabled:opacity-40 disabled:hover:border-white/5 transition text-white cursor-pointer"
                aria-label="Next testimonial"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden w-full px-1">
            <div
              className="flex transition-transform duration-500 ease-in-out"
              style={{
                transform: `translateX(-${testimonialIndex * (100 / itemsPerView)}%)`,
              }}
            >
              {testimonials.map((t, idx) => (
                <div
                  key={idx}
                  style={{ width: `${100 / itemsPerView}%` }}
                  className="shrink-0 px-3"
                >
                  <div className="bg-surface-dark/40 border border-white/5 rounded-2xl overflow-hidden hover:border-accent-teal/40 transition duration-300 shadow-xl flex flex-col h-full text-center p-6 space-y-6">
                    {/* Avatar */}
                    <div className="flex justify-center shrink-0">
                      <div className="h-20 w-20 rounded-full bg-gradient-teal flex items-center justify-center text-xl font-bold text-white shadow-glow-teal font-display shadow-lg">
                        {getInitials(t.name)}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <h4 className="font-display font-bold text-lg text-white">
                            {t.name}
                          </h4>
                          <p className="text-xs text-accent-teal font-semibold">
                            {t.college}
                          </p>
                        </div>

                        {/* Stars */}
                        <div className="flex justify-center items-center gap-1 text-amber-500">
                          {[...Array(t.rating)].map((_, i) => (
                            <Star key={i} className="h-4 w-4 fill-amber-500 stroke-none" />
                          ))}
                        </div>

                        {/* Quote */}
                        <p className="text-sm text-text-muted-dark leading-relaxed italic">
                          "{t.quote}"
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── FAQ Section ─── */}
      <section id="faq" className="py-20 bg-surface-dark/20 border-t border-white/5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-4">
            <h2 className="font-display text-3xl font-bold text-white">Frequently Asked Questions</h2>
            <p className="text-text-muted-dark">Everything you need to know about our evaluation process.</p>
          </div>

          <div className="space-y-4">
            {[
              {
                q: "How do I participate in a Group Discussion?",
                a: "Simply sign up as a student, browse the upcoming live GD sessions, enroll or pay if required, and check your dashboard. You will see a join code or room link to enter the live evaluation room on Google Meet.",
              },
              {
                q: "How are student results evaluated?",
                a: "Our templates evaluate core GD performance criteria like Communication, Knowledge, Listening, and Leadership. Mentors grade these live during the video call and publish final score reports.",
              },
              {
                q: "Can instructors customize the rubrics?",
                a: "Yes! Instructors get a dedicated dashboard to build custom criteria, specify weights, create evaluation templates, and even add new scoring fields in real time during evaluation.",
              },
            ].map((faq, index) => (
              <div key={index} className="bg-surface-dark/40 border border-white/5 rounded-2xl overflow-hidden">
                <button
                  onClick={() => toggleFaq(index)}
                  className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 font-display font-medium text-white hover:bg-white/5 transition"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`h-4 w-4 text-text-muted-dark transition-transform ${activeFaq === index ? "rotate-180 text-accent-teal" : ""}`} />
                </button>
                {activeFaq === index && (
                  <div className="px-6 pb-6 text-sm text-text-muted-dark leading-relaxed animate-fade-in">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <Footer />
    </div>
  );
}
