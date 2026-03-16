import { useEffect, useState } from "react";
import {
  AlertTriangle, Bell, FileX, Info, Receipt,
  GitMerge, Pencil, Unlink, ChevronDown, ChevronUp,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  agreementsAPI,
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
        <span className="font-medium text-gray-500">Site billing defaults:</span>
      </div>
      <span>Payment term: <strong className="text-gray-700">{term}</strong></span>
      <span>Grace period: <strong className="text-gray-700">{grace} day{grace !== 1 ? "s" : ""} after due</strong></span>
    </div>
  );
}

// ─── inline edit forms ───────────────────────────────────────────────────────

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

// ─── inline edit forms ───────────────────────────────────────────────────────

function AttachedBadge() {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
      Attached
    </span>
  );
}

// ─── per-type rule panels ─────────────────────────────────────────────────────

// ─── single rule type attachment panel ───────────────────────────────────────

function RuleTypePanel({ title, accentClass, attached, templates, onAttach, onDetach, onEdit, attaching, detaching, editingId, renderRuleDetail, renderEditForm }) {
  const [showTemplates, setShowTemplates] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 mb-2">
        <span className={`w-2 h-2 rounded-full ${accentClass}`} />
        <span className={`text-[10px] font-semibold uppercase tracking-wide ${accentClass.replace("bg-", "text-").replace("-400", "-700")}`}>{title}</span>
      </div>

      {/* Attached rule */}
      {attached ? (
        editingId === attached.id ? (
          renderEditForm()
        ) : (
          <div className={`p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs space-y-1`}>
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <AttachedBadge />
                <span className="font-medium text-gray-700 truncate">{attached.name}</span>
              </div>
              <div className="flex gap-1 shrink-0">
                <button type="button" onClick={() => onEdit(attached)} className="p-0.5 text-gray-400 hover:text-blue-600" title="Edit attached rule">
                  <Pencil className="w-3 h-3" />
                </button>
                <button type="button" onClick={() => onDetach(attached)} disabled={detaching === attached.id} className="p-0.5 text-gray-400 hover:text-red-600" title="Detach rule">
                  <Unlink className="w-3 h-3" />
                </button>
              </div>
            </div>
            {renderRuleDetail(attached)}
          </div>
        )
      ) : (
        <p className="text-xs text-gray-400 italic">No {title.toLowerCase()} attached to this agreement.</p>
      )}

      {/* Available templates accordion */}
      {!attached && (
        <div>
          <button
            type="button"
            onClick={() => setShowTemplates((v) => !v)}
            className="flex items-center gap-1 text-[10px] text-gray-500 hover:text-gray-700 mt-1"
          >
            {showTemplates ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            Available {title} Templates ({templates.length})
          </button>

          {showTemplates && (
            <div className="mt-1.5 space-y-1.5">
              {templates.length === 0 ? (
                <p className="text-xs text-gray-400 italic pl-1">No active templates available in this scope.</p>
              ) : (
                templates.map((tmpl) => (
                  <div key={tmpl.id} className="p-2 rounded-lg bg-gray-50 border border-gray-200 text-xs">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-medium text-gray-700 truncate">{tmpl.name}</span>
                      <button
                        type="button"
                        onClick={() => onAttach(tmpl)}
                        disabled={attaching === tmpl.id}
                        className="shrink-0 text-[10px] text-emerald-600 hover:text-emerald-700 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded transition-colors disabled:opacity-50"
                      >
                        {attaching === tmpl.id ? "Attaching…" : "Attach"}
                      </button>
                    </div>
                    {renderRuleDetail(tmpl)}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Replace option when already attached */}
      {attached && (
        <div>
          <button
            type="button"
            onClick={() => setShowTemplates((v) => !v)}
            className="flex items-center gap-1 text-[10px] text-gray-500 hover:text-gray-700"
          >
            {showTemplates ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            Replace with another template ({templates.length} available)
          </button>
          {showTemplates && (
            <div className="mt-1.5 space-y-1.5">
              {templates.map((tmpl) => (
                <div key={tmpl.id} className="p-2 rounded-lg bg-gray-50 border border-gray-200 text-xs">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-medium text-gray-700 truncate">{tmpl.name}</span>
                    <button
                      type="button"
                      onClick={async () => { await onDetach(attached, true); onAttach(tmpl); }}
                      disabled={attaching === tmpl.id}
                      className="shrink-0 text-[10px] text-blue-600 hover:text-blue-700 border border-blue-200 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded disabled:opacity-50"
                    >
                      {attaching === tmpl.id ? "Replacing…" : "Use This"}
                    </button>
                  </div>
                  {renderRuleDetail(tmpl)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── rule attachment panel ────────────────────────────────────────────────────

function RuleAttachmentPanel({ agreementId }) {
  const [attaching, setAttaching] = useState(null);
  const [detaching, setDetaching] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [billingTemplates, setBillingTemplates] = useState([]);
  const [disputeTemplates, setDisputeTemplates] = useState([]);
  const [creditTemplates, setCreditTemplates] = useState([]);
  const [attachedBilling, setAttachedBilling] = useState(null);
  const [attachedDispute, setAttachedDispute] = useState(null);
  const [attachedCredit, setAttachedCredit] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await agreementsAPI.availableArRuleTemplates(agreementId);
      setBillingTemplates(res.billing_templates || []);
      setDisputeTemplates(res.dispute_templates || []);
      setCreditTemplates(res.credit_templates || []);
      setAttachedBilling(res.attached?.billing || null);
      setAttachedDispute(res.attached?.dispute || null);
      setAttachedCredit(res.attached?.credit || null);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [agreementId]);

  const handleAttach = async (api, tmpl) => {
    setAttaching(tmpl.id);
    try {
      await api.attachToAgreement(tmpl.id, agreementId);
      toast.success(`${tmpl.name} attached`);
      load();
    } catch (err) {
      toast.error(err.message || "Failed to attach");
    } finally {
      setAttaching(null);
    }
  };

  const handleDetach = async (api, rule, silent = false) => {
    if (!silent && !window.confirm("Detach this rule? The agreement will have no rule of this type until you attach another.")) return;
    setDetaching(rule.id);
    try {
      await api.delete(rule.id);
      if (!silent) toast.success("Rule detached");
      load();
    } catch (err) {
      if (!silent) toast.error(err.message || "Failed to detach");
    } finally {
      setDetaching(null);
    }
  };

  const handleEditSave = async (api, payload) => {
    try {
      await api.update(editingId, payload);
      toast.success("Rule updated");
      setEditingId(null);
      setEditForm({});
      load();
    } catch (err) {
      toast.error(err.message || "Failed to save");
    }
  };

  const startEdit = (rule, formFields) => {
    setEditingId(rule.id);
    setEditForm(formFields);
  };

  const cancelEdit = () => { setEditingId(null); setEditForm({}); };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

      {/* Billing Rule */}
      <div className="p-4 border border-gray-200 rounded-xl bg-white">
        <RuleTypePanel
          title="Billing Rule"
          accentClass="bg-orange-400"
          attached={attachedBilling}
          templates={billingTemplates}
          attaching={attaching}
          detaching={detaching}
          editingId={editingId}
          onAttach={(tmpl) => handleAttach(billingRulesAPI, tmpl)}
          onDetach={(rule, silent) => handleDetach(billingRulesAPI, rule, silent)}
          onEdit={(rule) => startEdit(rule, {
            name: rule.name,
            charge_type: rule.charge_type || "LATE_PAYMENT_FEE",
            calculation_method: rule.calculation_method || "PERCENTAGE_OF_OUTSTANDING",
            rate: rule.rate != null ? String(rule.rate) : "",
            amount: rule.amount != null ? String(rule.amount) : "",
            grace_period_days: String(rule.grace_period_days ?? 0),
            trigger_mode: rule.trigger_mode || "MANUAL",
          })}
          renderRuleDetail={(rule) => (
            <div className="flex items-center gap-2 text-gray-500 mt-1">
              <span className="bg-orange-50 text-orange-700 border border-orange-200 px-1.5 py-0.5 rounded text-[10px]">{CHARGE_TYPE_LABELS[rule.charge_type] ?? rule.charge_type}</span>
              <span className="text-[10px]">{CALC_METHOD_LABELS[rule.calculation_method] ?? ""} · {rule.calculation_method?.startsWith("PERCENTAGE") ? `${rule.rate}%` : rule.amount != null ? `₹${rule.amount}` : "—"}</span>
              {rule.grace_period_days > 0 && <span className="text-[10px] text-gray-400">after {rule.grace_period_days}d</span>}
            </div>
          )}
          renderEditForm={() => (
            <BillingEditForm
              form={editForm}
              setForm={setEditForm}
              onSave={() => {
                const isP = (editForm.calculation_method || "").startsWith("PERCENTAGE");
                handleEditSave(billingRulesAPI, {
                  name: editForm.name,
                  charge_type: editForm.charge_type,
                  calculation_method: editForm.calculation_method,
                  rate: isP ? parseFloat(editForm.rate) || null : null,
                  amount: !isP ? parseFloat(editForm.amount) || null : null,
                  grace_period_days: parseInt(editForm.grace_period_days, 10) || 0,
                  trigger_event: "OVERDUE", status: "ACTIVE",
                  trigger_mode: editForm.trigger_mode,
                  agreement: parseInt(agreementId, 10),
                });
              }}
              onCancel={cancelEdit}
            />
          )}
        />
      </div>

      {/* Dispute Rule */}
      <div className="p-4 border border-gray-200 rounded-xl bg-white">
        <RuleTypePanel
          title="Dispute Rule"
          accentClass="bg-purple-400"
          attached={attachedDispute}
          templates={disputeTemplates}
          attaching={attaching}
          detaching={detaching}
          editingId={editingId}
          onAttach={(tmpl) => handleAttach(disputeRulesAPI, tmpl)}
          onDetach={(rule, silent) => handleDetach(disputeRulesAPI, rule, silent)}
          onEdit={(rule) => startEdit(rule, {
            name: rule.name,
            condition_type: rule.condition_type || "INVOICE_AMOUNT",
            operator: rule.operator || "GT",
            threshold_value: rule.threshold_value != null ? String(rule.threshold_value) : "",
            action_description: rule.action_description || "",
            route_to_role: rule.route_to_role || "",
            trigger_mode: rule.trigger_mode || "MANUAL",
          })}
          renderRuleDetail={(rule) => (
            <div className="text-[10px] text-gray-500 mt-1 space-y-0.5">
              <p className="truncate">{rule.action_description}</p>
              {rule.route_to_role && <p className="text-gray-400">→ {rule.route_to_role}</p>}
            </div>
          )}
          renderEditForm={() => (
            <DisputeEditForm
              form={editForm}
              setForm={setEditForm}
              onSave={() => handleEditSave(disputeRulesAPI, {
                name: editForm.name,
                condition_type: editForm.condition_type,
                operator: editForm.operator,
                threshold_value: parseFloat(editForm.threshold_value),
                action_description: editForm.action_description,
                route_to_role: editForm.route_to_role,
                status: "ACTIVE", trigger_mode: editForm.trigger_mode,
                agreement: parseInt(agreementId, 10),
              })}
              onCancel={cancelEdit}
            />
          )}
        />
      </div>

      {/* Credit Rule */}
      <div className="p-4 border border-gray-200 rounded-xl bg-white">
        <RuleTypePanel
          title="Credit Rule"
          accentClass="bg-teal-400"
          attached={attachedCredit}
          templates={creditTemplates}
          attaching={attaching}
          detaching={detaching}
          editingId={editingId}
          onAttach={(tmpl) => handleAttach(creditRulesAPI, tmpl)}
          onDetach={(rule, silent) => handleDetach(creditRulesAPI, rule, silent)}
          onEdit={(rule) => startEdit(rule, {
            name: rule.name,
            trigger_type: rule.trigger_type || "PAYMENT_VARIANCE",
            variance_threshold: rule.variance_threshold != null ? String(rule.variance_threshold) : "",
            auto_approve: !!rule.auto_approve,
            trigger_mode: rule.trigger_mode || "MANUAL",
            variance_basis: rule.variance_basis || "PERCENTAGE",
          })}
          renderRuleDetail={(rule) => (
            <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-1">
              <span>{TRIGGER_TYPE_LABELS[rule.trigger_type] ?? rule.trigger_type}</span>
              <span className={`px-1.5 py-0.5 rounded border font-medium ${rule.auto_approve ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-gray-50 text-gray-500 border-gray-200"}`}>
                {rule.auto_approve ? "Auto" : "Manual"}
              </span>
            </div>
          )}
          renderEditForm={() => (
            <CreditEditForm
              form={editForm}
              setForm={setEditForm}
              onSave={() => handleEditSave(creditRulesAPI, {
                name: editForm.name,
                trigger_type: editForm.trigger_type,
                variance_threshold: parseFloat(editForm.variance_threshold) || null,
                variance_basis: editForm.variance_basis,
                auto_approve: editForm.auto_approve,
                status: "ACTIVE", trigger_mode: editForm.trigger_mode,
                agreement: parseInt(agreementId, 10),
              })}
              onCancel={cancelEdit}
            />
          )}
        />
      </div>

    </div>
  );
}

function BillingEditForm({ form, setForm, onSave, onCancel }) {
  const isPercent = (form.calculation_method || "").startsWith("PERCENTAGE");
  return (
    <div className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50 space-y-2">
      <InlineInput label="Rule name" required value={form.name || ""} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Late Fee 2%" />
      <InlineSelect label="Charge type" value={form.charge_type || "LATE_PAYMENT_FEE"} onChange={(e) => setForm((p) => ({ ...p, charge_type: e.target.value }))} options={CHARGE_TYPES} />
      <InlineSelect label="Calculation" value={form.calculation_method || "PERCENTAGE_OF_OUTSTANDING"} onChange={(e) => setForm((p) => ({ ...p, calculation_method: e.target.value }))} options={CALC_METHODS} />
      {isPercent
        ? <InlineInput label="Rate (%)" type="number" step="0.01" min="0" value={form.rate || ""} onChange={(e) => setForm((p) => ({ ...p, rate: e.target.value }))} placeholder="e.g. 2.00" />
        : <InlineInput label="Amount (₹)" type="number" step="0.01" min="0" value={form.amount || ""} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} placeholder="e.g. 500" />
      }
      <InlineInput label="Grace period (days)" type="number" min="0" value={form.grace_period_days || "0"} onChange={(e) => setForm((p) => ({ ...p, grace_period_days: e.target.value }))} />
      <div className="flex gap-1.5 pt-1">
        <button type="button" onClick={onSave} className="flex-1 text-xs bg-emerald-600 text-white rounded py-1 hover:bg-emerald-700">Save</button>
        <button type="button" onClick={onCancel} className="flex-1 text-xs bg-white border border-gray-300 text-gray-600 rounded py-1 hover:bg-gray-50">Cancel</button>
      </div>
    </div>
  );
}

function DisputeEditForm({ form, setForm, onSave, onCancel }) {
  return (
    <div className="p-2.5 rounded-lg border border-purple-200 bg-purple-50 space-y-2">
      <InlineInput label="Rule name" required value={form.name || ""} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
      <InlineSelect label="Condition" value={form.condition_type || "INVOICE_AMOUNT"} onChange={(e) => setForm((p) => ({ ...p, condition_type: e.target.value }))} options={CONDITION_TYPES} />
      <div className="grid grid-cols-2 gap-1.5">
        <InlineSelect label="Operator" value={form.operator || "GT"} onChange={(e) => setForm((p) => ({ ...p, operator: e.target.value }))} options={OPERATORS} />
        <InlineInput label="Threshold" type="number" step="0.01" required value={form.threshold_value || ""} onChange={(e) => setForm((p) => ({ ...p, threshold_value: e.target.value }))} placeholder="e.g. 50000" />
      </div>
      <InlineInput label="Action description" required value={form.action_description || ""} onChange={(e) => setForm((p) => ({ ...p, action_description: e.target.value }))} placeholder="Route to Finance Manager" />
      <InlineInput label="Route to role (optional)" value={form.route_to_role || ""} onChange={(e) => setForm((p) => ({ ...p, route_to_role: e.target.value }))} placeholder="AR Manager" />
      <div className="flex gap-1.5 pt-1">
        <button type="button" onClick={onSave} className="flex-1 text-xs bg-purple-600 text-white rounded py-1 hover:bg-purple-700">Save</button>
        <button type="button" onClick={onCancel} className="flex-1 text-xs bg-white border border-gray-300 text-gray-600 rounded py-1 hover:bg-gray-50">Cancel</button>
      </div>
    </div>
  );
}

function CreditEditForm({ form, setForm, onSave, onCancel }) {
  return (
    <div className="p-2.5 rounded-lg border border-teal-200 bg-teal-50 space-y-2">
      <InlineInput label="Rule name" required value={form.name || ""} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Short Payment CN" />
      <InlineSelect label="Trigger type" value={form.trigger_type || "PAYMENT_VARIANCE"} onChange={(e) => setForm((p) => ({ ...p, trigger_type: e.target.value }))} options={TRIGGER_TYPES} />
      <InlineInput label="Variance threshold (%)" type="number" step="0.01" min="0" value={form.variance_threshold || ""} onChange={(e) => setForm((p) => ({ ...p, variance_threshold: e.target.value }))} placeholder="e.g. 5.00" />
      <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
        <input type="checkbox" checked={!!form.auto_approve} onChange={(e) => setForm((p) => ({ ...p, auto_approve: e.target.checked }))} className="rounded" />
        Auto-approve matching credit notes
      </label>
      <div className="flex gap-1.5 pt-1">
        <button type="button" onClick={onSave} className="flex-1 text-xs bg-teal-600 text-white rounded py-1 hover:bg-teal-700">Save</button>
        <button type="button" onClick={onCancel} className="flex-1 text-xs bg-white border border-gray-300 text-gray-600 rounded py-1 hover:bg-gray-50">Cancel</button>
      </div>
    </div>
  );
}

// ─── rule inheritance panel ───────────────────────────────────────────────────


// ─── main component ──────────────────────────────────────────────────────────

export default function ARRulesTab({ form, setForm, onSubmit, saving, arRuleId, siteConfig, agreementId }) {
  const set = (field) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: val }));
  };

  const graceDays = siteConfig?.grace_period_days;

  return (
    <div className="space-y-6">

      {/* ── AR Policy form (full width, compact 3-col grid) ── */}
      <form onSubmit={onSubmit}>
        <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-gray-800">Agreement AR Policy</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Controls dispute handling, credit notes, and collection behaviour for this agreement.
                {!arRuleId && " No overrides saved yet — showing defaults."}
              </p>
            </div>
          </div>
          <Button type="submit" loading={saving} size="sm">
            {arRuleId ? "Update AR Rules" : "Save AR Rules"}
          </Button>
        </div>

        <SiteConfigBar siteConfig={siteConfig} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">

          {/* Dispute Handling */}
          <Card className="p-4">
            <SectionHeader icon={FileX} title="Dispute Handling" color="red" />
            <div className="space-y-3">
              <Toggle
                label="Hold collection on dispute"
                hint="Pause reminders & late fees while dispute is open"
                checked={form.dispute_hold}
                onChange={set("dispute_hold")}
              />
              <Toggle
                label="Stop interest on dispute"
                hint="Freeze interest charges during resolution"
                checked={form.stop_interest_on_dispute}
                onChange={set("stop_interest_on_dispute")}
              />
              <Toggle
                label="Stop reminders on dispute"
                hint="Suppress automated emails while dispute is open"
                checked={form.stop_reminders_on_dispute}
                onChange={set("stop_reminders_on_dispute")}
              />
            </div>
          </Card>

          {/* Credit Notes */}
          <Card className="p-4">
            <SectionHeader icon={Receipt} title="Credit Notes" color="blue" />
            <div className="space-y-3">
              <Toggle
                label="Allow credit notes"
                hint="If disabled, no credit notes can be raised on this lease"
                checked={form.credit_note_allowed}
                onChange={set("credit_note_allowed")}
              />
              {form.credit_note_allowed && (
                <>
                  <Toggle
                    label="Require approval"
                    hint="Credit notes must be approved before posting"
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
                    placeholder="e.g. 100 — no limit"
                  />
                </>
              )}
            </div>
          </Card>

          {/* Collection & Reminders */}
          <Card className="p-4">
            <SectionHeader icon={Bell} title="Collection & Reminders" color="amber" />
            <div className="space-y-3">
              <Toggle
                label="Auto payment reminders"
                hint="Send automated emails before and after due dates"
                checked={form.auto_reminder_enabled}
                onChange={set("auto_reminder_enabled")}
              />
              {form.auto_reminder_enabled && (
                <div className="space-y-2">
                  <Input
                    label="Days before due"
                    type="number"
                    min="0"
                    value={form.reminder_days_before_due}
                    onChange={set("reminder_days_before_due")}
                    placeholder="e.g. 7"
                  />
                  <div>
                    <Input
                      label="Days after due"
                      type="number"
                      min="0"
                      value={form.reminder_days_after_due}
                      onChange={set("reminder_days_after_due")}
                      placeholder="e.g. 7"
                    />
                    {graceDays != null && (
                      <p className="text-xs text-gray-400 mt-1">Site grace: {graceDays}d</p>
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
                placeholder="e.g. 30"
              />
            </div>
          </Card>

        </div>
      </form>

      {/* ── Attached billing/dispute/credit rules ── */}
      <div className="border-t border-gray-100 pt-6">
        <div className="flex items-center gap-2 mb-1">
          <GitMerge className="w-3.5 h-3.5 text-gray-500" />
          <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Attached Rules</span>
        </div>
        <p className="text-xs text-gray-400 mb-4">
          Attach billing, dispute, and credit rule templates to this agreement. Only attached rules are evaluated — nothing applies automatically.
        </p>
        <RuleAttachmentPanel agreementId={agreementId} />
      </div>

    </div>
  );
}
