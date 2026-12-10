"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: unknown) => void) => void;
    };
  }
}

interface RazorpayPayButtonProps {
  token: string;
  formattedAmount: string;
  mode?: "LIVE" | "TEST" | "UNCONFIGURED";
  compact?: boolean;
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RazorpayPayButton({
  token,
  formattedAmount,
  mode = "LIVE",
  compact = false,
}: RazorpayPayButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handlePayNow = async () => {
    setError("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const [scriptLoaded, orderRes] = await Promise.all([
        loadRazorpayCheckoutScript(),
        fetch("/api/portal/razorpay/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        }),
      ]);

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        setError(orderData.error || "Unable to start online payment.");
        setLoading(false);
        return;
      }

      if (!scriptLoaded || !window.Razorpay) {
        setError(
          "Could not load Razorpay Checkout. Please check your internet connection or pay via UPI / Bank Transfer."
        );
        setLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amountPaise,
        currency: orderData.currency || "INR",
        name: orderData.companyName || "GARVIX",
        description: `Invoice ${orderData.invoiceNumber}`,
        order_id: orderData.orderId,
        prefill: {
          name: orderData.customer?.name || "",
          email: orderData.customer?.email || "",
          contact: orderData.customer?.phone || "",
        },
        notes: {
          invoiceNumber: orderData.invoiceNumber,
        },
        theme: {
          color: "#06b6d4",
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          },
        },
        handler: async (response: {
          razorpay_order_id?: string;
          razorpay_payment_id?: string;
          razorpay_signature?: string;
        }) => {
          setLoading(false);
          setVerifying(true);
          try {
            const verifyRes = await fetch("/api/portal/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                token,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.success) {
              setSuccessMsg(
                `Payment verified (${response.razorpay_payment_id})! Updating invoice receipt...`
              );
              router.refresh();
            } else {
              setError(
                verifyData.error ||
                  "Payment captured, verifying receipt — please refresh in a few seconds."
              );
            }
          } catch {
            setError(
              "Payment received, please refresh this page to see the updated PAID status."
            );
          } finally {
            setVerifying(false);
          }
        },
      });

      rzp.on("payment.failed", (failResp: unknown) => {
        const desc =
          (failResp as { error?: { description?: string } })?.error
            ?.description || "Payment failed or was cancelled.";
        setError(desc);
        setLoading(false);
      });

      rzp.open();
    } catch {
      setError("Network error while initializing Razorpay checkout.");
      setLoading(false);
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handlePayNow}
        disabled={loading || verifying}
        className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-500 via-blue-500 to-cyan-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-lg shadow-indigo-500/20 hover:brightness-110 active:scale-[0.99] transition disabled:opacity-60"
      >
        {loading || verifying ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
        ) : (
          <CreditCard className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>
          {verifying
            ? "Verifying..."
            : loading
            ? "Opening..."
            : `Pay ${formattedAmount}`}
        </span>
      </button>
    );
  }

  return (
    <div className="mb-4 rounded-xl border border-indigo-500/40 bg-gradient-to-br from-indigo-950/60 via-[#0b1328] to-cyan-950/40 p-4 space-y-3 no-print">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-indigo-300 text-xs font-bold uppercase tracking-wide">
          <CreditCard className="h-4 w-4 shrink-0 text-cyan-400" />
          <span>Pay Online — Card / NetBanking / UPI</span>
        </div>
        {mode === "TEST" && (
          <span className="rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300">
            Test Mode
          </span>
        )}
      </div>

      {successMsg && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/70 p-2.5 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/70 p-2.5 text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handlePayNow}
        disabled={loading || verifying}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-blue-500 to-cyan-400 px-4 py-3 text-xs sm:text-sm font-extrabold text-white shadow-lg shadow-indigo-500/25 hover:brightness-110 active:scale-[0.99] transition disabled:opacity-60"
      >
        {loading || verifying ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        ) : (
          <CreditCard className="h-4 w-4 shrink-0" />
        )}
        <span>
          {verifying
            ? "Verifying Payment..."
            : loading
            ? "Connecting to Razorpay..."
            : `Pay ${formattedAmount} with Card / NetBanking / UPI`}
        </span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
        <span className="font-mono text-slate-300">
          Visa &bull; Mastercard &bull; RuPay &bull; NetBanking &bull; EMI &bull; UPI
        </span>
        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
          <ShieldCheck className="h-3.5 w-3.5" /> Secured by Razorpay
        </span>
      </div>
    </div>
  );
}
