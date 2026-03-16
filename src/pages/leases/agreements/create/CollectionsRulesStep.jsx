import { Receipt, AlertTriangle, FileCheck, ShieldCheck } from "lucide-react";
import Button from "../../../../components/ui/Button";

// ─── shared field helpers ─────────────────────────────────────────────────────

function FieldRow({ label, children }) {
  return (
    <div>
      <label className="block text-[10px] font-medium text-gray-500 mb-0.5">{label}</label>
      {children}
    </div>
  );
}

function TextInput({ value, onChange, placeholder = "" }) {
  return (
    <input
      type="text"
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
    />
  );
}

function NumberInput({ value, onChange, min = 0, placeholder = "" }) {
  return (
    <input
      type="number"
      min={min}
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
    />
  );
}

function SelectInput({ value, onChange, options }) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function CheckboxInput({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-1.5 cursor-pointer">
      <input
        type="checkbox"
        checked={!!checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-3.5 w-3.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
      />
      <span className="text-xs text-gray-700">{label}</span>
    </label>
  );
}

// ─── constants ────────────────────────────────────────────────────────────────

const CHARGE_TYPE_OPTIONS = [
  { value: "LATE_PAYMENT_FEE", label: "Late Payment Fee" },
  { value: "INTEREST", label: "Interest" },
  { value: "PENALTY", label: "Penalty" },
  { value: "ADMINISTRATIVE_FEE", label: "Admin Fee" },
  { value: "OTHER", label: "Other" },
];

const CALC_METHOD_OPTIONS = [
  { value: "FLAT", label: "Flat Amount" },
  { value: "PERCENTAGE_OF_OUTSTANDING", label: "% of Outstanding" },
  { value: "PERCENTAGE_OF_RENT", label: "% of Rent" },
  { value: "PER_DAY", label: "Per Day" },
];

const TRIGGER_MODE_OPTIONS = [
  { value: "MANUAL", label: "Manual (alert)" },
  { value: "AUTO", label: "Auto (fire immediately)" },
];

const CONDITION_TYPE_OPTIONS = [
  { value: "INVOICE_AMOUNT", label: "Invoice Amount" },
  { value: "DISPUTE_COUNT", label: "Dispute Count" },
  { value: "OVERDUE_DAYS", label: "Overdue Days" },
  { value: "INVOICE_AGE", label: "Invoice Age" },
];

const OPERATOR_OPTIONS = [
  { value: "GT", label: "Greater than" },
  { value: "GTE", label: "Greater than or equal" },
  { value: "LT", label: "Less than" },
  { value: "LTE", label: "Less than or equal" },
  { value: "EQ", label: "Equal to" },
];

const TRIGGER_TYPE_OPTIONS = [
  { value: "PAYMENT_VARIANCE", label: "Payment Variance" },
  { value: "DISCOUNT_REQUEST", label: "Approved Discount Request" },
  { value: "RETURN_REQUEST", label: "Return Request" },
  { value: "BILLING_ERROR", label: "Billing Error" },
  { value: "SERVICE_CREDIT", label: "Service Credit" },
  { value: "GOODWILL", label: "Goodwill Adjustment" },
];

const VARIANCE_BASIS_OPTIONS = [
  { value: "PERCENTAGE", label: "Percentage" },
  { value: "FIXED_AMOUNT", label: "Fixed Amount" },
];

// ─── inline override forms ────────────────────────────────────────────────────

function BillingOverrideForm({ form, onChange }) {
  const set = (field) => (val) => onChange({ ...form, [field]: val });
  const isPercent = (form.calculation_method || "").startsWith("PERCENTAGE");

  return (
    <div className="mt-2 p-2 border border-orange-100 rounded-lg bg-orange-50/40 space-y-2">
      <p className="text-[10px] font-semibold text-orange-600 uppercase tracking-wide">Override values</p>
      <div className="grid grid-cols-2 gap-2">
        <FieldRow label="Rule name">
          <TextInput value={form.name} onChange={set("name")} />
        </FieldRow>
        <FieldRow label="Charge type">
          <SelectInput value={form.charge_type} onChange={set("charge_type")} options={CHARGE_TYPE_OPTIONS} />
        </FieldRow>
        <FieldRow label="Calculation method">
          <SelectInput value={form.calculation_method} onChange={set("calculation_method")} options={CALC_METHOD_OPTIONS} />
        </FieldRow>
        <FieldRow label={isPercent ? "Rate (%)" : "Amount (₹)"}>
          {isPercent
            ? <NumberInput value={form.rate} onChange={set("rate")} />
            : <NumberInput value={form.amount} onChange={set("amount")} />}
        </FieldRow>
        <FieldRow label="Grace period (days)">
          <NumberInput value={form.grace_period_days} onChange={set("grace_period_days")} min={0} />
        </FieldRow>
        <FieldRow label="Max cap (₹)">
          <NumberInput value={form.max_cap_amount} onChange={set("max_cap_amount")} />
        </FieldRow>
      </div>
      <FieldRow label="Trigger mode">
        <SelectInput value={form.trigger_mode} onChange={set("trigger_mode")} options={TRIGGER_MODE_OPTIONS} />
      </FieldRow>
    </div>
  );
}

function DisputeOverrideForm({ form, onChange }) {
  const set = (field) => (val) => onChange({ ...form, [field]: val });

  return (
    <div className="mt-2 p-2 border border-purple-100 rounded-lg bg-purple-50/40 space-y-2">
      <p className="text-[10px] font-semibold text-purple-600 uppercase tracking-wide">Override values</p>
      <div className="grid grid-cols-2 gap-2">
        <FieldRow label="Rule name">
          <TextInput value={form.name} onChange={set("name")} />
        </FieldRow>
        <FieldRow label="Condition type">
          <SelectInput value={form.condition_type} onChange={set("condition_type")} options={CONDITION_TYPE_OPTIONS} />
        </FieldRow>
        <FieldRow label="Operator">
          <SelectInput value={form.operator} onChange={set("operator")} options={OPERATOR_OPTIONS} />
        </FieldRow>
        <FieldRow label="Threshold value">
          <NumberInput value={form.threshold_value} onChange={set("threshold_value")} />
        </FieldRow>
      </div>
      <FieldRow label="Action description">
        <TextInput value={form.action_description} onChange={set("action_description")} />
      </FieldRow>
      <FieldRow label="Route to role">
        <TextInput value={form.route_to_role} onChange={set("route_to_role")} placeholder="e.g. FINANCE_MANAGER" />
      </FieldRow>
      <FieldRow label="Trigger mode">
        <SelectInput value={form.trigger_mode} onChange={set("trigger_mode")} options={TRIGGER_MODE_OPTIONS} />
      </FieldRow>
    </div>
  );
}

function CreditOverrideForm({ form, onChange }) {
  const set = (field) => (val) => onChange({ ...form, [field]: val });

  return (
    <div className="mt-2 p-2 border border-teal-100 rounded-lg bg-teal-50/40 space-y-2">
      <p className="text-[10px] font-semibold text-teal-600 uppercase tracking-wide">Override values</p>
      <div className="grid grid-cols-2 gap-2">
        <FieldRow label="Rule name">
          <TextInput value={form.name} onChange={set("name")} />
        </FieldRow>
        <FieldRow label="Trigger type">
          <SelectInput value={form.trigger_type} onChange={set("trigger_type")} options={TRIGGER_TYPE_OPTIONS} />
        </FieldRow>
        <FieldRow label="Variance basis">
          <SelectInput value={form.variance_basis} onChange={set("variance_basis")} options={VARIANCE_BASIS_OPTIONS} />
        </FieldRow>
        <FieldRow label="Variance threshold">
          <NumberInput value={form.variance_threshold} onChange={set("variance_threshold")} />
        </FieldRow>
        <FieldRow label="Max credit amount (₹)">
          <NumberInput value={form.max_credit_amount} onChange={set("max_credit_amount")} />
        </FieldRow>
      </div>
      <CheckboxInput
        label="Auto-approve credit notes"
        checked={form.auto_approve}
        onChange={set("auto_approve")}
      />
      <FieldRow label="Trigger mode">
        <SelectInput value={form.trigger_mode} onChange={set("trigger_mode")} options={TRIGGER_MODE_OPTIONS} />
      </FieldRow>
    </div>
  );
}

// ─── rule card ────────────────────────────────────────────────────────────────

const ACCENT = {
  orange: { border: "border-orange-200", header: "bg-orange-50 border-orange-200", dot: "bg-orange-400", label: "text-orange-700" },
  purple: { border: "border-purple-200", header: "bg-purple-50 border-purple-200", dot: "bg-purple-400", label: "text-purple-700" },
  teal:   { border: "border-teal-200",   header: "bg-teal-50 border-teal-200",     dot: "bg-teal-400",   label: "text-teal-700"   },
};

function TemplatePill() {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
      Attached
    </span>
  );
}

function RuleCard({
  icon: Icon, title, accentColor,
  templates, selectedId, onSelectChange,
  attached,
  overrideForm, onOverrideChange, OverrideFormComponent,
}) {
  const ac = ACCENT[accentColor] || {};
  const selectedTemplate = templates.find((t) => String(t.id) === String(selectedId));

  return (
    <div className={`border ${ac.border} rounded-xl bg-white overflow-hidden`}>
      <div className={`flex items-center gap-2 px-4 py-2.5 border-b ${ac.header}`}>
        <span className={`w-2 h-2 rounded-full shrink-0 ${ac.dot}`} />
        <Icon className={`w-3.5 h-3.5 ${ac.label}`} />
        <span className={`text-xs font-semibold ${ac.label}`}>{title}</span>
        {attached && <TemplatePill />}
      </div>

      <div className="p-3">
        {attached && (
          <div className="mb-2 text-[10px] text-gray-500 bg-emerald-50 border border-emerald-200 rounded px-2 py-1">
            <span className="font-medium text-emerald-700">Currently attached:</span> {attached.name}
          </div>
        )}

        <div>
          <label className="block text-[10px] font-medium text-gray-500 mb-0.5">
            {attached ? "Replace with template" : "Select template"}
          </label>
          <select
            value={selectedId}
            onChange={(e) => onSelectChange(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">{attached ? "— Keep current —" : "None"}</option>
            {templates.map((t) => (
              <option key={t.id} value={String(t.id)}>{t.name}</option>
            ))}
          </select>
        </div>

        {!selectedTemplate && !attached && (
          <p className="mt-1.5 text-[10px] text-gray-400 italic">No template selected — no rule will be attached.</p>
        )}

        {selectedTemplate && overrideForm && (
          <OverrideFormComponent form={overrideForm} onChange={onOverrideChange} />
        )}
      </div>
    </div>
  );
}

// ─── AR policy section ────────────────────────────────────────────────────────

function Toggle({ label, description, checked, onChange }) {
  return (
    <label className="flex items-start gap-2.5 cursor-pointer">
      <input
        type="checkbox"
        checked={!!checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
      />
      <span>
        <span className="text-xs font-medium text-gray-700">{label}</span>
        {description && <span className="block text-[10px] text-gray-400 mt-0.5">{description}</span>}
      </span>
    </label>
  );
}

function NumInput({ label, value, onChange, min = 0 }) {
  return (
    <div>
      <label className="block text-[10px] font-medium text-gray-500 mb-0.5">{label}</label>
      <input
        type="number"
        min={min}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
      />
    </div>
  );
}

function ARPolicySection({ form, onChange }) {
  const set = (field) => (val) => onChange({ ...form, [field]: val });

  return (
    <div className="border border-blue-200 rounded-xl bg-white overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b bg-blue-50 border-blue-200">
        <span className="w-2 h-2 rounded-full shrink-0 bg-blue-400" />
        <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
        <span className="text-xs font-semibold text-blue-700">Agreement AR Policy</span>
        <span className="ml-auto text-[10px] text-blue-500 italic">Initialized from AR Settings for the active scope.</span>
      </div>

      <div className="p-4 space-y-4">
        {/* Dispute behaviour */}
        <div>
          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-2">Dispute Behaviour</p>
          <div className="space-y-2">
            <Toggle
              label="Hold collection on dispute"
              description="Pause collection activity while an invoice is disputed"
              checked={form.dispute_hold}
              onChange={set("dispute_hold")}
            />
            <Toggle
              label="Stop interest on dispute"
              checked={form.stop_interest_on_dispute}
              onChange={set("stop_interest_on_dispute")}
            />
            <Toggle
              label="Stop reminders on dispute"
              checked={form.stop_reminders_on_dispute}
              onChange={set("stop_reminders_on_dispute")}
            />
          </div>
        </div>

        {/* Credit notes */}
        <div>
          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-2">Credit Notes</p>
          <div className="space-y-2">
            <Toggle
              label="Allow credit notes"
              checked={form.credit_note_allowed}
              onChange={set("credit_note_allowed")}
            />
            <Toggle
              label="Requires approval"
              checked={form.credit_note_requires_approval}
              onChange={form.credit_note_allowed ? set("credit_note_requires_approval") : () => {}}
            />
          </div>
          <div className="mt-2 max-w-[140px]">
            <NumInput
              label="Max credit note %"
              value={form.max_credit_note_percent}
              onChange={set("max_credit_note_percent")}
            />
          </div>
        </div>

        {/* Reminders */}
        <div>
          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-2">Reminders &amp; Escalation</p>
          <div className="mb-2">
            <Toggle
              label="Auto reminders enabled"
              checked={form.auto_reminder_enabled}
              onChange={set("auto_reminder_enabled")}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <NumInput
              label="Days before due"
              value={form.reminder_days_before_due}
              onChange={set("reminder_days_before_due")}
            />
            <NumInput
              label="Days after due"
              value={form.reminder_days_after_due}
              onChange={set("reminder_days_after_due")}
            />
            <NumInput
              label="Escalation days"
              value={form.escalation_days}
              onChange={set("escalation_days")}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── main component ───────────────────────────────────────────────────────────

/**
 * CollectionsRulesStep
 *
 * Props:
 *   templates          — { billing_templates, dispute_templates, credit_templates }
 *   selectedBillingId, selectedDisputeId, selectedCreditId — controlled selection state
 *   onBillingChange, onDisputeChange, onCreditChange — template id setters
 *   billingOverrideForm, disputeOverrideForm, creditOverrideForm — override form state (null = no template selected)
 *   onBillingOverrideChange, onDisputeOverrideChange, onCreditOverrideChange — override form setters
 *   attached           — { billing, dispute, credit } — currently attached rules (if agreement already exists)
 *   arRulesForm        — controlled AR policy form state
 *   onArRulesChange    — setter for arRulesForm
 *   loading            — bool
 *   saving             — bool
 *   onSave             — async fn, called when "Save & Continue" is clicked
 */
export default function CollectionsRulesStep({
  templates,
  selectedBillingId,
  selectedDisputeId,
  selectedCreditId,
  onBillingChange,
  onDisputeChange,
  onCreditChange,
  billingOverrideForm,
  disputeOverrideForm,
  creditOverrideForm,
  onBillingOverrideChange,
  onDisputeOverrideChange,
  onCreditOverrideChange,
  attached = {},
  arRulesForm,
  onArRulesChange,
  loading = false,
  saving = false,
  onSave,
}) {
  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const billingTemplates = templates?.billing_templates || [];
  const disputeTemplates = templates?.dispute_templates || [];
  const creditTemplates  = templates?.credit_templates  || [];

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-gray-800">Collections &amp; Rules</p>
        <p className="text-xs text-gray-500 mt-0.5">
          Select rule templates and optionally override individual values before saving. The agreement will get its own copy of the rule that can be changed later.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <RuleCard
          icon={Receipt}
          title="Billing Rule"
          accentColor="orange"
          templates={billingTemplates}
          selectedId={selectedBillingId}
          onSelectChange={onBillingChange}
          attached={attached.billing ?? null}
          overrideForm={billingOverrideForm}
          onOverrideChange={onBillingOverrideChange}
          OverrideFormComponent={BillingOverrideForm}
        />
        <RuleCard
          icon={AlertTriangle}
          title="Dispute Rule"
          accentColor="purple"
          templates={disputeTemplates}
          selectedId={selectedDisputeId}
          onSelectChange={onDisputeChange}
          attached={attached.dispute ?? null}
          overrideForm={disputeOverrideForm}
          onOverrideChange={onDisputeOverrideChange}
          OverrideFormComponent={DisputeOverrideForm}
        />
        <RuleCard
          icon={FileCheck}
          title="Credit Rule"
          accentColor="teal"
          templates={creditTemplates}
          selectedId={selectedCreditId}
          onSelectChange={onCreditChange}
          attached={attached.credit ?? null}
          overrideForm={creditOverrideForm}
          onOverrideChange={onCreditOverrideChange}
          OverrideFormComponent={CreditOverrideForm}
        />
      </div>

      {arRulesForm && (
        <ARPolicySection form={arRulesForm} onChange={onArRulesChange} />
      )}

      {onSave && (
        <div className="flex justify-end pt-2">
          <Button size="sm" loading={saving} onClick={onSave}>
            Save &amp; Continue
          </Button>
        </div>
      )}
    </div>
  );
}
