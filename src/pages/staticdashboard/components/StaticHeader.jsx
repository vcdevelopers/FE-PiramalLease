import { useState } from "react";
import { Building2, RefreshCw, Download, Filter, ChevronDown, Check } from "lucide-react";

const OPTIONS = [
  { id: null, label: "All Properties" },
  { id: 1,    label: "Piramal Tower"   },
  { id: 2,    label: "Piramal Agastya" },
];

export default function StaticHeader({ selectedProperty, onPropertyChange }) {
  const [open, setOpen] = useState(false);

  const activeLabel = OPTIONS.find((o) => o.id === selectedProperty)?.label ?? "All Properties";

  function select(id) {
    onPropertyChange(id);
    setOpen(false);
  }

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Dashboard</h1>
          <p className="text-xs text-gray-500">Overview of your property portfolio</p>
        </div>

        {/* Property dropdown */}
        <div className="relative">
          <button
            onClick={() => setOpen((o) => !o)}
            className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <Building2 className="w-4 h-4 text-gray-500" />
            {activeLabel}
            <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>

          {open && (
            <>
              {/* Backdrop */}
              <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
              <div className="absolute top-full left-0 mt-1 w-52 bg-white border border-gray-200 rounded-xl shadow-lg z-20 py-1 overflow-hidden">
                {OPTIONS.map((opt) => (
                  <button
                    key={String(opt.id)}
                    onClick={() => select(opt.id)}
                    className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center justify-between transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Building2 className="w-3.5 h-3.5 text-gray-400" />
                      {opt.label}
                    </span>
                    {selectedProperty === opt.id && (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Active property badge */}
        {selectedProperty !== null && selectedProperty !== undefined && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Filtered: {activeLabel}
            <button
              onClick={() => onPropertyChange(null)}
              className="ml-0.5 text-emerald-500 hover:text-emerald-700"
            >
              ×
            </button>
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors" title="Refresh">
          <RefreshCw className="w-4 h-4" />
        </button>
        <button className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors" title="Download">
          <Download className="w-4 h-4" />
        </button>
        <button className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <Filter className="w-4 h-4" />
          Filters
        </button>
      </div>
    </div>
  );
}
