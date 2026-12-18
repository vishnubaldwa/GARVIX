"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2, ShieldAlert, X } from "lucide-react";

export function SuperAdminDeleteButton({
  entity,
  id,
  label,
  requireTypedConfirmation,
  warningText,
}: {
  entity:
    | "client"
    | "quotation"
    | "invoice"
    | "lead"
    | "challan"
    | "product"
    | "serial"
    | "amc"
    | "ticket"
    | "expense"
    | "purchase";
  id: string;
  label: string;
  /** When set (e.g. for Paid / Issued GST Tax Invoices), Super Admin must type this exact text to confirm permanent delete. */
  requireTypedConfirmation?: string;
  warningText?: string;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [typedValue, setTypedValue] = useState("");
  const [error, setError] = useState("");

  const executeDelete = async () => {
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(
        `/api/admin/records?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok) {
        setModalOpen(false);
        setTypedValue("");
        router.refresh();
      } else {
        if (requireTypedConfirmation) {
          setError(data.error || "Failed to delete record.");
        } else {
          alert(data.error || "Failed to delete record.");
        }
      }
    } catch {
      if (requireTypedConfirmation) {
        setError("Network error while deleting record.");
      } else {
        alert("Network error while deleting record.");
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleClick = async () => {
    if (requireTypedConfirmation) {
      setTypedValue("");
      setError("");
      setModalOpen(true);
      return;
    }

    if (
      !confirm(
        `Permanently delete ${label}? This action cannot be undone.`
      )
    ) {
      return;
    }

    await executeDelete();
  };

  const expectedCode = (requireTypedConfirmation || "").trim();
  const isConfirmed =
    expectedCode.length > 0 &&
    typedValue.trim().toUpperCase() === expectedCode.toUpperCase();

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={deleting}
        title={
          requireTypedConfirmation
            ? `Protected Delete — ${label} (Super Admin confirmation required)`
            : `Delete ${label} (Super Admin Only)`
        }
        className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 transition disabled:opacity-50"
      >
        {deleting ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-600" />
        ) : (
          <Trash2 className="h-3.5 w-3.5" />
        )}
      </button>

      {modalOpen && requireTypedConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 text-left font-sans whitespace-normal">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-2 text-rose-600 shrink-0">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                    GST Compliance Guard &bull; Super Admin Only
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">
                    Confirm Permanent Deletion
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-900 leading-relaxed">
              {warningText ||
                `Deleting ${label} permanently removes its financial records and breaks sequential GST invoice numbering.`}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Type <span className="font-mono font-bold text-rose-700 select-all">{expectedCode}</span> to unlock delete:
              </label>
              <input
                type="text"
                autoFocus
                value={typedValue}
                onChange={(e) => setTypedValue(e.target.value)}
                placeholder={expectedCode}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-100"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!isConfirmed || deleting}
                onClick={executeDelete}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2 text-xs font-bold text-white transition"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Permanently Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
