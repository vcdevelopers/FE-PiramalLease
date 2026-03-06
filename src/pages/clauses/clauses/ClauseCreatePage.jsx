import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FileText } from "lucide-react";
import { clausesAPI, clauseCategoriesAPI } from "../../../services/api";
import PageHeader from "../../../components/ui/PageHeader";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";
import Card from "../../../components/ui/Card";

// ── Static options ──────────────────────────────────────────────────────────
const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "ACTIVE", label: "Active" },
];
const APPLIES_OPTIONS = [
  { value: "ALL", label: "All" },
  { value: "COMMERCIAL", label: "Commercial" },
  { value: "RESIDENTIAL", label: "Residential" },
];
const CLAUSE_TYPE_OPTIONS = [
  { value: "GENERAL",     label: "General" },
  { value: "TERMINATION", label: "Termination & Early Exit" },
  { value: "RENEWAL",     label: "Renewal Option" },
  { value: "SUBLETTING",  label: "Subletting & Signage" },
  { value: "EXCLUSIVITY", label: "Exclusivity & Non-Compete" },
  { value: "INSURANCE",   label: "Insurance & Reinstatement" },
  { value: "DISPUTE",     label: "Dispute Resolution" },
];

// ── Default configs per type (key defaults only) ────────────────────────────
const TYPE_DEFAULTS = {
  TERMINATION: {
    tenant_early_exit_permitted: false,
    tenant_notice_days: 90,
    tenant_penalty_type: "",
    tenant_penalty_value: null,
    landlord_early_termination_permitted: false,
    landlord_notice_days: 180,
    cure_period_days: 30,
  },
  RENEWAL: {
    pre_renewal_notice_days: 120,
    auto_renewal_enabled: false,
    auto_renewal_term_months: null,
    max_renewal_cycles: 3,
    renewal_notes: "",
  },
  SUBLETTING: {
    sublet_permission: "PROHIBITED",
    max_sublet_percentage: null,
    signage_permitted: true,
    signage_approval_required: true,
  },
  EXCLUSIVITY: {
    exclusive_use_granted: false,
    exclusive_category: "",
    non_compete_enabled: false,
    non_compete_duration_months: null,
  },
  INSURANCE: {
    restore_condition: "ORIGINAL",
    public_liability_required: true,
    public_liability_coverage: null,
    public_liability_currency: "INR",
    proof_required: true,
    proof_frequency: "Annual",
  },
  DISPUTE: {
    dispute_mechanism: "ARBITRATION",
    governing_law_country: "India",
    governing_law_state: "",
    jurisdiction_court: "",
    exclusive_jurisdiction: true,
  },
  GENERAL: {},
};

const SUBLET_PERM_OPTIONS = [
  { value: "PROHIBITED", label: "Prohibited" },
  { value: "PERMITTED", label: "Permitted" },
  { value: "WITH_APPROVAL", label: "With Landlord Approval" },
];
const RESTORE_OPTIONS = [
  { value: "ORIGINAL", label: "Original Condition" },
  { value: "BROOM_CLEAN", label: "Broom Clean" },
  { value: "AS_IS", label: "As-Is" },
  { value: "IMPROVED", label: "Improved Condition" },
];
const PENALTY_OPTIONS = [
  { value: "", label: "None" },
  { value: "MONTHS_RENT", label: "Months of Rent" },
  { value: "FIXED_AMOUNT", label: "Fixed Amount" },
  { value: "PERCENTAGE_REMAINING", label: "% of Remaining Rent" },
  { value: "DEPOSIT_FORFEITURE", label: "Deposit Forfeiture" },
];
const DISPUTE_OPTIONS = [
  { value: "MEDIATION", label: "Mediation" },
  { value: "ARBITRATION", label: "Arbitration" },
  { value: "LITIGATION", label: "Litigation" },
  { value: "MED_ARB", label: "Mediation then Arbitration" },
  { value: "NEGOTIATION", label: "Negotiation" },
];

// ── Type-specific config sub-forms ─────────────────────────────────────────
function TypeConfigForm({ clauseType, config, setConfig }) {
  const set = (k) => (e) => {
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setConfig((p) => ({ ...p, [k]: v === "" ? null : v }));
  };
  const val = (k, fallback = "") => config[k] ?? fallback;

  if (clauseType === "TERMINATION") return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="sm:col-span-2 flex items-center gap-3">
        <input type="checkbox" id="ten_exit" checked={!!val("tenant_early_exit_permitted", false)}
          onChange={set("tenant_early_exit_permitted")}
          className="w-4 h-4 text-emerald-600 rounded" />
        <label htmlFor="ten_exit" className="text-sm text-gray-700">Tenant early exit permitted (default)</label>
      </div>
      <Input label="Tenant Notice Days (default)" type="number" value={val("tenant_notice_days", 90)} onChange={set("tenant_notice_days")} />
      <Select label="Penalty Type (default)" value={val("tenant_penalty_type")} onChange={set("tenant_penalty_type")} options={PENALTY_OPTIONS} />
      <div className="flex items-center gap-3">
        <input type="checkbox" id="ll_term" checked={!!val("landlord_early_termination_permitted", false)}
          onChange={set("landlord_early_termination_permitted")}
          className="w-4 h-4 text-emerald-600 rounded" />
        <label htmlFor="ll_term" className="text-sm text-gray-700">Landlord termination permitted (default)</label>
      </div>
      <Input label="Landlord Notice Days (default)" type="number" value={val("landlord_notice_days", 180)} onChange={set("landlord_notice_days")} />
      <Input label="Cure Period Days (default)" type="number" value={val("cure_period_days", 30)} onChange={set("cure_period_days")} />
    </div>
  );

  if (clauseType === "RENEWAL") return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Input label="Pre-Renewal Notice Days (default)" type="number" value={val("pre_renewal_notice_days", 120)} onChange={set("pre_renewal_notice_days")} />
      <Input label="Max Renewal Cycles (default)" type="number" value={val("max_renewal_cycles", 3)} onChange={set("max_renewal_cycles")} />
      <div className="flex items-center gap-3">
        <input type="checkbox" id="auto_renew" checked={!!val("auto_renewal_enabled", false)}
          onChange={set("auto_renewal_enabled")}
          className="w-4 h-4 text-emerald-600 rounded" />
        <label htmlFor="auto_renew" className="text-sm text-gray-700">Auto-renewal enabled (default)</label>
      </div>
      <Input label="Auto-Renewal Term Months (default)" type="number" value={val("auto_renewal_term_months", "")} onChange={set("auto_renewal_term_months")} />
    </div>
  );

  if (clauseType === "SUBLETTING") return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Select label="Subletting Permission (default)" value={val("sublet_permission", "PROHIBITED")} onChange={set("sublet_permission")} options={SUBLET_PERM_OPTIONS} />
      <Input label="Max Sublet Area % (default)" type="number" value={val("max_sublet_percentage", "")} onChange={set("max_sublet_percentage")} />
      <div className="flex items-center gap-3">
        <input type="checkbox" id="signage" checked={!!val("signage_permitted", true)}
          onChange={set("signage_permitted")}
          className="w-4 h-4 text-emerald-600 rounded" />
        <label htmlFor="signage" className="text-sm text-gray-700">Signage permitted (default)</label>
      </div>
      <div className="flex items-center gap-3">
        <input type="checkbox" id="sig_appr" checked={!!val("signage_approval_required", true)}
          onChange={set("signage_approval_required")}
          className="w-4 h-4 text-emerald-600 rounded" />
        <label htmlFor="sig_appr" className="text-sm text-gray-700">Signage requires approval (default)</label>
      </div>
    </div>
  );

  if (clauseType === "EXCLUSIVITY") return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="flex items-center gap-3">
        <input type="checkbox" id="excl_use" checked={!!val("exclusive_use_granted", false)}
          onChange={set("exclusive_use_granted")}
          className="w-4 h-4 text-emerald-600 rounded" />
        <label htmlFor="excl_use" className="text-sm text-gray-700">Exclusive use granted (default)</label>
      </div>
      <Input label="Exclusive Category (default)" value={val("exclusive_category", "")} onChange={set("exclusive_category")} placeholder="e.g., Café and light food service" />
      <div className="flex items-center gap-3">
        <input type="checkbox" id="non_compete" checked={!!val("non_compete_enabled", false)}
          onChange={set("non_compete_enabled")}
          className="w-4 h-4 text-emerald-600 rounded" />
        <label htmlFor="non_compete" className="text-sm text-gray-700">Non-compete enabled (default)</label>
      </div>
      <Input label="Non-Compete Duration Months (default)" type="number" value={val("non_compete_duration_months", "")} onChange={set("non_compete_duration_months")} />
    </div>
  );

  if (clauseType === "INSURANCE") return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Select label="Required Exit Condition (default)" value={val("restore_condition", "ORIGINAL")} onChange={set("restore_condition")} options={RESTORE_OPTIONS} />
      <div className="flex items-center gap-3">
        <input type="checkbox" id="pub_liab" checked={!!val("public_liability_required", true)}
          onChange={set("public_liability_required")}
          className="w-4 h-4 text-emerald-600 rounded" />
        <label htmlFor="pub_liab" className="text-sm text-gray-700">Public liability required (default)</label>
      </div>
      <Input label="Min Coverage Amount (default)" type="number" value={val("public_liability_coverage", "")} onChange={set("public_liability_coverage")} />
      <Input label="Currency (default)" value={val("public_liability_currency", "INR")} onChange={set("public_liability_currency")} />
      <Input label="Proof Frequency (default)" value={val("proof_frequency", "Annual")} onChange={set("proof_frequency")} placeholder="Annual" />
    </div>
  );

  if (clauseType === "DISPUTE") return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Select label="Dispute Mechanism (default)" value={val("dispute_mechanism", "ARBITRATION")} onChange={set("dispute_mechanism")} options={DISPUTE_OPTIONS} />
      <Input label="Governing Law Country (default)" value={val("governing_law_country", "India")} onChange={set("governing_law_country")} placeholder="India" />
      <Input label="Governing Law State (default)" value={val("governing_law_state", "")} onChange={set("governing_law_state")} placeholder="Maharashtra" />
      <Input label="Jurisdiction Court (default)" value={val("jurisdiction_court", "")} onChange={set("jurisdiction_court")} placeholder="Courts of Mumbai" />
      <div className="flex items-center gap-3">
        <input type="checkbox" id="excl_jur" checked={!!val("exclusive_jurisdiction", true)}
          onChange={set("exclusive_jurisdiction")}
          className="w-4 h-4 text-emerald-600 rounded" />
        <label htmlFor="excl_jur" className="text-sm text-gray-700">Exclusive jurisdiction (default)</label>
      </div>
    </div>
  );

  return null; // GENERAL — no config fields needed
}

// ── Main page ───────────────────────────────────────────────────────────────
export default function ClauseCreatePage({ inModal = false }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);

  const [form, setForm] = useState({
    title: "",
    category: "",
    clause_type: "GENERAL",
    applies_to: "ALL",
    status: "DRAFT",
    initial_body_text: "",
    initial_change_summary: "Initial version",
  });

  const [typeConfig, setTypeConfig] = useState({});

  // Reset type-specific config defaults whenever clause_type changes
  useEffect(() => {
    setTypeConfig({ ...(TYPE_DEFAULTS[form.clause_type] || {}) });
  }, [form.clause_type]);

  useEffect(() => {
    clauseCategoriesAPI.list().then((r) => setCategories(r?.results || r || [])).catch(() => {});
  }, []);

  const setFormField = (field) => (e) =>
    setForm((p) => ({ ...p, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title?.trim()) { toast.error("Title is required"); return; }
    if (!form.category) { toast.error("Category is required"); return; }

    setLoading(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: parseInt(form.category, 10),
        clause_type: form.clause_type,
        applies_to: form.applies_to,
        status: form.status,
        initial_body_text: form.initial_body_text || "",
        initial_change_summary: form.initial_change_summary || "Initial version",
        initial_config: typeConfig,
      };
      const res = await clausesAPI.create(payload);
      toast.success("Clause created");
      navigate(`/clauses/clauses/${res.id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const categoryOptions = categories.map((c) => ({ value: String(c.id), label: c.name }));
  const showTypeConfig = form.clause_type && form.clause_type !== "GENERAL";

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Details */}
      <div className="border-l-2 border-emerald-500 pl-5 py-5 pr-5 rounded-r-lg">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-4 h-4 text-emerald-600" />
          <h4 className="text-sm font-semibold text-gray-700">Clause Details</h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div className="sm:col-span-2">
            <Input label="Title" value={form.title} onChange={setFormField("title")} required />
          </div>
          <Select label="Category" value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            options={categoryOptions} required />
          <Select label="Clause Type" value={form.clause_type}
            onChange={(e) => setForm({ ...form, clause_type: e.target.value })}
            options={CLAUSE_TYPE_OPTIONS} />
          <Select label="Applies To" value={form.applies_to}
            onChange={(e) => setForm({ ...form, applies_to: e.target.value })}
            options={APPLIES_OPTIONS} />
          <Select label="Status" value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            options={STATUS_OPTIONS} />
        </div>
        <div className="mt-4">
          <Input label="Change Summary" value={form.initial_change_summary}
            onChange={setFormField("initial_change_summary")} placeholder="Initial version" />
        </div>
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Clause Body</label>
          <textarea value={form.initial_body_text} onChange={setFormField("initial_body_text")}
            rows={6} placeholder="Enter the clause text..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 resize-y" />
        </div>
      </div>

      {/* Type-specific master defaults */}
      {showTypeConfig && (
        <div className="border-l-2 border-emerald-500 pl-5 py-5 pr-5 bg-gray-50 rounded-r-lg">
          <p className="text-sm font-semibold text-gray-700 mb-1">
            {CLAUSE_TYPE_OPTIONS.find((o) => o.value === form.clause_type)?.label} — Master Defaults
          </p>
          <p className="text-xs text-gray-500 mb-4">
            These values will pre-populate the agreement&apos;s Legal Config when this clause is added.
            Each agreement can override individual fields.
          </p>
          <TypeConfigForm clauseType={form.clause_type} config={typeConfig} setConfig={setTypeConfig} />
        </div>
      )}

      <div className="flex justify-end gap-2 pt-4">
        <Button variant="secondary" type="button" onClick={() => navigate("/clauses/clauses")}>Cancel</Button>
        <Button type="submit" loading={loading}>Create Clause</Button>
      </div>
    </form>
  );

  const wrappedContent = (
    <Card className={inModal ? "p-0 border-0 shadow-none" : "p-6 max-w-4xl"}>
      {formContent}
    </Card>
  );

  if (inModal) return wrappedContent;
  return (
    <div>
      <PageHeader title="Create Clause" backTo="/clauses/clauses" />
      {wrappedContent}
    </div>
  );
}
