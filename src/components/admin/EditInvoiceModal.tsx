"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2, X, Loader2, Save } from "lucide-react";
import { formatINR } from "@/lib/gst";

export interface EditableInvoiceItem {
  productId?: string | null;
  description: string;
  hsnCode: string;
  quantity: number;
  unitPrice: number;
  serialNumbersList?: string | null;
}

export interface TermsTemplateOption {
  id: string;
  title: string;
  content: string;
}

export function EditInvoiceModal({
  invoice,
  termsTemplates,
}: {
  invoice: {
    id: string;
    invoiceNumber: string;
    invoiceType: string;
    invoiceDate: string;
    customerName: string;
    customerStateCode: string;
    terms: string | null;
    items: EditableInvoiceItem[];
  };
  termsTemplates: TermsTemplateOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [invoiceDate, setInvoiceDate] = useState(() => {
    const d = new Date(invoice.invoiceDate);
    const ist = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
    return ist.toISOString().slice(0, 10);
  });
  const [items, setItems] = useState<EditableInvoiceItem[]>(() =>
    invoice.items.map((it) => ({ ...it }))
  );
  const [terms, setTerms] = useState(invoice.terms || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const resetForm = () => {
    const d = new Date(invoice.invoiceDate);
    const ist = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
    setInvoiceDate(ist.toISOString().slice(0, 10));
    setItems(invoice.items.map((it) => ({ ...it })));
    setTerms(invoice.terms || "");
    setError("");
  };

  const subtotal = items.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0
  );
  const gstAmount = Math.round(((subtotal * 18) / 100) * 100) / 100;
  const grandTotal = Math.round((subtotal + gstAmount) * 100) / 100;

  const updateItem = (idx: number, patch: Partial<EditableInvoiceItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const addRow = () => {
    setItems((prev) => [
      ...prev,
      {
        description: "",
        hsnCode: "998314",
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  };

  const removeRow = (idx: number) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.some((it) => !it.description.trim())) {
      setError("Please fill description for every line item.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin/invoices/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: invoice.id,
          invoiceDate,
          terms,
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update invoice.");
      }
      setOpen(false);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Network error while saving changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          resetForm();
          setOpen(true);
        }}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition shadow-xs"
        title={`Edit ${invoice.invoiceNumber}`}
      >
        <Pencil className="h-3 w-3" />
        <span>Edit</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-4 text-left font-sans">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <span className="inline-block rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                  {invoice.invoiceType === "PROFORMA_INVOICE"
                    ? "Edit Proforma (PI)"
                    : "Edit Unpaid Tax Invoice"}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1">
                  {invoice.invoiceNumber} &bull; {invoice.customerName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => !saving && setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Invoice Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full admin-input py-2 px-3 text-xs"
                  />
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2 flex items-center justify-between font-mono">
                  <span className="font-sans text-[11px] font-semibold text-slate-500">
                    Updated Total (incl. 18% GST)
                  </span>
                  <span className="text-sm font-extrabold text-slate-900">
                    {formatINR(grandTotal)}
                  </span>
                </div>
              </div>

              {/* Line Items Editor */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                    Line Items ({items.length})
                  </label>
                  <button
                    type="button"
                    onClick={addRow}
                    className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 transition"
                  >
                    <Plus className="h-3 w-3" /> Add Item
                  </button>
                </div>

                <div className="space-y-2.5">
                  {items.map((it, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Item / Service description"
                          value={it.description}
                          onChange={(e) =>
                            updateItem(idx, { description: e.target.value })
                          }
                          className="flex-1 admin-input py-1.5 px-2.5 text-xs bg-white"
                        />
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeRow(idx)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
                            title="Remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            HSN / SAC
                          </label>
                          <input
                            type="text"
                            value={it.hsnCode}
                            onChange={(e) =>
                              updateItem(idx, { hsnCode: e.target.value })
                            }
                            placeholder="998314"
                            className="w-full admin-input py-1.5 px-2 text-xs font-mono bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Qty
                          </label>
                          <input
                            type="number"
                            min={1}
                            step="any"
                            value={it.quantity}
                            onChange={(e) =>
                              updateItem(idx, { quantity: Number(e.target.value) })
                            }
                            className="w-full admin-input py-1.5 px-2 text-xs font-mono bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Rate (₹)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={it.unitPrice}
                            onChange={(e) =>
                              updateItem(idx, { unitPrice: Number(e.target.value) })
                            }
                            className="w-full admin-input py-1.5 px-2 text-xs font-mono bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Terms & Conditions Editor */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                    Terms &amp; Conditions
                  </label>
                  {termsTemplates.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const chosen = termsTemplates.find(
                          (t) => t.id === e.target.value
                        );
                        if (chosen) setTerms(chosen.content);
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      <option value="" disabled>
                        Load from Template...
                      </option>
                      {termsTemplates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <textarea
                  rows={4}
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  className="w-full admin-input py-2 px-3 text-xs leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0071e3] hover:bg-[#0077ed] disabled:opacity-50 px-4 py-2 text-xs font-bold text-white shadow-xs transition"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>{saving ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
