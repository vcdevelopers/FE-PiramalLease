import { useState } from "react";
import { X, ArrowLeft } from "lucide-react";

const cn = (...a) => a.filter(Boolean).join(" ");

function fmtNum(n) {
  return n.toLocaleString("en-IN");
}

export default function StaticVacantAreaModal({ data, onClose }) {
  const [drillProperty, setDrillProperty] = useState(null);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden flex flex-col"
        style={{ maxHeight: "90vh" }}
      >
        {/* Green header */}
        <div className="bg-emerald-600 px-6 py-5 flex items-start justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">Vacant Area</h2>
            <p className="text-sm text-emerald-100 mt-0.5">Breakdown and insights</p>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white transition-colors mt-0.5">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-6">
          {drillProperty ? (
            <DrillView property={drillProperty} onBack={() => setDrillProperty(null)} />
          ) : (
            <MainView data={data} onPropertyClick={setDrillProperty} />
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="text-sm text-gray-600 hover:text-gray-800 font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function MainView({ data, onPropertyClick }) {
  return (
    <>
      {/* Vacant area by property */}
      <section>
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Vacant area by property</h3>
        <div className="space-y-2">
          {data.properties.map((p) => (
            <button
              key={p.name}
              onClick={() => onPropertyClick(p)}
              className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-emerald-50 border border-gray-200 hover:border-emerald-200 rounded-xl transition-colors text-left"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-sm font-medium text-gray-800">{p.name}</span>
              </div>
              <span className="text-sm font-semibold text-gray-700">{p.vacant_label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Period Comparison */}
      <section>
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Period Comparison</h3>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-4">
            <p className="text-xs font-semibold text-emerald-700 mb-2">Current Period</p>
            <p className="text-3xl font-bold text-gray-900">{data.current_period_label}</p>
            <p className="text-xs text-emerald-600 mt-1">Total vacant area (current period)</p>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-4">
            <p className="text-xs font-semibold text-gray-500 mb-2">Previous Period</p>
            <p className="text-3xl font-bold text-gray-900">{data.previous_period_label}</p>
            <p className="text-xs text-gray-500 mt-1">Total vacant area (previous period)</p>
          </div>
        </div>
      </section>

      {/* Key Insights */}
      <section>
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Key Insights</h3>
        <ul className="space-y-2">
          {data.insights.map((insight, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-gray-600">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
              {insight}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function DrillView({ property, onBack }) {
  return (
    <>
      {/* Back link */}
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-emerald-600 font-medium hover:text-emerald-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to breakdown
      </button>

      {/* Title */}
      <h3 className="text-sm font-semibold text-gray-800">Within {property.name}</h3>

      {/* Key Details */}
      <section>
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Key Details</p>
        <ul className="space-y-1.5">
          {[
            `Total leasable: ${fmtNum(property.total_leasable)} sqft`,
            `Leased: ${fmtNum(property.leased)} sqft`,
            `Vacant: ${fmtNum(property.vacant)} sqft`,
            `Occupancy: ${property.occupancy}%`,
          ].map((line, i) => (
            <li key={i} className="flex items-center gap-2 text-sm text-gray-600">
              <span className="w-1.5 h-1.5 rounded-full bg-gray-400 shrink-0" />
              {line}
            </li>
          ))}
        </ul>
      </section>

      {/* Tenants — vacant area only */}
      <section>
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
          Tenants · Vacant Area
        </p>
        <div className="space-y-2">
          {property.tenants.map((t) => (
            <div
              key={t.name}
              className="flex items-center justify-between px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-sm font-medium text-gray-800">{t.name}</span>
              </div>
              <span className="text-sm text-gray-600">{fmtNum(t.vacant)} sqft vacant</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
