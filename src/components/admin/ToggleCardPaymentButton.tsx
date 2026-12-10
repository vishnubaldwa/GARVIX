"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";

export function ToggleCardPaymentButton({
  invoiceId,
  initialEnabled,
}: {
  invoiceId: string;
  initialEnabled: boolean;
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
      className={`inline-flex items-center justify-center rounded-lg border p-1.5 transition disabled:opacity-50 ${
        enabled
          ? "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
          : "border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:text-slate-600"
      }`}
    >
      <CreditCard className="h-3.5 w-3.5" />
    </button>
  );
}
