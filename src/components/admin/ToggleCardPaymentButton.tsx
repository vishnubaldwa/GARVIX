"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";

export function ToggleCardPaymentButton({
  invoiceId,
  initialEnabled,
  showLabel = false,
}: {
  invoiceId: string;
  initialEnabled: boolean;
  showLabel?: boolean;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    const nextState = !enabled;
    try {
      const res = await fetch("/api/admin/invoices/toggle-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, allowCardPayment: nextState }),
      });
      if (res.ok) {
        setEnabled(nextState);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      title={
        enabled
          ? "Card / Razorpay Payment ON (Click to disable for NEFT/UPI only)"
          : "Card / Razorpay Payment OFF (Click to enable Card payment)"
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border transition disabled:opacity-50 ${
        showLabel ? "px-2.5 py-1 text-[11px] font-semibold" : "p-1.5"
      } ${
        enabled
          ? "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
          : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700"
      }`}
    >
      <CreditCard className="h-3.5 w-3.5 shrink-0" />
      {showLabel && <span>{enabled ? "Card: ON" : "Card: OFF"}</span>}
    </button>
  );
}
