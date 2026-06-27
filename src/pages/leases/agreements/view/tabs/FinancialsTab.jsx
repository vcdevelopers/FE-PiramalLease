import { useState } from "react";
import Button from "../../../../../components/ui/Button";
import Input from "../../../../../components/ui/Input";
import Select from "../../../../../components/ui/Select";
import {
  Calendar,
  TrendingUp,
  Building2,
  Shield,
  Receipt,
  IndianRupee,
  Maximize2,
  Clock,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FileText,
  Minus,
} from "lucide-react";
import {
  BILLING_FREQ_OPTIONS,
  CAM_BASIS_OPTIONS,
  CAM_POLICY_SOURCE_OPTIONS,
  calculateLeaseCamOverridePreview,
  calculateAnnualRentFromMonthly,
  ESCALATION_TYPE_OPTIONS,
  INVOICE_RULE_OPTIONS,
  PAYMENT_DUE_OPTIONS,
} from "../constants";

const formatINR = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0) return "\u2014";
  return "\u20B9" + num.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
};

const formatINR2 = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0) return "\u2014";
  return "\u20B9" + num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const StatCard = ({ icon: Icon, label, value, sub, bg, text }) => (
  <div className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3">
    <div className={`w-10 h-10 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
      <Icon className={`w-5 h-5 ${text}`} />
    </div>
    <div className="min-w-0">
      <p className="text-lg font-bold text-gray-800 truncate">{value || "\u2014"}</p>
      <p className="text-xs text-gray-500">{label}</p>
      {sub && <p className="text-[10px] text-gray-400 mt-0.5">{sub}</p>}
    </div>
  </div>
);

const SummaryRow = ({ label, value, bold, negative, className = "" }) => (
  <div className={`flex items-center justify-between py-1.5 ${className}`}>
    <span className={`text-sm ${bold ? "font-semibold text-gray-800" : "text-gray-600"}`}>
      {negative && <Minus className="w-3 h-3 inline mr-1 text-red-400" />}
      {label}
    </span>
    <span className={`text-sm font-mono ${bold ? "font-bold text-emerald-700 text-base" : negative ? "text-red-600" : "text-gray-800"}`}>
      {value}
    </span>
  </div>
);

const SectionBlock = ({ icon: Icon, title, subtitle, badge, children, bg = "" }) => (
  <div className={`border-l-2 border-emerald-500 pl-5 py-5 pr-5 rounded-r-lg ${bg}`}>
    <div className="flex items-center gap-2 mb-1">
      <Icon className="w-4 h-4 text-emerald-600" />
      <h4 className="text-sm font-semibold text-gray-700">{title}</h4>
      {badge && (
        <span className="ml-auto text-[10px] font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
          {badge}
        </span>
      )}
    </div>
    {subtitle && <p className="text-xs text-gray-400 mb-4">{subtitle}</p>}
    {!subtitle && <div className="mb-4" />}
    {children}
  </div>
);

const SubLabel = ({ children }) => (
  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">{children}</p>
);

export default function FinancialsTab({
  form,
  setForm,
  templateOptions,
  onTemplateChange,
  effectiveBaseRentMonthly = null,
  totalAllocatedAreaSqft = null,
  bufferSummary = null,
  onSubmit,
  saving,
}) {
  const set = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.value }));
  const toggle = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.checked }));
  const [showTermSummary, setShowTermSummary] = useState(false);

  const rentMode = form.rent_entry_mode || "RATE";
  const displayedBaseRentMonthly = effectiveBaseRentMonthly ?? form.base_rent_monthly ?? "";
  const annualRent = calculateAnnualRentFromMonthly(displayedBaseRentMonthly);
  const isTemplateDrivenEscalation = !!form.escalation_template;
  const isCamOverride = form.cam_policy_source === "OVERRIDE";
  const camOverridePreview = calculateLeaseCamOverridePreview({
    camPolicySource: form.cam_policy_source,
    camAllocationBasis: form.cam_allocation_basis,
    camPerSqftMonthly: form.cam_per_sqft_monthly,
    camFixedAmountMonthly: form.cam_fixed_amount_monthly,
    camPercentageValue: form.cam_percentage_value,
    camMonthlyTotal: form.cam_monthly_total,
    totalAllocatedAreaSqft,
    effectiveBaseRentMonthly: displayedBaseRentMonthly,
  });

  const bs = bufferSummary;
  const totalBufferConcession = bs
    ? Number(bs.annualPrimaryBufferConcession || 0) + Number(bs.annualExtendedBufferConcession || 0)
    : null;
  const termTotalConcession = bs
    ? Number(bs.termPrimaryBufferConcession || 0) + Number(bs.termExtendedBufferConcession || 0)
    : null;
  const hasBuffer = bs && (bs.primaryBufferDays > 0 || bs.extendedBufferDays > 0);
  const hasTerm = bs && bs.termGrossRent != null && bs.termGrossRent > 0;
  const hasFinancialData = !!(displayedBaseRentMonthly || bs);

  return (
    <form onSubmit={onSubmit} className="space-y-6">

      {/* ── 1. TERM DATES (LeaseTermDates) ─────────────────────────────── */}
      <SectionBlock icon={Calendar} title="Term Dates" badge="LeaseTermDates" subtitle="Lease period, lock-in window, and notice periods.">
        <div className="space-y-5">
          <div>
            <SubLabel>Lease Period</SubLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input label="Commencement Date" type="date" value={form.commencement_date} onChange={set("commencement_date")} />
              <Input label="Expiry Date" type="date" value={form.expiry_date} onChange={set("expiry_date")} />
              <Input label="Term (Months)" type="number" value={form.initial_term_months} onChange={set("initial_term_months")} />
            </div>
          </div>
          <div>
            <SubLabel>Lock-in Period</SubLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input label="Lock-in Start" type="date" value={form.lock_in_start_date} onChange={set("lock_in_start_date")} />
              <Input label="Lock-in End" type="date" value={form.lock_in_end_date} onChange={set("lock_in_end_date")} />
              <Input label="Lock-in (Months)" type="number" value={form.lock_in_months} onChange={set("lock_in_months")} />
            </div>
          </div>
          <div>
            <SubLabel>Notice Periods (days)</SubLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input label="Renewal Notice Days" type="number" value={form.notice_renewal_days} onChange={set("notice_renewal_days")} />
              <Input label="Landlord Notice Days" type="number" value={form.notice_landlord_days} onChange={set("notice_landlord_days")} />
              <Input label="Tenant Notice Days" type="number" value={form.notice_tenant_days} onChange={set("notice_tenant_days")} />
            </div>
          </div>
        </div>
      </SectionBlock>

      {/* ── 2. RENT-FREE & FITOUT (LeaseRentFree) ──────────────────────── */}
      <SectionBlock icon={Clock} title="Rent-Free & Fitout" badge="LeaseRentFree" subtitle="Buffer/rent-free periods and fit-out details." bg="bg-gray-50">
        <div className="space-y-5">
          <div>
            <SubLabel>Buffer / Rent-Free</SubLabel>
            <p className="text-xs text-gray-400 mb-3">
              Primary buffer = 0% charge (fully rent-free). Extended buffer = partial charge. Proration uses actual calendar days per month.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input label="Primary Buffer Days (0% rent)" type="number" value={form.rent_free_days} onChange={set("rent_free_days")} min="0" placeholder="e.g. 75" />
              <Input label="Extended Buffer Days (partial %)" type="number" value={form.extended_buffer_days} onChange={set("extended_buffer_days")} min="0" />
              <Input label="Extended Buffer Charge %" type="number" step="0.01" value={form.extended_buffer_charge_percent} onChange={set("extended_buffer_charge_percent")} min="0" max="100" placeholder="50" />
            </div>
          </div>
          <div>
            <SubLabel>Fit-out Period</SubLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              <Input label="Fitout Start Date" type="date" value={form.fitout_start_date} onChange={set("fitout_start_date")} />
              <Input label="Fitout End Date" type="date" value={form.fitout_end_date} onChange={set("fitout_end_date")} />
              <div className="flex flex-col gap-2 pb-0.5">
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={form.cam_during_fitout} onChange={toggle("cam_during_fitout")} className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                  CAM charged during fitout
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input type="checkbox" checked={form.fitout_completion_cert_required} onChange={toggle("fitout_completion_cert_required")} className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
                  Completion cert required
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Buffer breakdown dashboard */}
        {hasBuffer && (
          <div className="mt-5 bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-4 h-4 text-orange-500" />
              <h4 className="text-sm font-semibold text-gray-700">Buffer Breakdown</h4>
            </div>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {bs.primaryBufferStartDate && (
                <span className="inline-flex items-center gap-1 text-xs bg-red-50 text-red-700 px-2.5 py-1 rounded-full font-medium">
                  Rent-Free Start: {bs.primaryBufferStartDate}
                </span>
              )}
              {bs.primaryBufferEndDate && (
                <>
                  <ArrowRight className="w-3 h-3 text-gray-400" />
                  <span className="inline-flex items-center gap-1 text-xs bg-red-50 text-red-700 px-2.5 py-1 rounded-full font-medium">
                    Rent-Free End: {bs.primaryBufferEndDate}
                  </span>
                </>
              )}
              {bs.firstChargeDate && (
                <>
                  <ArrowRight className="w-3 h-3 text-gray-400" />
                  <span className="inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full font-medium">
                    First Charge: {bs.firstChargeDate}
                  </span>
                </>
              )}
              {bs.fullChargeDate && (
                <>
                  <ArrowRight className="w-3 h-3 text-gray-400" />
                  <span className="inline-flex items-center gap-1 text-xs bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full font-medium">
                    Full Charge: {bs.fullChargeDate}
                  </span>
                </>
              )}
            </div>
            <div className="space-y-2">
              {bs.primaryBufferDays > 0 && (
                <div className="flex items-center justify-between bg-red-50/50 rounded-lg px-4 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Primary Buffer</p>
                    <p className="text-xs text-gray-500">{bs.primaryBufferDays} days @ 0% charge (fully rent-free)</p>
                  </div>
                  <p className="text-sm font-semibold text-red-600">{formatINR(bs.annualPrimaryBufferConcession)} concession</p>
                </div>
              )}
              {bs.extendedBufferDays > 0 && (
                <div className="flex items-center justify-between bg-amber-50/50 rounded-lg px-4 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Extended Buffer</p>
                    <p className="text-xs text-gray-500">{bs.extendedBufferDays} days @ {bs.extendedBufferChargePercent}% charge</p>
                  </div>
                  <p className="text-sm font-semibold text-amber-600">{formatINR(bs.annualExtendedBufferConcession)} concession</p>
                </div>
              )}
              <div className="flex items-center justify-between bg-gray-100 rounded-lg px-4 py-2.5">
                <p className="text-sm font-semibold text-gray-700">Total Buffer Concession</p>
                <p className="text-sm font-bold text-red-700">{formatINR(totalBufferConcession)}</p>
              </div>
            </div>
          </div>
        )}
      </SectionBlock>

      {/* ── 3. BASE RENT & BILLING TERMS (LeaseFinancials) ─────────────── */}
      <SectionBlock icon={IndianRupee} title="Base Rent & Billing Terms" badge="LeaseFinancials" subtitle="Rent entry mode, billing schedule, and currency.">
        {/* Rent Entry Mode toggle */}
        <div className="mb-5">
          <SubLabel>Rent Entry Mode</SubLabel>
          <div className="inline-flex rounded-lg border border-gray-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, rent_entry_mode: "RATE" }))}
              className={`px-4 py-2 text-sm font-medium transition-colors ${rentMode === "RATE" ? "bg-emerald-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
            >
              Rate \u00D7 Area
            </button>
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, rent_entry_mode: "MANUAL" }))}
              className={`px-4 py-2 text-sm font-medium transition-colors border-l border-gray-200 ${rentMode === "MANUAL" ? "bg-emerald-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}
            >
              Manual Monthly Rent
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-1.5">
            {rentMode === "RATE"
              ? "Enter a rate per sqft/month. Monthly base rent is automatically derived from rate \u00D7 allocated area."
              : "Enter monthly base rent directly. Rate per sqft is optional (for reference only)."}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {rentMode === "RATE" ? (
            <>
              <Input label="Rate / Sqft / Month" type="number" step="0.01" value={form.rate_per_sqft_monthly} onChange={set("rate_per_sqft_monthly")} />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Rent (derived)</label>
                <div className="border border-gray-200 bg-gray-50 rounded-lg px-3 py-2 text-sm text-gray-500 h-[38px] flex items-center">
                  {effectiveBaseRentMonthly !== null ? formatINR(effectiveBaseRentMonthly) : <span className="italic text-gray-400">Rate \u00D7 Area</span>}
                </div>
                <p className="text-[10px] text-gray-400 mt-0.5">Set rate + allocate area to compute</p>
              </div>
            </>
          ) : (
            <>
              <Input label="Monthly Base Rent" type="number" step="0.01" value={form.base_rent_monthly} onChange={set("base_rent_monthly")} />
              <Input label="Rate / Sqft (optional)" type="number" step="0.01" value={form.rate_per_sqft_monthly} onChange={set("rate_per_sqft_monthly")} />
            </>
          )}
          <Select label="Billing Frequency" value={form.billing_frequency} onChange={set("billing_frequency")} options={BILLING_FREQ_OPTIONS} />
          <Select label="Payment Due" value={form.payment_due_date} onChange={set("payment_due_date")} options={PAYMENT_DUE_OPTIONS} />
          <Input label="First Rent Due Date" type="date" value={form.first_rent_due_date} onChange={set("first_rent_due_date")} />
          <Input label="Currency" value={form.currency} onChange={set("currency")} />
        </div>

        {/* Financial dashboard */}
        {hasFinancialData && (
          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {rentMode === "RATE" && (
                <StatCard icon={IndianRupee} label="Quoted Rate" value={form.rate_per_sqft_monthly ? `${formatINR(form.rate_per_sqft_monthly)}/sqft` : null} sub="per month" bg="bg-blue-50" text="text-blue-600" />
              )}
              <StatCard icon={IndianRupee} label="Monthly Rent" value={formatINR(displayedBaseRentMonthly)} sub="base rent (gross)" bg="bg-emerald-50" text="text-emerald-600" />
              <StatCard icon={TrendingUp} label="Annual Gross" value={formatINR(annualRent)} sub="12 months" bg="bg-amber-50" text="text-amber-600" />
              <StatCard icon={Maximize2} label="Allocated Area" value={totalAllocatedAreaSqft ? `${Number(totalAllocatedAreaSqft).toLocaleString("en-IN")} sqft` : null} sub="leasable area" bg="bg-purple-50" text="text-purple-600" />
            </div>

            {/* Per-day breakdown (only when buffer is set) */}
            {hasBuffer && (
              <div className="space-y-3">
                <p className="text-xs font-medium text-gray-600">Per-Day Rent Breakdown</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-gray-50 rounded-lg px-4 py-3">
                    <p className="text-xs text-gray-500 mb-0.5">Commencement Month (Gross)</p>
                    <p className="text-lg font-bold text-gray-800">{formatINR2(bs.currentDailyBaseRent)}<span className="text-xs font-normal text-gray-500">/day</span></p>
                    <p className="text-[10px] text-gray-400 mt-1">{formatINR(displayedBaseRentMonthly)} \u00F7 {bs.commencementMonthDays} days</p>
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <p className="text-xs text-gray-600"><span className="font-medium">{bs.commencementRemainingDays} days</span> remaining</p>
                      <p className="text-sm font-semibold text-gray-800">{formatINR2(bs.commencementPartialRent)}</p>
                    </div>
                  </div>
                  <div className="bg-amber-50 rounded-lg px-4 py-3">
                    <p className="text-xs text-gray-500 mb-0.5">First Charge Month</p>
                    <p className="text-lg font-bold text-amber-700">{formatINR2(bs.firstChargeDailyRate)}<span className="text-xs font-normal text-gray-500">/day</span></p>
                    <p className="text-[10px] text-gray-400 mt-1">{formatINR(displayedBaseRentMonthly)} \u00F7 {bs.firstChargeMonthDays} days</p>
                    <div className="mt-2 pt-2 border-t border-amber-200">
                      <p className="text-xs text-gray-600"><span className="font-medium">{bs.firstChargeRemainingDays} days</span> billable</p>
                      <p className="text-sm font-semibold text-amber-800">{formatINR2(bs.firstInvoiceAmount)}</p>
                      <p className="text-[10px] text-gray-400">First invoice (from {bs.firstChargeDate})</p>
                    </div>
                  </div>
                  <div className="bg-emerald-50 rounded-lg px-4 py-3">
                    <p className="text-xs text-gray-500 mb-0.5">Next Full Month</p>
                    <p className="text-lg font-bold text-emerald-700">{formatINR2(bs.nextFullMonthDailyRate)}<span className="text-xs font-normal text-gray-500">/day</span></p>
                    <p className="text-[10px] text-gray-400 mt-1">{formatINR(displayedBaseRentMonthly)} \u00F7 {bs.nextFullMonthDays} days</p>
                    <div className="mt-2 pt-2 border-t border-emerald-200">
                      <p className="text-xs text-gray-600"><span className="font-medium">{bs.nextFullMonthDays} days</span> full cycle</p>
                      <p className="text-sm font-semibold text-emerald-800">{formatINR2(bs.nextCycleAmount)}</p>
                      <p className="text-[10px] text-gray-400">Full month invoice</p>
                    </div>
                  </div>
                </div>
                {bs.annualNetCollectible > 0 && (
                  <div className="flex items-center gap-3 bg-gray-100 rounded-lg px-4 py-2.5">
                    <p className="text-sm text-gray-600">Effective Avg Per-Day (Year 1, after buffer)</p>
                    <p className="text-sm font-bold text-gray-800 ml-auto">{formatINR2(bs.annualNetCollectible / 365)}/day</p>
                  </div>
                )}
              </div>
            )}

            {/* First Year Net Summary */}
            {bs && bs.annualGrossRent != null && (
              <div className="bg-gradient-to-br from-emerald-50 to-white border-2 border-emerald-200 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <h4 className="text-sm font-semibold text-emerald-800">First Year Summary</h4>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-0.5">
                    <SummaryRow label="Annual Gross Rent" value={formatINR(bs.annualGrossRent)} />
                    {bs.annualPrimaryBufferConcession > 0 && (
                      <SummaryRow label={`Primary Buffer (${bs.primaryBufferDays} days)`} value={formatINR(bs.annualPrimaryBufferConcession)} negative />
                    )}
                    {bs.annualExtendedBufferConcession > 0 && (
                      <SummaryRow label={`Extended Buffer (${bs.extendedBufferDays} days)`} value={formatINR(bs.annualExtendedBufferConcession)} negative />
                    )}
                    <div className="border-t border-emerald-300 my-1" />
                    <SummaryRow label="First Year Net Collectible" value={formatINR(bs.annualNetCollectible)} bold />
                  </div>
                  <div className="bg-white/70 rounded-lg p-4 space-y-3">
                    <div>
                      <p className="text-xs text-gray-500">Effective Monthly Rent (Year 1)</p>
                      <p className="text-lg font-bold text-gray-800">{formatINR(bs.effectiveMonthlyRent)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Effective Rate / Sqft (Year 1)</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-lg font-bold text-gray-800">
                          {bs.effectiveRatePerSqft != null ? `${formatINR(bs.effectiveRatePerSqft)}/sqft` : "\u2014"}
                        </p>
                        {form.rate_per_sqft_monthly && bs.effectiveRatePerSqft != null && (
                          <span className="text-xs text-gray-400">vs Quoted: {formatINR(form.rate_per_sqft_monthly)}/sqft</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Full Term Summary (collapsible) */}
            {hasTerm && (
              <div className="bg-white border border-gray-200 rounded-xl">
                <button
                  type="button"
                  onClick={() => setShowTermSummary((p) => !p)}
                  className="w-full flex items-center justify-between px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-xl transition-colors"
                >
                  <span>Full Term Summary</span>
                  {showTermSummary ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showTermSummary && (
                  <div className="px-5 pb-4 space-y-0.5">
                    <SummaryRow label="Term Gross Rent" value={formatINR(bs.termGrossRent)} />
                    {bs.termPrimaryBufferConcession > 0 && (
                      <SummaryRow label="Primary Buffer Concession" value={formatINR(bs.termPrimaryBufferConcession)} negative />
                    )}
                    {bs.termExtendedBufferConcession > 0 && (
                      <SummaryRow label="Extended Buffer Concession" value={formatINR(bs.termExtendedBufferConcession)} negative />
                    )}
                    <div className="border-t border-gray-200 my-1" />
                    <SummaryRow label="Term Net Collectible" value={formatINR(bs.termNetCollectible)} bold />
                    <SummaryRow label="Total Concession (Term)" value={formatINR(termTotalConcession)} negative />
                  </div>
                )}
              </div>
            )}

            {/* Invoice Preview */}
            {bs && (bs.firstInvoiceAmount > 0 || bs.nextCycleAmount > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Receipt className="w-4 h-4 text-blue-500" />
                    <p className="text-xs font-medium text-gray-500">First Invoice</p>
                  </div>
                  <p className="text-xl font-bold text-gray-800">{formatINR2(bs.firstInvoiceAmount)}</p>
                  <p className="text-[10px] text-gray-400 mt-1">Partial month from first charge date</p>
                </div>
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Receipt className="w-4 h-4 text-emerald-500" />
                    <p className="text-xs font-medium text-gray-500">Next Full Cycle</p>
                  </div>
                  <p className="text-xl font-bold text-gray-800">{formatINR2(bs.nextCycleAmount)}</p>
                  <p className="text-[10px] text-gray-400 mt-1">Full month invoice amount</p>
                </div>
              </div>
            )}
          </div>
        )}
      </SectionBlock>

      {/* ── 4. ESCALATION (LeaseEscalation) ────────────────────────────── */}
      <SectionBlock icon={TrendingUp} title="Escalation" badge="LeaseEscalation" subtitle="Rent escalation schedule. Link a template or configure manually." bg="bg-gray-50">
        {isTemplateDrivenEscalation && (
          <div className="mb-4 flex items-center justify-between rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2">
            <p className="text-xs text-emerald-700">
              Template linked:{" "}
              <span className="font-semibold">
                {templateOptions.find((t) => t.value === form.escalation_template)?.label || `#${form.escalation_template}`}
              </span>
              {" "}\u2014 values pre-filled. You can override any field below.
            </p>
            <button
              type="button"
              onClick={() => onTemplateChange(form.escalation_template)}
              className="ml-3 shrink-0 text-xs font-medium text-emerald-600 hover:text-emerald-800 underline"
            >
              Reset defaults
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Select label="Template" value={form.escalation_template} onChange={(e) => onTemplateChange(e.target.value)} options={templateOptions} />
          <Select label="Escalation Type" value={form.escalation_type} onChange={set("escalation_type")} options={ESCALATION_TYPE_OPTIONS} />
          <Input label="Escalation Value" type="number" step="0.01" value={form.escalation_value} onChange={set("escalation_value")} />
          <Input label="Frequency (Months)" type="number" value={form.escalation_frequency_months} onChange={set("escalation_frequency_months")} />
          <Input label="First Escalation (Months)" type="number" value={form.first_escalation_months} onChange={set("first_escalation_months")} />
        </div>
        <div className="flex gap-5 mt-3">
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.apply_to_cam} onChange={toggle("apply_to_cam")} className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
            Apply to CAM
          </label>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.apply_to_parking} onChange={toggle("apply_to_parking")} className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
            Apply to Parking
          </label>
        </div>
      </SectionBlock>

      {/* ── 5. CAM (LeaseCAM) ──────────────────────────────────────────── */}
      <SectionBlock icon={Building2} title="CAM Charges" badge="LeaseCAM" subtitle="Common area maintenance. Inherit site config or set a lease-level override.">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Select label="CAM Source" value={form.cam_policy_source || "INHERIT_SITE"} onChange={set("cam_policy_source")} options={CAM_POLICY_SOURCE_OPTIONS} />
        </div>
        <p className="text-xs text-gray-500 mt-2 mb-4">
          {isCamOverride
            ? "Lease override is active. These values will be used during invoice CAM calculation."
            : "Site CAM configuration will be used during invoice generation (recommended)."}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Select label="CAM Basis" value={form.cam_allocation_basis} onChange={set("cam_allocation_basis")} options={CAM_BASIS_OPTIONS} disabled={!isCamOverride} />
          <Input label="CAM / Sqft" type="number" step="0.01" value={form.cam_per_sqft_monthly} onChange={set("cam_per_sqft_monthly")} disabled={!isCamOverride} />
          <Input label="CAM Fixed Amount" type="number" step="0.01" value={form.cam_fixed_amount_monthly} onChange={set("cam_fixed_amount_monthly")} disabled={!isCamOverride} />
          <Input label="CAM %" type="number" step="0.01" value={form.cam_percentage_value} onChange={set("cam_percentage_value")} disabled={!isCamOverride} />
          <Input label="CAM Monthly Total" type="number" step="0.01" value={form.cam_monthly_total} onChange={set("cam_monthly_total")} disabled={!isCamOverride} />
        </div>
        {isCamOverride && camOverridePreview && (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
            <p className="text-xs text-emerald-700">
              CAM Override Preview: <span className="font-semibold">{formatINR2(camOverridePreview.amount)}</span>
              {" "}({camOverridePreview.formula})
            </p>
          </div>
        )}
      </SectionBlock>

      {/* ── 6. DEPOSIT (LeaseDeposit) ──────────────────────────────────── */}
      <SectionBlock icon={Shield} title="Deposit" badge="LeaseDeposit" subtitle="Security deposit amount, custody, and interest terms." bg="bg-gray-50">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <Input label="Deposit Amount" type="number" step="0.01" value={form.deposit_amount} onChange={set("deposit_amount")} />
          <Input label="Deposit Months Equivalent" type="number" value={form.deposit_months_equivalent} onChange={set("deposit_months_equivalent")} />
          <Input label="Held By" value={form.held_by} onChange={set("held_by")} placeholder="e.g. Landlord, Escrow" />
          <div className="flex flex-col gap-2 pb-0.5">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={form.interest_bearing} onChange={toggle("interest_bearing")} className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
              Interest-bearing deposit
            </label>
          </div>
          {form.interest_bearing && (
            <Input label="Interest Rate (%)" type="number" step="0.01" value={form.interest_rate} onChange={set("interest_rate")} />
          )}
        </div>
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Refund Conditions</label>
          <textarea
            rows={3}
            value={form.refund_conditions}
            onChange={(e) => setForm((p) => ({ ...p, refund_conditions: e.target.value }))}
            placeholder="Describe the conditions under which the deposit will be refunded\u2026"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </SectionBlock>

      {/* ── 7. BILLING & TAX (LeaseBilling) ────────────────────────────── */}
      <SectionBlock icon={Receipt} title="Billing & Tax" badge="LeaseBilling" subtitle="Invoice generation schedule and GST configuration.">
        <p className="text-xs text-gray-400 -mt-3 mb-4">
          Overdue charge behaviour (grace period, late fee, interest) is managed via an attached Billing Rule in the Collections &amp; Rules tab.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Select label="Invoice Rule" value={form.invoice_generate_rule} onChange={set("invoice_generate_rule")} options={INVOICE_RULE_OPTIONS} />
          <Input label="GST Rate (%)" type="number" step="0.01" value={form.gst_rate} onChange={set("gst_rate")} />
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-gray-700 pb-0.5">
              <input type="checkbox" checked={form.gst_applicable} onChange={toggle("gst_applicable")} className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500" />
              GST applicable
            </label>
          </div>
        </div>
      </SectionBlock>

      <div className="flex justify-end pt-2">
        <Button type="submit" loading={saving}>
          Save Financials
        </Button>
      </div>
    </form>
  );
}
