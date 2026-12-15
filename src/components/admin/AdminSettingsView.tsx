"use client";

import { useState } from "react";
import {
  Lock,
  Building2,
  Landmark,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Edit3,
  Save,
  X,
  PenTool,
  Upload,
  CreditCard,
  Copy,
  Check,
  Globe,
} from "lucide-react";

export function AdminSettingsView({
  sessionEmail,
  sessionUsername,
  companyInfo,
}: {
  sessionEmail: string;
  sessionUsername: string;
  companyInfo: {
    name: string;
    tagline: string;
    state: string;
    stateCode: string;
    gstin: string;
    cin?: string | null;
    email: string;
    phone: string;
    showPhoneOnWebsite?: boolean;
    address: string;
    upiId: string;
    upiName: string;
    bankName?: string | null;
    accountNo?: string | null;
    ifscCode?: string | null;
    razorpayEnabled?: boolean;
    razorpayKeyId?: string | null;
    hasRazorpayKeySecret?: boolean;
    hasRazorpayWebhookSecret?: boolean;
    razorpayMode?: "LIVE" | "TEST" | "UNCONFIGURED";
  };
}) {
  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwError, setPwError] = useState("");

  // Profile editing state
  const [editingProfile, setEditingProfile] = useState(false);
  const [savedProfile, setSavedProfile] = useState({
    ...companyInfo,
    showPhoneOnWebsite: Boolean(companyInfo.showPhoneOnWebsite),
  });
  const [profileData, setProfileData] = useState({
    ...companyInfo,
    showPhoneOnWebsite: Boolean(companyInfo.showPhoneOnWebsite),
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [togglingWebsitePhone, setTogglingWebsitePhone] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");

  // Authorized signature upload state
  const [sigVersion, setSigVersion] = useState<number>(() => Date.now());
  const [sigUploading, setSigUploading] = useState(false);
  const [sigSuccess, setSigSuccess] = useState("");
  const [sigError, setSigError] = useState("");

  // Razorpay payment gateway state
  const [rzEnabled, setRzEnabled] = useState(Boolean(companyInfo.razorpayEnabled));
  const [rzKeyId, setRzKeyId] = useState(companyInfo.razorpayKeyId || "");
  const [rzKeySecret, setRzKeySecret] = useState("");
  const [rzWebhookSecret, setRzWebhookSecret] = useState("");
  const [hasRzSecret, setHasRzSecret] = useState(Boolean(companyInfo.hasRazorpayKeySecret));
  const [hasRzWebhook, setHasRzWebhook] = useState(Boolean(companyInfo.hasRazorpayWebhookSecret));
  const [rzMode, setRzMode] = useState<"LIVE" | "TEST" | "UNCONFIGURED">(
    companyInfo.razorpayMode || "UNCONFIGURED"
  );
  const [rzSaving, setRzSaving] = useState(false);
  const [rzSuccess, setRzSuccess] = useState("");
  const [rzError, setRzError] = useState("");
  const [webhookCopied, setWebhookCopied] = useState(false);

  const webhookUrl = "https://garvix.in/api/webhooks/razorpay";

  const handleSaveRazorpay = async (e: React.FormEvent) => {
    e.preventDefault();
    setRzSaving(true);
    setRzSuccess("");
    setRzError("");

    const trimmedKey = rzKeyId.trim();
    if (rzEnabled && !trimmedKey) {
      setRzError("Please enter your Razorpay Key ID (starts with rzp_live_ or rzp_test_).");
      setRzSaving(false);
      return;
    }
    if (rzEnabled && !hasRzSecret && !rzKeySecret.trim()) {
      setRzError("Please enter your Razorpay Key Secret to activate online payments.");
      setRzSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpayEnabled: rzEnabled,
          razorpayKeyId: trimmedKey,
          ...(rzKeySecret.trim() ? { razorpayKeySecret: rzKeySecret.trim() } : {}),
          ...(rzWebhookSecret.trim()
            ? { razorpayWebhookSecret: rzWebhookSecret.trim() }
            : {}),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const s = data.settings;
        setRzEnabled(Boolean(s?.razorpayEnabled));
        setRzKeyId(s?.razorpayKeyId || trimmedKey);
        setHasRzSecret(Boolean(s?.hasRazorpayKeySecret));
        setHasRzWebhook(Boolean(s?.hasRazorpayWebhookSecret));
        setRzMode(s?.razorpayMode || "UNCONFIGURED");
        setRzKeySecret("");
        setRzWebhookSecret("");
        setRzSuccess(
          s?.razorpayEnabled && s?.razorpayMode !== "UNCONFIGURED"
            ? `Razorpay (${s.razorpayMode}) saved & active on Client Invoice Portals!`
            : "Razorpay gateway settings saved!"
        );
      } else {
        setRzError(data.error || "Failed to save Razorpay settings.");
      }
    } catch {
      setRzError("Network error while saving Razorpay settings.");
    } finally {
      setRzSaving(false);
    }
  };

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setWebhookCopied(true);
      setTimeout(() => setWebhookCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSigUploading(true);
    setSigSuccess("");
    setSigError("");

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/settings/signature", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok) {
        setSigVersion(Date.now());
        setSigSuccess("Signature updated! Auto-converted to clean transparent PNG across all Invoices & Quotations.");
      } else {
        setSigError(data.error || "Failed to upload signature.");
      }
    } catch {
      setSigError("Network error while uploading signature.");
    } finally {
      setSigUploading(false);
      e.target.value = "";
    }
  };

  const handleToggleWebsitePhone = async (nextChecked: boolean) => {
    setTogglingWebsitePhone(true);
    setProfileSuccess("");
    setProfileError("");

    const prevChecked = Boolean(profileData.showPhoneOnWebsite);
    setProfileData((prev) => ({ ...prev, showPhoneOnWebsite: nextChecked }));

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showPhoneOnWebsite: nextChecked }),
      });
      const data = await res.json();
      if (res.ok) {
        const synced = Boolean(data.settings?.showPhoneOnWebsite ?? nextChecked);
        setProfileData((prev) => ({ ...prev, showPhoneOnWebsite: synced }));
        setSavedProfile((prev) => ({ ...prev, showPhoneOnWebsite: synced }));
        setProfileSuccess(
          synced
            ? "Mobile number is now visible on public website (garvix.in)."
            : "Mobile number is now hidden from public website (garvix.in). Invoices & Letterhead keep it."
        );
      } else {
        setProfileData((prev) => ({ ...prev, showPhoneOnWebsite: prevChecked }));
        setProfileError(data.error || "Failed to update website phone visibility.");
      }
    } catch {
      setProfileData((prev) => ({ ...prev, showPhoneOnWebsite: prevChecked }));
      setProfileError("Network error while updating website phone visibility.");
    } finally {
      setTogglingWebsitePhone(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSuccess("");
    setProfileError("");

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileData),
      });
      const data = await res.json();
      if (res.ok) {
        const merged = {
          ...profileData,
          ...(data.settings || {}),
          showPhoneOnWebsite: Boolean(
            data.settings?.showPhoneOnWebsite ?? profileData.showPhoneOnWebsite
          ),
        };
        setProfileData(merged);
        setSavedProfile(merged);
        setProfileSuccess("Company profile & website settings updated in database!");
        setEditingProfile(false);
      } else {
        setProfileError(data.error || "Failed to update settings.");
      }
    } catch {
      setProfileError("Network error occurred.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      setPwError("Please fill in both current and new password.");
      return;
    }
    if (newPassword.length < 6) {
      setPwError("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("New password and confirm password do not match.");
      return;
    }

    setPwLoading(true);
    setPwError("");
    setPwSuccess("");

    try {
      const res = await fetch("/api/admin/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwSuccess("Password changed successfully! Keep it safe.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setPwError(data.error || "Failed to update password.");
      }
    } catch {
      setPwError("Network error occurred.");
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Company, GST & Bank Details */}
        <div className="lg:col-span-7 space-y-6">
          {/* Company Details */}
          <div className="admin-card p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Company & GST Profile
                </h3>
              </div>
              {!editingProfile ? (
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-sm"
                >
                  <Edit3 className="h-3.5 w-3.5 text-blue-600" /> Edit Settings
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingProfile(false);
                    setProfileData(savedProfile);
                  }}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              )}
            </div>

            {profileSuccess && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> {profileSuccess}
              </div>
            )}
            {profileError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 font-semibold flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" /> {profileError}
              </div>
            )}

            {editingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Company Registered Name *</label>
                    <input
                      type="text"
                      required
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      className="w-full admin-input py-2 px-3 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Tagline</label>
                    <input
                      type="text"
                      value={profileData.tagline}
                      onChange={(e) => setProfileData({ ...profileData, tagline: e.target.value })}
                      className="w-full admin-input py-2 px-3 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">GSTIN</label>
                    <input
                      type="text"
                      value={profileData.gstin}
                      onChange={(e) => {
                        const gstin = e.target.value.toUpperCase();
                        const stateCode = gstin.length >= 2 ? gstin.slice(0, 2) : profileData.stateCode;
                        setProfileData({ ...profileData, gstin, stateCode });
                      }}
                      placeholder="e.g. 06AANCG5453H1ZE"
                      className="w-full admin-input py-2 px-3 text-xs font-mono uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Company CIN (MCA)</label>
                    <input
                      type="text"
                      value={profileData.cin || ""}
                      onChange={(e) =>
                        setProfileData({ ...profileData, cin: e.target.value.toUpperCase() })
                      }
                      placeholder="U62011HR2026PTC152223"
                      className="w-full admin-input py-2 px-3 text-xs font-mono uppercase"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Home State</label>
                      <input
                        type="text"
                        value={profileData.state}
                        onChange={(e) => setProfileData({ ...profileData, state: e.target.value })}
                        className="w-full admin-input py-2 px-3 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">State Code</label>
                      <input
                        type="text"
                        value={profileData.stateCode}
                        onChange={(e) => setProfileData({ ...profileData, stateCode: e.target.value })}
                        className="w-full admin-input py-2 px-3 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Official Phone *</label>
                    <input
                      type="text"
                      required
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      className="w-full admin-input py-2 px-3 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Official Email *</label>
                    <input
                      type="email"
                      required
                      value={profileData.email}
                      onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                      className="w-full admin-input py-2 px-3 text-xs font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 cursor-pointer">
                      <div className="flex items-start gap-2.5">
                        <Globe className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-slate-900 block">
                            Show Mobile Number on Public Website (garvix.in)
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Uncheck to hide phone on Enquiry Form, Footer, Contact, About &amp; SEO. Invoices &amp; Letterhead always show it.
                          </span>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={Boolean(profileData.showPhoneOnWebsite)}
                        onChange={(e) =>
                          setProfileData({
                            ...profileData,
                            showPhoneOnWebsite: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                      />
                    </label>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 font-semibold mb-1">Registered Address *</label>
                    <textarea
                      rows={2}
                      required
                      value={profileData.address}
                      onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                      className="w-full admin-input py-2 px-3 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Business UPI ID * (for Dynamic QR)</label>
                    <input
                      type="text"
                      required
                      value={profileData.upiId}
                      onChange={(e) => setProfileData({ ...profileData, upiId: e.target.value })}
                      placeholder="e.g. garvix@upi"
                      className="w-full admin-input py-2 px-3 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">UPI Payee Display Name</label>
                    <input
                      type="text"
                      value={profileData.upiName}
                      onChange={(e) => setProfileData({ ...profileData, upiName: e.target.value })}
                      className="w-full admin-input py-2 px-3 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Bank Name (NEFT / IMPS)</label>
                    <input
                      type="text"
                      value={profileData.bankName || ""}
                      onChange={(e) => setProfileData({ ...profileData, bankName: e.target.value })}
                      placeholder="e.g. HDFC Bank"
                      className="w-full admin-input py-2 px-3 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Account Number</label>
                      <input
                        type="text"
                        value={profileData.accountNo || ""}
                        onChange={(e) => setProfileData({ ...profileData, accountNo: e.target.value })}
                        placeholder="Account No."
                        className="w-full admin-input py-2 px-3 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">IFSC Code</label>
                      <input
                        type="text"
                        value={profileData.ifscCode || ""}
                        onChange={(e) => setProfileData({ ...profileData, ifscCode: e.target.value.toUpperCase() })}
                        placeholder="HDFC0001234"
                        className="w-full admin-input py-2 px-3 text-xs font-mono uppercase"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" /> {savingProfile ? "Saving..." : "Save Settings"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProfile(false);
                      setProfileData(savedProfile);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Company Registered Name</label>
                  <div className="font-bold text-slate-900 text-sm">{profileData.name}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{profileData.tagline}</div>
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">GSTIN, CIN &amp; Home State</label>
                  <div className="font-mono font-bold text-slate-900 text-sm">
                    {profileData.gstin} ({profileData.state} - {profileData.stateCode})
                  </div>
                  {profileData.cin && (
                    <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                      CIN: {profileData.cin}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Official Phone</label>
                  <div className="font-mono text-slate-800">{profileData.phone}</div>
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Official Email</label>
                  <div className="font-mono text-slate-800">{profileData.email}</div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-500 font-semibold mb-1">Registered Business Address</label>
                  <div className="text-slate-800">{profileData.address}</div>
                </div>

                <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                  <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-slate-50 px-3.5 py-3 cursor-pointer transition">
                    <div className="flex items-start gap-2.5">
                      <Globe className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">
                            Show Mobile Number on Public Website
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              profileData.showPhoneOnWebsite
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {togglingWebsitePhone
                              ? "Updating..."
                              : profileData.showPhoneOnWebsite
                              ? "Visible on Site"
                              : "Hidden on Site"}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 block mt-0.5">
                          Controls phone visibility on garvix.in (Enquiry Form, Footer, Contact, About &amp; Google SEO). Invoices, Quotations &amp; Letterhead always retain your official phone.
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      disabled={togglingWebsitePhone}
                      checked={Boolean(profileData.showPhoneOnWebsite)}
                      onChange={(e) => handleToggleWebsitePhone(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0 disabled:opacity-50"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Bank & Payment Details */}
          <div className="admin-card p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Landmark className="h-5 w-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Bank & Dynamic UPI Payment Settings
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Business UPI ID</label>
                <div className="font-mono font-bold text-emerald-700 text-sm bg-emerald-50 border border-emerald-200 rounded-lg p-2">
                  {profileData.upiId}
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">UPI Payee Name</label>
                <div className="font-bold text-slate-900 text-sm bg-slate-50 border border-slate-200 rounded-lg p-2">
                  {profileData.upiName}
                </div>
              </div>

              {(profileData.bankName || profileData.accountNo || profileData.ifscCode) && (
                <>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Bank Name</label>
                    <div className="font-semibold text-slate-900 text-xs bg-slate-50 border border-slate-200 rounded-lg p-2">
                      {profileData.bankName || "—"}
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Account No. &amp; IFSC</label>
                    <div className="font-mono font-semibold text-slate-900 text-xs bg-slate-50 border border-slate-200 rounded-lg p-2">
                      {profileData.accountNo || "—"} {profileData.ifscCode ? `• ${profileData.ifscCode}` : ""}
                    </div>
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  💡 This UPI ID is automatically encoded into the <b>Dynamic NPCI QR code</b> generated on every Tax Invoice and Client Payment Portal link for instant settlement.
                </p>
              </div>
            </div>
          </div>

          {/* Authorized Signatory Digital Signature */}
          <div className="admin-card p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <PenTool className="h-5 w-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Authorized Signatory Signature
                </h3>
              </div>
              <label className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm cursor-pointer transition">
                <Upload className="h-3.5 w-3.5" />
                <span>{sigUploading ? "Uploading..." : "Upload / Change"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={sigUploading}
                  onChange={handleSignatureUpload}
                  className="hidden"
                />
              </label>
            </div>

            {sigSuccess && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> {sigSuccess}
              </div>
            )}
            {sigError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 font-semibold flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" /> {sigError}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex h-20 w-48 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-2 shrink-0">
                <img
                  src={`/api/public/signature?v=${sigVersion}`}
                  alt="Authorized Signatory"
                  className="max-h-16 w-auto object-contain"
                />
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <p className="font-bold text-slate-900">Active Signature on Invoices &amp; Quotations</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Automatically appears above <b>For {profileData.name} — Authorized Signatory</b>. Upload any PNG/JPG signature photo — white background is removed automatically.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Security & Change Password */}
        <div className="lg:col-span-5 space-y-6">
          <div className="admin-card p-6">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Lock className="h-5 w-5 text-rose-600" />
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Change Account Password
                </h3>
                <p className="text-[11px] text-slate-500">Logged in as: {sessionEmail}</p>
              </div>
            </div>

            {pwSuccess && (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800 font-semibold">
                {pwSuccess}
              </div>
            )}
            {pwError && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 font-semibold">
                {pwError}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Current Password *
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter current password (e.g. admin123)"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full admin-input py-2 px-3 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  New Password * (Min 6 Characters)
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter strong new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full admin-input py-2 px-3 text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Confirm New Password *
                </label>
                <input
                  type="password"
                  required
                  placeholder="Re-type new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full admin-input py-2 px-3 text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={pwLoading}
                className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 py-2.5 text-xs font-bold text-white shadow-sm transition disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" /> {pwLoading ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>

          {/* Razorpay Payment Gateway Card */}
          <div className="admin-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-indigo-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Razorpay Payment Gateway
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Accept Credit/Debit Cards, NetBanking &amp; UPI on Invoices
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  rzEnabled && rzMode === "LIVE"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : rzEnabled && rzMode === "TEST"
                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                    : "bg-slate-100 text-slate-500 border border-slate-200"
                }`}
              >
                {rzEnabled && rzMode !== "UNCONFIGURED" ? rzMode : "OFF"}
              </span>
            </div>

            {rzSuccess && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800 font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> {rzSuccess}
              </div>
            )}
            {rzError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 font-semibold flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" /> {rzError}
              </div>
            )}

            <form onSubmit={handleSaveRazorpay} className="space-y-3.5 text-xs">
              <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 cursor-pointer">
                <div>
                  <span className="font-bold text-slate-900 block">
                    Enable Razorpay on Client Invoices
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Shows &quot;Pay via Card / NetBanking / UPI&quot; button &amp; auto-marks Paid
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={rzEnabled}
                  onChange={(e) => setRzEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
              </label>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Razorpay Key ID *
                </label>
                <input
                  type="text"
                  value={rzKeyId}
                  onChange={(e) => setRzKeyId(e.target.value)}
                  placeholder="rzp_live_XXXXXXXXXXXXXX"
                  className="w-full admin-input py-2 px-3 text-xs font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">
                    Razorpay Key Secret *
                  </label>
                  {hasRzSecret && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">
                      Saved ✓
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  value={rzKeySecret}
                  onChange={(e) => setRzKeySecret(e.target.value)}
                  placeholder={
                    hasRzSecret
                      ? "•••••••••••• (leave blank to keep existing secret)"
                      : "Enter Razorpay Key Secret"
                  }
                  className="w-full admin-input py-2 px-3 text-xs font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">
                    Webhook Secret (Recommended for Auto-Reconcile)
                  </label>
                  {hasRzWebhook && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">
                      Saved ✓
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  value={rzWebhookSecret}
                  onChange={(e) => setRzWebhookSecret(e.target.value)}
                  placeholder={
                    hasRzWebhook
                      ? "•••••••••••• (leave blank to keep existing)"
                      : "Optional — set same secret in Razorpay Webhook"
                  }
                  className="w-full admin-input py-2 px-3 text-xs font-mono"
                />
              </div>

              <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-800">
                    Razorpay Webhook URL
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyWebhook}
                    className="inline-flex items-center gap-1 rounded bg-white border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100 transition"
                  >
                    {webhookCopied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="font-mono text-[11px] text-indigo-950 break-all">
                  {webhookUrl}
                </p>
                <p className="text-[10.5px] text-slate-600 leading-snug">
                  In Razorpay Dashboard → <b>Account &amp; Settings → Webhooks</b>, add this URL and enable <b>payment.captured</b> &amp; <b>order.paid</b>.
                </p>
              </div>

              <button
                type="submit"
                disabled={rzSaving}
                className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 py-2.5 text-xs font-bold text-white shadow-sm transition disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {rzSaving ? "Saving Gateway Settings..." : "Save Razorpay Settings"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
