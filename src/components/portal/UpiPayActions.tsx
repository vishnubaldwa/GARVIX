"use client";

import { useState } from "react";
import { Check, Copy, Smartphone } from "lucide-react";

interface UpiPayActionsProps {
  upiUri: string;
  upiId: string;
  formattedAmount: string;
}

export function UpiPayActions({
  upiUri,
  upiId,
  formattedAmount,
}: UpiPayActionsProps) {
  const [copied, setCopied] = useState(false);

  const query = upiUri.replace(/^upi:\/\/pay\?/, "");
  const gpayUri = `gpay://upi/pay?${query}`;
  const phonePeUri = `phonepe://pay?${query}`;
  const paytmUri = `paytmmp://pay?${query}`;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored on restricted contexts
    }
  };

  return (
    <div className="mt-4 pt-3.5 border-t border-slate-800 space-y-2.5 no-print">
      <a
        href={upiUri}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-emerald-400 active:scale-[0.99] transition"
      >
        <Smartphone className="h-4 w-4 shrink-0" />
        <span>Pay {formattedAmount} via UPI App</span>
      </a>

      <div className="grid grid-cols-3 gap-2">
        <a
          href={gpayUri}
          className="flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/80 px-2 py-2 text-[11px] font-bold text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 transition"
        >
          GPay
        </a>
        <a
          href={phonePeUri}
          className="flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/80 px-2 py-2 text-[11px] font-bold text-slate-200 hover:border-purple-400/50 hover:text-purple-300 transition"
        >
          PhonePe
        </a>
        <a
          href={paytmUri}
          className="flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/80 px-2 py-2 text-[11px] font-bold text-slate-200 hover:border-sky-400/50 hover:text-sky-300 transition"
        >
          Paytm
        </a>
      </div>

      <button
        type="button"
        onClick={handleCopyUpi}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-1.5 text-[11px] font-mono text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300 transition"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-emerald-400 font-semibold">UPI ID Copied!</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-slate-400" />
            <span className="truncate">Copy UPI ID: {upiId}</span>
          </>
        )}
      </button>
    </div>
  );
}
