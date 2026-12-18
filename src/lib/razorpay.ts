import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { hasQuotationOnlyWording, PAID_TAX_INVOICE_TERMS } from "@/lib/terms-templates";

// In-process per-payment serialization lock to prevent checkout verify + webhook
// simultaneous ReadCommitted races before PostgreSQL commits the first row.
const inFlightRazorpayPayments = new Map<string, Promise<unknown>>();

export interface RazorpayCredentials {
  enabled: boolean;
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  mode: "LIVE" | "TEST" | "UNCONFIGURED";
}

export async function getRazorpayCredentials(): Promise<RazorpayCredentials> {
  try {
    const settings = await prisma.companySetting.findUnique({
      where: { id: "default" },
      select: {
        razorpayEnabled: true,
        razorpayKeyId: true,
        razorpayKeySecret: true,
        razorpayWebhookSecret: true,
      },
    });

    const keyId =
      (settings?.razorpayKeyId || "").trim() ||
      (process.env.RAZORPAY_KEY_ID || "").trim();
    const keySecret =
      (settings?.razorpayKeySecret || "").trim() ||
      (process.env.RAZORPAY_KEY_SECRET || "").trim();
    const webhookSecret =
      (settings?.razorpayWebhookSecret || "").trim() ||
      (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();

    const dbConfigured = Boolean(settings?.razorpayKeyId || settings?.razorpayKeySecret);
    const enabled = dbConfigured
      ? Boolean(settings?.razorpayEnabled && keyId && keySecret)
      : Boolean(keyId && keySecret);

    const mode: "LIVE" | "TEST" | "UNCONFIGURED" =
      !keyId || !keySecret
        ? "UNCONFIGURED"
        : keyId.startsWith("rzp_live_")
        ? "LIVE"
        : keyId.startsWith("rzp_test_")
        ? "TEST"
        : "UNCONFIGURED";

    return { enabled, keyId, keySecret, webhookSecret, mode };
  } catch {
    const keyId = (process.env.RAZORPAY_KEY_ID || "").trim();
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
    const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
    const enabled = Boolean(keyId && keySecret);
    const mode: "LIVE" | "TEST" | "UNCONFIGURED" = !enabled
      ? "UNCONFIGURED"
      : keyId.startsWith("rzp_live_")
      ? "LIVE"
      : keyId.startsWith("rzp_test_")
      ? "TEST"
      : "UNCONFIGURED";
    return { enabled, keyId, keySecret, webhookSecret, mode };
  }
}

function buildBasicAuth(keyId: string, keySecret: string): string {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export interface CreateRazorpayOrderResult {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export async function createRazorpayOrder(params: {
  keyId: string;
  keySecret: string;
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<CreateRazorpayOrderResult> {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: buildBasicAuth(params.keyId, params.keySecret),
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: "INR",
      receipt: params.receipt.slice(0, 40),
      payment_capture: 1,
      notes: params.notes,
    }),
    cache: "no-store",
  });

  const data = await res.json();
  if (!res.ok) {
    const msg =
      data?.error?.description ||
      data?.error?.reason ||
      "Failed to create Razorpay order.";
    throw new Error(msg);
  }

  return data as CreateRazorpayOrderResult;
}

export interface RazorpayPaymentEntity {
  id: string;
  order_id: string | null;
  amount: number; // in paise
  currency: string;
  status: string; // created, authorized, captured, refunded, failed
  method: string; // card, netbanking, upi, wallet, emi
  email?: string;
  contact?: string;
  card?: {
    network?: string;
    last4?: string;
    type?: string;
  };
  bank?: string;
  vpa?: string;
  notes?: Record<string, string>;
}

export async function fetchRazorpayPayment(params: {
  keyId: string;
  keySecret: string;
  paymentId: string;
}): Promise<RazorpayPaymentEntity> {
  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.paymentId)}`,
    {
      method: "GET",
      headers: {
        Authorization: buildBasicAuth(params.keyId, params.keySecret),
      },
      cache: "no-store",
    }
  );

  const data = await res.json();
  if (!res.ok) {
    const msg =
      data?.error?.description || "Unable to verify payment with Razorpay.";
    throw new Error(msg);
  }

  return data as RazorpayPaymentEntity;
}

export function verifyRazorpayCheckoutSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
}): boolean {
  const payload = `${params.orderId}|${params.paymentId}`;
  const expected = crypto
    .createHmac("sha256", params.keySecret)
    .update(payload)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.signature || "", "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret: string;
}): boolean {
  const expected = crypto
    .createHmac("sha256", params.webhookSecret)
    .update(params.rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.signature || "", "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function formatRazorpayPaymentMode(method?: string): string {
  switch ((method || "").toLowerCase()) {
    case "card":
      return "RAZORPAY_CARD";
    case "netbanking":
      return "RAZORPAY_NETBANKING";
    case "upi":
      return "RAZORPAY_UPI";
    case "wallet":
      return "RAZORPAY_WALLET";
    case "emi":
      return "RAZORPAY_EMI";
    default:
      return "RAZORPAY";
  }
}

export async function recordRazorpayPaymentIdempotent(params: {
  invoiceId: string;
  razorpayPaymentId: string;
  razorpayOrderId?: string | null;
  amountInr: number;
  method?: string;
  cardSummary?: string | null;
  source: "PORTAL_CHECKOUT" | "WEBHOOK";
}) {
  const cleanPaymentId = params.razorpayPaymentId.trim();
  const externalPaymentId = `razorpay:${cleanPaymentId}`;

  // Chain concurrent requests for the same Razorpay payment ID sequentially
  const previous = inFlightRazorpayPayments.get(cleanPaymentId);
  const runPromise = (async () => {
    if (previous) {
      try {
        await previous;
      } catch {
        // Ignore prior failure and evaluate fresh DB state below
      }
    }

    const executeRecord = async () =>
      prisma.$transaction(async (tx) => {
        // Idempotency guard: never double-record the same Razorpay payment ID
        const existingPayment = await tx.payment.findFirst({
          where: {
            OR: [
              { externalPaymentId },
              { referenceNumber: cleanPaymentId },
            ],
          },
        });

        const invoice = await tx.invoice.findUnique({
          where: { id: params.invoiceId },
          include: { customer: true },
        });

        if (!invoice) {
          throw new Error("Invoice not found for Razorpay payment.");
        }

        if (existingPayment) {
          // Backfill externalPaymentId if legacy row lacked it
          if (!existingPayment.externalPaymentId) {
            await tx.payment
              .update({
                where: { id: existingPayment.id },
                data: { externalPaymentId },
              })
              .catch(() => {});
          }
          return {
            alreadyRecorded: true,
            payment: existingPayment,
            invoice,
          };
        }

        const paymentMode = formatRazorpayPaymentMode(params.method);
        const amount = Math.round(params.amountInr * 100) / 100;

        const noteParts = [
          `Online Razorpay payment (${params.method || "online"})`,
          params.cardSummary ? params.cardSummary : null,
          params.razorpayOrderId ? `Order: ${params.razorpayOrderId}` : null,
          `Source: ${params.source}`,
        ].filter(Boolean);

        const payment = await tx.payment.create({
          data: {
            invoiceId: invoice.id,
            amount,
            paymentMode,
            referenceNumber: cleanPaymentId,
            externalPaymentId,
            notes: noteParts.join(" • "),
          },
        });

        // Recompute total paid from actual DB Payment rows (immune to lost-update races)
        const paidAgg = await tx.payment.aggregate({
          where: { invoiceId: invoice.id },
          _sum: { amount: true },
        });
        const newAmountPaid =
          Math.round(Number(paidAgg._sum.amount || 0) * 100) / 100;
        const newBalanceDue = Math.max(
          0,
          Math.round((invoice.totalAmount - newAmountPaid) * 100) / 100
        );
        const newStatus = newBalanceDue <= 0.01 ? "PAID" : "PARTIAL";
        const finalBalanceDue = newStatus === "PAID" ? 0 : newBalanceDue;

        const shouldRefreshPaidTerms =
          newStatus === "PAID" &&
          invoice.invoiceType === "TAX_INVOICE" &&
          hasQuotationOnlyWording(invoice.terms);

        const updatedInvoice = await tx.invoice.update({
          where: { id: invoice.id },
          data: {
            amountPaid: newAmountPaid,
            balanceDue: finalBalanceDue,
            paymentStatus: newStatus,
            ...(shouldRefreshPaidTerms ? { terms: PAID_TAX_INVOICE_TERMS } : {}),
          },
        });

        await tx.auditLog.create({
          data: {
            username: "razorpay-gateway",
            action: "UPDATE",
            entityType: "PAYMENT",
            entityId: payment.id,
            details: `Auto-recorded ${paymentMode} payment of INR ${amount} (${cleanPaymentId}) for ${invoice.invoiceNumber} via ${params.source}. Status: ${newStatus}`,
          },
        });

        return {
          alreadyRecorded: false,
          payment,
          invoice: updatedInvoice,
        };
      });

    let result;
    try {
      result = await executeRecord();
    } catch (err: unknown) {
      // Handle DB-level unique violation (P2002) if two cluster workers raced
      const code = (err as { code?: string })?.code;
      if (code === "P2002") {
        const existingPayment = await prisma.payment.findFirst({
          where: {
            OR: [{ externalPaymentId }, { referenceNumber: cleanPaymentId }],
          },
        });
        const invoice = await prisma.invoice.findUnique({
          where: { id: params.invoiceId },
          include: { customer: true },
        });
        if (existingPayment && invoice) {
          result = {
            alreadyRecorded: true,
            payment: existingPayment,
            invoice,
          };
        } else {
          throw err;
        }
      } else {
        throw err;
      }
    }

    try {
      revalidatePath(`/portal/invoice/${result.invoice.token}`);
      revalidatePath("/admin", "layout");
    } catch {
      // Ignore revalidate errors outside request context
    }

    return result;
  })();

  inFlightRazorpayPayments.set(cleanPaymentId, runPromise);
  try {
    return await runPromise;
  } finally {
    if (inFlightRazorpayPayments.get(cleanPaymentId) === runPromise) {
      inFlightRazorpayPayments.delete(cleanPaymentId);
    }
  }
}
