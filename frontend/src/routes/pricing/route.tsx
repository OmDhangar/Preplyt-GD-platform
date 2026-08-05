import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Footer } from "@/components/layout/Footer";
import { useAuthStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";
import { CornerPillBadge } from "@/components/brand/CornerPillBadge";
import { useState, useEffect } from "react";
import { useSubscriptionStore } from "@/lib/subscription-store";
import {
  CheckCircle2,
  Sparkles,
  Star,
  Menu,
  X,
  LogIn,
  LogOut,
  ChevronLeft,
  Award,
  Users,
  Briefcase,
  HelpCircle,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { toast } from "sonner";
import { apiPost } from "@/lib/api";
import { openRazorpay } from "@/lib/razorpay";

export const Route = createFileRoute("/pricing")({
  ssr: false,
  component: PricingPage,
});

const getInitials = (name: string) => {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

function PricingPage() {
  const { user, logout } = useAuth();
  const { accessToken } = useAuthStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const { subscription, fetchSubscription } = useSubscriptionStore();

  useEffect(() => {
    if (user && user.role === "student" && !subscription) {
      fetchSubscription();
    }
  }, [user, subscription, fetchSubscription]);

  const handleLogout = async () => {
    await logout();
    navigate({ to: "/auth/login" });
  };

  const mapNameToKey = (name: string): string => {
    switch (name.toLowerCase()) {
      case "kickstart":
      case "starter":
        return "starter";
      case "accelerator":
      case "placement crack":
        return "placement_crack";
      case "elite 50":
      case "pro":
        return "pro";
      case "single gd session":
      case "single_gd":
        return "single_gd";
      default:
        return "single_gd";
    }
  };

  const handlePlanSelection = async (planName: string, price: string) => {
    if (!accessToken || !user) {
      toast.info("Please login or register to purchase a plan.");
      navigate({
        to: "/auth/login",
        search: { redirect: "/pricing" },
      });
      return;
    }

    const planKey = mapNameToKey(planName);

    try {
      toast.loading(`Initiating order for ${planName} plan...`, { id: "checkout" });

      const order = await apiPost<{
        paymentId: string;
        orderId: string;
        amount: number;
        currency: string;
        key?: string;
        planName: string;
      }>("/payments/order/plan", { planKey });

      toast.dismiss("checkout");

      await openRazorpay({
        order: {
          key: order.key,
          orderId: order.orderId,
          amount: order.amount,
          currency: order.currency,
        },
        user: {
          name: user.name,
          email: user.email,
        },
        description: `${order.planName} Plan Purchase`,
        onSuccess: async (rzpRes) => {
          toast.loading("Verifying payment transaction...", { id: "verify" });
          try {
            await apiPost("/payments/verify/plan", {
              paymentId: order.paymentId,
              orderId: rzpRes.razorpay_order_id,
              razorpayPaymentId: rzpRes.razorpay_payment_id,
              razorpaySignature: rzpRes.razorpay_signature,
            });
            toast.success("Payment verified! Subscription activated.", { id: "verify" });
            navigate({ to: "/dashboard" });
          } catch (err: any) {
            toast.error(err.message || "Payment verification failed.", { id: "verify" });
          }
        },
        onDismiss: () => {
          toast.error("Checkout cancelled.");
        }
      });
    } catch (err: any) {
      toast.error(err.message || "Could not initiate payment order.", { id: "checkout" });
    }
  };

  interface HighlightedFeature {
    text: string;
    highlight: boolean;
    highlightTitle: string;
    highlightDesc: string;
    highlightColor: "amber" | "teal";
  }

  type FeatureType = string | HighlightedFeature;

  interface Plan {
    name: string;
    badge: string;
    ribbon?: string;
    price: string;
    period: string;
    description: string;
    cta: string;
    features: FeatureType[];
    popular: boolean;
  }

  const plans: Plan[] = [
    {
      name: "Kickstart",
      badge: "FOR BEGINNERS",
      price: "249",
      period: "One time • No subscription",
      description: "Begin your placement prep with structured GD practice and real mentor feedback.",
      cta: "Get Started",
      features: [
        "3 Live Mock GD Sessions",
        "Individual verbal feedback per session",
        "Written feedback report after each GD",
        "Mentor from IIM, ISB/FMS or top MNC",
        "Access to PrepLyt community",
      ],
      popular: false,
    },
    {
      name: "Accelerator",
      badge: "FOR SERIOUS ASPIRANTS",
      ribbon: "★ MOST POPULAR",
      price: "749",
      period: "One time • Best value",
      description: "The complete preparation kit built for placement season, GDs, PI, and company-specific intel.",
      cta: "Get Placed →",
      features: [
        "2 Live Mock GD Sessions",
        {
          text: "1 Live Personal Mock Interview (1:1)",
          highlight: true,
          highlightTitle: "1 Live Personal Mock Interview (1:1)",
          highlightDesc: "1:1 mock interview with resume review & detailed written feedback",
          highlightColor: "teal",
        },
        "Resume reviewed during PI session",
        "Written feedback report after every session",
        {
          text: "Company Intel Session — talk to a placed student before your specific campus drive",
          highlight: true,
          highlightTitle: "Company Intel Session",
          highlightDesc: "Talk to a placed student before your specific campus drive",
          highlightColor: "amber",
        },
        "Priority session slot booking",
      ],
      popular: true,
    },
    {
      name: "Elite 50",
      badge: "Open for Just 50 Students",
      price: "1,149",
      period: "One time • Most comprehensive",
      description: "Maximum reps, maximum feedback, and complete confidence before placements begin.",
      cta: "Go Pro",
      features: [
        "3 Live Mock GD Sessions",
        "2 Live Personal Mock Interview (1:1)",
        "Resume reviewed and optimized during PI",
        "Company Intel Session — talk to a placed student before your specific campus drive",
        "Priority session slot booking",
        "Extended mentor Q&A after PI",
        {
          text: "Personalized Plan — Get a personalized preparation roadmap tailored to your target company’s Job Description.",
          highlight: true,
          highlightTitle: "Personalized Plan",
          highlightDesc: "Get a personalized preparation roadmap tailored to your target company’s Job Description.",
          highlightColor: "amber",
        },
      ],
      popular: false,
    },
  ];

  const faqs = [
    {
      question: "What is the Company Intel Session?",
      answer: "A live conversation with a student recently placed at the specific company coming to your campus. They share what the GD topic was, how the PI felt, and what made the difference. Exclusive to Accelerator and Elite 50 plans.",
    },
    {
      question: "Who are the mentors?",
      answer: "Hiring managers and professionals from Deloitte, Accenture, Samsung, Cummins, Mercedes-Benz, and more—plus alumni from IIMs, JBIMS, and IITs. Every mentor has either hired candidates or recently cleared the same process you are preparing for.",
    },
    {
      question: "Are sessions online or offline?",
      answer: "All sessions are conducted live online via Google Meet. You get the full pressure and format of a real GD or PI round from wherever you are in India.",
    },
    {
      question: "Can I upgrade my plan later?",
      answer: "Yes. If you start with the Kickstart plan and want to upgrade, the amount you paid is redeemable against the higher plan. Just reach out to us directly.",
    },
  ];

  return (
    <div className="min-h-screen bg-bg-dark text-text-on-dark selection:bg-accent-teal/30 select-none flex flex-col justify-between">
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
            <Link to="/" className="hover:text-text-on-dark transition">Home</Link>
            <Link to="/upcoming-gds" className="hover:text-text-on-dark transition">Upcoming GDs</Link>
            <Link to="/pricing" className="text-accent-teal font-semibold transition">Pricing</Link>
            <Link to="/about-us" className="hover:text-text-on-dark transition">About Us</Link>
            <Link to="/b2b" className="hover:text-text-on-dark transition">For Institutes</Link>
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
                    className={`h-8 w-8 rounded-full overflow-hidden flex items-center justify-center border bg-surface-dark hover:border-accent-teal transition cursor-pointer shrink-0 ${subscription && subscription.planKey !== "free_trial"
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
              </nav>
            </div>
          </div>
        )}
      </header>

      {/* ─── Main Content ─── */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 text-center space-y-16">

        {/* Back Link */}
        <div className="flex justify-start">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-text-muted-dark hover:text-white transition-colors">
            <ChevronLeft className="h-4 w-4" /> Back to Home
          </Link>
        </div>

        {/* Intro Block */}
        <div className="space-y-4 max-w-3xl mx-auto">
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-tight">
            Simple, Transparent <span className="text-gradient-teal font-extrabold">Pricing</span>
          </h1>
          <p className="text-base sm:text-lg text-text-muted-dark max-w-2xl mx-auto leading-relaxed">
            Real mentors. Individual feedback. Placement-ready in weeks—not months. Choose the plan that matches your preparation stage.
          </p>

          {/* Pill Badge */}
          <div className="pt-2">
            <button
              onClick={() => handlePlanSelection("Single GD Session", "99")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-accent-teal/30 bg-accent-teal/5 text-xs text-accent-teal-glow font-semibold shadow-glow-teal hover:border-accent-teal/60 hover:bg-accent-teal/10 transition-all duration-300 cursor-pointer animate-pulse animate-duration-1000"
            >
              <Sparkles className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '4s' }} />
              <span>First time? Start with a single GD session at just ₹99</span>
            </button>
          </div>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch pt-6">
          {plans.map((plan) => {
            return (
              <div
                key={plan.name}
                className={`relative flex flex-col justify-between rounded-3xl p-6 sm:p-8 transition-all duration-300 hover:-translate-y-1.5 ${plan.popular
                  ? "bg-[#0f172a] border border-accent-teal/50 ring-2 ring-accent-teal/30 shadow-glow-teal"
                  : "bg-[#131c30]/50 border border-white/5 hover:border-white/10 shadow-elegant"
                  }`}
              >
                {/* Ribbon for Popular Plan */}
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="bg-amber-500 text-bg-dark text-[10px] font-extrabold uppercase tracking-wider px-3.5 py-1 rounded-full shadow-lg border border-amber-400">
                      {plan.ribbon}
                    </span>
                  </div>
                )}

                {/* Plan Header */}
                <div className="space-y-4 text-left">
                  <span className={`text-[10px] font-extrabold tracking-widest uppercase ${plan.popular ? "text-accent-teal-bright" : "text-text-muted-dark"}`}>
                    {plan.badge}
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-text-muted-dark leading-relaxed min-h-[40px]">
                    {plan.description}
                  </p>

                  {/* Pricing Display */}
                  <div className="pt-2 space-y-1 border-t border-white/5">
                    <div className="flex items-baseline gap-1">
                      <span className="font-display text-4xl sm:text-5xl font-extrabold text-white">
                        ₹{plan.price}
                      </span>
                    </div>
                    <p className="text-[10px] text-text-muted-dark font-medium uppercase tracking-wider">
                      {plan.period}
                    </p>
                  </div>
                </div>

                {/* Button CTA */}
                <div className="my-6">
                  <Button
                    onClick={() => handlePlanSelection(plan.name, plan.price)}
                    variant={plan.popular ? "default" : "outline"}
                    className={`w-full py-6 rounded-xl font-semibold text-sm transition-all duration-300 ${plan.popular
                      ? "bg-gradient-teal hover:opacity-90 shadow-md border-0 text-white cursor-pointer"
                      : "border-white/10 text-black hover:bg-white/5 cursor-pointer"
                      }`}
                  >
                    {plan.cta}
                  </Button>
                </div>

                {/* Features Divider */}
                <div className="border-t border-white/5 pt-4 text-left space-y-4">
                  <span className="text-[10px] font-extrabold tracking-wider text-white/40 uppercase">
                    {plan.name === "Kickstart" ? "What's Included" : plan.name === "Accelerator" ? "Everything in Kickstart, Plus" : "Everything in Accelerator, Plus"}
                  </span>

                  {/* Features List */}
                  <ul className="space-y-3.5">
                    {plan.features.map((feature, idx) => {
                      const isHighlighted = typeof feature === "object" && feature.highlight;

                      if (isHighlighted) {
                        const f = feature as HighlightedFeature;
                        const colorClasses = f.highlightColor === "teal"
                          ? {
                              bg: "bg-accent-teal/10 border-accent-teal/25 text-accent-teal-glow",
                              glow: "bg-accent-teal/10",
                              textTitle: "text-accent-teal-bright",
                              textDesc: "text-accent-teal-glow/80",
                              icon: "text-accent-teal-bright",
                            }
                          : {
                              bg: "bg-amber-500/10 border-amber-500/25 text-amber-300",
                              glow: "bg-amber-500/10",
                              textTitle: "text-amber-200",
                              textDesc: "text-amber-300/80",
                              icon: "text-amber-400",
                            };

                        const IconComponent = f.highlightColor === "teal" ? Sparkles : Star;

                        return (
                          <li key={idx} className={`border rounded-2xl p-4 mt-2 text-xs leading-relaxed relative overflow-hidden shadow-inner ${colorClasses.bg}`}>
                            <div className={`absolute top-0 right-0 h-12 w-12 rounded-full blur-md ${colorClasses.glow}`} />
                            <div className="flex gap-2.5">
                              <IconComponent className={`h-4 w-4 shrink-0 mt-0.5 ${colorClasses.icon}`} />
                              <div>
                                <strong className={`font-bold ${colorClasses.textTitle}`}>{f.highlightTitle}</strong>
                                {f.highlightDesc && (
                                  <span className={`block mt-1 text-[11px] ${colorClasses.textDesc}`}>
                                    {f.highlightDesc}
                                  </span>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      }

                      const text = typeof feature === "string" ? feature : feature.text;

                      return (
                        <li key={idx} className="flex items-start gap-2.5 text-xs text-text-muted-dark">
                          <CheckCircle2 className="h-4 w-4 text-accent-teal-bright shrink-0 mt-0.5" />
                          <span className="leading-normal">{text}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

              </div>
            );
          })}
        </div>

        {/* Single GD Highlight Callout Banner */}
        <div className="pt-6">
          <div className="bg-[#131c30]/40 border border-white/5 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 hover:border-accent-teal/30 transition-all duration-300 shadow-elegant max-w-5xl mx-auto text-left relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-accent-teal/5 rounded-full blur-2xl pointer-events-none" />
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent-teal/10 border border-accent-teal/20 text-accent-teal text-[10px] font-semibold uppercase tracking-wider">
                <TrendingUp className="h-3 w-3" /> Pay Per Practice
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
                Not ready to commit? Try a single GD first
              </h3>
              <p className="text-xs sm:text-sm text-text-muted-dark leading-relaxed">
                One-live mock GD session with an industry mentor. Experience the PrepLyt difference, obtain scorecards, and check mentor feedback before choosing a full plan.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 shrink-0 w-full md:w-auto justify-end">
              <div className="text-center sm:text-right">
                <span className="block text-2xl sm:text-3xl font-display font-extrabold text-white">₹99</span>
                <span className="text-[10px] text-text-muted-dark uppercase tracking-wider font-semibold">One-time payment</span>
              </div>
              <Button
                onClick={() => handlePlanSelection("Single GD Session", "99")}
                className="w-full sm:w-auto bg-accent-teal hover:bg-accent-teal-bright text-white px-6 py-5 rounded-xl font-semibold text-xs transition-all duration-300 shadow-glow-teal flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Book Single GD Session</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Trust Badges section */}
        <div className="space-y-6 pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-4xl mx-auto border-y border-white/5 py-8">
            <div className="flex items-center justify-center gap-3">
              <div className="h-10 w-10 rounded-full bg-accent-teal/10 flex items-center justify-center shrink-0">
                <Award className="h-5 w-5 text-accent-teal-bright" />
              </div>
              <div className="text-left">
                <span className="block text-xs text-text-muted-dark font-medium">Mentors from</span>
                <span className="block text-xs font-bold text-white">IIMs, IITs & JBIMS</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 border-y sm:border-y-0 sm:border-x border-white/5 py-4 sm:py-0 sm:px-6">
              <div className="h-10 w-10 rounded-full bg-accent-teal/10 flex items-center justify-center shrink-0">
                <Briefcase className="h-5 w-5 text-accent-teal-bright" />
              </div>
              <div className="text-left">
                <span className="block text-xs text-text-muted-dark font-medium">Hiring managers from</span>
                <span className="block text-xs font-bold text-white">Deloitte, Samsung & MNCs</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0">
                <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
              </div>
              <div className="text-left">
                <span className="block text-xs text-text-muted-dark font-medium">Average rating</span>
                <span className="block text-xs font-bold text-white">4.8 / 5 Session Rating</span>
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#131c30] border border-white/5 text-[11px] font-semibold text-text-muted-dark animate-fade-in">
            <Users className="h-3.5 w-3.5 text-accent-teal-bright animate-bounce" style={{ animationDuration: '3s' }} />
            <span>150+ students placed across top institutions</span>
          </div>
        </div>

        {/* Frequently Asked Questions */}
        <div className="space-y-8 pt-6">
          <div className="space-y-3">
            <span className="text-[10px] font-extrabold tracking-widest text-accent-teal-bright uppercase">Got questions?</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto text-left">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-[#131c30]/25 border border-white/5 rounded-2xl p-6 hover:border-accent-teal/20 transition-all duration-300 flex items-start gap-4"
              >
                <HelpCircle className="h-5 w-5 text-accent-teal-bright shrink-0 mt-0.5" />
                <div className="space-y-2">
                  <h4 className="font-display text-base font-semibold text-white">
                    {faq.question}
                  </h4>
                  <p className="text-xs sm:text-sm text-text-muted-dark leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </main>

      {/* ─── Footer ─── */}
      <Footer />
    </div>
  );
}
