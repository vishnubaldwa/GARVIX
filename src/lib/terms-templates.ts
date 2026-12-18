import { prisma } from "@/lib/prisma";

export interface DefaultTermsSeed {
  slug: string;
  title: string;
  category: "DEVELOPMENT" | "MODIFICATION" | "HARDWARE_GENERAL";
  isDefault?: boolean;
  displayOrder: number;
  content: string;
}

export const PAID_TAX_INVOICE_TERMS = `1. Payment Status: Payment received in full against this Tax Invoice. Balance due is NIL.
2. Taxes & Reverse Charge: GST @ 18% has been charged as applicable. Tax payable under Reverse Charge Mechanism (RCM): No.
3. Delivery & Scope: Software development / modification services have been delivered as per the agreed scope.
4. Support Window: 15 days complimentary bug-fixing support strictly limited to the delivered scope. Additional enhancements or third-party cloud/infrastructure charges are billed separately.
5. Jurisdiction: All disputes are subject to the exclusive jurisdiction of the courts of Gurugram, Haryana, India.`;

export const STANDARD_TAX_INVOICE_TERMS = `1. Payment Terms: 100% payable within 7 days of Tax Invoice issue via UPI, NEFT/IMPS/RTGS, or online payment link.
2. Taxes & Reverse Charge: GST @ 18% charged as applicable. Tax payable under Reverse Charge Mechanism (RCM): No.
3. Delivery & Scope: Services / goods supplied as per approved scope / Purchase Order.
4. Jurisdiction: All disputes are subject to the exclusive jurisdiction of the courts of Gurugram, Haryana, India.`;

/**
 * Detects quotation-specific wording (e.g. "50% advance upon quotation approval"
 * or "Quotation valid for 15 days") that should never remain on a Tax Invoice.
 */
export function hasQuotationOnlyWording(terms?: string | null): boolean {
  const t = String(terms || "").trim();
  if (!t) return false;
  return (
    /upon quotation approval/i.test(t) ||
    /quotation valid for/i.test(t) ||
    /listed in this quotation/i.test(t)
  );
}

export function resolveTaxInvoiceTerms(params: {
  terms?: string | null;
  isPaid: boolean;
}): string {
  const raw = String(params.terms || "").trim();
  if (!raw || hasQuotationOnlyWording(raw)) {
    return params.isPaid ? PAID_TAX_INVOICE_TERMS : STANDARD_TAX_INVOICE_TERMS;
  }
  return raw;
}

export const DEFAULT_TERMS_TEMPLATES: DefaultTermsSeed[] = [
  // --- A. NEW DEVELOPMENT (4) ---
  {
    slug: "website-development",
    title: "Website Development",
    category: "DEVELOPMENT",
    isDefault: true,
    displayOrder: 1,
    content: `1. Payment Terms: 50% advance upon quotation approval / PO to initiate work, and the remaining 50% balance prior to final live deployment & credential handover.
2. Taxes & GST: Prices quoted are exclusive of taxes. GST @ 18% (IGST/CGST+SGST as applicable) shall be charged extra. Invoices are payable within 7 days of issue.
3. Scope & Revisions: Includes up to 2 rounds of UI/content revisions within the agreed scope. Any additional pages, custom modules, or post-approval changes shall be billed separately.
4. Client Inputs & Timeline: Timeline begins after receipt of advance payment along with required brand assets (logo, text, images & approvals). Delays in client feedback proportionally extend delivery dates.
5. Domain, Hosting & Third-Party Costs: Domain name, cloud/VPS hosting, paid themes/plugins, SSL, email, SMS/WhatsApp, or payment gateway charges are excluded and billed on actuals (or procured directly by Client).
6. Post-Launch Support: 30 days complimentary bug-fixing support after go-live within the delivered scope. Ongoing updates or server maintenance are available under optional AMC.
7. Ownership & IP Rights: Full ownership of website source code, design & admin credentials transfers to Client strictly upon receipt of 100% full and final payment.
8. Validity & Cancellation: Quotation valid for 15 days. Advance payment is non-refundable once design or development work commences.
9. Jurisdiction: All disputes are subject to the exclusive jurisdiction of the courts of Haryana, India.`,
  },
  {
    slug: "mobile-application-development",
    title: "Mobile Application Development",
    category: "DEVELOPMENT",
    displayOrder: 2,
    content: `1. Payment Terms: 50% advance upon quotation approval / PO to initiate work, and the remaining 50% balance prior to production release (Play Store / App Store submission) & source handover.
2. Taxes & GST: Prices quoted are exclusive of taxes. GST @ 18% shall be charged extra as applicable. Invoices are payable within 7 days of issue.
3. Scope & Revisions: Covers agreed screens & features only, including up to 2 rounds of UI/UX revisions prior to development lock. Additional screens, modules, or third-party integrations shall be quoted separately.
4. Store Developer Accounts: Client shall provide their own Google Play Console and/or Apple Developer accounts. App review timelines and store policy approvals are governed by Google/Apple; GARVIX provides full compliance & resubmission assistance.
5. Cloud & Third-Party Costs: Cloud servers, Firebase/API usage, SMS/OTP gateways, push/WhatsApp APIs, maps, and payment gateway fees are borne by Client on actuals.
6. Post-Launch Support: 30 days complimentary bug-fixing support post live launch within delivered scope. Future Android/iOS OS SDK upgrades or feature additions are covered under optional AMC.
7. Ownership & IP Rights: Source code, build signing keys, and store assets transfer to Client strictly upon 100% full and final payment.
8. Validity & Cancellation: Quotation valid for 15 days. Advance payment is non-refundable once work commences.
9. Jurisdiction: Subject to the exclusive jurisdiction of the courts of Haryana, India.`,
  },
  {
    slug: "website-admin-panel-development",
    title: "Website + Admin Panel Development",
    category: "DEVELOPMENT",
    displayOrder: 3,
    content: `1. Payment Terms: 50% advance upon quotation approval / PO to initiate work, and the remaining 50% balance prior to live server deployment & Super Admin credential handover.
2. Taxes & GST: Prices quoted are exclusive of taxes. GST @ 18% shall be charged extra as applicable. Invoices are payable within 7 days of issue.
3. Scope & Revisions: Includes public website, role-based Admin Panel, and backend database/API architecture per agreed scope with up to 2 revision rounds during staging review. Extra modules or workflow changes are billed via Change Request.
4. Hosting, Database & Third-Party Costs: VPS/cloud server, database hosting, domain, SSL, email, SMS/WhatsApp, and payment gateway charges are borne by Client on actuals.
5. Training & Post-Launch Support: Includes 1 online/on-site admin training session and 30 days complimentary bug-fixing support post go-live. Ongoing server monitoring, backups, and enhancements are covered under optional AMC.
6. Client Inputs & Timeline: Delivery timeline starts upon advance receipt and availability of brand content, approvals & server access.
7. Ownership & IP Rights: Full website, admin panel source code, and database access transfer to Client strictly upon 100% full and final payment.
8. Validity & Cancellation: Quotation valid for 15 days. Advance payment is non-refundable once work commences.
9. Jurisdiction: Subject to the exclusive jurisdiction of the courts of Haryana, India.`,
  },
  {
    slug: "website-admin-mobile-apps-development",
    title: "Website + Admin Panel + Mobile Apps Development",
    category: "DEVELOPMENT",
    displayOrder: 4,
    content: `1. Payment Terms: 50% advance upon quotation approval / PO to initiate work, and the remaining 50% balance prior to live server deployment, Play Store / App Store release & full credential handover.
2. Taxes & GST: Prices quoted are exclusive of taxes. GST @ 18% shall be charged extra as applicable. Invoices are payable within 7 days of issue.
3. Full-Stack Scope & Milestones: Covers unified backend API, Website, Admin Panel, and Mobile App(s) delivered in structured staging milestones with up to 2 revision rounds per phase. Major post-approval scope changes shall be billed separately.
4. Store Accounts & Cloud Infrastructure: Client provides Google Play Console / Apple Developer accounts and bears VPS/cloud hosting, domain, SSL, SMS/OTP, WhatsApp, and payment gateway costs on actuals. Store approval timelines depend on Google/Apple review policies.
5. Training & Post-Launch Support: Includes staff onboarding training and 30 days complimentary bug-fixing support after production launch. Future Android/iOS OS upgrades, server maintenance, and new features are available under optional AMC.
6. Ownership & IP Rights: Complete source code, database, signing keys, and admin ownership transfer to Client strictly upon receipt of 100% full and final payment.
7. Validity & Cancellation: Quotation valid for 15 days. Advance payment is non-refundable once project work begins.
8. Jurisdiction: Subject to the exclusive jurisdiction of the courts of Haryana, India.`,
  },

  // --- B. MODIFICATIONS & UPGRADES (4) ---
  {
    slug: "website-modification",
    title: "Website Modification",
    category: "MODIFICATION",
    displayOrder: 5,
    content: `1. Payment Terms: 50% advance upon quotation approval to initiate modifications, and 50% balance prior to pushing approved changes to the live production website.
2. Taxes & GST: Prices quoted are exclusive of taxes. GST @ 18% shall be charged extra as applicable. Invoices are payable within 7 days of issue.
3. Modification Scope Only: Work is strictly limited to the specific UI, content, speed, or feature updates listed in this quotation. Additional requests shall be quoted separately.
4. Legacy Code Disclaimer: GARVIX is not responsible for pre-existing bugs, outdated themes/plugins, hosting downtime, or security vulnerabilities in the existing website codebase unless explicitly included in scope.
5. Access & Backup: Client must provide required repository, hosting/cPanel/VPS, and admin credentials prior to kickoff. Staging review approval is required before live push.
6. Support Window: 15 days complimentary bug-fixing support strictly limited to the newly modified pages/features.
7. Validity & Jurisdiction: Quotation valid for 15 days. Advance is non-refundable once work starts. Subject to Haryana Jurisdiction.`,
  },
  {
    slug: "mobile-application-modification",
    title: "Mobile Application Modification",
    category: "MODIFICATION",
    displayOrder: 6,
    content: `1. Payment Terms: 50% advance upon approval to initiate modifications, and 50% balance prior to releasing the updated production APK/AAB/iOS build to stores or handover.
2. Taxes & GST: Prices quoted are exclusive of taxes. GST @ 18% shall be charged extra as applicable. Invoices are payable within 7 days of issue.
3. Required Existing Assets: Client must provide complete existing source code, API credentials, Android signing Keystore (.jks) / iOS certificates, and Google Play / App Store access prior to commencement.
4. Legacy Code & OS Disclaimer: Scope covers only the quoted screens/features. Pre-existing app bugs, deprecated third-party SDK breakages, or Google/Apple policy rejections unrelated to our changes shall be quoted separately.
5. Store Release: App store review timelines depend on Google/Apple; GARVIX assists with build submission and compliance notes.
6. Support Window: 15 days complimentary bug-fixing support strictly limited to the newly modified modules/screens.
7. Validity & Jurisdiction: Quotation valid for 15 days. Advance is non-refundable once work commences. Subject to Haryana Jurisdiction.`,
  },
  {
    slug: "website-admin-panel-modification",
    title: "Website + Admin Panel Modification",
    category: "MODIFICATION",
    displayOrder: 7,
    content: `1. Payment Terms: 50% advance upon quotation approval to start work, and 50% balance prior to deploying approved staging changes to the live production server.
2. Taxes & GST: Prices quoted are exclusive of taxes. GST @ 18% shall be charged extra as applicable. Invoices are payable within 7 days of issue.
3. Scope & Database Changes: Strictly covers the listed Website, Admin Panel, and database/API updates. A pre-change code & database backup will be taken prior to live deployment after Client staging sign-off.
4. Legacy Code Disclaimer: Pre-existing defects, server misconfigurations, or third-party integration breakages in legacy code outside the listed scope are excluded unless separately quoted.
5. Credentials & Access: Client must provide full Git/code, server SSH/hosting, database, and admin credentials before work starts; delays in access proportionally extend delivery timelines.
6. Support Window: 15 days complimentary bug-fixing support strictly limited to the modified modules.
7. Validity & Jurisdiction: Quotation valid for 15 days. Advance is non-refundable once work starts. Subject to Haryana Jurisdiction.`,
  },
  {
    slug: "website-admin-mobile-apps-modification",
    title: "Website + Admin Panel + Mobile Apps Modification",
    category: "MODIFICATION",
    displayOrder: 8,
    content: `1. Payment Terms: 50% advance upon quotation approval to initiate modifications, and 50% balance prior to live server deployment & updated Mobile App (APK/AAB/iOS) release.
2. Taxes & GST: Prices quoted are exclusive of taxes. GST @ 18% shall be charged extra as applicable. Invoices are payable within 7 days of issue.
3. Full-Stack Modification Scope: Strictly covers the coordinated Website, Admin Panel, API/Database, and Mobile App updates listed in this quotation. Extra changes are billed via Change Request.
4. Existing Access Required: Client must provide complete existing source repositories, server/DB credentials, Android signing Keystore (.jks) / iOS certificates, and Play Store / App Store access prior to kickoff.
5. Legacy Code & Store Disclaimer: Pre-existing bugs, deprecated dependencies, or unrelated store compliance issues in legacy code are excluded unless separately quoted. Store review timelines depend on Google/Apple.
6. Support Window: 15 days complimentary bug-fixing support strictly limited to the newly modified features across web, admin & mobile.
7. Validity & Jurisdiction: Quotation valid for 15 days. Advance is non-refundable once work commences. Subject to Haryana Jurisdiction.`,
  },

  // --- C. HARDWARE, AMC, VISITS & GENERAL (4) ---
  {
    slug: "rfid-hardware-installation",
    title: "RFID Hardware & Installation",
    category: "HARDWARE_GENERAL",
    displayOrder: 9,
    content: `1. Payment Terms: 50% advance along with Purchase Order, and 50% balance prior to dispatch / upon installation.
2. Taxes & GST: GST @ 18% charged extra as applicable. Invoices payable within 7 days.
3. Warranty: 1-Year standard manufacturer warranty on RFID readers & hardware against manufacturing defects. Physical damage, liquid spillage, or power surge is excluded.
4. Goods Ownership: Goods once sold will not be taken back and remain property of GARVIX until paid in full.
5. Jurisdiction: Subject to the exclusive jurisdiction of the courts of Haryana, India.`,
  },
  {
    slug: "amc-support-contract",
    title: "AMC Support Contract",
    category: "HARDWARE_GENERAL",
    displayOrder: 10,
    content: `1. Payment Terms: 100% advance payment for the Annual Maintenance Contract period. GST @ 18% extra as applicable.
2. Coverage: Includes scheduled preventive maintenance checks, bug fixes, minor updates, and priority remote/ticket support during business hours.
3. Exclusions: New major software modules, third-party cloud/API charges, and physical hardware replacements are billed separately.
4. Jurisdiction: Subject to the exclusive jurisdiction of the courts of Haryana, India.`,
  },
  {
    slug: "general-trading-service",
    title: "General Trading & Service",
    category: "HARDWARE_GENERAL",
    displayOrder: 11,
    content: `1. Payment Terms: 50% advance along with order confirmation, balance upon completion / delivery.
2. Taxes & GST: Taxes as applicable (18% GST). Invoices due within 7 days of generation.
3. Validity: Quotation valid for 15 days from issue date.
4. Jurisdiction: Subject to the exclusive jurisdiction of the courts of Haryana, India.`,
  },
  {
    slug: "on-site-visit-consultation",
    title: "On-Site Visit & Technical Consultation",
    category: "HARDWARE_GENERAL",
    displayOrder: 12,
    content: `1. Visit Fee & Coverage: Visiting charges cover the engineer's on-site presence, technical consultation, troubleshooting, system setup, or training for 1 working day (up to 8 hours) within Delhi-NCR. Charges are non-refundable once the visit is conducted.
2. Payment Terms & GST: 100% payable within 7 days of invoice issue. GST @ 18% (IGST/CGST+SGST as applicable) shall be charged extra.
3. Client-Side Readiness: Client shall ensure timely site access, system/server credentials, internet connectivity, and availability of concerned staff. Full visiting charges remain payable if work is delayed or incomplete due to client-side dependencies.
4. Exclusions: New software development/modifications, hardware components, spare parts, cables, or third-party licenses/subscriptions are excluded and shall be quoted and billed separately.
5. Outstation Travel & Overtime: Visits outside Delhi-NCR require prior approval; travel (air/rail/cab), boarding, and lodging expenses shall be billed at actuals. Extended hours beyond 8 hours/day or late-night/holiday visits may attract additional charges.
6. Cancellation / Rescheduling: Any cancellation or rescheduling must be informed at least 24 hours prior to the scheduled visit; same-day cancellations after dispatch may attract a 50% visit charge.
7. Data Backup & Liability: Client is advised to maintain backups of existing systems/data prior to any on-site intervention. GARVIX shall not be liable for pre-existing hardware/third-party software failures or indirect losses.
8. Jurisdiction: All disputes are subject to the exclusive jurisdiction of the courts of Gurugram, Haryana, India.`,
  },
  {
    slug: "gst-tax-invoice-paid",
    title: "GST Tax Invoice (Paid / Full Settlement)",
    category: "HARDWARE_GENERAL",
    displayOrder: 13,
    content: PAID_TAX_INVOICE_TERMS,
  },
  {
    slug: "gst-tax-invoice-standard",
    title: "GST Tax Invoice (Standard Services)",
    category: "HARDWARE_GENERAL",
    displayOrder: 14,
    content: STANDARD_TAX_INVOICE_TERMS,
  },
];

let seedPromise: Promise<void> | null = null;

export async function ensureDefaultTermsTemplates(): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const count = await prisma.termsTemplate.count();
        if (count === 0) {
          for (const tpl of DEFAULT_TERMS_TEMPLATES) {
            await prisma.termsTemplate.upsert({
              where: { slug: tpl.slug },
              update: {},
              create: {
                slug: tpl.slug,
                title: tpl.title,
                category: tpl.category,
                content: tpl.content,
                isDefault: Boolean(tpl.isDefault),
                displayOrder: tpl.displayOrder,
              },
            });
          }
          return;
        }

        // Ensure newly introduced built-in templates exist on existing databases
        const newerSlugs = [
          "on-site-visit-consultation",
          "gst-tax-invoice-paid",
          "gst-tax-invoice-standard",
        ];
        for (const slug of newerSlugs) {
          const tpl = DEFAULT_TERMS_TEMPLATES.find((t) => t.slug === slug);
          if (tpl) {
            await prisma.termsTemplate.upsert({
              where: { slug: tpl.slug },
              update: {},
              create: {
                slug: tpl.slug,
                title: tpl.title,
                category: tpl.category,
                content: tpl.content,
                isDefault: false,
                displayOrder: tpl.displayOrder,
              },
            });
          }
        }
      } catch (err) {
        seedPromise = null;
        console.error("Failed to seed default terms templates:", err);
      }
    })();
  }
  await seedPromise;
}

export async function getTermsTemplates() {
  await ensureDefaultTermsTemplates();
  return prisma.termsTemplate.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  });
}
