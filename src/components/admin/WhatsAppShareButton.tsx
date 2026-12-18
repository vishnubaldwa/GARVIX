"use client";

import { MessageSquareShare } from "lucide-react";
import { formatINR } from "@/lib/gst";

export function WhatsAppShareButton({
  phone,
  clientName,
  documentType,
  documentNumber,
  amount,
  portalUrl,
  customLabel,
  companyName,
  paymentStatus,
  balanceDue,
  iconOnly = false,
}: {
  phone?: string | null;
  clientName: string;
  documentType: "Quotation" | "Tax Invoice" | "Proforma Invoice" | "Payment Reminder" | "AMC Renewal" | string;
  documentNumber: string;
  amount: number;
  portalUrl: string;
  customLabel?: string;
  companyName?: string;
  paymentStatus?: string;
  balanceDue?: number;
  iconOnly?: boolean;
}) {
  const handleShare = () => {
    const orgName = companyName?.trim() || "GARVIX SOFTWARE SOLUTIONS PRIVATE LIMITED";
    let cleanPhone = "";
    if (phone) {
      cleanPhone = phone.replace(/[^\d]/g, "");
      if (cleanPhone.length === 10) {
        cleanPhone = "91" + cleanPhone;
      }
    }

    const isPaid = paymentStatus === "PAID" || (typeof balanceDue === "number" && balanceDue <= 0.01 && paymentStatus === "PAID");
    const isPartial = paymentStatus === "PARTIAL" && typeof balanceDue === "number" && balanceDue > 0.01;

    let message = "";
    if (documentType === "AMC Renewal") {
      message = `Dear ${clientName},\n\nThis is a friendly reminder that your Annual Maintenance Contract (AMC) *#${documentNumber}* with *${orgName}* is due for renewal.\n\n💰 *Annual Value:* ${formatINR(amount)}\n\nTo ensure uninterrupted hardware maintenance and priority technical support, please renew your contract.\n\n🔗 *Details:* ${portalUrl}\n\nThank you!`;
    } else if (documentType === "Payment Reminder") {
      const dueAmt = typeof balanceDue === "number" && balanceDue > 0 ? balanceDue : amount;
      message = `Dear ${clientName},\n\nThis is a gentle payment reminder regarding Invoice *#${documentNumber}* with an outstanding balance of *${formatINR(dueAmt)}* due to *${orgName}*.\n\nKindly arrange the clearance at your earliest convenience.\n\n🔗 *View & Pay Online:* ${portalUrl}\n\nThank you!`;
    } else if (isPaid) {
      message = `Dear ${clientName},\n\nThank you for your payment! Please find your settled ${documentType} & Payment Receipt *#${documentNumber}* for *${formatINR(amount)}* from *${orgName}*.\n\n✅ *Status:* PAID IN FULL (Balance Due: ₹0.00)\n🔗 *Download Paid Receipt / PDF:* ${portalUrl}\n\nThank you for your business!`;
    } else if (documentType === "Proforma Invoice") {
      const dueLine = isPartial
        ? `\n💵 *Balance Payable:* ${formatINR(balanceDue!)}`
        : "";
      message = `Dear ${clientName},\n\nPlease find your Proforma Invoice *#${documentNumber}* for *${formatINR(amount)}* from *${orgName}*.${dueLine}\n\n🔗 *View & Pay Online:* ${portalUrl}\n\nThank you for choosing ${orgName}!`;
    } else {
      const dueLine = isPartial
        ? `\n💵 *Balance Due:* ${formatINR(balanceDue!)}`
        : "";
      message = `Dear ${clientName},\n\nPlease find your ${documentType} *#${documentNumber}* for *${formatINR(amount)}* from *${orgName}*.${dueLine}\n\n🔗 *View & Download Document:* ${portalUrl}\n\nThank you for choosing ${orgName}!`;
    }

    const encodedMessage = encodeURIComponent(message);
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodedMessage}`
      : `https://wa.me/?text=${encodedMessage}`;

    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={
        iconOnly
          ? "inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100 transition"
          : "inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-300 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 transition shadow-sm"
      }
      title="Share directly to Client via WhatsApp"
    >
      <MessageSquareShare className={iconOnly ? "h-3.5 w-3.5 text-emerald-600" : "h-3 w-3 text-emerald-600"} />
      {!iconOnly && <span>{customLabel || "WhatsApp"}</span>}
    </button>
  );
}
