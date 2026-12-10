"use client";

import { useMemo, useState } from "react";
import {
  FileText,
  Printer,
  RotateCcw,
  Sparkles,
  PenTool,
  Stamp,
  Calendar,
  Hash,
} from "lucide-react";
import { CompanySettingsData } from "@/lib/settings";

interface LetterTemplate {
  id: string;
  label: string;
  showRefDate: boolean;
  refNo: string;
  recipient: string;
  subject: string;
  body: string;
  showSignature: boolean;
}

function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getTemplates(companyName: string, cin: string): LetterTemplate[] {
  return [
    {
      id: "blank",
      label: "Blank Letterhead",
      showRefDate: false,
      refNo: "",
      recipient: "",
      subject: "",
      body: "",
      showSignature: true,
    },
    {
      id: "board_resolution",
      label: "Board Resolution (MCA / Bank)",
      showRefDate: true,
      refNo: "GARVIX/BR/2026-27/01",
      recipient: "",
      subject:
        "CERTIFIED TRUE COPY OF THE RESOLUTION PASSED AT THE MEETING OF THE BOARD OF DIRECTORS",
      body: `**RESOLVED THAT** the Board of Directors of **${companyName}** (CIN: ${cin}) hereby approves and authorizes **Mr. Vishnu Baldwa**, Director of the Company, to sign, execute, submit, and deliver all necessary applications, forms, agreements, declarations, and related documents on behalf of the Company.

**RESOLVED FURTHER THAT** Mr. Vishnu Baldwa, Director, be and is hereby authorized to take all such steps and perform all such acts, deeds, and things as may be necessary, proper, or incidental to give effect to the above resolution.

**CERTIFIED TO BE TRUE COPY**`,
      showSignature: true,
    },
    {
      id: "authority",
      label: "Authorization Letter",
      showRefDate: true,
      refNo: "GARVIX/AUTH/2026-27/01",
      recipient: "To Whomsoever It May Concern,",
      subject: "Letter of Authorization",
      body: `This is to certify that **${companyName}** hereby authorizes **[Authorized Person Name]**, holding designation **[Designation]** (ID Proof: **[Aadhaar / PAN No.]**), to represent the Company and submit/collect official documents, complete verifications, and liaise on our behalf for **[Purpose / Department / Bank Name]**.

The specimen signature of the authorized representative is attested below for your kind reference and records.

We request you to extend your kind cooperation and assistance in this regard.`,
      showSignature: true,
    },
    {
      id: "offer",
      label: "Offer / Appointment Letter",
      showRefDate: true,
      refNo: "GARVIX/HR/2026-27/01",
      recipient: "To,\n[Candidate Full Name]\n[Candidate Address / City]",
      subject: "Offer of Employment — [Job Title / Role]",
      body: `Dear **[Candidate Name]**,

We are pleased to offer you the position of **[Job Title]** at **${companyName}**, effective from **[Joining Date]**, based at our Gurugram office / remote arrangement as discussed.

**Key Terms of Engagement:**
1. **Compensation:** Your annual CTC shall be **INR [Amount]/-** payable monthly as per company payroll policy.
2. **Probation Period:** You will be on probation for **3 (three) months** from your date of joining.
3. **Confidentiality & IP:** All source code, software designs, client data, and intellectual property created during employment shall remain the sole property of ${companyName}.

Please sign and return a duplicate copy of this letter as a token of your acceptance. We look forward to welcoming you to the GARVIX team.`,
      showSignature: true,
    },
    {
      id: "completion",
      label: "Work Completion Certificate",
      showRefDate: true,
      refNo: "GARVIX/WCC/2026-27/01",
      recipient: "To,\n[Client Company Name]\n[Client Address]",
      subject: "Project Handover & Work Completion Certificate",
      body: `Dear Sir / Madam,

This is to certify that **${companyName}** has successfully completed the design, development, testing, and deployment of **[Project / Software / RFID System Name]** as per the agreed scope of work and technical specifications.

**Deliverables Completed:**
1. Application / System deployed on production environment and verified live.
2. Admin access credentials, operational walkthrough, and onboarding completed.
3. Post-deployment bug-fixing support active for **30 days** from the handover date as per agreed Terms & Conditions.

We thank you for partnering with GARVIX and remain committed to supporting your business growth.`,
      showSignature: true,
    },
    {
      id: "noc",
      label: "No Objection Certificate (NOC)",
      showRefDate: true,
      refNo: "GARVIX/NOC/2026-27/01",
      recipient: "To Whomsoever It May Concern,",
      subject: "No Objection Certificate (NOC)",
      body: `This is to certify that **${companyName}** has **no objection** to **[Description of Request / Purpose / Entity Name]** in accordance with applicable statutory regulations and company policies.

This No Objection Certificate is issued upon request for official submission and verification purposes only, without any financial liability on the Company unless expressly agreed in writing.`,
      showSignature: true,
    },
  ];
}

function renderFormattedLine(line: string, lineIdx: number) {
  // Supports inline **bold** segments cleanly without dangerouslySetInnerHTML
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span key={lineIdx}>
      {parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return (
            <strong key={idx} className="font-bold text-slate-950">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </span>
  );
}

export function LetterheadComposer({
  company,
  defaultSignatoryName,
}: {
  company: CompanySettingsData;
  defaultSignatoryName: string;
}) {
  const companyLegalName =
    company.name && company.name.toUpperCase() !== "GARVIX TECHNOLOGIES"
      ? company.name
      : "GARVIX SOFTWARE SOLUTIONS PRIVATE LIMITED";
  const cin = company.cin || "U62011HR2026PTC152223";
  const gstin = company.gstin || "06AANCG5453H1ZE";
  const phone = company.phone || "+91 99507 18876";
  const email = company.email || "info@garvix.in";
  const address =
    company.address ||
    "G-53, Ground Floor, Tower A, Ansal Corporate Plaza, Palam Vihar, Gurugram, Haryana - 122017";

  const templates = useMemo(
    () => getTemplates(companyLegalName, cin),
    [companyLegalName, cin]
  );

  const [activeTemplateId, setActiveTemplateId] = useState("blank");
  const [showRefDate, setShowRefDate] = useState(false);
  const [refNo, setRefNo] = useState("");
  const [letterDate, setLetterDate] = useState<string>(getTodayIso);
  const [recipient, setRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [showSignature, setShowSignature] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);
  const [showStampBox, setShowStampBox] = useState(false);
  const [signatoryName, setSignatoryName] = useState(
    defaultSignatoryName || "Vishnu Baldwa"
  );
  const [signatoryRole, setSignatoryRole] = useState(
    "Director / Authorized Signatory"
  );

  const applyTemplate = (tpl: LetterTemplate) => {
    setActiveTemplateId(tpl.id);
    setShowRefDate(tpl.showRefDate);
    setRefNo(tpl.refNo);
    setRecipient(tpl.recipient);
    setSubject(tpl.subject);
    setBody(tpl.body);
    setShowSignature(tpl.showSignature);
  };

  const handlePrint = () => {
    window.print();
  };

  const brandWordmark = companyLegalName.split(" ")[0] || "GARVIX";
  const brandRest =
    companyLegalName.split(" ").slice(1).join(" ") ||
    "SOFTWARE SOLUTIONS PRIVATE LIMITED";

  const paragraphs = body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6 print:space-y-0">
      {/* Scoped full-bleed A4 print CSS for Letterhead only */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 0 !important;
          }
          body {
            background: #ffffff !important;
          }
          .letterhead-print-sheet {
            width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* Top Action Header (Hidden in Print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="h-6 w-6 text-amber-600" />
            Official Company Letterhead &amp; Composer
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Print a blank MCA-compliant GARVIX letterhead PDF or draft &amp; sign official letters directly in 1 click.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyTemplate(templates[0])}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition shadow-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Blank Letterhead
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-amber-300 shadow-md transition"
          >
            <Printer className="h-4 w-4" />
            Print / Save A4 PDF
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start print:block">
        {/* Left Editor Panel (Hidden in Print) */}
        <div className="xl:col-span-5 space-y-4 no-print">
          {/* Quick Templates */}
          <div className="admin-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>Quick Letter Templates</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    activeTemplateId === tpl.id
                      ? "border-slate-900 bg-slate-900 text-amber-300 shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Letter Content Form */}
          <div className="admin-card p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-slate-800">
                Letter Content (Leave blank for empty letterhead)
              </span>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showRefDate}
                  onChange={(e) => setShowRefDate(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                />
                Show Ref &amp; Date
              </label>
            </div>

            {showRefDate && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1 font-semibold text-slate-700 mb-1">
                    <Hash className="h-3 w-3 text-slate-400" /> Reference No.
                  </label>
                  <input
                    type="text"
                    value={refNo}
                    onChange={(e) => setRefNo(e.target.value)}
                    placeholder="e.g. GARVIX/2026-27/001"
                    className="w-full admin-input py-2 px-3 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1 font-semibold text-slate-700 mb-1">
                    <Calendar className="h-3 w-3 text-slate-400" /> Date
                  </label>
                  <input
                    type="date"
                    value={letterDate}
                    onChange={(e) => setLetterDate(e.target.value)}
                    className="w-full admin-input py-2 px-3 text-xs font-mono"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Recipient / To Block (Optional)
              </label>
              <textarea
                rows={2}
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="e.g. To,&#10;The Branch Manager, ICICI Bank..."
                className="w-full admin-input py-2 px-3 text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Subject Line (Optional)
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Authorization for Bank / MCA Submission"
                className="w-full admin-input py-2 px-3 text-xs font-semibold"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700">
                  Letter Body
                </label>
                <span className="text-[10px] text-slate-400">
                  Tip: Wrap text in **bold** for emphasis
                </span>
              </div>
              <textarea
                rows={9}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Type or paste your letter content here... Leave empty to export a clean Blank Letterhead PDF."
                className="w-full admin-input py-2.5 px-3 text-xs leading-relaxed"
              />
            </div>
          </div>

          {/* Signature & Styling Controls */}
          <div className="admin-card p-5 space-y-4 text-xs">
            <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-slate-800">
              <PenTool className="h-4 w-4 text-blue-600" />
              <span>Signature &amp; Watermark Options</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showSignature}
                  onChange={(e) => setShowSignature(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span className="font-semibold text-slate-800">Digital Sign</span>
              </label>

              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showWatermark}
                  onChange={(e) => setShowWatermark(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span className="font-semibold text-slate-800">Watermark</span>
              </label>

              <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showStampBox}
                  onChange={(e) => setShowStampBox(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span className="font-semibold text-slate-800 inline-flex items-center gap-1">
                  <Stamp className="h-3 w-3 text-slate-500" /> Seal Space
                </span>
              </label>
            </div>

            {showSignature && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Signatory Name
                  </label>
                  <input
                    type="text"
                    value={signatoryName}
                    onChange={(e) => setSignatoryName(e.target.value)}
                    className="w-full admin-input py-2 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Designation
                  </label>
                  <input
                    type="text"
                    value={signatoryRole}
                    onChange={(e) => setSignatoryRole(e.target.value)}
                    className="w-full admin-input py-2 px-3 text-xs"
                  />
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500 leading-relaxed bg-amber-50/70 border border-amber-200/70 rounded-lg p-2.5">
              💡 Click <b>Print / Save A4 PDF</b> → choose <b>Save as PDF</b> (turn <b>Background graphics ON</b> in Chrome print dialog for the gold &amp; obsidian header bars).
            </p>
          </div>
        </div>

        {/* Right Live A4 Preview / Printable Sheet */}
        <div className="xl:col-span-7 overflow-x-auto pb-4 print:overflow-visible print:pb-0">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-500 no-print">
            <span>LIVE A4 PREVIEW (210mm × 297mm)</span>
            <span className="font-mono text-amber-700">CIN: {cin}</span>
          </div>

          <div
            className="letterhead-print-sheet mx-auto bg-white text-slate-900 shadow-2xl border border-slate-200 flex flex-col justify-between relative overflow-hidden"
            style={{
              width: "210mm",
              minHeight: "297mm",
            }}
          >
            {/* Top Obsidian & Brushed Gold Bar */}
            <div>
              <div
                style={{
                  height: "4.5mm",
                  width: "100%",
                  background:
                    "linear-gradient(90deg, #0d0f14 0%, #1c202a 68%, #0d0f14 100%)",
                }}
              />
              <div
                style={{
                  height: "1.1mm",
                  width: "100%",
                  background:
                    "linear-gradient(90deg, #a67c34 0%, #e8cb82 38%, #d8b56c 68%, #9b7029 100%)",
                }}
              />

              {/* Subtle Top-Right Warm Gold Ambient Glow */}
              <div
                className="pointer-events-none absolute right-0"
                style={{
                  top: "5.6mm",
                  width: "56mm",
                  height: "28mm",
                  background:
                    "radial-gradient(circle at 100% 0%, rgba(216,181,108,0.12) 0%, rgba(216,181,108,0) 70%)",
                }}
              />

              {/* Official Header */}
              <header
                className="relative z-10 flex items-center justify-between gap-6"
                style={{ padding: "8.5mm 16mm 6mm 16mm" }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className="shrink-0"
                    style={{
                      width: "15.5mm",
                      height: "15.5mm",
                      filter: "drop-shadow(0 2px 5px rgba(15,16,19,0.18))",
                    }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 64 64"
                      fill="none"
                      className="w-full h-full block"
                    >
                      <defs>
                        <linearGradient
                          id="lhBg"
                          x1="0"
                          y1="0"
                          x2="64"
                          y2="64"
                          gradientUnits="userSpaceOnUse"
                        >
                          <stop offset="0%" stopColor="#25272b" />
                          <stop offset="100%" stopColor="#0f1013" />
                        </linearGradient>
                        <linearGradient
                          id="lhGold"
                          x1="8"
                          y1="8"
                          x2="56"
                          y2="56"
                          gradientUnits="userSpaceOnUse"
                        >
                          <stop offset="0%" stopColor="#f4dca2" />
                          <stop offset="42%" stopColor="#d8b56c" />
                          <stop offset="100%" stopColor="#a67c34" />
                        </linearGradient>
                      </defs>
                      <rect width="64" height="64" rx="14" fill="url(#lhBg)" />
                      <rect
                        x="0.75"
                        y="0.75"
                        width="62.5"
                        height="62.5"
                        rx="13.25"
                        stroke="#d8b56c"
                        strokeOpacity="0.45"
                        strokeWidth="1.5"
                      />
                      <g transform="translate(8, 11) scale(0.315)">
                        <path
                          fill="url(#lhGold)"
                          d="M 58 30 L 96 30 L 74 51 L 37 51 C 25 57, 21 76, 25 94 C 31 112, 54 114, 76 108 L 76 90 L 40 90 L 60 70 L 103 70 L 103 88 L 74 118 C 60 130, 38 132, 22 121 C 5 109, 2 86, 11 67 C 19 52, 36 44, 58 30 Z"
                        />
                        <path
                          stroke="url(#lhGold)"
                          strokeWidth="7.2"
                          strokeLinecap="round"
                          d="M 108 27 A 14 14 0 0 1 122 41"
                        />
                        <path
                          stroke="url(#lhGold)"
                          strokeWidth="7.2"
                          strokeLinecap="round"
                          d="M 108 15 A 26 26 0 0 1 134 41"
                        />
                        <path
                          stroke="url(#lhGold)"
                          strokeWidth="7.2"
                          strokeLinecap="round"
                          d="M 108 3 A 38 38 0 0 1 146 41"
                        />
                      </g>
                    </svg>
                  </div>

                  <div className="min-w-0">
                    <div
                      className="font-black text-[#0f1218] leading-none"
                      style={{ fontSize: "22pt", letterSpacing: "0.2em" }}
                    >
                      {brandWordmark}
                    </div>
                    <div
                      className="font-extrabold uppercase"
                      style={{
                        fontSize: "8pt",
                        letterSpacing: "0.12em",
                        color: "#936b25",
                        marginTop: "1.4mm",
                      }}
                    >
                      {brandRest}
                    </div>
                    <div
                      className="font-medium text-slate-500"
                      style={{ fontSize: "7.3pt", marginTop: "0.6mm" }}
                    >
                      Enterprise ERP &bull; Retail &amp; Restaurant POS &bull; UHF RFID Solutions
                    </div>
                  </div>
                </div>

                <div
                  className="text-right shrink-0 text-slate-700"
                  style={{
                    fontSize: "7.5pt",
                    lineHeight: 1.52,
                    borderLeft: "0.5mm solid rgba(216,181,108,0.45)",
                    paddingLeft: "4.5mm",
                  }}
                >
                  <div className="whitespace-nowrap">
                    <span className="font-bold text-slate-900">CIN:</span>{" "}
                    <span className="font-mono">{cin}</span>
                  </div>
                  <div className="whitespace-nowrap">
                    <span className="font-bold text-slate-900">GSTIN:</span>{" "}
                    <span className="font-mono">{gstin}</span>
                  </div>
                  <div className="whitespace-nowrap">
                    <span className="font-bold text-slate-900">Phone:</span>{" "}
                    <span>{phone}</span>
                  </div>
                  <div className="whitespace-nowrap">
                    <span className="font-bold text-slate-900">Email:</span>{" "}
                    <span>{email}</span>
                  </div>
                  <div className="whitespace-nowrap">
                    <span className="font-bold text-slate-900">Web:</span>{" "}
                    <span>www.garvix.in</span>
                  </div>
                </div>
              </header>

              {/* Header Divider */}
              <div style={{ padding: "0 16mm" }}>
                <div
                  style={{
                    height: "0.55mm",
                    width: "100%",
                    background:
                      "linear-gradient(90deg, #b88c3e 0%, #d8b56c 32%, #cbd5e1 100%)",
                  }}
                />
              </div>
            </div>

            {/* Main Letter Body Area */}
            <main
              className="flex-1 relative flex flex-col justify-between"
              style={{ padding: "8mm 18mm 6mm 18mm" }}
            >
              {/* Subtle Centered GARVIX Emblem Watermark */}
              {showWatermark && (
                <div
                  className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={{ width: "96mm", height: "86mm", opacity: 0.045 }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 152 136"
                    fill="none"
                    className="w-full h-full block"
                  >
                    <defs>
                      <linearGradient
                        id="lhWmGold"
                        x1="12%"
                        y1="8%"
                        x2="88%"
                        y2="92%"
                      >
                        <stop offset="0%" stopColor="#c9a050" />
                        <stop offset="100%" stopColor="#8f6823" />
                      </linearGradient>
                    </defs>
                    <path
                      fill="url(#lhWmGold)"
                      d="M 58 30 L 96 30 L 74 51 L 37 51 C 25 57, 21 76, 25 94 C 31 112, 54 114, 76 108 L 76 90 L 40 90 L 60 70 L 103 70 L 103 88 L 74 118 C 60 130, 38 132, 22 121 C 5 109, 2 86, 11 67 C 19 52, 36 44, 58 30 Z"
                    />
                    <path
                      stroke="url(#lhWmGold)"
                      strokeWidth="6.8"
                      strokeLinecap="round"
                      d="M 108 27 A 14 14 0 0 1 122 41"
                    />
                    <path
                      stroke="url(#lhWmGold)"
                      strokeWidth="6.8"
                      strokeLinecap="round"
                      d="M 108 15 A 26 26 0 0 1 134 41"
                    />
                    <path
                      stroke="url(#lhWmGold)"
                      strokeWidth="6.8"
                      strokeLinecap="round"
                      d="M 108 3 A 38 38 0 0 1 146 41"
                    />
                  </svg>
                </div>
              )}

              {/* Letter Text Content */}
              <div className="relative z-10 space-y-4">
                {showRefDate && (
                  <div
                    className="flex items-center justify-between text-slate-700 font-semibold"
                    style={{ fontSize: "9.5pt" }}
                  >
                    <div>
                      {refNo ? (
                        <>
                          <span className="text-slate-500">Ref. No.:</span>{" "}
                          <span className="font-mono text-slate-900">{refNo}</span>
                        </>
                      ) : (
                        <span className="text-slate-400">&nbsp;</span>
                      )}
                    </div>
                    <div>
                      {letterDate ? (
                        <>
                          <span className="text-slate-500">Date:</span>{" "}
                          <span className="text-slate-900">
                            {formatDisplayDate(letterDate)}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                )}

                {recipient.trim() && (
                  <div
                    className="whitespace-pre-line text-slate-800 font-medium leading-relaxed"
                    style={{ fontSize: "10pt" }}
                  >
                    {recipient}
                  </div>
                )}

                {subject.trim() && (
                  <div
                    className="font-bold text-slate-950 underline underline-offset-4 decoration-amber-700/60 leading-snug pt-1"
                    style={{ fontSize: "10.5pt" }}
                  >
                    {subject.toUpperCase().startsWith("CERTIFIED")
                      ? subject
                      : `Subject: ${subject}`}
                  </div>
                )}

                {paragraphs.length > 0 && (
                  <div
                    className="space-y-3 text-slate-800 leading-relaxed text-justify"
                    style={{ fontSize: "10pt" }}
                  >
                    {paragraphs.map((para, pIdx) => (
                      <p key={pIdx} className="whitespace-pre-line">
                        {para.split("\n").map((line, lIdx, arr) => (
                          <span key={lIdx}>
                            {renderFormattedLine(line, lIdx)}
                            {lIdx < arr.length - 1 ? <br /> : null}
                          </span>
                        ))}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Bottom Signature & Optional Company Stamp Row */}
              {(showSignature || showStampBox) && (
                <div
                  className="relative z-10 mt-10 flex items-end justify-between gap-6 print-avoid-break"
                  style={{ paddingBottom: "2mm" }}
                >
                  <div>
                    {showStampBox && (
                      <div
                        className="flex flex-col items-center justify-center rounded-full border border-dashed border-slate-300 text-center text-slate-400"
                        style={{ width: "30mm", height: "30mm" }}
                      >
                        <span style={{ fontSize: "7pt" }} className="font-semibold uppercase tracking-wider">
                          Company Seal
                        </span>
                      </div>
                    )}
                  </div>

                  {showSignature && (
                    <div
                      className="text-right shrink-0 ml-auto"
                      style={{ width: "88mm" }}
                    >
                      <div
                        className="font-bold text-slate-900 whitespace-nowrap"
                        style={{
                          fontSize: "8pt",
                          letterSpacing: "0.02em",
                          marginBottom: "1.5mm",
                        }}
                      >
                        For {companyLegalName}
                      </div>
                      <div
                        className="flex items-end justify-end border-b border-dashed border-slate-400"
                        style={{
                          height: "16mm",
                          paddingBottom: "1mm",
                          marginBottom: "1.5mm",
                        }}
                      >
                        <img
                          src="/api/public/signature"
                          alt="Authorized Signatory"
                          style={{
                            maxHeight: "14.5mm",
                            maxWidth: "52mm",
                            objectFit: "contain",
                          }}
                        />
                      </div>
                      <div
                        className="font-bold text-slate-900"
                        style={{ fontSize: "8.5pt" }}
                      >
                        {signatoryName}
                      </div>
                      <div
                        className="font-semibold text-slate-500"
                        style={{ fontSize: "7.5pt" }}
                      >
                        {signatoryRole}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </main>

            {/* Statutory Footer */}
            <footer className="relative z-10">
              <div
                className="text-center"
                style={{
                  margin: "0 16mm",
                  padding: "3.5mm 0 4.5mm 0",
                  borderTop: "0.45mm solid rgba(184,140,62,0.55)",
                }}
              >
                <div
                  className="font-semibold text-slate-700"
                  style={{ fontSize: "7.5pt", marginBottom: "1.1mm" }}
                >
                  <span
                    className="font-bold uppercase"
                    style={{ color: "#936b25", letterSpacing: "0.05em" }}
                  >
                    Regd. Office:
                  </span>{" "}
                  {address}
                </div>
                <div className="text-slate-600" style={{ fontSize: "7.1pt" }}>
                  {phone}
                  <span className="mx-1.5 font-bold" style={{ color: "#c89f53" }}>
                    &bull;
                  </span>
                  {email}
                  <span className="mx-1.5 font-bold" style={{ color: "#c89f53" }}>
                    &bull;
                  </span>
                  www.garvix.in
                  <span className="mx-1.5 font-bold" style={{ color: "#c89f53" }}>
                    &bull;
                  </span>
                  CIN: {cin}
                  <span className="mx-1.5 font-bold" style={{ color: "#c89f53" }}>
                    &bull;
                  </span>
                  GSTIN: {gstin}
                </div>
              </div>
              <div
                style={{
                  height: "0.8mm",
                  width: "100%",
                  background:
                    "linear-gradient(90deg, #9b7029 0%, #e8cb82 50%, #9b7029 100%)",
                }}
              />
              <div
                style={{
                  height: "3.2mm",
                  width: "100%",
                  background:
                    "linear-gradient(90deg, #0d0f14 0%, #1c202a 50%, #0d0f14 100%)",
                }}
              />
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
}
