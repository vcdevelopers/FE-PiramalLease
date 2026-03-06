import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FileCheck } from "lucide-react";
import toast from "react-hot-toast";
import { agreementsAPI, leaseRulesAPI } from "../../../services/api";
import Card from "../../../components/ui/Card";
import Select from "../../../components/ui/Select";
import Input from "../../../components/ui/Input";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";
import DataTable from "../../../components/ui/DataTable";
import EmptyState from "../../../components/ui/EmptyState";

// ─── Field helpers ────────────────────────────────────────────────────────────

function SectionHeader({ title }) {
  return (
    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100 pb-1.5 mb-3">
      {title}
    </h4>
  );
}

function ToggleField({ label, description, checked, onChange, disabled }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer">
      <input
        type="checkbox"
        checked={!!checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className="mt-0.5 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
      />
      <span>
        <span className="text-sm font-medium text-gray-700">{label}</span>
        {description && <span className="block text-xs text-gray-400 mt-0.5">{description}</span>}
      </span>
    </label>
  );
}

// ─── Sub-form components ──────────────────────────────────────────────────────

const INVOICE_RULE_OPTIONS = [
  { value: "1ST_DAY_OF_MONTH", label: "1st of Month" },
  { value: "5TH_DAY_OF_MONTH", label: "5th of Month" },
  { value: "10TH_DAY_OF_MONTH", label: "10th of Month" },
  { value: "ON_COMMENCEMENT_DATE", label: "On Commencement Date" },
];

function BillingForm({ form, setForm, disabled }) {
  const set = (f) => (e) =>
    setForm((p) => ({ ...p, [f]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    <div className="space-y-4">
      <SectionHeader title="Billing Rules" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="Invoice Generate Rule"
          value={form.invoice_generate_rule ?? ""}
          onChange={set("invoice_generate_rule")}
          options={INVOICE_RULE_OPTIONS}
          disabled={disabled}
        />
        <Input
          label="Grace Days"
          type="number"
          min={0}
          value={form.grace_days ?? ""}
          onChange={set("grace_days")}
          readOnly={disabled}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          label="Late Fee Flat (₹)"
          type="number"
          step="0.01"
          min={0}
          value={form.late_fee_flat ?? ""}
          onChange={set("late_fee_flat")}
          placeholder="Optional"
          readOnly={disabled}
        />
        <Input
          label="Late Fee %"
          type="number"
          step="0.01"
          min={0}
          value={form.late_fee_percent ?? ""}
          onChange={set("late_fee_percent")}
          placeholder="Optional"
          readOnly={disabled}
        />
        <Input
          label="Interest Annual %"
          type="number"
          step="0.01"
          min={0}
          value={form.interest_annual_percent ?? ""}
          onChange={set("interest_annual_percent")}
          placeholder="Optional"
          readOnly={disabled}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ToggleField
          label="GST Applicable"
          checked={form.gst_applicable}
          onChange={(v) => setForm((p) => ({ ...p, gst_applicable: v }))}
          disabled={disabled}
        />
        <Input
          label="GST Rate %"
          type="number"
          step="0.01"
          min={0}
          max={100}
          value={form.gst_rate ?? ""}
          onChange={set("gst_rate")}
          readOnly={disabled || !form.gst_applicable}
        />
      </div>
    </div>
  );
}

const ESCALATION_TYPE_OPTIONS = [
  { value: "FIXED_PERCENT", label: "Fixed Percent" },
  { value: "CPI_INDEX", label: "CPI / Index Linked" },
  { value: "MARKET_RATE", label: "Market Rate" },
  { value: "STEP_UP", label: "Step Up" },
  { value: "NONE", label: "None" },
];

function EscalationForm({ form, setForm, disabled }) {
  const set = (f) => (e) =>
    setForm((p) => ({ ...p, [f]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const showIndex = form.escalation_type === "CPI_INDEX";
  const showValue = ["FIXED_PERCENT", "MARKET_RATE"].includes(form.escalation_type);

  return (
    <div className="space-y-4">
      <SectionHeader title="Escalation" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label="Escalation Type"
          value={form.escalation_type ?? ""}
          onChange={set("escalation_type")}
          options={ESCALATION_TYPE_OPTIONS}
          disabled={disabled}
        />
        {showValue && (
          <Input
            label="Escalation Value %"
            type="number"
            step="0.01"
            min={0}
            value={form.escalation_value ?? ""}
            onChange={set("escalation_value")}
            readOnly={disabled}
          />
        )}
      </div>
      {showIndex && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Index Name"
            value={form.index_name ?? ""}
            onChange={set("index_name")}
            readOnly={disabled}
          />
          <Input
            label="Index Base Value"
            type="number"
            step="0.01"
            value={form.index_base_value ?? ""}
            onChange={set("index_base_value")}
            readOnly={disabled}
          />
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          label="Frequency (months)"
          type="number"
          min={1}
          value={form.escalation_frequency_months ?? ""}
          onChange={set("escalation_frequency_months")}
          readOnly={disabled}
        />
        <Input
          label="First Escalation (months)"
          type="number"
          min={1}
          value={form.first_escalation_months ?? ""}
          onChange={set("first_escalation_months")}
          readOnly={disabled}
        />
        <Input
          label="Next Review Date"
          type="date"
          value={form.next_review_date ?? ""}
          onChange={set("next_review_date")}
          readOnly={disabled}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Effective From"
          type="date"
          value={form.effective_from ?? ""}
          onChange={set("effective_from")}
          readOnly={disabled}
        />
        <Input
          label="Effective To"
          type="date"
          value={form.effective_to ?? ""}
          onChange={set("effective_to")}
          readOnly={disabled}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label="Cap %"
          type="number"
          step="0.01"
          min={0}
          value={form.cap_percentage ?? ""}
          onChange={set("cap_percentage")}
          placeholder="Optional ceiling"
          readOnly={disabled}
        />
        <Input
          label="Floor %"
          type="number"
          step="0.01"
          min={0}
          value={form.floor_percentage ?? ""}
          onChange={set("floor_percentage")}
          placeholder="Optional floor"
          readOnly={disabled}
        />
      </div>
      <div className="flex items-center gap-8">
        <ToggleField
          label="Apply to CAM"
          checked={form.apply_to_cam}
          onChange={(v) => setForm((p) => ({ ...p, apply_to_cam: v }))}
          disabled={disabled}
        />
        <ToggleField
          label="Apply to Parking"
          checked={form.apply_to_parking}
          onChange={(v) => setForm((p) => ({ ...p, apply_to_parking: v }))}
          disabled={disabled}
        />
      </div>
    </div>
  );
}

function ARRuleForm({ form, setForm, disabled }) {
  const set = (f) => (e) =>
    setForm((p) => ({ ...p, [f]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    <div className="space-y-4">
      <SectionHeader title="AR Rules" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-3">
          <p className="text-xs font-medium text-gray-600">Dispute Behaviour</p>
          <ToggleField
            label="Hold collection on dispute"
            description="Stop chasing payment while invoice is disputed"
            checked={form.dispute_hold}
            onChange={(v) => setForm((p) => ({ ...p, dispute_hold: v }))}
            disabled={disabled}
          />
          <ToggleField
            label="Stop interest on dispute"
            checked={form.stop_interest_on_dispute}
            onChange={(v) => setForm((p) => ({ ...p, stop_interest_on_dispute: v }))}
            disabled={disabled}
          />
          <ToggleField
            label="Stop reminders on dispute"
            checked={form.stop_reminders_on_dispute}
            onChange={(v) => setForm((p) => ({ ...p, stop_reminders_on_dispute: v }))}
            disabled={disabled}
          />
        </div>
        <div className="space-y-3">
          <p className="text-xs font-medium text-gray-600">Credit Notes</p>
          <ToggleField
            label="Allow credit notes"
            checked={form.credit_note_allowed}
            onChange={(v) => setForm((p) => ({ ...p, credit_note_allowed: v }))}
            disabled={disabled}
          />
          <ToggleField
            label="Credit note requires approval"
            checked={form.credit_note_requires_approval}
            onChange={(v) => setForm((p) => ({ ...p, credit_note_requires_approval: v }))}
            disabled={disabled || !form.credit_note_allowed}
          />
          <Input
            label="Max Credit Note %"
            type="number"
            step="0.01"
            min={0}
            max={100}
            value={form.max_credit_note_percent ?? ""}
            onChange={set("max_credit_note_percent")}
            placeholder="Optional cap"
            readOnly={disabled || !form.credit_note_allowed}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-1">
          <ToggleField
            label="Auto reminders enabled"
            checked={form.auto_reminder_enabled}
            onChange={(v) => setForm((p) => ({ ...p, auto_reminder_enabled: v }))}
            disabled={disabled}
          />
        </div>
        <Input
          label="Reminder days before due"
          type="number"
          min={0}
          value={form.reminder_days_before_due ?? ""}
          onChange={set("reminder_days_before_due")}
          readOnly={disabled || !form.auto_reminder_enabled}
        />
        <Input
          label="Reminder days after due"
          type="number"
          min={0}
          value={form.reminder_days_after_due ?? ""}
          onChange={set("reminder_days_after_due")}
          readOnly={disabled || !form.auto_reminder_enabled}
        />
      </div>
      <Input
        label="Escalation days (days overdue before escalation)"
        type="number"
        min={0}
        value={form.escalation_days ?? ""}
        onChange={set("escalation_days")}
        readOnly={disabled}
        className="max-w-xs"
      />
    </div>
  );
}

// ─── Default empty forms ───────────────────────────────────────────────────────

const EMPTY_BILLING = {
  invoice_generate_rule: "1ST_DAY_OF_MONTH",
  grace_days: 7,
  late_fee_flat: "",
  late_fee_percent: "",
  interest_annual_percent: "",
  gst_applicable: true,
  gst_rate: "18.00",
};

const EMPTY_ESCALATION = {
  escalation_type: "FIXED_PERCENT",
  escalation_value: "",
  escalation_frequency_months: 12,
  index_name: "",
  index_base_value: "",
  first_escalation_months: 12,
  next_review_date: "",
  effective_from: "",
  effective_to: "",
  cap_percentage: "",
  floor_percentage: "",
  apply_to_cam: false,
  apply_to_parking: false,
};

const EMPTY_AR = {
  dispute_hold: false,
  stop_interest_on_dispute: true,
  stop_reminders_on_dispute: true,
  credit_note_allowed: true,
  credit_note_requires_approval: true,
  max_credit_note_percent: "",
  auto_reminder_enabled: true,
  reminder_days_before_due: 7,
  reminder_days_after_due: 7,
  escalation_days: 30,
};

function stripAudit(obj) {
  if (!obj) return null;
  const AUDIT = ["id", "scope", "agreement", "created_at", "updated_at", "created_by", "updated_by", "is_active", "deleted_at"];
  return Object.fromEntries(Object.entries(obj).filter(([k]) => !AUDIT.includes(k)));
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function LeaseRulesPage() {
  const [agreements, setAgreements] = useState([]);
  const [agreementsLoading, setAgreementsLoading] = useState(true);
  const [selectedAgreementId, setSelectedAgreementId] = useState("");

  const [bundleLoading, setBundleLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ageingBuckets, setAgeingBuckets] = useState([]);

  const [billingForm, setBillingForm] = useState(EMPTY_BILLING);
  const [escalationForm, setEscalationForm] = useState(EMPTY_ESCALATION);
  const [arForm, setArForm] = useState(EMPTY_AR);

  useEffect(() => {
    setAgreementsLoading(true);
    agreementsAPI.list()
      .then((res) => {
        const rows = res?.results || res || [];
        setAgreements(rows);
        if (rows.length) setSelectedAgreementId(String(rows[0].id));
      })
      .catch(() => setAgreements([]))
      .finally(() => setAgreementsLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedAgreementId) return;
    setBundleLoading(true);
    leaseRulesAPI.get(selectedAgreementId)
      .then((res) => {
        setBillingForm({ ...EMPTY_BILLING, ...(stripAudit(res?.billing) || {}) });
        setEscalationForm({ ...EMPTY_ESCALATION, ...(stripAudit(res?.escalation) || {}) });
        setArForm({ ...EMPTY_AR, ...(stripAudit(res?.ar_rules) || {}) });
        setAgeingBuckets(res?.ageing_buckets || []);
      })
      .catch(() => toast.error("Failed to load lease rules"))
      .finally(() => setBundleLoading(false));
  }, [selectedAgreementId]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedAgreementId) return;
    setSaving(true);
    try {
      await leaseRulesAPI.update(selectedAgreementId, {
        billing: billingForm,
        escalation: escalationForm,
        ar_rules: arForm,
      });
      toast.success("Lease rules saved");
    } catch (err) {
      toast.error(err?.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const agreementOptions = useMemo(() =>
    agreements.map((a) => ({
      value: String(a.id),
      label: `${a.lease_id || `#${a.id}`}${a.tenant_name ? ` — ${a.tenant_name}` : ""}`,
    })),
  [agreements]);

  const tableColumns = [
    { key: "lease_id", label: "Lease ID" },
    { key: "tenant_name", label: "Tenant" },
    { key: "site_name", label: "Site" },
    {
      key: "status",
      label: "Status",
      render: (row) => (
        <Badge color={row.status === "ACTIVE" ? "emerald" : row.status === "DRAFT" ? "amber" : "gray"}>
          {row.status || "UNKNOWN"}
        </Badge>
      ),
    },
  ];

  const selectedAgreement = agreements.find((a) => String(a.id) === selectedAgreementId);
  const noAgreement = !selectedAgreementId;

  return (
    <div className="space-y-4">
      {/* Agreement picker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-3">Select Agreement</h3>
          <Select
            value={selectedAgreementId}
            onChange={(e) => setSelectedAgreementId(e.target.value)}
            options={agreementOptions}
            placeholder={agreementsLoading ? "Loading…" : "Select an agreement"}
          />
        </Card>
        {selectedAgreement && (
          <Card className="p-4 flex flex-col justify-center gap-1">
            <p className="text-xs text-gray-500">Viewing rules for</p>
            <p className="text-sm font-semibold text-gray-800">
              {selectedAgreement.lease_id || `Agreement #${selectedAgreement.id}`}
            </p>
            <Link
              className="text-xs text-emerald-700 hover:underline"
              to={`/leases/agreements/${selectedAgreement.id}`}
            >
              Open full agreement →
            </Link>
          </Card>
        )}
      </div>

      {/* Agreement list */}
      <Card>
        {!agreementsLoading && agreements.length === 0 ? (
          <EmptyState
            icon={FileCheck}
            title="No agreements found"
            description="Create agreements to manage lease-level rules."
          />
        ) : (
          <DataTable
            columns={tableColumns}
            data={agreements}
            loading={agreementsLoading}
            onRowClick={(row) => setSelectedAgreementId(String(row.id))}
          />
        )}
      </Card>

      {/* Edit form */}
      {!noAgreement && (
        <form onSubmit={handleSave}>
          <div className="space-y-4">
            {bundleLoading ? (
              <Card className="p-8 flex justify-center">
                <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              </Card>
            ) : (
              <>
                <Card className="p-6">
                  <BillingForm form={billingForm} setForm={setBillingForm} />
                </Card>

                <Card className="p-6">
                  <EscalationForm form={escalationForm} setForm={setEscalationForm} />
                </Card>

                <Card className="p-6">
                  <ARRuleForm form={arForm} setForm={setArForm} />
                </Card>

                {ageingBuckets.length > 0 && (
                  <Card className="p-6">
                    <SectionHeader title="Ageing Buckets (scope-level)" />
                    <DataTable
                      loading={false}
                      data={ageingBuckets}
                      columns={[
                        { key: "label", label: "Label" },
                        { key: "from_days", label: "From Days" },
                        { key: "to_days", label: "To Days" },
                        { key: "sort_order", label: "Sort" },
                      ]}
                    />
                  </Card>
                )}

                <div className="flex justify-end">
                  <Button type="submit" loading={saving}>
                    Save Lease Rules
                  </Button>
                </div>
              </>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
