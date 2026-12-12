"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatINR, HARYANA_STATE_CODE } from "@/lib/gst";
import { Plus, Trash2, ArrowLeft, Receipt, Truck, ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { ClientCreateModal } from "./ClientCreateModal";
import { ProductCreateModal } from "./ProductCreateModal";

interface TermsOption {
  id: string;
  title: string;
  category: string;
  content: string;
  isDefault: boolean;
}

interface CustomerOption {
  id: string;
  companyName: string;
  state: string;
  stateCode: string;
  gstin?: string | null;
}

interface ProductOption {
  id: string;
  name: string;
  hsnCode: string;
  sellingPrice: number;
}

export function InvoiceCreateForm({
  customers,
  products,
  initialType = "TAX_INVOICE",
  initialCustomerId,
  templates = [],
}: {
  customers: CustomerOption[];
  products: ProductOption[];
  initialType?: string;
  initialCustomerId?: string;
  templates?: TermsOption[];
}) {
  const router = useRouter();
  const defaultTemplate =
    templates.find((t) => t.isDefault) || templates[0] || null;
  const resolvedInitialCustomer =
    (initialCustomerId &&
      customers.find((c) => c.id === initialCustomerId)?.id) ||
    customers[0]?.id ||
    "";
  const [customerList, setCustomerList] = useState<CustomerOption[]>(customers);
  const [productList, setProductList] = useState<ProductOption[]>(products);
  const [customerId, setCustomerId] = useState(resolvedInitialCustomer);
  const [invoiceType, setInvoiceType] = useState(initialType);
  const [allowCardPayment, setAllowCardPayment] = useState(true);
  const [showEway, setShowEway] = useState(false);
  const [ewayBillNo, setEwayBillNo] = useState("");
  const [transporterId, setTransporterId] = useState("");
  const [transporterName, setTransporterName] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");
  const [lrNo, setLrNo] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    defaultTemplate?.id || ""
  );
  const [terms, setTerms] = useState(
    defaultTemplate?.content ||
      "1. Goods once sold will not be taken back.\n2. 1-Year Comprehensive Warranty.\n3. Haryana Jurisdiction."
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedCustomer = customerList.find((c) => c.id === customerId);
  const isIntraState = (selectedCustomer?.stateCode || HARYANA_STATE_CODE) === HARYANA_STATE_CODE;

  const [items, setItems] = useState<
    {
      productId: string;
      description: string;
      hsnCode: string;
      quantity: number;
      unitPrice: number;
      serialNumbersList: string;
    }[]
  >([
    {
      productId: products[0]?.id || "",
      description: products[0]?.name || "",
      hsnCode: products[0]?.hsnCode || "8471",
      quantity: 1,
      unitPrice: products[0]?.sellingPrice || 0,
      serialNumbersList: "",
    },
  ]);

  const handleProductSelect = (index: number, pId: string) => {
    const prod = productList.find((p) => p.id === pId);
    if (!prod) return;
    const newItems = [...items];
    newItems[index] = {
      productId: prod.id,
      description: prod.name,
      hsnCode: prod.hsnCode,
      quantity: newItems[index].quantity || 1,
      unitPrice: prod.sellingPrice,
      serialNumbersList: newItems[index].serialNumbersList || "",
    };
    setItems(newItems);
  };

  const handleItemChange = (index: number, field: string, val: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: val };
    setItems(newItems);
  };

  const addItemRow = () => {
    const defaultProd = products[0];
    setItems([
      ...items,
      {
        productId: defaultProd?.id || "",
        description: defaultProd?.name || "Service or Product",
        hsnCode: defaultProd?.hsnCode || "998314",
        quantity: 1,
        unitPrice: defaultProd?.sellingPrice || 1000,
        serialNumbersList: "",
      },
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  // Calculations
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const taxRate = 18;
  const totalTax = Math.round(((subtotal * taxRate) / 100) * 100) / 100;
  const cgst = isIntraState ? Math.round((totalTax / 2) * 100) / 100 : 0;
  const sgst = isIntraState ? Math.round((totalTax / 2) * 100) / 100 : 0;
  const igst = !isIntraState ? totalTax : 0;
  const grandTotal = subtotal + totalTax;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) {
      setError("Please select a customer.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/invoices/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          invoiceType,
          allowCardPayment,
          ewayBillNo,
          transporterId,
          transporterName,
          vehicleNo,
          lrNo,
          terms,
          items,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        if (initialCustomerId) {
          const targetTab =
            invoiceType === "PROFORMA_INVOICE" ? "PI" : "TAX";
          router.push(
            `/admin/clients?openClient=${encodeURIComponent(customerId)}&tab=${targetTab}`
          );
        } else {
          router.push("/admin/invoices");
        }
        router.refresh();
      } else {
        setError(data.error || "Failed to create invoice.");
      }
    } catch {
      setError("Network error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href={initialCustomerId ? "/admin/clients" : "/admin/invoices"}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />{" "}
          {initialCustomerId ? "Back to Clients & Billing" : "Back to Invoices"}
        </Link>
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-bold uppercase text-white shadow-sm hover:bg-blue-700 disabled:opacity-50 transition"
        >
          <Receipt className="h-4 w-4" /> {loading ? "Generating..." : "Generate Tax Invoice & UPI QR"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Customer & Tax Parameters */}
      <div className="admin-card p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Billing Parameters</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Select Client / Buyer *
              </label>
              <ClientCreateModal
                buttonLabel="+ New Client"
                buttonClassName="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                onCreated={(newC) => {
                  setCustomerList((prev) => [newC, ...prev]);
                  setCustomerId(newC.id);
                }}
              />
            </div>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full admin-input py-2 px-3 text-xs"
            >
              {customerList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName} ({c.state} - Code {c.stateCode}) {c.gstin ? `[GSTIN: ${c.gstin}]` : "[Unregistered/B2C]"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Document Type
            </label>
            <select
              value={invoiceType}
              onChange={(e) => setInvoiceType(e.target.value)}
              className="w-full admin-input py-2 px-3 text-xs font-bold"
            >
              <option value="TAX_INVOICE">TAX INVOICE (Regular Supply)</option>
              <option value="PROFORMA_INVOICE">PROFORMA INVOICE (Advance Payment)</option>
            </select>
          </div>
        </div>

        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs flex items-center justify-between font-mono">
          <span className="text-slate-700 font-sans">Haryana GST Engine Rule:</span>
          <span className="text-blue-800 font-bold">
            {isIntraState ? "Intra-State: CGST (9%) + SGST (9%)" : "Inter-State: IGST (18%)"}
          </span>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs cursor-pointer">
          <div>
            <span className="font-bold text-slate-900 block">
              Allow Online Card / Razorpay Payment on Client Portal
            </span>
            <span className="text-[11px] text-slate-500">
              Uncheck for large B2B NEFT/UPI-only invoices if you want to avoid ~2.36% card gateway fees.
            </span>
          </div>
          <input
            type="checkbox"
            checked={allowCardPayment}
            onChange={(e) => setAllowCardPayment(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
        </label>
      </div>

      {/* E-Way Bill & Transportation Details (Collapsible) */}
      <div className="admin-card p-5 space-y-4">
        <button
          type="button"
          onClick={() => setShowEway((v) => !v)}
          className="flex w-full items-center justify-between text-slate-800 text-xs font-bold uppercase"
        >
          <span className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-blue-600" />
            <span>E-Way Bill &amp; Transport Details (Optional — Hardware &gt; ₹50k)</span>
          </span>
          {showEway ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showEway && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block text-slate-600 mb-1 font-medium">E-Way Bill No.</label>
            <input
              type="text"
              placeholder="e.g. 241829019283"
              value={ewayBillNo}
              onChange={(e) => setEwayBillNo(e.target.value)}
              className="w-full admin-input py-2 px-3 font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-600 mb-1 font-medium">Transporter Name</label>
            <input
              type="text"
              placeholder="e.g. Delhivery Logistics Ltd"
              value={transporterName}
              onChange={(e) => setTransporterName(e.target.value)}
              className="w-full admin-input py-2 px-3"
            />
          </div>

          <div>
            <label className="block text-slate-600 mb-1 font-medium">Vehicle No.</label>
            <input
              type="text"
              placeholder="e.g. HR-55-AJ-1234"
              value={vehicleNo}
              onChange={(e) => setVehicleNo(e.target.value)}
              className="w-full admin-input py-2 px-3 font-mono"
            />
          </div>

          <div>
            <label className="block text-slate-600 mb-1 font-medium">LR / RR Document No.</label>
            <input
              type="text"
              placeholder="e.g. DEL-849204"
              value={lrNo}
              onChange={(e) => setLrNo(e.target.value)}
              className="w-full admin-input py-2 px-3 font-mono"
            />
          </div>
        </div>
        )}
      </div>

      {/* Line Items & Attached Serials */}
      <div className="admin-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Line Items &amp; Services</h3>
          <div className="flex items-center gap-3">
            <ProductCreateModal
              buttonLabel="+ New Product / Service"
              buttonClassName="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-semibold"
              onCreated={(newProd) => {
                setProductList((prev) => [newProd, ...prev]);
              }}
            />
            <button
              type="button"
              onClick={addItemRow}
              className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-semibold"
            >
              <Plus className="h-4 w-4" /> Add Item Row
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 gap-3 items-center rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs"
            >
              <div className="col-span-12 sm:col-span-3">
                <label className="block text-[10px] text-slate-500 mb-1">Product / Service</label>
                <select
                  value={item.productId}
                  onChange={(e) => handleProductSelect(idx, e.target.value)}
                  className="w-full admin-input py-1.5 px-2 text-xs"
                >
                  <option value="">-- Custom Item --</option>
                  {productList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-12 sm:col-span-3">
                <label className="block text-[10px] text-slate-500 mb-1">Description</label>
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => handleItemChange(idx, "description", e.target.value)}
                  className="w-full admin-input py-1.5 px-2 text-xs"
                />
              </div>

              <div className="col-span-4 sm:col-span-1">
                <label className="block text-[10px] text-slate-500 mb-1">HSN/SAC</label>
                <input
                  type="text"
                  value={item.hsnCode}
                  onChange={(e) => handleItemChange(idx, "hsnCode", e.target.value)}
                  className="w-full admin-input py-1.5 px-2 text-xs font-mono"
                />
              </div>

              <div className="col-span-4 sm:col-span-1">
                <label className="block text-[10px] text-slate-500 mb-1">Qty</label>
                <input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => handleItemChange(idx, "quantity", Number(e.target.value))}
                  className="w-full admin-input py-1.5 px-2 text-xs font-mono"
                />
              </div>

              <div className="col-span-4 sm:col-span-1">
                <label className="block text-[10px] text-slate-500 mb-1">Rate (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={item.unitPrice}
                  onChange={(e) => handleItemChange(idx, "unitPrice", Number(e.target.value))}
                  className="w-full admin-input py-1.5 px-2 text-xs font-mono font-bold"
                />
              </div>

              <div className="col-span-11 sm:col-span-2">
                <label className="block text-[10px] text-slate-500 mb-1">Attached Serials</label>
                <input
                  type="text"
                  placeholder="e.g. GX400-01"
                  value={item.serialNumbersList}
                  onChange={(e) => handleItemChange(idx, "serialNumbersList", e.target.value)}
                  className="w-full admin-input py-1.5 px-2 text-xs font-mono text-blue-700 font-semibold"
                />
              </div>

              <div className="col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeItemRow(idx)}
                  className="text-slate-400 hover:text-rose-600 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Totals Summary */}
        <div className="border-t border-slate-200 pt-4 flex justify-end font-mono text-xs">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal:</span> <span className="font-semibold text-slate-800">{formatINR(subtotal)}</span>
            </div>
            {isIntraState ? (
              <>
                <div className="flex justify-between text-slate-500">
                  <span>CGST (9%):</span> <span className="text-slate-700">{formatINR(cgst)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>SGST (9%):</span> <span className="text-slate-700">{formatINR(sgst)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-slate-500">
                <span>IGST (18%):</span> <span className="text-slate-700">{formatINR(igst)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-900 font-bold text-sm border-t border-slate-200 pt-2">
              <span>Grand Total:</span> <span className="text-blue-600">{formatINR(grandTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Terms */}
      <div className="admin-card p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Invoice Terms &amp; Conditions
            </h3>
            <Link
              href="/admin/terms"
              target="_blank"
              className="text-[11px] font-semibold text-blue-600 hover:underline"
            >
              Manage →
            </Link>
          </div>
          {templates.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500 font-medium">Load Template:</span>
              <select
                value={selectedTemplateId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedTemplateId(id);
                  const found = templates.find((t) => t.id === id);
                  if (found) setTerms(found.content);
                }}
                className="admin-input py-1.5 px-3 text-xs font-semibold text-slate-800 bg-white max-w-xs"
              >
                <optgroup label="New Development">
                  {templates
                    .filter((t) => t.category === "DEVELOPMENT")
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Modifications & Upgrades">
                  {templates
                    .filter((t) => t.category === "MODIFICATION")
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Hardware, AMC & General">
                  {templates
                    .filter((t) => t.category === "HARDWARE_GENERAL")
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </optgroup>
              </select>
            </div>
          )}
        </div>
        <textarea
          rows={5}
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
          className="w-full admin-input p-3 text-xs leading-relaxed font-mono"
        ></textarea>
      </div>
    </form>
  );
}
