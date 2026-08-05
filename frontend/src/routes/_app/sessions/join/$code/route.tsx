import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import type { Session } from "@/lib/types";
import { PageHeader } from "@/components/brand/PageHeader";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { openRazorpay, type RzpOrder } from "@/lib/razorpay";
import { useSubscriptionStore } from "@/lib/subscription-store";
import { Sparkles, CreditCard } from "lucide-react";

export const Route = createFileRoute("/_app/sessions/join/$code")({
  ssr: false,
  component: JoinSession,
});

function JoinSession() {
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false);
  const [paid, setPaid] = useState(false);
  const { subscription, fetchSubscription } = useSubscriptionStore();
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);

  useEffect(() => {
    apiGet<{ session: Session }>(`/sessions/join/${code}`)
      .then(({ data }) => {
        setSession(data.session);
        if (data.session.isJoined) {
          setPaid(true);
          navigate({ to: "/sessions/$id", params: { id: data.session._id } });
        }
      })
      .catch((e) =>
        toast.error(e instanceof ApiError ? e.message : "Invalid code"),
      );
  }, [code, navigate]);

  useEffect(() => {
    if (user && user.role === "student" && !subscription) {
      fetchSubscription();
    }
  }, [user, subscription, fetchSubscription]);

  const enroll = async () => {
    if (!session || !user) return;
    setLoading(true);
    try {
      await apiPost(`/sessions/${session._id}/join`);
      toast.success("You're in!");
      await fetchSubscription(); // Refresh credits in store
      navigate({ to: "/sessions/$id", params: { id: session._id } });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  const pay = async () => {
    if (!session || !user) return;
    setLoading(true);
    try {
      const order = await apiPost<RzpOrder>("/payments/order", {
        sessionId: session._id,
      });
      await openRazorpay({
        order,
        user: { name: user.name, email: user.email },
        description: session.title,
        onSuccess: async (res) => {
          try {
            await apiPost("/payments/verify", {
              paymentId: order.paymentId,
              orderId: order.orderId,
              razorpayPaymentId: res.razorpay_payment_id,
              razorpaySignature: res.razorpay_signature,
            });
            setPaid(true);
            toast.success("Payment verified! Redirecting to session...");
            navigate({ to: "/sessions/$id", params: { id: session._id } });
          } catch (e) {
            toast.error(e instanceof ApiError ? e.message : "Verify failed");
          } finally {
            setLoading(false);
          }
        },
        onDismiss: () => setLoading(false),
      });
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Payment failed");
      setLoading(false);
    }
  };

  if (!session) return <div className="text-text-muted-light">Loading…</div>;

  const credits = session.sessionType === "personal_interview"
    ? (subscription?.piCredits || 0)
    : (subscription?.gdCredits || 0);

  const handleCreditJoin = async () => {
    setShowPaymentDialog(false);
    await enroll();
  };

  const handleDirectPay = async () => {
    setShowPaymentDialog(false);
    await pay();
  };

  return (
    <div className="max-w-xl">
      <PageHeader title={session.title} subtitle="join this session" />
      <div className="bg-white border rounded-2xl p-6 space-y-4">
        {session.description && (
          <p className="text-text-muted-light">{session.description}</p>
        )}
        {session.requiresPayment && !paid ? (
          <>
            <div className="bg-surface-light rounded-lg p-4">
              <div className="text-xs uppercase tracking-wider text-text-muted-light">
                Registration fee
              </div>
              <div className="text-3xl font-bold text-accent-teal">
                {session.currency} {session.price}
              </div>
            </div>
            <Button onClick={() => setShowPaymentDialog(true)} disabled={loading}
              className="w-full bg-accent-teal hover:bg-accent-teal-bright cursor-pointer">
              {loading ? "Processing…" : "Join session"}
            </Button>
          </>
        ) : (
          <Button onClick={enroll} disabled={loading}
            className="w-full bg-accent-teal hover:bg-accent-teal-bright cursor-pointer">
            {loading ? "Joining…" : "Join session"}
          </Button>
        )}
      </div>

      {showPaymentDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm select-none">
          <div className="relative w-full max-w-md bg-[#131c30] border border-white/10 rounded-3xl p-6 sm:p-8 text-left space-y-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div>
              <h3 className="text-xl font-bold text-white font-display">Select Payment Method</h3>
              <p className="text-xs text-text-muted-dark mt-1">
                Choose how you want to pay for registering in this session.
              </p>
            </div>

            {/* Options */}
            <div className="space-y-4">
              {/* Option A: Credits */}
              <button
                disabled={credits < 1 || loading}
                onClick={handleCreditJoin}
                className={`w-full flex items-start gap-4 p-4 rounded-2xl border text-left transition-all duration-300 ${
                  credits >= 1
                    ? "bg-[#1e293b]/50 border-accent-teal/30 hover:border-accent-teal hover:bg-accent-teal/5 cursor-pointer"
                    : "bg-[#1e293b]/20 border-white/5 opacity-50 cursor-not-allowed"
                }`}
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                  credits >= 1 ? "bg-accent-teal/10 text-accent-teal-bright" : "bg-white/5 text-text-muted-dark"
                }`}>
                  <Sparkles className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-white">Use Plan Credits</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      credits >= 1 ? "bg-accent-teal/20 text-accent-teal-glow" : "bg-white/5 text-text-muted-dark"
                    }`}>
                      {credits} {credits === 1 ? "credit" : "credits"} available
                    </span>
                  </div>
                  <p className="text-xs text-text-muted-dark mt-1">
                    Deduct 1 {session.sessionType === "personal_interview" ? "PI" : "GD"} credit from your subscription.
                  </p>
                </div>
              </button>

              {/* Option B: Direct Pay */}
              <button
                disabled={loading}
                onClick={handleDirectPay}
                className="w-full flex items-start gap-4 p-4 rounded-2xl border bg-[#1e293b]/50 border-white/10 hover:border-accent-teal hover:bg-accent-teal/5 text-left transition-all duration-300 cursor-pointer"
              >
                <div className="h-10 w-10 rounded-xl bg-accent-teal/10 text-accent-teal-bright flex items-center justify-center shrink-0">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-white">Direct Payment</span>
                    <span className="text-sm font-extrabold text-accent-teal">
                      {session.currency} {session.price}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted-dark mt-1">
                    Pay directly via secure Razorpay checkout.
                  </p>
                </div>
              </button>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowPaymentDialog(false)}
                disabled={loading}
                className="border-white/10 text-white hover:bg-white/5 py-5 rounded-xl cursor-pointer"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
