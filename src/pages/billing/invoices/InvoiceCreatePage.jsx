import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { invoicesAPI, agreementsAPI } from "../../../services/api";
import PageHeader from "../../../components/ui/PageHeader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import Input from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";

const INVOICE_TYPE_OPTIONS = [
  { value: "RENT", label: "Rent" },
  { value: "CAM", label: "CAM" },
  { value: "DEPOSIT", label: "Security Deposit" },
  { value: "UTILITY", label: "Utility" },
  { value: "LATE_FEE", label: "Late Fee" },
  { value: "INTEREST", label: "Interest" },
  { value: "OTHER", label: "Other" },
];

const LINE_ITEM_TYPE_OPTIONS = [
  { value: "BASE_RENT", label: "Base Rent" },
  { value: "CAM", label: "CAM" },
  { value: "PARKING", label: "Parking" },
  { value: "UTILITY", label: "Utility" },
  { value: "INSURANCE", label: "Insurance" },
  { value: "TAX", label: "Tax" },
  { value: "LATE_FEE", label: "Late Fee" },
  { value: "INTEREST", label: "Interest" },
  { value: "ADJUSTMENT", label: "Adjustment" },
  { value: "OTHER", label: "Other" },
];

const DEFAULT_LINE_ITEM = {
  item_type: "BASE_RENT",
  description: "",
  quantity: "1",
  unit_price: "",
  tax_rate: "18",
};

const DEFAULT_FORM = {
  agreement: "",
  invoice_type: "RENT",
  invoice_date: "",
  due_date: "",
  period_start: "",
  period_end: "",
  notes: "",
};

function lineItemAmount(item) {
  const qty = parseFloat(item.quantity) || 0;
  const price = parseFloat(item.unit_price) || 0;
  const taxRate = parseFloat(item.tax_rate) || 0;
  const amount = qty * price;
  const taxAmount = amount * (taxRate / 100);
  return { amount, taxAmount, total: amount + taxAmount };
}

export default function InvoiceCreatePage({ inModal = false }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedAgreement = searchParams.get("agreement");
  const [agreements, setAgreements] = useState([]);
  const [form, setForm] = useState({
    ...DEFAULT_FORM,
    agreement: preselectedAgreement || "",
  });
  const [lineItems, setLineItems] = useState([{ ...DEFAULT_LINE_ITEM }]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    agreementsAPI.list().then((r) => setAgreements(r?.results || r || [])).catch(() => setAgreements([]));
  }, []);

  const set = (f) => (e) => setForm((prev) => ({ ...prev, [f]: e.target.value }));

  const setLineItem = (idx, field, value) =>
    setLineItems((prev) => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));

  const addLineItem = () => setLineItems((prev) => [...prev, { ...DEFAULT_LINE_ITEM }]);
  const removeLineItem = (idx) => setLineItems((prev) => prev.filter((_, i) => i !== idx));

  const totals = lineItems.reduce(
    (acc, item) => {
      const { amount, taxAmount, total } = lineItemAmount(item);
      return { subtotal: acc.subtotal + amount, taxAmount: acc.taxAmount + taxAmount, total: acc.total + total };
    },
    { subtotal: 0, taxAmount: 0, total: 0 }
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        agreement: Number(form.agreement),
        invoice_type: form.invoice_type,
        status: "DRAFT",
        invoice_date: form.invoice_date,
        due_date: form.due_date,
        period_start: form.period_start || null,
        period_end: form.period_end || null,
        subtotal: Math.round(totals.subtotal * 100) / 100,
        tax_amount: Math.round(totals.taxAmount * 100) / 100,
        total_amount: Math.round(totals.total * 100) / 100,
        currency: "INR",
        notes: form.notes || "",
        line_items: lineItems
          .filter((item) => item.description && item.unit_price)
          .map((item) => ({
            item_type: item.item_type,
            description: item.description,
            quantity: parseFloat(item.quantity) || 1,
            unit_price: parseFloat(item.unit_price),
            tax_rate: parseFloat(item.tax_rate) || 0,
          })),
      };
      const created = await invoicesAPI.create(payload);
      toast.success("Invoice created");
      navigate(`/billing/invoices/${created.id}`);
    } catch (err) {
      toast.error(err.message || "Failed to create");
    } finally {
      setLoading(false);
    }
  };

  const agreementOptions = agreements.map((a) => ({
    value: a.id,
    label: a.lease_id ? `${a.lease_id}${a.tenant_name ? ` - ${a.tenant_name}` : ""}` : `Agreement #${a.id}`,
  }));

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="p-6">
        <h3 className="text-sm font-semibold text-gray-800 mb-4">Details</h3>
        <div className="space-y-4">
          <Select
            label="Agreement"
            value={form.agreement}
            onChange={set("agreement")}
            options={agreementOptions}
            placeholder="Select agreement"
            required
          />
          <Select
            label="Invoice Type"
            value={form.invoice_type}
            onChange={set("invoice_type")}
            options={INVOICE_TYPE_OPTIONS}
            placeholder="Select type"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Invoice Date" type="date" value={form.invoice_date} onChange={set("invoice_date")} required />
            <Input label="Due Date" type="date" value={form.due_date} onChange={set("due_date")} required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Period Start" type="date" value={form.period_start} onChange={set("period_start")} />
            <Input label="Period End" type="date" value={form.period_end} onChange={set("period_end")} />
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-800">Line Items</h3>
          <button
            type="button"
            onClick={addLineItem}
            className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-800 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Add Line
          </button>
        </div>
        <div className="space-y-3">
          {lineItems.map((item, idx) => {
            const { amount, taxAmount, total } = lineItemAmount(item);
            return (
              <div key={idx} className="border border-gray-200 rounded-lg p-3 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Select
                    label="Type"
                    value={item.item_type}
                    onChange={(e) => setLineItem(idx, "item_type", e.target.value)}
                    options={LINE_ITEM_TYPE_OPTIONS}
                  />
                  <Input
                    label="Description"
                    value={item.description}
                    onChange={(e) => setLineItem(idx, "description", e.target.value)}
                    placeholder="e.g. Base rent — Jan 2026"
                    required
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Input
                    label="Qty"
                    type="number"
                    step="0.01"
                    min="0"
                    value={item.quantity}
                    onChange={(e) => setLineItem(idx, "quantity", e.target.value)}
                  />
                  <Input
                    label="Unit Price (₹)"
                    type="number"
                    step="0.01"
                    min="0"
                    value={item.unit_price}
                    onChange={(e) => setLineItem(idx, "unit_price", e.target.value)}
                    required
                  />
                  <Input
                    label="Tax Rate (%)"
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={item.tax_rate}
                    onChange={(e) => setLineItem(idx, "tax_rate", e.target.value)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    Amount: ₹{amount.toFixed(2)} · Tax: ₹{taxAmount.toFixed(2)} · Total: ₹{total.toFixed(2)}
                  </span>
                  {lineItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLineItem(idx)}
                      className="text-red-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 pt-3 border-t text-sm text-right space-y-0.5 text-gray-700">
          <div>Subtotal: <span className="font-medium">₹{totals.subtotal.toFixed(2)}</span></div>
          <div>Tax: <span className="font-medium">₹{totals.taxAmount.toFixed(2)}</span></div>
          <div className="text-base font-semibold text-gray-900">Total: ₹{totals.total.toFixed(2)}</div>
        </div>
      </Card>

      <Card className="p-6">
        <Input label="Notes" value={form.notes} onChange={set("notes")} placeholder="Optional notes" />
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="secondary" type="button" onClick={() => navigate("/billing/invoices")}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          Create Invoice
        </Button>
      </div>
    </form>
  );

  if (inModal) return formContent;
  return (
    <div>
      <PageHeader title="Create Invoice" backTo="/billing/invoices" />
      {formContent}
    </div>
  );
}
