"use client";

import { useRouter } from "next/navigation";
import { Calendar } from "lucide-react";

export interface PeriodOption {
  key: string;
  label: string;
  group: "MONTH" | "QUARTER" | "ALL";
}

export function GstPeriodSelector({
  selectedKey,
  options,
}: {
  selectedKey: string;
  options: PeriodOption[];
}) {
  const router = useRouter();
  const monthOpts = options.filter((o) => o.group === "MONTH");
  const quarterOpts = options.filter((o) => o.group === "QUARTER");
  const allOpts = options.filter((o) => o.group === "ALL");

  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-sm">
      <Calendar className="h-3.5 w-3.5 text-blue-600 shrink-0" />
      <label
        htmlFor="gst-period-select"
        className="text-[11px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap"
      >
        Return Period:
      </label>
      <select
        id="gst-period-select"
        value={selectedKey}
        onChange={(e) => {
          const next = e.target.value;
          router.push(
            next === "all"
              ? "/admin/gst-returns?period=all"
              : `/admin/gst-returns?period=${encodeURIComponent(next)}`
          );
        }}
        className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none cursor-pointer pr-1"
      >
        {monthOpts.length > 0 && (
          <optgroup label="Monthly (GSTR-1 / 3B)">
            {monthOpts.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </optgroup>
        )}
        {quarterOpts.length > 0 && (
          <optgroup label="Quarterly (QRMP)">
            {quarterOpts.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </optgroup>
        )}
        {allOpts.length > 0 && (
          <optgroup label="Cumulative">
            {allOpts.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}
