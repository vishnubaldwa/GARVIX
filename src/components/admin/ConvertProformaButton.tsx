"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, CheckCircle2, Loader2, X } from "lucide-react";

interface Props {
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  totalAmountFormatted: string;
  amountPaidFormatted: string;
}

export function ConvertProformaButton({
  invoiceId,
  invoiceNumber,
  customerName,
  totalAmountFormatted,
  amountPaidFormatted,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [issueDate, setIssueDate] = useState(() =>
    new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [convertedNumber, setConvertedNumber] = useState("");

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/invoices/convert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          invoiceDate: issueDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Conversion failed");
      }
      setConvertedNumber(data.invoice?.invoiceNumber || "Tax Invoice");
      router.refresh();
      setTimeout(() => {
        setOpen(false);
        setConvertedNumber("");
      }, 1100);
    } catch (err: any) {
      setError(err.message || "Failed to convert Proforma Invoice.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setConvertedNumber("");
          setOpen(true);
        }}
        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2 py-1 text-[10.5px] font-bold text-amber-800 transition"
        title="Convert Proforma Invoice (PI) to Official GST Tax Invoice"
      >
        <ArrowRightLeft className="h-3 w-3" />
        <span>To Tax</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 text-left font-sans whitespace-normal">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                  Proforma → Tax Invoice
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1.5">
                  Convert to Official GST Tax Invoice
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {invoiceNumber} &bull; {customerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !loading && setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {convertedNumber ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center space-y-1.5">
                <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-emerald-900">
                  Converted to {convertedNumber}!
                </p>
                <p className="text-xs text-emerald-700">
                  Portal PDF, UPI QR &amp; CA GST Return list updated automatically.
                </p>
              </div>
            ) : (
              <form onSubmit={handleConvert} className="space-y-4">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Invoice Total:</span>
                    <span className="font-bold text-slate-900">{totalAmountFormatted}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Advance Already Paid:</span>
                    <span className="font-bold text-emerald-700">{amountPaidFormatted}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tax Invoice Issue Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Next sequential Tax Invoice number (e.g. <span className="font-mono font-semibold">GARVIX/26-27/XXX</span>) will be assigned. All advance payments &amp; portal link carry over automatically.
                  </p>
                </div>

                {error && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setOpen(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
                  >
                    {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Convert to Tax Invoice</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
