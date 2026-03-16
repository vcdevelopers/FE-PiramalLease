import { useState } from "react";
import { ChevronRight, X, FileText, User, Building2, Mail, Phone, MapPin, DollarSign, Calendar, ExternalLink } from "lucide-react";

// ─── Right-side drawer ────────────────────────────────────────────
function Drawer({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      {/* Panel */}
      <div className="relative z-10 w-full max-w-sm bg-white h-full flex flex-col shadow-2xl overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <h2 className="text-base font-bold text-gray-900">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        {/* Body */}
        <div className="flex-1 px-6 py-5 space-y-6">{children}</div>
        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between sticky bottom-0 bg-white">
          <button
            onClick={onClose}
            className="px-5 py-2 text-sm font-medium text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
          <button className="flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors">
            View Full Details <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Detail info row ──────────────────────────────────────────────
function InfoRow({ Icon, label, value, valueClass = "text-gray-900 font-semibold" }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
        <Icon className="w-4 h-4 text-gray-500" />
      </div>
      <div>
        <p className="text-xs text-gray-400 mb-0.5">{label}</p>
        <p className={`text-sm ${valueClass}`}>{value || "—"}</p>
      </div>
    </div>
  );
}

function SectionLabel({ label }) {
  return (
    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider pt-1">{label}</p>
  );
}

// ─── Lease / Upcoming Expiries detail drawer ──────────────────────
function LeaseDetailDrawer({ row, onClose }) {
  return (
    <Drawer title="Details" onClose={onClose}>
      {/* Card */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-4 flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center shrink-0">
          <FileText className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900">{row.lease_id}</p>
          <p className="text-xs text-gray-500">{row.tenant}</p>
        </div>
      </div>

      {/* Lease Details */}
      <div className="space-y-4">
        <SectionLabel label="Lease Details" />
        <InfoRow Icon={Building2} label="Property"       value={row.property} />
        <InfoRow Icon={Calendar}  label="Start Date"     value={row.start_date} />
        <InfoRow Icon={Calendar}  label="End Date"       value={row.end_date} />
        <InfoRow Icon={Calendar}  label="Days Remaining" value={row.days_remaining} />
      </div>

      {/* Financial */}
      <div className="space-y-4">
        <SectionLabel label="Financial" />
        <InfoRow Icon={DollarSign} label="Monthly Rent"     value={row.monthly_rent} valueClass="text-emerald-600 font-bold" />
        <InfoRow Icon={DollarSign} label="Security Deposit" value={row.security_deposit} />
      </div>
    </Drawer>
  );
}

// ─── Tenant / Top Overdue detail drawer ──────────────────────────
function TenantDetailDrawer({ row, onClose }) {
  return (
    <Drawer title={row.tenant} onClose={onClose}>
      {/* Card */}
      <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-4 flex items-center gap-3">
        <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center shrink-0">
          <User className="w-5 h-5 text-emerald-600" />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900">{row.tenant}</p>
          <p className="text-xs text-gray-500">—</p>
        </div>
      </div>

      {/* Contact */}
      <div className="space-y-4">
        <SectionLabel label="Contact Information" />
        <InfoRow Icon={Mail}    label="Email"   value={row.email} />
        <InfoRow Icon={Phone}   label="Phone"   value={row.phone} />
        <InfoRow Icon={MapPin}  label="Address" value={row.address} />
      </div>

      {/* Financial */}
      <div className="space-y-4">
        <SectionLabel label="Financial Summary" />
        <InfoRow Icon={DollarSign} label="Outstanding Amount" value={row.outstanding}   valueClass="text-emerald-600 font-bold" />
        <InfoRow Icon={Calendar}   label="Last Payment"       value={row.last_payment} />
        <InfoRow Icon={FileText}   label="Active Leases"      value={String(row.active_leases)} />
      </div>
    </Drawer>
  );
}

// ─── Vacant unit detail drawer ────────────────────────────────────
function VacantDetailDrawer({ row, onClose }) {
  return (
    <Drawer title={row.unit} onClose={onClose}>
      {/* Card */}
      <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-4 flex items-center gap-3">
        <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center shrink-0">
          <Building2 className="w-5 h-5 text-amber-600" />
        </div>
        <div>
          <p className="text-sm font-bold text-gray-900">{row.unit}</p>
          <p className="text-xs text-gray-500">{row.property}</p>
        </div>
      </div>

      {/* Unit Details */}
      <div className="space-y-4">
        <SectionLabel label="Unit Details" />
        <InfoRow Icon={Building2} label="Floor"        value={row.floor} />
        <InfoRow Icon={Building2} label="Area"         value={`${row.area_sqft.toLocaleString("en-IN")} sqft`} />
        <InfoRow Icon={Calendar}  label="Vacant Since" value={row.since} />
        <InfoRow Icon={Calendar}  label="Days Vacant"  value={row.days} />
      </div>

      {/* Revenue Loss */}
      <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-4">
        <p className="text-xs font-semibold text-red-500 mb-1">Potential Revenue Loss</p>
        <p className="text-2xl font-bold text-red-600">{row.revenue_loss}</p>
        <p className="text-xs text-red-400 mt-1">Based on market rate</p>
      </div>
    </Drawer>
  );
}

// ─── View All modal ───────────────────────────────────────────────
function ViewAllModal({ title, headers, rows, onClose, onRowClick }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden flex flex-col"
        style={{ maxHeight: "85vh" }}
      >
        {/* Header */}
        <div className="bg-emerald-600 px-6 py-5 flex items-start justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">{title}</h2>
            <p className="text-sm text-emerald-100 mt-0.5">{rows.length} entries</p>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white transition-colors mt-0.5">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Table */}
        <div className="overflow-y-auto flex-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50 sticky top-0">
                {headers.map((h, i) => (
                  <th
                    key={i}
                    className={`px-5 py-3 text-[10px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap ${
                      i === 0 ? "text-left" : "text-right"
                    }`}
                  >
                    {h}
                  </th>
                ))}
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map((row, ri) => (
                <tr
                  key={ri}
                  className="hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => onRowClick(ri)}
                >
                  {row.cells.map((cell, ci) => (
                    <td
                      key={ci}
                      className={`px-5 py-3 text-sm whitespace-nowrap ${
                        ci === 0
                          ? "text-gray-800 font-medium"
                          : "text-right " + (cell.green ? "text-emerald-600 font-semibold" : "text-gray-600")
                      }`}
                    >
                      {cell.value}
                    </td>
                  ))}
                  <td className="pr-3 text-right">
                    <ChevronRight className="w-4 h-4 text-gray-300 inline-block" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-end shrink-0">
          <button onClick={onClose} className="text-sm text-gray-600 hover:text-gray-800 font-medium transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Mini Table ───────────────────────────────────────────────────
function MiniTable({ title, headers, rows, totalCount, onRowClick, onViewAll }) {
  const shown = rows.length;
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
        <button
          onClick={onViewAll}
          className="text-xs text-emerald-600 font-medium hover:underline flex items-center gap-0.5"
        >
          View all <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/70">
              {headers.map((h, i) => (
                <th
                  key={i}
                  className={`px-5 py-2.5 text-[10px] font-semibold text-gray-400 uppercase tracking-wider whitespace-nowrap ${
                    i === 0 ? "text-left" : "text-right"
                  }`}
                >
                  {h}
                </th>
              ))}
              <th className="w-8" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map((row, ri) => (
              <tr
                key={ri}
                className="hover:bg-gray-50 cursor-pointer transition-colors"
                onClick={() => onRowClick(ri)}
              >
                {row.cells.map((cell, ci) => (
                  <td
                    key={ci}
                    className={`px-5 py-3 text-sm whitespace-nowrap ${
                      ci === 0
                        ? "text-gray-800 font-medium"
                        : "text-right " + (cell.green ? "text-emerald-600 font-semibold" : "text-gray-600")
                    }`}
                  >
                    {cell.value}
                  </td>
                ))}
                <td className="pr-3 text-right">
                  <ChevronRight className="w-4 h-4 text-gray-300 inline-block" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalCount != null && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
          <span className="text-xs text-gray-400">Showing {shown} of {totalCount}</span>
          <button
            onClick={onViewAll}
            className="text-xs text-emerald-600 font-medium hover:underline flex items-center gap-0.5"
          >
            Show more <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────
export default function StaticTablesSection({ data }) {
  const [leaseDetail,  setLeaseDetail]  = useState(null);
  const [tenantDetail, setTenantDetail] = useState(null);
  const [vacantDetail, setVacantDetail] = useState(null);
  const [viewAll, setViewAll] = useState(null); // "expiry" | "overdue" | "vacant"

  function handleViewAllRowClick(tableId, idx) {
    setViewAll(null);
    if (tableId === "expiry")  setLeaseDetail(data.upcoming_expiries[idx]);
    if (tableId === "overdue") setTenantDetail(data.top_overdue[idx]);
    if (tableId === "vacant")  setVacantDetail(data.vacant_aging[idx]);
  }

  // Build row arrays
  const expiryRows = data.upcoming_expiries.map((r) => ({
    cells: [{ value: r.tenant }, { value: r.rent }, { value: r.days }],
  }));
  const overdueRows = data.top_overdue.map((r) => ({
    cells: [{ value: r.tenant }, { value: r.overdue, green: true }, { value: r.status }],
  }));
  const vacantRows = data.vacant_aging.map((r) => ({
    cells: [{ value: r.unit }, { value: r.area }, { value: r.since }, { value: r.days }],
  }));

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <MiniTable
          title="Upcoming Expiries"
          headers={["TENANT", "RENT", "DAYS LEFT"]}
          rows={expiryRows.slice(0, 4)}
          totalCount={data.upcoming_expiries.length}
          onRowClick={(i) => setLeaseDetail(data.upcoming_expiries[i])}
          onViewAll={() => setViewAll("expiry")}
        />
        <MiniTable
          title="Top Overdue Tenants"
          headers={["TENANT", "OVERDUE", "STATUS"]}
          rows={overdueRows.slice(0, 4)}
          totalCount={data.top_overdue.length}
          onRowClick={(i) => setTenantDetail(data.top_overdue[i])}
          onViewAll={() => setViewAll("overdue")}
        />
        <MiniTable
          title="Vacant Units Aging"
          headers={["UNIT", "AREA", "VACANT SINCE", "DAYS"]}
          rows={vacantRows}
          onRowClick={(i) => setVacantDetail(data.vacant_aging[i])}
          onViewAll={() => setViewAll("vacant")}
        />
      </div>

      {/* Detail drawers */}
      {leaseDetail  && <LeaseDetailDrawer  row={leaseDetail}  onClose={() => setLeaseDetail(null)}  />}
      {tenantDetail && <TenantDetailDrawer row={tenantDetail} onClose={() => setTenantDetail(null)} />}
      {vacantDetail && <VacantDetailDrawer row={vacantDetail} onClose={() => setVacantDetail(null)} />}

      {/* View All modals */}
      {viewAll === "expiry" && (
        <ViewAllModal
          title="Upcoming Expiries"
          headers={["TENANT", "RENT", "DAYS LEFT"]}
          rows={expiryRows}
          onClose={() => setViewAll(null)}
          onRowClick={(i) => handleViewAllRowClick("expiry", i)}
        />
      )}
      {viewAll === "overdue" && (
        <ViewAllModal
          title="Top Overdue Tenants"
          headers={["TENANT", "OVERDUE", "STATUS"]}
          rows={overdueRows}
          onClose={() => setViewAll(null)}
          onRowClick={(i) => handleViewAllRowClick("overdue", i)}
        />
      )}
      {viewAll === "vacant" && (
        <ViewAllModal
          title="Vacant Units Aging"
          headers={["UNIT", "AREA", "VACANT SINCE", "DAYS"]}
          rows={vacantRows}
          onClose={() => setViewAll(null)}
          onRowClick={(i) => handleViewAllRowClick("vacant", i)}
        />
      )}
    </>
  );
}
