import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { ContactForm } from "@/components/public/ContactForm";
import { EnquireButton } from "@/components/public/EnquireButton";
import { ShowcaseVideoPlayer } from "@/components/public/ShowcaseVideoPlayer";
import { SmartProductsCarousel } from "@/components/public/SmartProductsCarousel";
import { JsonLd } from "@/components/seo/JsonLd";
import { FaqSection } from "@/components/seo/FaqSection";
import { buildVideoSchema, type FaqItem } from "@/lib/seo";
import { getCompanySettings, getPublicWebsitePhone } from "@/lib/settings";
import { prisma } from "@/lib/prisma";
import {
  Cpu,
  Smartphone,
  FileSpreadsheet,
  Workflow,
  Layers,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Receipt,
  ScanBarcode,
  QrCode,
  Store,
  Zap,
  Cloud,
  Building2,
  FolderLock,
  UtensilsCrossed,
  ChefHat,
  PackageCheck,
  Users,
} from "lucide-react";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export const dynamic = "force-dynamic";

const HOME_FAQS: FaqItem[] = [
  {
    question: "What software and RFID products does GARVIX Software Solutions build?",
    answer:
      "GARVIX Software Solutions Private Limited builds four flagship ecosystems in-house: (1) Retail POS & Store ERP with barcode/RFID sync and dynamic UPI QR, (2) Complete Business ERP + Flutter Android Mobile App for GST billing, challans, AMC & CA returns, (3) Restaurant & Café Software with QR table self-ordering, live KDS & recipe auto-inventory, and (4) WPC-compliant UHF RFID tags & readers for jewellery, apparel, laundry, factories & vehicles.",
  },
  {
    question: "How fast does GARVIX UHF RFID audit jewellery or garment inventory?",
    answer:
      "GARVIX UHF RFID smart trays and handheld audit scanners read 200 to 500+ tagged ornaments or garments in 0.2 seconds with 99.9% accuracy — cutting showroom stock audits from 1–2 days down to 5 minutes.",
  },
  {
    question: "Does GARVIX Restaurant Software support QR self-ordering and Kitchen Display (KDS)?",
    answer:
      "Yes. Guests scan unique table QR codes to order and pay via Razorpay/UPI directly from their phone, while orders flow straight into a dark-mode Kitchen Display System (KDS) with live prep timers and automatic recipe ingredient deduction.",
  },
  {
    question: "Is GARVIX software GST-compliant for Indian businesses?",
    answer:
      "Yes. All GARVIX POS and ERP suites natively handle Indian GST state codes (auto CGST + SGST vs IGST), HSN/SAC summaries, E-Way/LR fields, dynamic NPCI UPI QR billing, and 1-click GSTR-1 & GSTR-3B Excel exports for Chartered Accountants.",
  },
  {
    question: "Does GARVIX provide on-site installation and support across India?",
    answer:
      "Yes. Headquartered in Haryana (Delhi NCR), GARVIX delivers turnkey hardware + custom software setup, staff training, and Pan-India AMC support across Gurugram, Delhi, Jaipur, Surat, Mumbai, Ahmedabad, Bengaluru, Hyderabad, and beyond.",
  },
];

export default async function HomePage() {
  const [company, websiteClients] = await Promise.all([
    getCompanySettings(),
    prisma.websiteClient
      .findMany({
        where: { isVisible: true },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      })
      .catch(() => []),
  ]);

  return (
    <div className="min-h-screen bg-white text-[#1d1d1f] selection:bg-[#0071e3] selection:text-white antialiased">
      <JsonLd
        data={[
          buildVideoSchema({
            name: "GARVIX Retail POS & Store ERP — 15s Showcase",
            description:
              "Fast Indian GST retail billing, barcode & UHF RFID stock sync, instant UPI QR payments, and multi-store cloud ERP.",
            videoPath: "/videos/garvix-retail-pos-showcase.mp4",
            thumbnailPath: "/images/products/garvix-retail-pos-poster.jpg",
            pagePath: "/retail-software",
          }),
          buildVideoSchema({
            name: "GARVIX Complete Business ERP & Mobile App — 15s Showcase",
            description:
              "B2B GST Quotations & Invoices, UPI QR, Delivery Challans, Serial/IMEI tracking, AMC contracts, 1-Click CA GSTR exports & Document Vault.",
            videoPath: "/videos/garvix-erp-showcase.mp4",
            thumbnailPath: "/images/products/garvix-erp-poster.jpg",
            pagePath: "/erp-software",
          }),
          buildVideoSchema({
            name: "GARVIX Restaurant & Café Software — 15s Showcase",
            description:
              "QR table self-ordering with UPI/Razorpay, live dark-mode Kitchen Display System (KDS), recipe auto-inventory & Flutter mobile app.",
            videoPath: "/videos/garvix-restaurant-showcase.mp4",
            thumbnailPath: "/images/products/garvix-restaurant-poster.jpg",
            pagePath: "/restaurant-software",
          }),
        ]}
      />
      <Navbar />

      {/* 0. First-Fold Flagship Showcase — GARVIX Retail POS & Store ERP (Video + Capabilities + Industries) */}
      <section
        id="retail-software"
        className="pt-8 pb-16 sm:pt-12 sm:pb-20 bg-white border-b border-black/[0.06] scroll-mt-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">
              Flagship Retail Suite &bull; Built by GARVIX
            </p>
            <h1 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-[#1d1d1f] leading-[1.08]">
              Retail POS &amp;{" "}
              <span className="text-[#0071e3]">Store ERP.</span>
            </h1>
            <p className="mt-3.5 text-sm sm:text-lg text-[#6e6e73] max-w-2xl mx-auto leading-relaxed">
              Lightning-fast GST billing, barcode &amp; UHF RFID inventory sync, instant UPI QR payments, and live multi-store cloud control &mdash; engineered in-house by GARVIX.
            </p>
          </div>

          {/* 15s Full HD Autoplay Showcase Video Card */}
          <div className="rounded-[1.75rem] sm:rounded-[2rem] border border-black/[0.06] bg-[#f5f5f7] overflow-hidden shadow-[0_18px_54px_rgba(0,0,0,0.08)]">
            <ShowcaseVideoPlayer
              src="/videos/garvix-retail-pos-showcase.mp4"
              poster="/images/products/garvix-retail-pos-poster.jpg"
              label="GARVIX Retail POS & Store ERP — 15 Second Product Showcase Video"
            />
            <div className="bg-white border-t border-black/[0.05] px-5 py-4 sm:px-8 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#424245]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#0071e3]">
                  Built by GARVIX
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-[#0071e3]" />
                  <span>Offline-Capable POS</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Cloud className="h-3.5 w-3.5 text-[#0071e3]" />
                  <span>Real-Time Multi-Store Cloud Sync</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>100% Customizable to Your Showroom</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/retail-software"
                  className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-[#f5f5f7] hover:bg-black/[0.06] px-4 py-2.5 text-xs font-semibold text-[#1d1d1f] transition"
                >
                  <span>Full Details</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
                <EnquireButton
                  solution="Retail POS & Store ERP"
                  label="Book Live Demo"
                  variant="primary"
                />
              </div>
            </div>
          </div>

          {/* Core Retail POS Capabilities (Counter to Cloud) */}
          <div className="mt-14 sm:mt-16">
            <div className="text-center max-w-2xl mx-auto mb-9">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">
                Counter to Cloud
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#1d1d1f]">
                Everything your retail counter needs.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: Receipt,
                  title: "Fast GST & POS Billing",
                  desc: "Automated CGST+SGST & IGST calculation, HSN codes, 80mm thermal receipts, and instant WhatsApp e-bills.",
                },
                {
                  icon: ScanBarcode,
                  title: "Barcode & UHF RFID Sync",
                  desc: "Scan barcodes or batch-read 200+ RFID-tagged jewellery trays and garment racks in seconds with 99.9% accuracy.",
                },
                {
                  icon: QrCode,
                  title: "Instant UPI QR Payments",
                  desc: "Dynamic exact-amount NPCI UPI QR displayed at the billing counter with instant payment verification.",
                },
                {
                  icon: Smartphone,
                  title: "Multi-Store Owner App",
                  desc: "Monitor live daily showroom sales, branch transfers, low-stock alerts, and mobile RFID audits from anywhere.",
                },
              ].map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.title}
                    className="rounded-3xl border border-black/[0.06] bg-[#fbfbfd] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-3"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0071e3]/10 text-[#0071e3]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-[#1d1d1f] tracking-tight">
                      {cap.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#6e6e73] leading-relaxed">
                      {cap.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ideal Retail Industries */}
          <div className="mt-14 sm:mt-16 pt-12 border-t border-black/[0.06]">
            <div className="text-center max-w-2xl mx-auto mb-9">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">
                Ideal For Modern Retail
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#1d1d1f]">
                One Retail ERP. Every Counter.
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#6e6e73]">
                Works with your existing thermal printers, barcode scanners, UHF RFID trays, and handheld audit guns.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  name: "Jewellery Showrooms",
                  desc: "UHF RFID tray batch billing, gross/net weight, making charges & hallmarking.",
                },
                {
                  name: "Apparel & Fashion Stores",
                  desc: "Size/color matrix, branded RFID hang tags, quick exchanges & seasonal offers.",
                },
                {
                  name: "Footwear & Lifestyle Outlets",
                  desc: "Fast barcode billing, multi-branch stock lookup & instant customer loyalty points.",
                },
                {
                  name: "Supermarkets & Retail Marts",
                  desc: "Queue-free multi-counter POS, weighing-scale integration, batch & expiry tracking.",
                },
                {
                  name: "Electronics & Mobile Stores",
                  desc: "IMEI & serial-number warranty tracking, GST B2B/B2C invoicing & exchange ledgers.",
                },
                {
                  name: "Multi-Branch Retail Chains",
                  desc: "Centralized catalog pricing, inter-branch stock transfers & real-time cloud analytics.",
                },
              ].map((ind) => (
                <div
                  key={ind.name}
                  className="rounded-3xl border border-black/[0.06] bg-[#fbfbfd] p-6 flex items-start gap-3.5"
                >
                  <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-xl bg-[#0071e3] text-white shrink-0">
                    <Store className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#1d1d1f] tracking-tight">
                      {ind.name}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-[#6e6e73] leading-relaxed">
                      {ind.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 0.5. Management Software — GARVIX Complete Business ERP & Mobile App */}
      <section
        id="management-software"
        className="py-16 sm:py-20 bg-[#fbfbfd] border-b border-black/[0.06] scroll-mt-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">
              Management Software &bull; Web ERP + Android App
            </p>
            <h2 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-[#1d1d1f] leading-[1.08]">
              Complete Business ERP &amp;{" "}
              <span className="text-[#0071e3]">Mobile App.</span>
            </h2>
            <p className="mt-3.5 text-sm sm:text-lg text-[#6e6e73] max-w-2xl mx-auto leading-relaxed">
              Manage your entire company from Web &amp; Android &mdash; GST Quotations &amp; Tax Invoices with dynamic UPI QR, Delivery Challans, Serial/IMEI tracking, AMC &amp; Service Tickets, Business Expenses, 1-Click CA GST Return, and Secure Document Vault.
            </p>
          </div>

          {/* 15s Full HD Autoplay Showcase Video Card */}
          <div className="rounded-[1.75rem] sm:rounded-[2rem] border border-black/[0.06] bg-white overflow-hidden shadow-[0_18px_54px_rgba(0,0,0,0.07)]">
            <ShowcaseVideoPlayer
              src="/videos/garvix-erp-showcase.mp4"
              poster="/images/products/garvix-erp-poster.jpg"
              label="GARVIX Business ERP & Flutter Android Mobile App Showcase"
            />
            <div className="bg-white border-t border-black/[0.05] px-5 py-4 sm:px-8 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#424245]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#0071e3]">
                  Built by GARVIX
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-[#0071e3]" />
                  <span>100% Web + Android Parity</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#0071e3]" />
                  <span>1-Click CA GST Return</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <FolderLock className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Secure Company Document Vault</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/erp-software"
                  className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-[#f5f5f7] hover:bg-black/[0.06] px-4 py-2.5 text-xs font-semibold text-[#1d1d1f] transition"
                >
                  <span>Explore ERP</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
                <EnquireButton
                  solution="Business ERP & Mobile App"
                  label="Request ERP Demo"
                  variant="primary"
                />
              </div>
            </div>
          </div>

          {/* Ideal For Industries Grid */}
          <div className="mt-14 sm:mt-16">
            <div className="text-center max-w-2xl mx-auto mb-9">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">
                Ideal For B2B &amp; Service Companies
              </p>
              <h3 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#1d1d1f]">
                One ERP. Built for Your Industry.
              </h3>
              <p className="mt-2.5 text-sm sm:text-base text-[#6e6e73]">
                Deployed with your company branding, GST state automation, role-based staff security &amp; official Android app.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  name: "CCTV, RFID & IT Dealers",
                  desc: "Quotations, Serial/IMEI warranty tracking, Delivery Challans, AMC contracts & support tickets.",
                },
                {
                  name: "Solar, HVAC & Lift EPC",
                  desc: "Site proposals, Proforma invoices, project expenses, staff reimbursements & yearly AMC alerts.",
                },
                {
                  name: "Wholesale & B2B Distributors",
                  desc: "GSTIN party ledgers, auto CGST/SGST vs IGST billing, outstanding recovery & 1-Click CA return.",
                },
                {
                  name: "Machinery & Medical Suppliers",
                  desc: "Returnable demo challans, serialized unit provenance, vendor ITC & digital signatory invoices.",
                },
                {
                  name: "SME Factories & Manufacturers",
                  desc: "Vendor purchase ITC, inventory tracking, E-Way/LR dispatch challans & full staff audit logs.",
                },
                {
                  name: "B2B Service Agencies",
                  desc: "Online client-approvable quotes, milestone invoices with UPI QR & password-protected Document Vault.",
                },
              ].map((ind) => (
                <div
                  key={ind.name}
                  className="rounded-3xl border border-black/[0.06] bg-white p-6 flex items-start gap-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.025)]"
                >
                  <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-xl bg-[#0071e3] text-white shrink-0">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-[#1d1d1f] tracking-tight">
                      {ind.name}
                    </h4>
                    <p className="mt-1 text-xs sm:text-sm text-[#6e6e73] leading-relaxed">
                      {ind.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 1. Hero Section — Pure Apple Simplicity */}
      <section className="pt-14 pb-20 sm:pt-20 sm:pb-24 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">
            GARVIX Smart Retail & Software
          </p>

          <h2 className="mt-3 text-4xl sm:text-6xl font-bold tracking-tight text-[#1d1d1f] leading-[1.08] max-w-3xl mx-auto">
            Smart RFID Tags.{" "}
            <span className="text-[#86868b]">Custom Software.</span>
          </h2>

          <p className="mt-5 text-base sm:text-xl text-[#6e6e73] max-w-2xl mx-auto leading-relaxed">
            Branded UHF RFID tags paired with tailor-made software for jewellery, apparel, laundry, factories, vehicles — and any custom software your business needs.
          </p>

          {/* Clean CTAs -> Contact Form */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <EnquireButton
              solution="Complete Hardware + Software"
              label="Get a Quote"
              variant="primary"
            />
            <Link
              href="#products"
              className="inline-flex items-center gap-1 rounded-full px-6 py-3 text-sm font-medium text-[#0071e3] hover:underline transition"
            >
              <span>Explore Products</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Real Product Preview Strip */}
          <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link
              href="#jewellery"
              className="group rounded-3xl border border-black/[0.06] bg-white p-3 text-left shadow-[0_2px_16px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.07)] transition-all"
            >
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#f5f5f7]">
                <img
                  src="/images/products/jewellery-rfid-tag.jpg"
                  alt="GARVIX Jewellery RFID Tags"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="pt-3 px-1">
                <p className="text-sm font-semibold text-[#1d1d1f]">Jewellery RFID</p>
                <p className="text-xs text-[#86868b] mt-0.5">Tags & Tray Software</p>
              </div>
            </Link>

            <Link
              href="#apparel"
              className="group rounded-3xl border border-black/[0.06] bg-white p-3 text-left shadow-[0_2px_16px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.07)] transition-all"
            >
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#f5f5f7]">
                <img
                  src="/images/products/garment-tag.jpg"
                  alt="GARVIX Garment RFID Hang Tags"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="pt-3 px-1">
                <p className="text-sm font-semibold text-[#1d1d1f]">Apparel & Hard Tags</p>
                <p className="text-xs text-[#86868b] mt-0.5">Smart Retail POS</p>
              </div>
            </Link>

            <Link
              href="#laundry"
              className="group rounded-3xl border border-black/[0.06] bg-white p-3 text-left shadow-[0_2px_16px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.07)] transition-all"
            >
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#f5f5f7]">
                <img
                  src="/images/products/laundry-textile-tag.jpg"
                  alt="GARVIX Textile Laundry RFID Tags"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="pt-3 px-1">
                <p className="text-sm font-semibold text-[#1d1d1f]">Laundry Tags</p>
                <p className="text-xs text-[#86868b] mt-0.5">Hospital & Hotel ERP</p>
              </div>
            </Link>

            <Link
              href="#anti-metal"
              className="group rounded-3xl border border-black/[0.06] bg-white p-3 text-left shadow-[0_2px_16px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.07)] transition-all"
            >
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#f5f5f7]">
                <img
                  src="/images/products/anti-metal-tag.jpg"
                  alt="GARVIX Anti-Metal RFID Tags"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="pt-3 px-1">
                <p className="text-sm font-semibold text-[#1d1d1f]">Anti-Metal Tags</p>
                <p className="text-xs text-[#86868b] mt-0.5">Machinery & Assets</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Clean 4-Metric Strip */}
      <section className="py-12 border-y border-black/[0.06] bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-[#1d1d1f] tracking-tight">99.9%</p>
              <p className="text-xs text-[#86868b] mt-1">Stock Audit Accuracy</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-[#1d1d1f] tracking-tight">0.2s</p>
              <p className="text-xs text-[#86868b] mt-1">500+ Bulk Tag Read</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-[#1d1d1f] tracking-tight">100%</p>
              <p className="text-xs text-[#86868b] mt-1">Custom-Built Software</p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-bold text-[#1d1d1f] tracking-tight">Pan-India</p>
              <p className="text-xs text-[#86868b] mt-1">Setup & Support</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. RFID Products + Dedicated Software (Interactive Apple Carousel Showcase) */}
      <section id="products" className="py-20 sm:py-24 bg-[#f5f5f7] scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">
              RFID Hardware + Software
            </p>
            <h2 className="mt-2 text-3xl sm:text-5xl font-bold text-[#1d1d1f] tracking-tight">
              Our Smart Products.
            </h2>
            <p className="mt-3 text-base text-[#6e6e73]">
              Every tag comes with custom software built by our team to automate your daily workflow.
            </p>
          </div>

          <SmartProductsCarousel />
        </div>
      </section>

      {/* 3.25. Restaurant & Café Software — GARVIX Hospitality OS Video Showcase */}
      <section
        id="restaurant-software"
        className="py-16 sm:py-20 bg-[#fbfaf7] border-t border-black/[0.06] scroll-mt-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#15803d]">
              Hospitality Suite &bull; Web POS + Live KDS + Mobile App
            </p>
            <h2 className="mt-2.5 text-3xl sm:text-5xl font-bold tracking-tight text-[#1f1915] leading-[1.08]">
              Restaurant &amp;{" "}
              <span className="text-[#15803d]">Caf&eacute; Software.</span>
            </h2>
            <p className="mt-3.5 text-sm sm:text-lg text-[#786d63] max-w-2xl mx-auto leading-relaxed">
              QR table self-ordering with UPI/Razorpay, dark-mode Kitchen Display (KDS), multi-round table billing, recipe-linked auto inventory, vendor dues, daily expenses, staff shifts &amp; Flutter mobile app.
            </p>
          </div>

          {/* 15s Full HD Autoplay Showcase Video Card */}
          <div className="rounded-[1.75rem] sm:rounded-[2rem] border border-[#eae3d8] bg-white overflow-hidden shadow-[0_18px_54px_rgba(31,25,21,0.08)]">
            <ShowcaseVideoPlayer
              src="/videos/garvix-restaurant-showcase.mp4"
              poster="/images/products/garvix-restaurant-poster.jpg"
              label="GARVIX Restaurant & Café Software — 15 Second Product Showcase Video"
            />
            <div className="bg-white border-t border-[#eae3d8] px-5 py-4 sm:px-8 sm:py-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#4a423b]">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#15803d]">
                  Built by GARVIX
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <QrCode className="h-3.5 w-3.5 text-[#15803d]" />
                  <span>QR Table Self-Ordering</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ChefHat className="h-3.5 w-3.5 text-[#d97706]" />
                  <span>Live Kitchen Display (KDS)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <PackageCheck className="h-3.5 w-3.5 text-[#15803d]" />
                  <span>Recipe Auto-Inventory</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/restaurant-software"
                  className="inline-flex items-center gap-1 rounded-full border border-[#d6cfc5] bg-[#fbfaf7] hover:bg-[#f2ece3] px-4 py-2.5 text-xs font-semibold text-[#1f1915] transition"
                >
                  <span>Full Details</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
                <EnquireButton
                  solution="Restaurant & Café Software"
                  label="Request Café Demo"
                  variant="primary"
                  className="!bg-[#15803d] hover:!bg-[#166534]"
                />
              </div>
            </div>
          </div>

          {/* 4 Core Hospitality Capabilities */}
          <div className="mt-14 sm:mt-16">
            <div className="text-center max-w-2xl mx-auto mb-9">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#15803d]">
                Table to Kitchen to Accounts
              </p>
              <h3 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#1f1915]">
                Everything your restaurant needs in sync.
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: QrCode,
                  title: "QR Table Self-Ordering",
                  desc: "Unique table QR menus with prepaid Razorpay/UPI checkout and 1-tap staff approval queue.",
                },
                {
                  icon: ChefHat,
                  title: "Live Kitchen Display (KDS)",
                  desc: "Dark-mode chef screen with live prep timers, New → Preparing → Ready workflow & zero paper slips.",
                },
                {
                  icon: PackageCheck,
                  title: "Recipe Auto-Inventory",
                  desc: "Link raw ingredients to every dish so milk, beans, cheese & bread auto-deduct with low-stock alerts.",
                },
                {
                  icon: Users,
                  title: "Billing, Staff & Vendors",
                  desc: "5-role PIN login, multi-round table bills, vendor dues, daily expenses, shift attendance & P&L reports.",
                },
              ].map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.title}
                    className="rounded-3xl border border-[#eae3d8] bg-white p-6 shadow-[0_4px_20px_rgba(31,25,21,0.03)] space-y-3"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ecfdf5] text-[#15803d]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h4 className="text-base font-bold text-[#1f1915] tracking-tight">
                      {cap.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#786d63] leading-relaxed">
                      {cap.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Ideal For Food & Hospitality Formats */}
          <div className="mt-14 sm:mt-16 pt-12 border-t border-[#eae3d8]">
            <div className="text-center max-w-2xl mx-auto mb-9">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#15803d]">
                Ideal For Food &amp; Hospitality
              </p>
              <h3 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#1f1915]">
                One Caf&eacute; OS. Every Kitchen.
              </h3>
              <p className="mt-2.5 text-sm sm:text-base text-[#786d63]">
                Runs across Web Billing Counters, Kitchen Display Tablets, Waiter Phones &amp; Owner Mobile App.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  name: "Cafés & Coffee Bars",
                  desc: "Table QR self-menus, rapid chai/coffee KOTs, milk & bean recipe tracking.",
                },
                {
                  name: "Fine-Dine Restaurants",
                  desc: "Multi-round open table bills, tableside waiter app & live kitchen display.",
                },
                {
                  name: "QSR & Fast-Food Outlets",
                  desc: "High-speed counter POS billing, kitchen tokens & instant Cash/UPI/Card settle.",
                },
                {
                  name: "Cloud Kitchens",
                  desc: "Dark-mode chef KDS queue, raw ingredient auto-deduct & supplier vendor ledgers.",
                },
                {
                  name: "Bakeries & Dessert Lounges",
                  desc: "Daily kitchen expense logging, low-stock ingredient alerts & shift attendance.",
                },
                {
                  name: "Multi-Outlet Food Chains",
                  desc: "Role-based PIN access, live profit & loss analytics & Flutter owner mobile app.",
                },
              ].map((ind) => (
                <div
                  key={ind.name}
                  className="rounded-3xl border border-[#eae3d8] bg-white p-6 flex items-start gap-3.5 shadow-[0_4px_20px_rgba(31,25,21,0.025)]"
                >
                  <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-xl bg-[#15803d] text-white shrink-0">
                    <UtensilsCrossed className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-[#1f1915] tracking-tight">
                      {ind.name}
                    </h4>
                    <p className="mt-1 text-xs sm:text-sm text-[#786d63] leading-relaxed">
                      {ind.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3.5. Dynamic Our Clients Section (Controlled live from Admin Panel) */}
      {websiteClients.length > 0 && (
        <section
          id="our-clients"
          className="py-16 sm:py-20 bg-white border-t border-black/[0.05] scroll-mt-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0071e3]">
                Our Clients
              </p>
              <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold tracking-tight text-[#1d1d1f]">
                Trusted by growing businesses.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#6e6e73]">
                Retail brands, manufacturers, and enterprises running on GARVIX RFID &amp; custom software.
              </p>
            </div>

            <div className="mt-10 flex flex-wrap items-stretch justify-center gap-4 sm:gap-5">
              {websiteClients.map((client) => {
                const initials = client.name
                  .split(/\s+/)
                  .map((w) => w[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2);

                const cardInner = (
                  <div className="group h-full rounded-2xl border border-black/[0.06] bg-[#fbfbfd] hover:bg-white hover:border-black/[0.12] hover:shadow-[0_12px_32px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 transition-all duration-200 px-5 py-6 flex flex-col items-center justify-center text-center">
                    {client.logoFile ? (
                      <div className="h-14 w-full flex items-center justify-center mb-3.5">
                        <img
                          src={`/api/public/client-logo/${client.id}?v=${client.updatedAt.getTime()}`}
                          alt={client.name}
                          className="max-h-12 max-w-[150px] w-auto object-contain"
                        />
                      </div>
                    ) : (
                      <div className="h-12 w-12 rounded-2xl bg-[#1d1d1f] text-white flex items-center justify-center text-sm font-bold tracking-wide mb-3.5 shadow-xs">
                        {initials || "G"}
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-1">
                      <span className="text-sm font-bold text-[#1d1d1f] tracking-tight leading-snug">
                        {client.name}
                      </span>
                      {client.websiteUrl && (
                        <ExternalLink className="h-3 w-3 text-[#86868b] group-hover:text-[#0071e3] transition shrink-0" />
                      )}
                    </div>

                    {client.industry && (
                      <span className="mt-1.5 inline-block rounded-full bg-black/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[#6e6e73]">
                        {client.industry}
                      </span>
                    )}
                  </div>
                );

                return client.websiteUrl ? (
                  <a
                    key={client.id}
                    href={client.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-[calc(50%-0.5rem)] sm:w-52 md:w-56 block"
                  >
                    {cardInner}
                  </a>
                ) : (
                  <div key={client.id} className="w-[calc(50%-0.5rem)] sm:w-52 md:w-56">
                    {cardInner}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 4. Dedicated Custom Software Section */}
      <section id="custom-software" className="py-20 sm:py-24 bg-white scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[2rem] bg-[#1d1d1f] text-white p-8 sm:p-14 shadow-[0_24px_60px_rgba(0,0,0,0.12)]">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#2997ff]">
                Custom Software Engineering
              </p>
              <h2 className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
                Custom software built exactly for your business.
              </h2>
              <p className="mt-4 text-sm sm:text-base text-[#a1a1a6] leading-relaxed">
                We build dedicated software for every RFID hardware product above — and we also design completely custom software tailored to your unique business requirements, regardless of industry.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-white/[0.06] border border-white/[0.08] p-5 space-y-2.5">
                <Cpu className="h-5 w-5 text-[#2997ff]" />
                <h4 className="text-sm font-semibold text-white">RFID Hardware Software</h4>
                <p className="text-xs text-[#a1a1a6] leading-relaxed">
                  Custom dashboards for readers, smart trays, handheld guns, gates & printers.
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.06] border border-white/[0.08] p-5 space-y-2.5">
                <Layers className="h-5 w-5 text-[#2997ff]" />
                <h4 className="text-sm font-semibold text-white">Custom ERP & CRM</h4>
                <p className="text-xs text-[#a1a1a6] leading-relaxed">
                  Inventory, sales, multi-branch operations, staff roles & real-time reports.
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.06] border border-white/[0.08] p-5 space-y-2.5">
                <Smartphone className="h-5 w-5 text-[#2997ff]" />
                <h4 className="text-sm font-semibold text-white">Web & Mobile Apps</h4>
                <p className="text-xs text-[#a1a1a6] leading-relaxed">
                  Custom web portals, Android/iOS apps for field teams, warehouses & clients.
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.06] border border-white/[0.08] p-5 space-y-2.5">
                <Workflow className="h-5 w-5 text-[#2997ff]" />
                <h4 className="text-sm font-semibold text-white">Billing & Integrations</h4>
                <p className="text-xs text-[#a1a1a6] leading-relaxed">
                  Auto GST billing, Tally/SAP sync, real-time email &amp; mobile alerts, and custom APIs.
                </p>
              </div>
            </div>

            <div className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-8 border-t border-white/[0.1]">
              <div className="flex items-center gap-2.5 text-xs text-[#a1a1a6]">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>You describe the workflow — we build the software to match it 100%.</span>
              </div>
              <EnquireButton
                solution="Custom Software"
                label="Discuss Your Custom Software"
                variant="primary"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5. Simple 3-Step Process */}
      <section className="py-16 border-t border-black/[0.06] bg-[#fbfbfd]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1d1d1f] tracking-tight">
              One partner from tag to software.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-3xl border border-black/[0.06] bg-white p-6">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-xs font-bold text-[#1d1d1f]">
                1
              </span>
              <h4 className="mt-4 text-base font-semibold text-[#1d1d1f]">
                Share Your Requirement
              </h4>
              <p className="mt-1.5 text-xs text-[#6e6e73] leading-relaxed">
                Tell us whether you need RFID tags, readers, custom software, or a complete setup.
              </p>
            </div>

            <div className="rounded-3xl border border-black/[0.06] bg-white p-6">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-xs font-bold text-[#1d1d1f]">
                2
              </span>
              <h4 className="mt-4 text-base font-semibold text-[#1d1d1f]">
                Custom Tag & Software Build
              </h4>
              <p className="mt-1.5 text-xs text-[#6e6e73] leading-relaxed">
                We supply branded RFID hardware and engineer software matched to your exact workflow.
              </p>
            </div>

            <div className="rounded-3xl border border-black/[0.06] bg-white p-6">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-xs font-bold text-[#1d1d1f]">
                3
              </span>
              <h4 className="mt-4 text-base font-semibold text-[#1d1d1f]">
                On-Site Setup & Support
              </h4>
              <p className="mt-1.5 text-xs text-[#6e6e73] leading-relaxed">
                Full installation, staff training, and ongoing AMC support across India.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5.5. SEO FAQs (with FAQPage Rich Snippet Schema) */}
      <FaqSection
        eyebrow="Frequently Asked Questions"
        heading="Everything you need to know about GARVIX."
        faqs={HOME_FAQS}
        bgClass="bg-white"
      />

      {/* 6. Contact Form -> Sends directly to Official Company Email */}
      <section className="py-20 sm:py-24 border-t border-black/[0.06] bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ContactForm
            companyInfo={{
              phone: getPublicWebsitePhone(company),
              email: company.email,
              state: company.state,
            }}
          />
        </div>
      </section>

      <Footer />
    </div>
  );
}