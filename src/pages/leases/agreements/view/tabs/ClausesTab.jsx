import { useState, useEffect, useCallback } from "react";
import {
  RefreshCw, FileX, Building2, Shield, ShieldCheck, Gavel,
  ChevronDown, ChevronUp, BookOpen, Settings2,
} from "lucide-react";
import toast from "react-hot-toast";
import { clausesAPI, clauseUsagesAPI } from "../../../../../services/api";
import Button from "../../../../../components/ui/Button";
import Input from "../../../../../components/ui/Input";
import Select from "../../../../../components/ui/Select";
import Card from "../../../../../components/ui/Card";

// ── Color map ─────────────────────────────────────────────────────────────────
const COLORS = {
  red:    { hdr: "bg-red-50 border-red-100",      icon: "bg-red-100 text-red-600" },
  blue:   { hdr: "bg-blue-50 border-blue-100",    icon: "bg-blue-100 text-blue-600" },
  purple: { hdr: "bg-purple-50 border-purple-100", icon: "bg-purple-100 text-purple-600" },
  amber:  { hdr: "bg-amber-50 border-amber-100",  icon: "bg-amber-100 text-amber-600" },
  teal:   { hdr: "bg-teal-50 border-teal-100",    icon: "bg-teal-100 text-teal-600" },
  gray:   { hdr: "bg-gray-50 border-gray-100",    icon: "bg-gray-100 text-gray-600" },
};

// ── Clause types config ───────────────────────────────────────────────────────
const CLAUSE_TYPES = [
  { key: "TERMINATION", label: "Termination & Early Exit",   icon: FileX,        color: "red" },
  { key: "RENEWAL",     label: "Renewal Option",             icon: RefreshCw,    color: "blue" },
  { key: "SUBLETTING",  label: "Sub-letting & Signage",      icon: Building2,    color: "purple" },
  { key: "EXCLUSIVITY", label: "Exclusivity & Non-Compete",  icon: Shield,       color: "amber" },
  { key: "INSURANCE",   label: "Insurance & Reinstatement",  icon: ShieldCheck,  color: "teal" },
  { key: "DISPUTE",     label: "Dispute Resolution",         icon: Gavel,        color: "gray" },
];

const DEFAULT_TYPE_STATE = {
  usageId: null, clauseId: "", active: true, sectionId: "",
  overrides: {}, masterConfig: {}, bodyText: "", saving: false,
};

const DEFAULT_GENERAL_ROW = () => ({
  usageId: null, clauseId: "", active: true, sectionId: "",
  bodyText: "", saving: false,
});

// ── Shared UI helpers ─────────────────────────────────────────────────────────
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

function SubLabel({ children }) {
  return <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{children}</p>;
}

function Textarea({ label, value, onChange, rows = 3, placeholder }) {
  return (
    <div>
      {label && <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>}
      <textarea
        rows={rows}
        value={value || ""}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
      />
    </div>
  );
}

// ── Select options ────────────────────────────────────────────────────────────
const PENALTY_OPTIONS = [
  { value: "", label: "None" },
  { value: "MONTHS_RENT", label: "Months of Rent" },
  { value: "FIXED_AMOUNT", label: "Fixed Amount" },
  { value: "PERCENTAGE_REMAINING", label: "% of Remaining Rent" },
  { value: "DEPOSIT_FORFEITURE", label: "Deposit Forfeiture" },
];
const SUBLET_PERM_OPTIONS = [
  { value: "PROHIBITED", label: "Prohibited" },
  { value: "PERMITTED", label: "Permitted" },
  { value: "WITH_APPROVAL", label: "Permitted with Landlord Approval" },
];
const RADIUS_OPTIONS = [
  { value: "Within Property", label: "Within Property" },
  { value: "Floor", label: "Same Floor" },
  { value: "Building", label: "Entire Building" },
  { value: "Campus", label: "Entire Campus" },
];
const RESTORE_OPTIONS = [
  { value: "ORIGINAL", label: "Original Condition" },
  { value: "BROOM_CLEAN", label: "Broom Clean" },
  { value: "AS_IS", label: "As-Is" },
  { value: "IMPROVED", label: "Improved Condition" },
];
const DISPUTE_OPTIONS = [
  { value: "MEDIATION", label: "Mediation" },
  { value: "ARBITRATION", label: "Arbitration" },
  { value: "LITIGATION", label: "Litigation" },
  { value: "MED_ARB", label: "Mediation then Arbitration" },
  { value: "NEGOTIATION", label: "Negotiation" },
];
const AREA_UNIT_OPTIONS = [
  { value: "SQFT", label: "sq ft" },
  { value: "SQM", label: "sq m" },
];

// ── Per-type override forms ───────────────────────────────────────────────────
function TerminationOverrides({ ov, set }) {
  const hasPenalty = (type) => type && type !== "DEPOSIT_FORFEITURE";
  return (
    <div className="space-y-4">
      <SubLabel>Tenant Early Exit</SubLabel>
      <Toggle
        label="Tenant early exit permitted"
        checked={ov.tenant_early_exit_permitted}
        onChange={(e) => set({ tenant_early_exit_permitted: e.target.checked })}
      />
      {ov.tenant_early_exit_permitted && (
        <div className="ml-[52px] grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Notice Period (days)" type="number" value={ov.tenant_notice_days ?? ""} onChange={(e) => set({ tenant_notice_days: e.target.value })} />
          <Select label="Penalty Type" value={ov.tenant_penalty_type || ""} onChange={(e) => set({ tenant_penalty_type: e.target.value })} options={PENALTY_OPTIONS} />
          {hasPenalty(ov.tenant_penalty_type) && (
            <Input label="Penalty Value" type="number" value={ov.tenant_penalty_value ?? ""} onChange={(e) => set({ tenant_penalty_value: e.target.value })} />
          )}
          <div className="sm:col-span-2">
            <Textarea label="Exit Conditions" value={ov.tenant_exit_conditions} onChange={(e) => set({ tenant_exit_conditions: e.target.value })} rows={2} />
          </div>
        </div>
      )}

      <div className="pt-3 border-t border-gray-100 space-y-3">
        <SubLabel>Landlord Early Termination</SubLabel>
        <Toggle
          label="Landlord early termination permitted"
          checked={ov.landlord_early_termination_permitted}
          onChange={(e) => set({ landlord_early_termination_permitted: e.target.checked })}
        />
        {ov.landlord_early_termination_permitted && (
          <div className="ml-[52px] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Notice Period (days)" type="number" value={ov.landlord_notice_days ?? ""} onChange={(e) => set({ landlord_notice_days: e.target.value })} />
            <Select label="Compensation Type" value={ov.landlord_compensation_type || ""} onChange={(e) => set({ landlord_compensation_type: e.target.value })} options={PENALTY_OPTIONS} />
            {hasPenalty(ov.landlord_compensation_type) && (
              <Input label="Compensation Value" type="number" value={ov.landlord_compensation_value ?? ""} onChange={(e) => set({ landlord_compensation_value: e.target.value })} />
            )}
            <Toggle label="Relocation assistance provided" checked={ov.landlord_relocation_assistance} onChange={(e) => set({ landlord_relocation_assistance: e.target.checked })} />
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-gray-100 space-y-3">
        <SubLabel>Break Clause</SubLabel>
        <Toggle
          label="Break clause enabled"
          hint="Allows either party to exit at a pre-defined date"
          checked={ov.break_clause_enabled}
          onChange={(e) => set({ break_clause_enabled: e.target.checked })}
        />
        {ov.break_clause_enabled && (
          <div className="ml-[52px] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Break Date" type="date" value={ov.break_date || ""} onChange={(e) => set({ break_date: e.target.value })} />
            <Input label="Break Notice (days)" type="number" value={ov.break_notice_days ?? ""} onChange={(e) => set({ break_notice_days: e.target.value })} />
            <Select label="Break Penalty Type" value={ov.break_penalty_type || ""} onChange={(e) => set({ break_penalty_type: e.target.value })} options={PENALTY_OPTIONS} />
            {hasPenalty(ov.break_penalty_type) && (
              <Input label="Break Penalty Value" type="number" value={ov.break_penalty ?? ""} onChange={(e) => set({ break_penalty: e.target.value })} />
            )}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input label="Cure Period — Termination for Cause (days)" type="number" value={ov.cure_period_days ?? ""} onChange={(e) => set({ cure_period_days: e.target.value })} />
      </div>
      <Textarea label="Termination Clause Text" value={ov.termination_clause} onChange={(e) => set({ termination_clause: e.target.value })} rows={4} />
    </div>
  );
}

function RenewalOverrides({ ov, set }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Pre-Renewal Notice (days)" type="number" value={ov.pre_renewal_notice_days ?? ""} onChange={(e) => set({ pre_renewal_notice_days: e.target.value })} />
        <Input label="Max Renewal Cycles" type="number" value={ov.max_renewal_cycles ?? ""} onChange={(e) => set({ max_renewal_cycles: e.target.value })} />
      </div>
      <Toggle
        label="Auto-renewal enabled"
        hint="Lease renews automatically unless notice is given before the deadline"
        checked={ov.auto_renewal_enabled}
        onChange={(e) => set({ auto_renewal_enabled: e.target.checked })}
      />
      {ov.auto_renewal_enabled && (
        <div className="ml-[52px]">
          <Input label="Auto-Renewal Term (months)" type="number" value={ov.auto_renewal_term_months ?? ""} onChange={(e) => set({ auto_renewal_term_months: e.target.value })} />
        </div>
      )}
      <Textarea label="Renewal Notes" value={ov.renewal_notes} onChange={(e) => set({ renewal_notes: e.target.value })} rows={3} />
    </div>
  );
}

function SublettingOverrides({ ov, set }) {
  return (
    <div className="space-y-4">
      <SubLabel>Sub-letting</SubLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select label="Sub-letting Permission" value={ov.sublet_permission || "PROHIBITED"} onChange={(e) => set({ sublet_permission: e.target.value })} options={SUBLET_PERM_OPTIONS} />
        {ov.sublet_permission !== "PROHIBITED" && (
          <Input label="Max Sub-let Area (%)" type="number" value={ov.max_sublet_percentage ?? ""} onChange={(e) => set({ max_sublet_percentage: e.target.value })} />
        )}
      </div>
      {ov.sublet_permission !== "PROHIBITED" && (
        <Textarea label="Sub-letting Restrictions" value={ov.sublet_restrictions} onChange={(e) => set({ sublet_restrictions: e.target.value })} rows={2} />
      )}

      <div className="pt-3 border-t border-gray-100 space-y-3">
        <SubLabel>Signage</SubLabel>
        <Toggle label="Signage permitted" checked={ov.signage_permitted} onChange={(e) => set({ signage_permitted: e.target.checked })} />
        {ov.signage_permitted && (
          <>
            <Toggle label="Landlord approval required for signage" checked={ov.signage_approval_required} onChange={(e) => set({ signage_approval_required: e.target.checked })} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-end gap-2">
                <Input label="Max Signage Area" type="number" value={ov.signage_area_sqft ?? ""} onChange={(e) => set({ signage_area_sqft: e.target.value })} />
                <Select label=" " value={ov.signage_area_unit || "SQFT"} onChange={(e) => set({ signage_area_unit: e.target.value })} options={AREA_UNIT_OPTIONS} />
              </div>
              <Input label="Cost Responsibility" value={ov.signage_cost_responsibility || ""} onChange={(e) => set({ signage_cost_responsibility: e.target.value })} />
            </div>
            <Textarea label="Permitted Signage Locations" value={ov.signage_locations} onChange={(e) => set({ signage_locations: e.target.value })} rows={2} />
          </>
        )}
      </div>
    </div>
  );
}

function ExclusivityOverrides({ ov, set }) {
  return (
    <div className="space-y-4">
      <Toggle
        label="Exclusive use granted"
        hint="Landlord agrees not to lease nearby space to a direct competitor"
        checked={ov.exclusive_use_granted}
        onChange={(e) => set({ exclusive_use_granted: e.target.checked })}
      />
      {ov.exclusive_use_granted && (
        <div className="ml-[52px] grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Exclusive Category" value={ov.exclusive_category || ""} onChange={(e) => set({ exclusive_category: e.target.value })} placeholder="e.g. Café and light food service" />
          <Select label="Exclusivity Radius" value={ov.exclusive_radius || "Within Property"} onChange={(e) => set({ exclusive_radius: e.target.value })} options={RADIUS_OPTIONS} />
          <div className="sm:col-span-2">
            <Textarea label="Exceptions to Exclusivity" value={ov.exclusive_exceptions} onChange={(e) => set({ exclusive_exceptions: e.target.value })} rows={2} />
          </div>
        </div>
      )}

      <div className="pt-3 border-t border-gray-100 space-y-3">
        <Toggle label="Non-compete clause enabled" checked={ov.non_compete_enabled} onChange={(e) => set({ non_compete_enabled: e.target.checked })} />
        {ov.non_compete_enabled && (
          <div className="ml-[52px] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Duration After Lease End (months)" type="number" value={ov.non_compete_duration_months ?? ""} onChange={(e) => set({ non_compete_duration_months: e.target.value })} />
            <Input label="Radius (km)" type="number" value={ov.non_compete_radius_km ?? ""} onChange={(e) => set({ non_compete_radius_km: e.target.value })} />
            <div className="sm:col-span-2">
              <Textarea label="Non-Compete Scope" value={ov.non_compete_scope} onChange={(e) => set({ non_compete_scope: e.target.value })} rows={2} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InsuranceOverrides({ ov, set }) {
  return (
    <div className="space-y-4">
      <SubLabel>Reinstatement on Exit</SubLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select label="Required Exit Condition" value={ov.restore_condition || "ORIGINAL"} onChange={(e) => set({ restore_condition: e.target.value })} options={RESTORE_OPTIONS} />
        <Input label="Reinstatement Timeline (days)" type="number" value={ov.reinstatement_timeline_days ?? ""} onChange={(e) => set({ reinstatement_timeline_days: e.target.value })} />
      </div>
      <Textarea label="Reinstatement Details" value={ov.restore_details} onChange={(e) => set({ restore_details: e.target.value })} rows={2} />

      <div className="pt-3 border-t border-gray-100 space-y-3">
        <SubLabel>Insurance Requirements</SubLabel>
        <Toggle label="Public liability insurance required" checked={ov.public_liability_required} onChange={(e) => set({ public_liability_required: e.target.checked })} />
        {ov.public_liability_required && (
          <div className="ml-[52px] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Min Coverage Amount" type="number" value={ov.public_liability_coverage ?? ""} onChange={(e) => set({ public_liability_coverage: e.target.value })} />
            <Input label="Currency" value={ov.public_liability_currency || "INR"} onChange={(e) => set({ public_liability_currency: e.target.value })} />
          </div>
        )}
        <Toggle label="Property / contents insurance required" checked={ov.property_insurance_required} onChange={(e) => set({ property_insurance_required: e.target.checked })} />
        {ov.property_insurance_required && (
          <div className="ml-[52px]">
            <Input label="Min Property Coverage Amount" type="number" value={ov.property_insurance_coverage ?? ""} onChange={(e) => set({ property_insurance_coverage: e.target.value })} />
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Toggle label="Landlord named as additional insured" checked={ov.landlord_additional_insured} onChange={(e) => set({ landlord_additional_insured: e.target.checked })} />
          <Toggle label="Proof of insurance required" checked={ov.proof_required} onChange={(e) => set({ proof_required: e.target.checked })} />
          {ov.proof_required && (
            <Input label="Proof Frequency" value={ov.proof_frequency || "Annual"} onChange={(e) => set({ proof_frequency: e.target.value })} />
          )}
        </div>
        <Textarea label="Indemnity Notes" value={ov.indemnity_notes} onChange={(e) => set({ indemnity_notes: e.target.value })} rows={2} />
      </div>
    </div>
  );
}

function DisputeOverrides({ ov, set }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select label="Dispute Mechanism" value={ov.dispute_mechanism || "MEDIATION"} onChange={(e) => set({ dispute_mechanism: e.target.value })} options={DISPUTE_OPTIONS} />
        <Input label="Governing Law (Country)" value={ov.governing_law_country || ""} onChange={(e) => set({ governing_law_country: e.target.value })} placeholder="India" />
        <Input label="Governing Law (State)" value={ov.governing_law_state || ""} onChange={(e) => set({ governing_law_state: e.target.value })} placeholder="Maharashtra" />
        <Input label="Jurisdiction Court" value={ov.jurisdiction_court || ""} onChange={(e) => set({ jurisdiction_court: e.target.value })} placeholder="Courts of Mumbai" />
      </div>
      <Toggle
        label="Exclusive jurisdiction"
        hint="Disputes must be brought only in the specified court"
        checked={ov.exclusive_jurisdiction}
        onChange={(e) => set({ exclusive_jurisdiction: e.target.checked })}
      />
      {(ov.dispute_mechanism === "ARBITRATION" || ov.dispute_mechanism === "MED_ARB") && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <Input label="Arbitration Seat (City)" value={ov.arbitration_seat || ""} onChange={(e) => set({ arbitration_seat: e.target.value })} />
          <Input label="Arbitration Language" value={ov.arbitration_language || "English"} onChange={(e) => set({ arbitration_language: e.target.value })} />
          <Input label="Number of Arbitrators" type="number" value={ov.number_of_arbitrators ?? ""} onChange={(e) => set({ number_of_arbitrators: e.target.value })} />
          <Input label="Arbitration Institution" value={ov.arbitration_institution || ""} onChange={(e) => set({ arbitration_institution: e.target.value })} placeholder="ICC, SIAC, DIAC..." />
        </div>
      )}
      {(ov.dispute_mechanism === "MEDIATION" || ov.dispute_mechanism === "MED_ARB") && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <Toggle label="Mediation required before further proceedings" checked={ov.mediation_required_first} onChange={(e) => set({ mediation_required_first: e.target.checked })} />
          <Input label="Mediation Period (days)" type="number" value={ov.mediation_period_days ?? ""} onChange={(e) => set({ mediation_period_days: e.target.value })} />
        </div>
      )}
      <Textarea label="Dispute Resolution Summary" value={ov.dispute_summary} onChange={(e) => set({ dispute_summary: e.target.value })} rows={3} />
    </div>
  );
}

// ── TypeCard ──────────────────────────────────────────────────────────────────
function TypeCard({ typeKey, label, icon: Icon, color, state, clauses, sectionOptions, hasStructure, onUpdate, onOverride, onSave }) {
  const [open, setOpen] = useState(true);
  const [showOverrides, setShowOverrides] = useState(false);
  const c = COLORS[color] ?? COLORS.gray;

  const clauseOptions = [
    { value: "", label: "— No clause selected —" },
    ...clauses.map((cl) => ({
      value: String(cl.id),
      label: `${cl.title} (${cl.version_label || "v1.0"})`,
    })),
  ];

  const masterCount = Object.values(state.masterConfig || {}).filter(
    (v) => v !== null && v !== undefined && v !== ""
  ).length;

  const overrideCount = Object.keys(state.overrides || {}).filter((k) => {
    const v = state.overrides[k];
    return v !== null && v !== undefined && v !== "" && v !== false;
  }).length;

  const handleClauseChange = (e) => {
    onUpdate({ clauseId: e.target.value, overrides: {}, masterConfig: {} });
    setShowOverrides(false);
  };

  const renderOverrides = () => {
    const ov = state.overrides || {};
    const set = onOverride;
    switch (typeKey) {
      case "TERMINATION": return <TerminationOverrides ov={ov} set={set} />;
      case "RENEWAL":     return <RenewalOverrides ov={ov} set={set} />;
      case "SUBLETTING":  return <SublettingOverrides ov={ov} set={set} />;
      case "EXCLUSIVITY": return <ExclusivityOverrides ov={ov} set={set} />;
      case "INSURANCE":   return <InsuranceOverrides ov={ov} set={set} />;
      case "DISPUTE":     return <DisputeOverrides ov={ov} set={set} />;
      default: return null;
    }
  };

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`w-full flex items-center justify-between px-5 py-3 border-b ${c.hdr} transition-colors`}
      >
        <div className="flex items-center gap-2.5">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${c.icon}`}>
            <Icon className="w-4 h-4" />
          </div>
          <span className="text-sm font-semibold text-gray-700">{label}</span>
          {state.clauseId ? (
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              state.active ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"
            }`}>
              {state.active ? "Active" : "Inactive"}
            </span>
          ) : (
            <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-400">
              Not configured
            </span>
          )}
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>

      {open && (
        <div className="px-5 py-4 space-y-4">
          {/* Clause + Section selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Master Clause"
              value={state.clauseId}
              onChange={handleClauseChange}
              options={clauseOptions}
            />
            {hasStructure && (
              <Select
                label="Agreement Section"
                value={state.sectionId}
                onChange={(e) => onUpdate({ sectionId: e.target.value })}
                options={[{ value: "", label: "— None —" }, ...sectionOptions]}
              />
            )}
          </div>

          {/* Active toggle */}
          {state.clauseId && (
            <Toggle
              label="Clause active for this agreement"
              hint="Inactive clauses are excluded from legal config seeding"
              checked={state.active}
              onChange={(e) => onUpdate({ active: e.target.checked })}
            />
          )}

          {/* Master defaults info bar */}
          {state.clauseId && masterCount > 0 && (
            <div className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 border border-gray-100 rounded-lg px-3 py-2">
              <Settings2 className="w-3.5 h-3.5 shrink-0 text-gray-400" />
              <span>{masterCount} default{masterCount !== 1 ? "s" : ""} inherited from master clause</span>
              {overrideCount > 0 && (
                <span className="text-emerald-600 font-medium">
                  · {overrideCount} overridden for this agreement
                </span>
              )}
            </div>
          )}

          {/* No active clauses of this type */}
          {clauses.length === 0 && (
            <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
              No active {label.toLowerCase()} clauses in the library yet. Create one in the Clause Library first.
            </p>
          )}

          {/* Override fields toggle */}
          {state.clauseId && (
            <button
              type="button"
              onClick={() => setShowOverrides((p) => !p)}
              className="flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-800"
            >
              {showOverrides ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {showOverrides ? "Hide" : "Customize"} override fields
            </button>
          )}

          {/* Override form */}
          {state.clauseId && showOverrides && (
            <div className="border border-gray-100 rounded-lg p-4 bg-gray-50/40 space-y-4">
              {renderOverrides()}
              <Textarea
                label="Custom Clause Text (optional — overrides master version text for PDF)"
                value={state.bodyText}
                onChange={(e) => onUpdate({ bodyText: e.target.value })}
                rows={4}
                placeholder="Leave blank to use the master clause version text"
              />
            </div>
          )}

          {/* Save row */}
          <div className="flex items-center justify-between pt-1">
            {state.usageId && !state.clauseId && (
              <p className="text-xs text-gray-400">Saving without a clause will remove the existing mapping.</p>
            )}
            <div className="ml-auto">
              <Button
                type="button"
                onClick={onSave}
                loading={state.saving}
                variant="primary"
                size="sm"
              >
                {state.usageId
                  ? "Update"
                  : state.clauseId
                    ? "Map Clause"
                    : "Skip"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

// ── General clause row ────────────────────────────────────────────────────────
function GeneralClauseRow({ row, index, clauses, sectionOptions, hasStructure, onChange, onSave, onRemove }) {
  const clauseOptions = [
    { value: "", label: "— Select clause —" },
    ...clauses.map((cl) => ({ value: String(cl.id), label: cl.title })),
  ];
  return (
    <div className="border border-gray-200 rounded-lg p-4 space-y-3 bg-white">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">General Clause {index + 1}</span>
        <button type="button" onClick={onRemove} className="text-xs text-red-500 hover:text-red-700">Remove</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Select label="Clause" value={row.clauseId} onChange={(e) => onChange({ clauseId: e.target.value })} options={clauseOptions} />
        {hasStructure && (
          <Select
            label="Agreement Section"
            value={row.sectionId}
            onChange={(e) => onChange({ sectionId: e.target.value })}
            options={[{ value: "", label: "— None —" }, ...sectionOptions]}
          />
        )}
      </div>
      {row.clauseId && (
        <>
          <Toggle
            label="Clause active for this agreement"
            checked={row.active}
            onChange={(e) => onChange({ active: e.target.checked })}
          />
          <Textarea
            label="Custom Clause Text (optional — overrides master version text for PDF)"
            value={row.bodyText}
            onChange={(e) => onChange({ bodyText: e.target.value })}
            rows={3}
            placeholder="Leave blank to use the master clause version text"
          />
        </>
      )}
      <div className="flex justify-end">
        <Button type="button" onClick={onSave} loading={row.saving} variant="primary" size="sm">
          {row.usageId ? "Update" : row.clauseId ? "Add Clause" : "Skip"}
        </Button>
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────
export default function ClausesTab({ agreementId, sectionOptions = [], hasStructure = false }) {
  const [allClauses, setAllClauses] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [typeStates, setTypeStates] = useState(
    Object.fromEntries(CLAUSE_TYPES.map(({ key }) => [key, { ...DEFAULT_TYPE_STATE }]))
  );
  const [generalRows, setGeneralRows] = useState([DEFAULT_GENERAL_ROW()]);

  const loadData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [clausesRes, usagesRes] = await Promise.all([
        clausesAPI.list({ status: "ACTIVE" }),
        clauseUsagesAPI.byAgreement(agreementId),
      ]);
      const clauses = clausesRes?.results || clausesRes || [];
      const usages = usagesRes?.results || usagesRes || [];
      setAllClauses(clauses);

      const newStates = {};
      CLAUSE_TYPES.forEach(({ key }) => {
        const usage = usages.find((u) => u.clause_type === key);
        newStates[key] = {
          usageId: usage?.id || null,
          clauseId: usage?.clause ? String(usage.clause) : "",
          active: usage?.active ?? true,
          sectionId: usage?.section ? String(usage.section) : "",
          overrides: usage?.custom_config || {},
          masterConfig: usage?.master_config || {},
          bodyText: usage?.custom_body_text || "",
          saving: false,
        };
      });
      setTypeStates(newStates);

      // Load GENERAL clause usages
      const generalUsages = usages.filter((u) => u.clause_type === "GENERAL");
      setGeneralRows(
        generalUsages.length > 0
          ? generalUsages.map((u) => ({
              usageId: u.id,
              clauseId: u.clause ? String(u.clause) : "",
              active: u.active ?? true,
              sectionId: u.section ? String(u.section) : "",
              bodyText: u.custom_body_text || "",
              saving: false,
            }))
          : [DEFAULT_GENERAL_ROW()]
      );
    } catch {
      toast.error("Failed to load clause data");
    } finally {
      setLoadingData(false);
    }
  }, [agreementId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateType = (key, patch) =>
    setTypeStates((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }));

  const handleSave = async (key) => {
    const state = typeStates[key];
    updateType(key, { saving: true });
    try {
      if (!state.clauseId) {
        if (state.usageId) {
          await clauseUsagesAPI.delete(state.usageId);
          updateType(key, { usageId: null, saving: false, overrides: {}, masterConfig: {} });
          toast.success("Clause removed");
        } else {
          updateType(key, { saving: false });
        }
        return;
      }

      const payload = {
        clause: parseInt(state.clauseId, 10),
        active: state.active,
        section: state.sectionId ? parseInt(state.sectionId, 10) : null,
        custom_config: state.overrides,
        custom_body_text: state.bodyText || "",
      };

      if (state.usageId) {
        await clauseUsagesAPI.update(state.usageId, payload);
        toast.success("Clause updated");
      } else {
        const res = await clauseUsagesAPI.create({
          ...payload,
          agreement: parseInt(agreementId, 10),
        });
        updateType(key, { usageId: res.id });
        toast.success("Clause mapped");
      }
      await loadData();
    } catch (err) {
      toast.error(err?.message || "Failed to save");
    } finally {
      updateType(key, { saving: false });
    }
  };

  const updateGeneralRow = (index, patch) =>
    setGeneralRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  const handleGeneralSave = async (index) => {
    const row = generalRows[index];
    updateGeneralRow(index, { saving: true });
    try {
      if (!row.clauseId) {
        if (row.usageId) {
          await clauseUsagesAPI.delete(row.usageId);
          setGeneralRows((prev) => {
            const next = prev.filter((_, i) => i !== index);
            return next.length ? next : [DEFAULT_GENERAL_ROW()];
          });
          toast.success("Clause removed");
        } else {
          updateGeneralRow(index, { saving: false });
        }
        return;
      }
      const payload = {
        clause: parseInt(row.clauseId, 10),
        active: row.active,
        section: row.sectionId ? parseInt(row.sectionId, 10) : null,
        custom_config: {},
        custom_body_text: row.bodyText || "",
      };
      if (row.usageId) {
        await clauseUsagesAPI.update(row.usageId, payload);
        toast.success("Clause updated");
      } else {
        const res = await clauseUsagesAPI.create({ ...payload, agreement: parseInt(agreementId, 10) });
        updateGeneralRow(index, { usageId: res.id });
        toast.success("Clause added");
      }
      await loadData();
    } catch (err) {
      toast.error(err?.message || "Failed to save");
      updateGeneralRow(index, { saving: false });
    }
  };

  const handleGeneralRemove = async (index) => {
    const row = generalRows[index];
    if (row.usageId) {
      try {
        await clauseUsagesAPI.delete(row.usageId);
        toast.success("Clause removed");
      } catch (err) {
        toast.error(err?.message || "Failed to remove");
        return;
      }
    }
    setGeneralRows((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length ? next : [DEFAULT_GENERAL_ROW()];
    });
  };

  if (loadingData) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm">
        <BookOpen className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
        <div>
          <p className="font-medium text-blue-800">Clause templates seed this agreement's legal terms</p>
          <p className="text-blue-700 text-xs mt-0.5">
            Select a master clause for each clause type — defaults are inherited from the library automatically.
            Expand override fields to customize specific terms for this agreement only.
          </p>
        </div>
      </div>

      {CLAUSE_TYPES.map(({ key, label, icon, color }) => (
        <TypeCard
          key={key}
          typeKey={key}
          label={label}
          icon={icon}
          color={color}
          state={typeStates[key]}
          clauses={allClauses.filter((c) => c.clause_type === key)}
          sectionOptions={sectionOptions}
          hasStructure={hasStructure}
          onUpdate={(patch) => updateType(key, patch)}
          onOverride={(patch) =>
            setTypeStates((prev) => ({
              ...prev,
              [key]: {
                ...prev[key],
                overrides: { ...prev[key].overrides, ...patch },
              },
            }))
          }
          onSave={() => handleSave(key)}
        />
      ))}

      {/* ── General Clauses ─────────────────────────────────────────────── */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b bg-gray-50 border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-gray-100 text-gray-600">
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="text-sm font-semibold text-gray-700">General Clauses</span>
            <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-500">
              {generalRows.filter((r) => r.usageId).length} active
            </span>
          </div>
        </div>
        <div className="px-5 py-4 space-y-3">
          {generalRows.map((row, index) => (
            <GeneralClauseRow
              key={row.usageId || `new-${index}`}
              row={row}
              index={index}
              clauses={allClauses.filter((c) => c.clause_type === "GENERAL")}
              sectionOptions={sectionOptions}
              hasStructure={hasStructure}
              onChange={(patch) => updateGeneralRow(index, patch)}
              onSave={() => handleGeneralSave(index)}
              onRemove={() => handleGeneralRemove(index)}
            />
          ))}
          {allClauses.filter((c) => c.clause_type === "GENERAL").length === 0 && (
            <p className="text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
              No general clauses in the library yet. Create one in the Clause Library first.
            </p>
          )}
          <button
            type="button"
            onClick={() => setGeneralRows((prev) => [...prev, DEFAULT_GENERAL_ROW()])}
            className="text-xs text-emerald-600 hover:text-emerald-700 font-medium"
          >
            + Add another general clause
          </button>
        </div>
      </Card>
    </div>
  );
}
