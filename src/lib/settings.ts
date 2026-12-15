import { prisma } from "@/lib/prisma";

export interface CompanySettingsData {
  name: string;
  tagline: string;
  state: string;
  stateCode: string;
  gstin: string;
  cin?: string | null;
  email: string;
  phone: string;
  showPhoneOnWebsite: boolean;
  address: string;
  upiId: string;
  upiName: string;
  bankName?: string | null;
  accountNo?: string | null;
  ifscCode?: string | null;
  incorporationDate?: string | null;
  companyType?: string;
  gstFilingFrequency?: string;
  gstRegistrationDate?: string | null;
  pfEsicApplicable?: boolean;
  // Safe Razorpay status fields (secrets are NEVER returned to the client)
  razorpayEnabled?: boolean;
  razorpayKeyId?: string | null;
  hasRazorpayKeySecret?: boolean;
  hasRazorpayWebhookSecret?: boolean;
  razorpayMode?: "LIVE" | "TEST" | "UNCONFIGURED";
}

export interface CompanySettingsUpdateInput
  extends Partial<
    Omit<
      CompanySettingsData,
      "hasRazorpayKeySecret" | "hasRazorpayWebhookSecret" | "razorpayMode"
    >
  > {
  razorpayKeySecret?: string | null;
  razorpayWebhookSecret?: string | null;
}

/**
 * Returns the company phone number ONLY if public website visibility is enabled.
 * Always use this on public pages (garvix.in) so hidden numbers are never leaked
 * into public HTML, RSC props, or SEO JSON-LD.
 */
export function getPublicWebsitePhone(
  company: Pick<CompanySettingsData, "phone" | "showPhoneOnWebsite">
): string | undefined {
  if (!company.showPhoneOnWebsite) return undefined;
  const trimmed = (company.phone || "").trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function detectRazorpayMode(
  keyId?: string | null,
  hasSecret?: boolean
): "LIVE" | "TEST" | "UNCONFIGURED" {
  const cleanKey = (keyId || "").trim();
  if (!cleanKey || !hasSecret) return "UNCONFIGURED";
  if (cleanKey.startsWith("rzp_live_")) return "LIVE";
  if (cleanKey.startsWith("rzp_test_")) return "TEST";
  return "UNCONFIGURED";
}

function mapSettingsRow(settings: {
  name: string;
  tagline: string;
  state: string;
  stateCode: string;
  gstin: string;
  cin: string | null;
  email: string;
  phone: string;
  showPhoneOnWebsite: boolean;
  address: string;
  upiId: string;
  upiName: string;
  bankName: string | null;
  accountNo: string | null;
  ifscCode: string | null;
  incorporationDate: Date | null;
  companyType: string;
  gstFilingFrequency: string;
  gstRegistrationDate: Date | null;
  pfEsicApplicable: boolean;
  razorpayEnabled: boolean;
  razorpayKeyId: string | null;
  razorpayKeySecret: string | null;
  razorpayWebhookSecret: string | null;
}): CompanySettingsData {
  const effectiveKeyId =
    (settings.razorpayKeyId || "").trim() ||
    (process.env.RAZORPAY_KEY_ID || "").trim() ||
    null;
  const hasSecret = Boolean(
    (settings.razorpayKeySecret || "").trim() ||
      (process.env.RAZORPAY_KEY_SECRET || "").trim()
  );
  const hasWebhookSecret = Boolean(
    (settings.razorpayWebhookSecret || "").trim() ||
      (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim()
  );
  const effectiveEnabled =
    settings.razorpayEnabled ||
    Boolean(
      !settings.razorpayKeyId &&
        process.env.RAZORPAY_KEY_ID &&
        process.env.RAZORPAY_KEY_SECRET
    );

  return {
    name: settings.name,
    tagline: settings.tagline,
    state: settings.state,
    stateCode: settings.stateCode,
    gstin: settings.gstin,
    cin: settings.cin || process.env.NEXT_PUBLIC_COMPANY_CIN || "U62011HR2026PTC152223",
    email: settings.email,
    phone: settings.phone,
    showPhoneOnWebsite: Boolean(settings.showPhoneOnWebsite),
    address: settings.address,
    upiId: settings.upiId,
    upiName: settings.upiName,
    bankName: settings.bankName,
    accountNo: settings.accountNo,
    ifscCode: settings.ifscCode,
    incorporationDate: settings.incorporationDate
      ? settings.incorporationDate.toISOString()
      : null,
    companyType: settings.companyType || "PVT_LTD",
    gstFilingFrequency: settings.gstFilingFrequency || "MONTHLY",
    gstRegistrationDate: settings.gstRegistrationDate
      ? settings.gstRegistrationDate.toISOString()
      : null,
    pfEsicApplicable: Boolean(settings.pfEsicApplicable),
    razorpayEnabled: effectiveEnabled,
    razorpayKeyId: effectiveKeyId,
    hasRazorpayKeySecret: hasSecret,
    hasRazorpayWebhookSecret: hasWebhookSecret,
    razorpayMode: detectRazorpayMode(effectiveKeyId, hasSecret),
  };
}

function fallbackEnvSettings(): CompanySettingsData {
  const envKeyId = (process.env.RAZORPAY_KEY_ID || "").trim() || null;
  const hasSecret = Boolean((process.env.RAZORPAY_KEY_SECRET || "").trim());
  const hasWebhook = Boolean((process.env.RAZORPAY_WEBHOOK_SECRET || "").trim());
  return {
    name: process.env.NEXT_PUBLIC_COMPANY_NAME || "GARVIX TECHNOLOGIES",
    tagline:
      process.env.NEXT_PUBLIC_COMPANY_TAGLINE ||
      "Next-Gen RFID Ecosystems & Bespoke Software",
    state: process.env.NEXT_PUBLIC_COMPANY_STATE || "Haryana",
    stateCode: process.env.NEXT_PUBLIC_COMPANY_STATE_CODE || "06",
    gstin: process.env.NEXT_PUBLIC_COMPANY_GSTIN || "06AAACG1234F1Z5",
    cin: process.env.NEXT_PUBLIC_COMPANY_CIN || "U62011HR2026PTC152223",
    email: process.env.NEXT_PUBLIC_COMPANY_EMAIL || "info@garvix.in",
    phone: process.env.NEXT_PUBLIC_COMPANY_PHONE || "+91 98765 43210",
    showPhoneOnWebsite: false,
    address:
      process.env.NEXT_PUBLIC_COMPANY_ADDRESS ||
      "Cyber Hub, Sector 24, Gurugram, Haryana - 122002",
    upiId: process.env.NEXT_PUBLIC_UPI_ID || "garvix@upi",
    upiName: process.env.NEXT_PUBLIC_UPI_NAME || "GARVIX TECHNOLOGIES",
    razorpayEnabled: Boolean(envKeyId && hasSecret),
    razorpayKeyId: envKeyId,
    hasRazorpayKeySecret: hasSecret,
    hasRazorpayWebhookSecret: hasWebhook,
    razorpayMode: detectRazorpayMode(envKeyId, hasSecret),
  };
}

export async function getCompanySettings(): Promise<CompanySettingsData> {
  try {
    let settings = await prisma.companySetting.findUnique({
      where: { id: "default" },
    });

    if (!settings) {
      const defaultData = {
        name: process.env.NEXT_PUBLIC_COMPANY_NAME || "GARVIX TECHNOLOGIES",
        tagline:
          process.env.NEXT_PUBLIC_COMPANY_TAGLINE ||
          "Next-Gen RFID Ecosystems & Bespoke Software",
        state: process.env.NEXT_PUBLIC_COMPANY_STATE || "Haryana",
        stateCode: process.env.NEXT_PUBLIC_COMPANY_STATE_CODE || "06",
        gstin: process.env.NEXT_PUBLIC_COMPANY_GSTIN || "06AAACG1234F1Z5",
        email: process.env.NEXT_PUBLIC_COMPANY_EMAIL || "info@garvix.in",
        phone: process.env.NEXT_PUBLIC_COMPANY_PHONE || "+91 98765 43210",
        showPhoneOnWebsite: false,
        address:
          process.env.NEXT_PUBLIC_COMPANY_ADDRESS ||
          "Cyber Hub, Sector 24, Gurugram, Haryana - 122002",
        upiId: process.env.NEXT_PUBLIC_UPI_ID || "garvix@upi",
        upiName: process.env.NEXT_PUBLIC_UPI_NAME || "GARVIX TECHNOLOGIES",
      };

      try {
        settings = await prisma.companySetting.upsert({
          where: { id: "default" },
          update: {},
          create: {
            id: "default",
            ...defaultData,
          },
        });
      } catch {
        settings = await prisma.companySetting.findUnique({
          where: { id: "default" },
        });
      }
    }

    if (!settings) {
      return fallbackEnvSettings();
    }

    return mapSettingsRow(settings);
  } catch (err) {
    console.error("Failed to read CompanySettings from DB, falling back to env:", err);
    return fallbackEnvSettings();
  }
}

export async function updateCompanySettings(
  data: CompanySettingsUpdateInput
): Promise<CompanySettingsData> {
  const {
    incorporationDate,
    gstRegistrationDate,
    showPhoneOnWebsite,
    razorpayKeyId,
    razorpayKeySecret,
    razorpayWebhookSecret,
    razorpayEnabled,
    ...rest
  } = data;

  // Strip any computed/non-schema fields that callers might accidentally pass back
  const safeRest: Record<string, unknown> = { ...rest };
  delete safeRest.hasRazorpayKeySecret;
  delete safeRest.hasRazorpayWebhookSecret;
  delete safeRest.razorpayMode;

  const updatePayload: Record<string, unknown> = { ...safeRest };

  if (incorporationDate !== undefined) {
    updatePayload.incorporationDate = incorporationDate
      ? new Date(incorporationDate)
      : null;
  }
  if (gstRegistrationDate !== undefined) {
    updatePayload.gstRegistrationDate = gstRegistrationDate
      ? new Date(gstRegistrationDate)
      : null;
  }
  if (showPhoneOnWebsite !== undefined) {
    updatePayload.showPhoneOnWebsite = Boolean(showPhoneOnWebsite);
  }
  if (razorpayEnabled !== undefined) {
    updatePayload.razorpayEnabled = Boolean(razorpayEnabled);
  }
  if (razorpayKeyId !== undefined) {
    const cleanKey = (razorpayKeyId || "").trim();
    updatePayload.razorpayKeyId = cleanKey || null;
  }
  // Only overwrite saved secrets when a non-empty value is explicitly provided
  if (typeof razorpayKeySecret === "string" && razorpayKeySecret.trim().length > 0) {
    updatePayload.razorpayKeySecret = razorpayKeySecret.trim();
  }
  if (
    typeof razorpayWebhookSecret === "string" &&
    razorpayWebhookSecret.trim().length > 0
  ) {
    updatePayload.razorpayWebhookSecret = razorpayWebhookSecret.trim();
  }

  const updated = await prisma.companySetting.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      name: data.name || "GARVIX TECHNOLOGIES",
      tagline: data.tagline || "Next-Gen RFID Ecosystems & Bespoke Software",
      state: data.state || "Haryana",
      stateCode: data.stateCode || "06",
      gstin: data.gstin || "06AAACG1234F1Z5",
      cin: data.cin || "U62011HR2026PTC152223",
      email: data.email || "info@garvix.in",
      phone: data.phone || "+91 98765 43210",
      showPhoneOnWebsite: Boolean(showPhoneOnWebsite),
      address:
        data.address || "Cyber Hub, Sector 24, Gurugram, Haryana - 122002",
      upiId: data.upiId || "garvix@upi",
      upiName: data.upiName || "GARVIX TECHNOLOGIES",
      bankName: data.bankName,
      accountNo: data.accountNo,
      ifscCode: data.ifscCode,
      incorporationDate: incorporationDate ? new Date(incorporationDate) : null,
      companyType: data.companyType || "PVT_LTD",
      gstFilingFrequency: data.gstFilingFrequency || "MONTHLY",
      gstRegistrationDate: gstRegistrationDate
        ? new Date(gstRegistrationDate)
        : null,
      pfEsicApplicable: Boolean(data.pfEsicApplicable),
      razorpayEnabled: Boolean(razorpayEnabled),
      razorpayKeyId: (razorpayKeyId || "").trim() || null,
      razorpayKeySecret: (razorpayKeySecret || "").trim() || null,
      razorpayWebhookSecret: (razorpayWebhookSecret || "").trim() || null,
    },
    update: updatePayload,
  });

  return mapSettingsRow(updated);
}
