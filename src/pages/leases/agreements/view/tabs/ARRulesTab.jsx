import { useEffect, useState } from "react";
import {
  AlertTriangle, Bell, ChevronDown, ChevronUp,
  FileX, Info, Receipt,
} from "lucide-react";
import {
  billingRulesAPI,
  creditRulesAPI,
  disputeRulesAPI,
} from "../../../../../services/api";
import Button from "../../../../../components/ui/Button";
import Card from "../../../../../components/ui/Card";
import Input from "../../../../../components/ui/Input";

// ─── helpers ────────────────────────────────────────────────────────────────

const PAYMENT_TERM_LABELS = {
  NET_7: "Net 7 days", NET_15: "Net 15 days", NET_30: "Net 30 days",
  NET_45: "Net 45 days", NET_60: "Net 60 days", DUE_ON_RECEIPT: "Due on Receipt",
};

const CHARGE_TYPE_LABELS = {
  LATE_PAYMENT_FEE: "Late Fee", INTEREST: "Interest", PENALTY: "Penalty",
  ADMINISTRATIVE_FEE: "Admin Fee", CAM_RECONCILIATION: "CAM Recon", OTHER: "Other",
};

const CALC_METHOD_LABELS = {
  FLAT: "Flat", PERCENTAGE_OF_OUTSTANDING: "% of Outstanding",
  PERCENTAGE_OF_RENT: "% of Rent", PER_DAY: "Per Day",
};

const TRIGGER_TYPE_LABELS = {
  PAYMENT_VARIANCE: "Payment Variance", DISCOUNT_REQUEST: "Discount",
  RETURN_REQUEST: "Return", BILLING_ERROR: "Billing Error",
  SERVICE_CREDIT: "Service Credit", GOODWILL: "Goodwill",
};

// ─── small reusable pieces ───────────────────────────────────────────────────

function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer select-none">
      <div className="relative mt-0.5 shrink-0">
        <input type="checkbox" className="sr-only peer" checked={!!checked} onChange={onChange} />
        <div className="w-10 h-5 bg-gray-200 rounded-full peer peer-checked:bg-emerald-500 transition-colors" />
        <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform peer-checked:translate-x-5" />
      </div>
      <div>
        <span className="text-sm font-medium text-gray-700">{label}</span>
        {hint && <p className="text-xs text-gray-400 mt-0.5">{hint}</p>}
      </div>
    </label>
  );
}

function SectionHeader({ icon: Icon, title, color = "gray" }) {
  const palettes = {
    red:     { wrap: "border-red-100",     icon: "bg-red-100 text-red-600" },
    blue:    { wrap: "border-blue-100",    icon: "bg-blue-100 text-blue-600" },
    amber:   { wrap: "border-amber-100",   icon: "bg-amber-100 text-amber-600" },
    emerald: { wrap: "border-emerald-100", icon: "bg-emerald-100 text-emerald-600" },
    gray:    { wrap: "border-gray-100",    icon: "bg-gray-100 text-gray-600" },
  };
  const p = palettes[color] ?? palettes.gray;
  return (
    <div className={`flex items-center gap-2.5 pb-3 mb-4 border-b ${p.wrap}`}>
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${p.icon}`}>
        <Icon className="w-4 h-4" />
      </div>
      <span className="text-sm font-semibold text-gray-700">{title}</span>
    </div>
  );
}

function SiteConfigBar({ siteConfig }) {
  if (!siteConfig) return null;
  const term = PAYMENT_TERM_LABELS[siteConfig.default_payment_term] ?? siteConfig.default_payment_term;
  const grace = siteConfig.grace_period_days;
  return (
    <div className="flex flex-wrap gap-4 p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600">
      <div className="flex items-center gap-1.5">
        <Info className="w-3.5 h-3.5 text-gray-400 shrink-0" />
        <span className="font-medium text-gray-500">Site defaults:</span>
      </div>
      <span>Payment term: <strong className="text-gray-700">{term}</strong></span>
      <span>Grace period: <strong className="text-gray-700">{grace} day{grace !== 1 ? "s" : ""} after due</strong></span>
    </div>
  );
}

// ─── right panel: scope rules reference ─────────────────────────────────────

function RuleSection({ color, title, count, children }) {
  const [open, setOpen] = useState(true);
  const palettes = {
    orange: { dot: "bg-orange-400", badge: "bg-orange-50 text-orange-700 border-orange-200" },
    purple: { dot: "bg-purple-400", badge: "bg-purple-50 text-purple-700 border-purple-200" },
    teal:   { dot: "bg-teal-400",   badge: "bg-teal-50 text-teal-700 border-teal-200" },
  };
  const p = palettes[color] ?? palettes.orange;

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between py-2 text-left"
      >
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${p.dot}`} />
          <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">{title}</span>
          <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${p.badge}`}>{count}</span>
        </div>
        {open
          ? <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
          : <ChevronDown className="w-3.5 h-3.5 text-gray-400" />}
      </button>
      {open && <div className="space-y-2 mt-1">{children}</div>}
    </div>
  );
}

function BillingRuleCard({ rule }) {
  const chargeLabel = CHARGE_TYPE_LABELS[rule.charge_type] ?? rule.charge_type;
  const calcLabel = CALC_METHOD_LABELS[rule.calculation_method] ?? rule.calculation_method;
  const value = rule.calculation_method?.startsWith("PERCENTAGE")
    ? `${rule.rate}%`
    : rule.amount != null ? `₹${rule.amount}` : "—";

  return (
    <div className="p-2.5 rounded-lg bg-white border border-gray-200 text-xs space-y-1">
      <div className="flex items-center justify-between gap-1">
        <span className="font-medium text-gray-700 truncate">{rule.name}</span>
        <span className="text-gray-400 shrink-0">{rule.rule_id}</span>
      </div>
      <div className="flex items-center gap-2 text-gray-500">
        <span className="bg-orange-50 text-orange-700 border border-orange-200 px-1.5 py-0.5 rounded text-[10px] font-medium">{chargeLabel}</span>
        <span>{calcLabel} · {value}</span>
      </div>
      {rule.grace_period_days > 0 && (
        <p className="text-gray-400">After {rule.grace_period_days}d grace</p>
      )}
    </div>
  );
}

function DisputeRuleCard({ rule }) {
  return (
    <div className="p-2.5 rounded-lg bg-white border border-gray-200 text-xs space-y-1">
      <div className="flex items-center justify-between gap-1">
        <span className="font-medium text-gray-700 truncate">{rule.name}</span>
        <span className="text-gray-400 shrink-0">P{rule.priority}</span>
      </div>
      <p className="text-gray-500 truncate">{rule.action_description}</p>
      {rule.route_to_role && (
        <p className="text-gray-400">→ {rule.route_to_role}</p>
      )}
    </div>
  );
}

function CreditRuleCard({ rule }) {
  const triggerLabel = TRIGGER_TYPE_LABELS[rule.trigger_type] ?? rule.trigger_type;
  return (
    <div className="p-2.5 rounded-lg bg-white border border-gray-200 text-xs space-y-1">
      <div className="flex items-center justify-between gap-1">
        <span className="font-medium text-gray-700 truncate">{rule.name}</span>
        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${rule.auto_approve ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-gray-50 text-gray-500 border-gray-200"}`}>
          {rule.auto_approve ? "Auto" : "Manual"}
        </span>
      </div>
      <p className="text-gray-500">{triggerLabel}</p>
    </div>
  );
}

// ─── add-rule inline forms ───────────────────────────────────────────────────

const CHARGE_TYPES = [
  { value: "LATE_PAYMENT_FEE", label: "Late Payment Fee" },
  { value: "INTEREST", label: "Interest" },
  { value: "PENALTY", label: "Penalty" },
  { value: "ADMINISTRATIVE_FEE", label: "Admin Fee" },
  { value: "OTHER", label: "Other" },
];

const CALC_METHODS = [
  { value: "FLAT", label: "Flat Amount" },
  { value: "PERCENTAGE_OF_OUTSTANDING", label: "% of Outstanding" },
  { value: "PERCENTAGE_OF_RENT", label: "% of Rent" },
  { value: "PER_DAY", label: "Per Day" },
];

const CONDITION_TYPES = [
  { value: "INVOICE_AMOUNT", label: "Invoice Amount" },
  { value: "INVOICE_AGE", label: "Invoice Age (Days)" },
  { value: "DISPUTE_COUNT", label: "Dispute Count" },
  { value: "DISPUTE_AMOUNT", label: "Dispute Amount" },
];

const OPERATORS = [
  { value: "GT", label: "> Greater than" },
  { value: "GTE", label: ">= At least" },
  { value: "LT", label: "< Less than" },
  { value: "LTE", label: "<= At most" },
  { value: "EQ", label: "= Equals" },
];

const TRIGGER_TYPES = [
  { value: "PAYMENT_VARIANCE", label: "Payment Variance" },
  { value: "BILLING_ERROR", label: "Billing Error" },
  { value: "GOODWILL", label: "Goodwill Adjustment" },
  { value: "SERVICE_CREDIT", label: "Service Credit" },
  { value: "DISCOUNT_REQUEST", label: "Discount Request" },
];

function InlineSelect({ label, value, onChange, options, placeholder }) {
  return (
    <div>
      <label className="block text-[10px] font-medium text-gray-500 mb-0.5">{label}</label>
      <select
        value={value}
        onChange={onChange}
        className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

function InlineInput({ label, ...props }) {
  return (
    <div>
      <label className="block text-[10px] font-medium text-gray-500 mb-0.5">{label}</label>
      <input
        {...props}
        className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
      />
    </div>
  );
}

function AddBillingRuleForm({ agreementId, onSaved, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "", charge_type: "LATE_PAYMENT_FEE",
    calculation_method: "PERCENTAGE_OF_OUTSTANDING",
    rate: "", amount: "", grace_period_days: "0",
  });

  const isPercent = form.calculation_method.startsWith("PERCENTAGE");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await billingRulesAPI.create({
        name: form.name,
        charge_type: form.charge_type,
        calculation_method: form.calculation_method,
        rate: isPercent ? parseFloat(form.rate) || null : null,
        amount: !isPercent ? parseFloat(form.amount) || null : null,
        grace_period_days: parseInt(form.grace_period_days, 10) || 0,
        trigger_event: "OVERDUE",
        status: "ACTIVE",
        trigger_mode: "MANUAL",
        agreement: parseInt(agreementId, 10),
      });
      onSaved();
    } catch (err) {
      alert(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-2 p-2.5 rounded-lg border border-emerald-200 bg-emerald-50 space-y-2">
      <InlineInput label="Rule name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Late Fee 2%" />
      <InlineSelect label="Charge type" value={form.charge_type} onChange={(e) => setForm((p) => ({ ...p, charge_type: e.target.value }))} options={CHARGE_TYPES} />
      <InlineSelect label="Calculation" value={form.calculation_method} onChange={(e) => setForm((p) => ({ ...p, calculation_method: e.target.value }))} options={CALC_METHODS} />
      {isPercent
        ? <InlineInput label="Rate (%)" type="number" step="0.01" min="0" value={form.rate} onChange={(e) => setForm((p) => ({ ...p, rate: e.target.value }))} placeholder="e.g. 2.00" />
        : <InlineInput label="Amount (₹)" type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} placeholder="e.g. 500" />}
      <InlineInput label="Grace period (days)" type="number" min="0" value={form.grace_period_days} onChange={(e) => setForm((p) => ({ ...p, grace_period_days: e.target.value }))} />
      <div className="flex gap-1.5 pt-1">
        <button type="submit" disabled={saving} className="flex-1 text-xs bg-emerald-600 text-white rounded py-1 hover:bg-emerald-700 disabled:opacity-50">
          {saving ? "Saving…" : "Add Rule"}
        </button>
        <button type="button" onClick={onCancel} className="flex-1 text-xs bg-white border border-gray-300 text-gray-600 rounded py-1 hover:bg-gray-50">
          Cancel
        </button>
      </div>
    </form>
  );
}

function AddDisputeRuleForm({ agreementId, onSaved, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "", condition_type: "INVOICE_AMOUNT", operator: "GT",
    threshold_value: "", action_description: "", route_to_role: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await disputeRulesAPI.create({
        name: form.name,
        condition_type: form.condition_type,
        operator: form.operator,
        threshold_value: parseFloat(form.threshold_value),
        action_description: form.action_description,
        route_to_role: form.route_to_role,
        status: "ACTIVE",
        trigger_mode: "MANUAL",
        agreement: parseInt(agreementId, 10),
      });
      onSaved();
    } catch (err) {
      alert(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-2 p-2.5 rounded-lg border border-purple-200 bg-purple-50 space-y-2">
      <InlineInput label="Rule name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. High Value Dispute" />
      <InlineSelect label="Condition" value={form.condition_type} onChange={(e) => setForm((p) => ({ ...p, condition_type: e.target.value }))} options={CONDITION_TYPES} />
      <div className="grid grid-cols-2 gap-1.5">
        <InlineSelect label="Operator" value={form.operator} onChange={(e) => setForm((p) => ({ ...p, operator: e.target.value }))} options={OPERATORS} />
        <InlineInput label="Threshold" type="number" step="0.01" required value={form.threshold_value} onChange={(e) => setForm((p) => ({ ...p, threshold_value: e.target.value }))} placeholder="e.g. 50000" />
      </div>
      <InlineInput label="Action description" required value={form.action_description} onChange={(e) => setForm((p) => ({ ...p, action_description: e.target.value }))} placeholder="Route to Finance Manager" />
      <InlineInput label="Route to role (optional)" value={form.route_to_role} onChange={(e) => setForm((p) => ({ ...p, route_to_role: e.target.value }))} placeholder="AR Manager" />
      <div className="flex gap-1.5 pt-1">
        <button type="submit" disabled={saving} className="flex-1 text-xs bg-purple-600 text-white rounded py-1 hover:bg-purple-700 disabled:opacity-50">
          {saving ? "Saving…" : "Add Rule"}
        </button>
        <button type="button" onClick={onCancel} className="flex-1 text-xs bg-white border border-gray-300 text-gray-600 rounded py-1 hover:bg-gray-50">
          Cancel
        </button>
      </div>
    </form>
  );
}

function AddCreditRuleForm({ agreementId, onSaved, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "", trigger_type: "PAYMENT_VARIANCE",
    variance_threshold: "", auto_approve: false,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await creditRulesAPI.create({
        name: form.name,
        trigger_type: form.trigger_type,
        variance_threshold: parseFloat(form.variance_threshold) || null,
        variance_basis: "PERCENTAGE",
        auto_approve: form.auto_approve,
        status: "ACTIVE",
        trigger_mode: "MANUAL",
        agreement: parseInt(agreementId, 10),
      });
      onSaved();
    } catch (err) {
      alert(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-2 p-2.5 rounded-lg border border-teal-200 bg-teal-50 space-y-2">
      <InlineInput label="Rule name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Short Payment CN" />
      <InlineSelect label="Trigger type" value={form.trigger_type} onChange={(e) => setForm((p) => ({ ...p, trigger_type: e.target.value }))} options={TRIGGER_TYPES} />
      <InlineInput label="Variance threshold (%)" type="number" step="0.01" min="0" value={form.variance_threshold} onChange={(e) => setForm((p) => ({ ...p, variance_threshold: e.target.value }))} placeholder="e.g. 5.00" />
      <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
        <input type="checkbox" checked={form.auto_approve} onChange={(e) => setForm((p) => ({ ...p, auto_approve: e.target.checked }))} className="rounded" />
        Auto-approve matching credit notes
      </label>
      <div className="flex gap-1.5 pt-1">
        <button type="submit" disabled={saving} className="flex-1 text-xs bg-teal-600 text-white rounded py-1 hover:bg-teal-700 disabled:opacity-50">
          {saving ? "Saving…" : "Add Rule"}
        </button>
        <button type="button" onClick={onCancel} className="flex-1 text-xs bg-white border border-gray-300 text-gray-600 rounded py-1 hover:bg-gray-50">
          Cancel
        </button>
      </div>
    </form>
  );
}

// ─── right panel ─────────────────────────────────────────────────────────────

function ScopeRulesPanel({ agreementId }) {
  const [scopeBilling, setScopeBilling] = useState([]);
  const [scopeDispute, setScopeDispute] = useState([]);
  const [scopeCredit, setScopeCredit] = useState([]);
  const [agBilling, setAgBilling] = useState([]);
  const [agDispute, setAgDispute] = useState([]);
  const [agCredit, setAgCredit] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingBilling, setAddingBilling] = useState(false);
  const [addingDispute, setAddingDispute] = useState(false);
  const [addingCredit, setAddingCredit] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [sb, sd, sc, ab, ad, ac] = await Promise.all([
        billingRulesAPI.list({ status: "ACTIVE", scope_only: "true" }),
        disputeRulesAPI.list({ status: "ACTIVE", scope_only: "true" }),
        creditRulesAPI.list({ status: "ACTIVE", scope_only: "true" }),
        billingRulesAPI.list({ agreement: agreementId }),
        disputeRulesAPI.list({ agreement: agreementId }),
        creditRulesAPI.list({ agreement: agreementId }),
      ]);
      setScopeBilling(sb?.results ?? sb ?? []);
      setScopeDispute(sd?.results ?? sd ?? []);
      setScopeCredit(sc?.results ?? sc ?? []);
      setAgBilling(ab?.results ?? ab ?? []);
      setAgDispute(ad?.results ?? ad ?? []);
      setAgCredit(ac?.results ?? ac ?? []);
    } catch { /* silent */ } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [agreementId]);

  const deleteRule = async (api, id, reload) => {
    if (!confirm("Delete this agreement rule?")) return;
    try { await api.delete(id); reload(); } catch { /* silent */ }
  };

  const AgRuleRow = ({ rule, onDelete }) => (
    <div className="flex items-start justify-between gap-1 p-2 rounded-lg bg-white border border-gray-200 text-xs">
      <div className="min-w-0">
        <p className="font-medium text-gray-700 truncate">{rule.name}</p>
        {rule.charge_type && (
          <p className="text-gray-400">{CHARGE_TYPE_LABELS[rule.charge_type] ?? rule.charge_type} · {CALC_METHOD_LABELS[rule.calculation_method] ?? ""}</p>
        )}
        {rule.condition_display && <p className="text-gray-400">{rule.condition_display}</p>}
        {rule.trigger_type && <p className="text-gray-400">{TRIGGER_TYPE_LABELS[rule.trigger_type] ?? rule.trigger_type}</p>}
      </div>
      <button type="button" onClick={onDelete} className="shrink-0 text-red-400 hover:text-red-600 p-0.5">✕</button>
    </div>
  );

  return (
    <aside className="w-72 shrink-0">
      <div className="sticky top-4 space-y-4">

        {/* ── Agreement-specific overrides ── */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Agreement Overrides</span>
            <div className="flex-1 h-px bg-emerald-200" />
          </div>
          <p className="text-xs text-gray-400 px-1">
            These rules apply only to this agreement and take priority over scope rules.
          </p>

          {loading ? (
            <div className="flex justify-center py-4">
              <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="space-y-3">
              {/* Agreement billing rules */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold text-orange-600 uppercase tracking-wide">Billing Rules</span>
                  {!addingBilling && (
                    <button type="button" onClick={() => setAddingBilling(true)} className="text-[10px] text-emerald-600 hover:underline">+ Add</button>
                  )}
                </div>
                {agBilling.length === 0 && !addingBilling && (
                  <p className="text-xs text-gray-400 italic">None — using scope rules</p>
                )}
                {agBilling.map((r) => (
                  <AgRuleRow key={r.id} rule={r} onDelete={() => deleteRule(billingRulesAPI, r.id, load)} />
                ))}
                {addingBilling && (
                  <AddBillingRuleForm agreementId={agreementId} onSaved={() => { setAddingBilling(false); load(); }} onCancel={() => setAddingBilling(false)} />
                )}
              </div>

              <div className="h-px bg-gray-100" />

              {/* Agreement dispute rules */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold text-purple-600 uppercase tracking-wide">Dispute Rules</span>
                  {!addingDispute && (
                    <button type="button" onClick={() => setAddingDispute(true)} className="text-[10px] text-emerald-600 hover:underline">+ Add</button>
                  )}
                </div>
                {agDispute.length === 0 && !addingDispute && (
                  <p className="text-xs text-gray-400 italic">None — using scope rules</p>
                )}
                {agDispute.map((r) => (
                  <AgRuleRow key={r.id} rule={r} onDelete={() => deleteRule(disputeRulesAPI, r.id, load)} />
                ))}
                {addingDispute && (
                  <AddDisputeRuleForm agreementId={agreementId} onSaved={() => { setAddingDispute(false); load(); }} onCancel={() => setAddingDispute(false)} />
                )}
              </div>

              <div className="h-px bg-gray-100" />

              {/* Agreement credit rules */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-semibold text-teal-600 uppercase tracking-wide">Credit Rules</span>
                  {!addingCredit && (
                    <button type="button" onClick={() => setAddingCredit(true)} className="text-[10px] text-emerald-600 hover:underline">+ Add</button>
                  )}
                </div>
                {agCredit.length === 0 && !addingCredit && (
                  <p className="text-xs text-gray-400 italic">None — using scope rules</p>
                )}
                {agCredit.map((r) => (
                  <AgRuleRow key={r.id} rule={r} onDelete={() => deleteRule(creditRulesAPI, r.id, load)} />
                ))}
                {addingCredit && (
                  <AddCreditRuleForm agreementId={agreementId} onSaved={() => { setAddingCredit(false); load(); }} onCancel={() => setAddingCredit(false)} />
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Scope rules reference (read-only) ── */}
        {!loading && (
          <div className="space-y-3 pt-2 border-t border-gray-100">
            <div className="flex items-center gap-2 px-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Scope Rules</span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>
            <p className="text-xs text-gray-400 px-1">Fallback — apply when no agreement overrides exist.</p>

            <RuleSection color="orange" title="Billing" count={scopeBilling.length}>
              {scopeBilling.length === 0
                ? <p className="text-xs text-gray-400 italic px-1">None</p>
                : scopeBilling.map((r) => <BillingRuleCard key={r.id} rule={r} />)}
            </RuleSection>
            <div className="h-px bg-gray-100" />
            <RuleSection color="purple" title="Dispute" count={scopeDispute.length}>
              {scopeDispute.length === 0
                ? <p className="text-xs text-gray-400 italic px-1">None</p>
                : scopeDispute.map((r) => <DisputeRuleCard key={r.id} rule={r} />)}
            </RuleSection>
            <div className="h-px bg-gray-100" />
            <RuleSection color="teal" title="Credit" count={scopeCredit.length}>
              {scopeCredit.length === 0
                ? <p className="text-xs text-gray-400 italic px-1">None</p>
                : scopeCredit.map((r) => <CreditRuleCard key={r.id} rule={r} />)}
            </RuleSection>
          </div>
        )}
      </div>
    </aside>
  );
}

// ─── main component ──────────────────────────────────────────────────────────

export default function ARRulesTab({ form, setForm, onSubmit, saving, arRuleId, siteConfig, agreementId }) {
  const set = (field) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: val }));
  };

  const graceDays = siteConfig?.grace_period_days;

  return (
    <div className="flex gap-6 items-start">

      {/* ── left: AR overrides form ── */}
      <form onSubmit={onSubmit} className="flex-1 space-y-4 min-w-0">

        <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm">
          <AlertTriangle className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
          <div>
            <p className="font-medium text-blue-800">Agreement-level AR overrides</p>
            <p className="text-blue-700 text-xs mt-0.5">
              Configure dispute handling, credit notes, and collection behaviour for this specific agreement.
              {!arRuleId && " No overrides are saved yet — form shows system defaults."}
            </p>
          </div>
        </div>

        <SiteConfigBar siteConfig={siteConfig} />

        {/* Dispute Handling */}
        <Card className="p-5">
          <SectionHeader icon={FileX} title="Dispute Handling" color="red" />
          <div className="space-y-4">
            <Toggle
              label="Hold collection when invoice is disputed"
              hint="Pause all collection activity (reminders, late fees) while dispute is open"
              checked={form.dispute_hold}
              onChange={set("dispute_hold")}
            />
            <Toggle
              label="Stop interest accrual during dispute"
              hint="Freeze interest charges while the dispute is being resolved"
              checked={form.stop_interest_on_dispute}
              onChange={set("stop_interest_on_dispute")}
            />
            <Toggle
              label="Stop payment reminders during dispute"
              hint="Suppress automated reminder emails while dispute is open"
              checked={form.stop_reminders_on_dispute}
              onChange={set("stop_reminders_on_dispute")}
            />
          </div>
        </Card>

        {/* Credit Notes */}
        <Card className="p-5">
          <SectionHeader icon={Receipt} title="Credit Notes" color="blue" />
          <div className="space-y-4">
            <Toggle
              label="Allow credit notes for this agreement"
              hint="If disabled, no credit notes can be raised against invoices on this lease"
              checked={form.credit_note_allowed}
              onChange={set("credit_note_allowed")}
            />
            {form.credit_note_allowed && (
              <div className="ml-[52px] space-y-4">
                <Toggle
                  label="Require approval for credit notes"
                  hint="Credit notes must go through the approval workflow before posting"
                  checked={form.credit_note_requires_approval}
                  onChange={set("credit_note_requires_approval")}
                />
                <Input
                  label="Max credit note (% of invoice)"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={form.max_credit_note_percent}
                  onChange={set("max_credit_note_percent")}
                  placeholder="e.g. 100 — leave blank for no limit"
                />
              </div>
            )}
          </div>
        </Card>

        {/* Collection & Reminders */}
        <Card className="p-5">
          <SectionHeader icon={Bell} title="Collection & Reminders" color="amber" />
          <div className="space-y-4">
            <Toggle
              label="Enable automated payment reminders"
              hint="Send automated emails before and after invoice due dates"
              checked={form.auto_reminder_enabled}
              onChange={set("auto_reminder_enabled")}
            />
            {form.auto_reminder_enabled && (
              <div className="ml-[52px] grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Reminder days before due date"
                  type="number"
                  min="0"
                  value={form.reminder_days_before_due}
                  onChange={set("reminder_days_before_due")}
                  placeholder="e.g. 7"
                />
                <div>
                  <Input
                    label="Reminder days after due date"
                    type="number"
                    min="0"
                    value={form.reminder_days_after_due}
                    onChange={set("reminder_days_after_due")}
                    placeholder="e.g. 7"
                  />
                  {graceDays != null && (
                    <p className="text-xs text-gray-400 mt-1">
                      Site grace period: {graceDays} day{graceDays !== 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              </div>
            )}
            <Input
              label="Escalation trigger (days overdue)"
              type="number"
              min="1"
              value={form.escalation_days}
              onChange={set("escalation_days")}
              placeholder="e.g. 30 — escalate to manager after 30 days overdue"
            />
          </div>
        </Card>

        <div className="flex justify-end pt-2">
          <Button type="submit" loading={saving}>
            {arRuleId ? "Update AR Rules" : "Save AR Rules"}
          </Button>
        </div>
      </form>

      {/* ── right: scope rules reference panel ── */}
      <ScopeRulesPanel agreementId={agreementId} />
    </div>
  );
}
