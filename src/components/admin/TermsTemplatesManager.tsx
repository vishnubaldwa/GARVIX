"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";

export interface TermsTemplateRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  content: string;
  isDefault: boolean;
  displayOrder: number;
}

const CATEGORY_LABELS: Record<string, { label: string; badge: string }> = {
  DEVELOPMENT: {
    label: "New Development",
    badge: "bg-blue-50 text-[#0071e3] border border-blue-200/80",
  },
  MODIFICATION: {
    label: "Modifications",
    badge: "bg-amber-50 text-amber-800 border border-amber-200/80",
  },
  HARDWARE_GENERAL: {
    label: "Hardware & General",
    badge: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
  },
};

export function TermsTemplatesManager({
  initialTemplates,
  isSuperAdmin,
}: {
  initialTemplates: TermsTemplateRow[];
  isSuperAdmin: boolean;
}) {
  const [templates, setTemplates] = useState<TermsTemplateRow[]>(initialTemplates);
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TermsTemplateRow | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("DEVELOPMENT");
  const [content, setContent] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const refresh = async () => {
    const res = await fetch("/api/admin/terms", { cache: "no-store" });
    const json = await res.json();
    if (res.ok && Array.isArray(json.templates)) {
      setTemplates(json.templates);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setCategory("DEVELOPMENT");
    setContent(
      "1. Payment Terms: 50% advance upon approval, 50% prior to live deployment.\n2. Taxes & GST: GST @ 18% extra as applicable.\n3. Jurisdiction: Subject to Haryana Jurisdiction."
    );
    setIsDefault(false);
    setModalOpen(true);
  };

  const openEdit = (tpl: TermsTemplateRow) => {
    setEditing(tpl);
    setTitle(tpl.title);
    setCategory(tpl.category);
    setContent(tpl.content);
    setIsDefault(tpl.isDefault);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const endpoint = editing ? `/api/admin/terms/${editing.id}` : "/api/admin/terms";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          category,
          content: content.trim(),
          isDefault,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save template");
      setModalOpen(false);
      await refresh();
      notify(editing ? `Updated "${title.trim()}"` : `Created "${title.trim()}"`);
    } catch (err: any) {
      notify(err.message || "Error saving template.");
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (tpl: TermsTemplateRow) => {
    const res = await fetch(`/api/admin/terms/${tpl.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    if (res.ok) {
      await refresh();
      notify(`"${tpl.title}" set as default template.`);
    }
  };

  const handleDelete = async (tpl: TermsTemplateRow) => {
    if (!isSuperAdmin) return;
    if (!window.confirm(`Permanently delete template "${tpl.title}"?`)) return;
    const res = await fetch(`/api/admin/terms/${tpl.id}`, { method: "DELETE" });
    if (res.ok) {
      await refresh();
      notify(`Deleted "${tpl.title}".`);
    }
  };

  const handleCopy = async (tpl: TermsTemplateRow) => {
    await navigator.clipboard.writeText(tpl.content);
    setCopiedId(tpl.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (categoryFilter !== "ALL" && t.category !== categoryFilter) return false;
      if (q && !`${t.title} ${t.content}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [templates, categoryFilter, search]);

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl bg-[#1d1d1f] text-white px-4 py-2.5 text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1d1d1f] tracking-tight">
            Terms &amp; Conditions Templates
          </h1>
          <p className="text-xs text-[#6e6e73] mt-1">
            Pre-saved templates auto-load in 1 click on Web &amp; Flutter App when creating Quotations, Proforma (PI), or Tax Invoices.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] px-4 py-2 text-xs font-semibold text-white shadow-sm transition self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Template</span>
        </button>
      </div>

      {/* Filter & Search Strip */}
      <div className="rounded-3xl border border-black/[0.06] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "ALL", label: `All (${templates.length})` },
            {
              id: "DEVELOPMENT",
              label: `New Development (${templates.filter((t) => t.category === "DEVELOPMENT").length})`,
            },
            {
              id: "MODIFICATION",
              label: `Modifications (${templates.filter((t) => t.category === "MODIFICATION").length})`,
            },
            {
              id: "HARDWARE_GENERAL",
              label: `Hardware & General (${templates.filter((t) => t.category === "HARDWARE_GENERAL").length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                categoryFilter === tab.id
                  ? "bg-[#1d1d1f] text-white"
                  : "bg-[#f5f5f7] text-[#424245] hover:bg-black/[0.08]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="h-3.5 w-3.5 text-[#86868b] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates..."
            className="w-full rounded-xl border border-black/[0.08] bg-[#f5f5f7] pl-9 pr-3 py-1.5 text-xs text-[#1d1d1f] outline-none focus:bg-white focus:border-[#0071e3]"
          />
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((tpl) => {
          const meta = CATEGORY_LABELS[tpl.category] || CATEGORY_LABELS.DEVELOPMENT;
          return (
            <div
              key={tpl.id}
              className="rounded-3xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                      {tpl.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <Star className="h-2.5 w-2.5 fill-emerald-600" />
                          Default
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#1d1d1f] flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-[#0071e3] shrink-0" />
                      <span>{tpl.title}</span>
                    </h3>
                  </div>
                </div>

                <pre className="whitespace-pre-wrap font-sans text-[11.5px] leading-relaxed text-[#424245] rounded-2xl bg-[#f5f5f7]/80 border border-black/[0.04] p-3.5 max-h-48 overflow-y-auto">
                  {tpl.content}
                </pre>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/[0.05]">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(tpl)}
                    className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white hover:bg-[#f5f5f7] px-3 py-1.5 text-[11px] font-semibold text-[#1d1d1f] transition"
                  >
                    {copiedId === tpl.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-[#86868b]" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  {!tpl.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(tpl)}
                      className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-white hover:bg-emerald-50 hover:text-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-[#6e6e73] transition"
                    >
                      <Star className="h-3 w-3" />
                      <span>Set Default</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(tpl)}
                    className="inline-flex items-center gap-1 rounded-full bg-blue-50 hover:bg-blue-100 px-3 py-1.5 text-[11px] font-semibold text-[#0071e3] transition"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => handleDelete(tpl)}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 transition"
                      title="Delete (Super Admin Only)"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl border border-black/[0.08] space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#1d1d1f]">
                {editing ? "Edit Terms Template" : "New Terms & Conditions Template"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#86868b] hover:bg-black/[0.05]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#424245] mb-1">
                  Template Name *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Website + Admin Panel Development"
                  className="w-full rounded-xl border border-black/[0.1] bg-[#f5f5f7] px-3 py-2 text-xs text-[#1d1d1f] outline-none focus:bg-white focus:border-[#0071e3]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#424245] mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-black/[0.1] bg-[#f5f5f7] px-3 py-2 text-xs text-[#1d1d1f] outline-none focus:bg-white focus:border-[#0071e3]"
                >
                  <option value="DEVELOPMENT">New Development</option>
                  <option value="MODIFICATION">Modifications &amp; Upgrades</option>
                  <option value="HARDWARE_GENERAL">Hardware, AMC &amp; General</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#424245] mb-1">
                Terms &amp; Conditions Text *
              </label>
              <textarea
                rows={10}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-xl border border-black/[0.1] bg-[#f5f5f7] px-3 py-2.5 text-xs leading-relaxed text-[#1d1d1f] outline-none focus:bg-white focus:border-[#0071e3]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1d1d1f] cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#0071e3]"
              />
              <span>Set as default template for new quotations &amp; invoices</span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-black/[0.06]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full border border-black/[0.08] px-4 py-2 text-xs font-semibold text-[#424245]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] disabled:opacity-60 px-5 py-2 text-xs font-semibold text-white"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{editing ? "Save Changes" : "Create Template"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
