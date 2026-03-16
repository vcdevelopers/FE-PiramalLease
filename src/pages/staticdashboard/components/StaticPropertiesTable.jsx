import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

const cn = (...a) => a.filter(Boolean).join(" ");

export default function StaticPropertiesTable({ properties }) {
  const [expanded,    setExpanded]    = useState(true);
  const [openDetails, setOpenDetails] = useState(new Set()); // property ids with details open

  function toggleDetail(id) {
    setOpenDetails((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      {/* Collapse header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          {expanded
            ? <ChevronDown  className="w-4 h-4 text-gray-500" />
            : <ChevronRight className="w-4 h-4 text-gray-500" />
          }
          <h3 className="text-sm font-semibold text-gray-800">Properties</h3>
        </div>
        <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium">
          {properties.length} {properties.length === 1 ? "property" : "properties"}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-gray-100 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                {["Property", "Address", "Size", "Occupancy", "Status", "Details"].map((h, i) => (
                  <th
                    key={h}
                    className={cn(
                      "px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider",
                      i <= 1 ? "text-left" : "text-center"
                    )}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {properties.map((p) => {
                const detailOpen = openDetails.has(p.id);
                const occColor =
                  p.occupancy >= 90 ? "text-emerald-700 bg-emerald-50"
                  : p.occupancy >= 75 ? "text-amber-700 bg-amber-50"
                  : "text-red-700 bg-red-50";

                return (
                  <>
                    {/* Main row */}
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors border-t border-gray-50">
                      <td className="px-5 py-3.5 font-semibold text-gray-900 whitespace-nowrap">
                        {p.name}
                      </td>
                      <td className="px-5 py-3.5 text-gray-500 max-w-xs">
                        <span className="line-clamp-2">{p.address}</span>
                      </td>
                      <td className="px-5 py-3.5 text-gray-600 text-center whitespace-nowrap">
                        {p.size}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", occColor)}>
                          {p.occupancy}%
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {p.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <button
                          onClick={() => toggleDetail(p.id)}
                          className="text-xs text-emerald-600 font-medium hover:underline"
                        >
                          {detailOpen ? "Hide" : "Key details"}
                        </button>
                      </td>
                    </tr>

                    {/* Expandable detail row */}
                    {detailOpen && p.details && (
                      <tr key={`${p.id}-detail`} className="bg-gray-50/70">
                        <td colSpan={6} className="px-8 py-3">
                          <ul className="space-y-1.5">
                            {p.details.map((line, i) => (
                              <li key={i} className="flex items-start gap-2 text-xs text-emerald-700">
                                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-gray-400 shrink-0" />
                                {line}
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
