import { useState } from "react";

const W = 480, H = 185;
const PAD = { top: 18, right: 14, bottom: 32, left: 48 };
const cW = W - PAD.left - PAD.right;
const cH = H - PAD.top - PAD.bottom;
const maxV = 600000;

const toX = (i, n) => PAD.left + i * (cW / (n - 1));
const toY = (v)    => PAD.top + cH - (v / maxV) * cH;

const fmtY = (v) => v === 0 ? "0" : `${v / 1000}K`;
const fmtVal = (v) => `${(v / 1000).toFixed(0)}K sqft`;

const yTicks = [0, 150000, 300000, 450000, 600000];

export default function StaticOccupancyTimeline({ data }) {
  const [period,  setPeriod]  = useState("Month");
  const [hovered, setHovered] = useState(null); // { idx, pct }

  const n = data.length;

  const linePath = (key) =>
    data.map((d, i) => `${i === 0 ? "M" : "L"} ${toX(i, n).toFixed(1)},${toY(d[key]).toFixed(1)}`).join(" ");

  const areaPath = (key) => {
    const pts = data.map((d, i) => `${toX(i, n).toFixed(1)},${toY(d[key]).toFixed(1)}`).join(" L ");
    const baseline = toY(0).toFixed(1);
    return `M ${toX(0, n).toFixed(1)},${baseline} L ${pts} L ${toX(n - 1, n).toFixed(1)},${baseline} Z`;
  };

  function handleMouseMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const pct = mouseX / rect.width;
    const svgX = pct * W;
    const step = cW / (n - 1);
    const rawIdx = Math.round((svgX - PAD.left) / step);
    const idx = Math.max(0, Math.min(n - 1, rawIdx));
    setHovered({ idx, pct });
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-800">Occupancy &amp; Lease Timeline</h3>
        <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden">
          {["Week", "Month", "Quarter"].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                period === p ? "bg-emerald-600 text-white" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Chart + tooltip wrapper */}
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          style={{ height: H }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHovered(null)}
        >
          <defs>
            <linearGradient id="occ-timeline-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor="#10b981" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.03" />
            </linearGradient>
          </defs>

          {/* Grid + Y labels */}
          {yTicks.map((t, i) => (
            <g key={i}>
              <line x1={PAD.left} y1={toY(t)} x2={W - PAD.right} y2={toY(t)} stroke="#f3f4f6" strokeWidth={1} />
              <text x={PAD.left - 6} y={toY(t) + 4} textAnchor="end" fontSize={9} fill="#9ca3af">{fmtY(t)}</text>
            </g>
          ))}

          {/* Area fill */}
          <path d={areaPath("occupied")} fill="url(#occ-timeline-grad)" />

          {/* Lines */}
          <path d={linePath("occupied")} fill="none" stroke="#10b981" strokeWidth={2}   strokeLinejoin="round" />
          <path d={linePath("vacant")}   fill="none" stroke="#ef4444" strokeWidth={1.5} strokeLinejoin="round" />
          <path d={linePath("expiring")} fill="none" stroke="#f59e0b" strokeWidth={1.5} strokeLinejoin="round" strokeDasharray="5,3" />

          {/* Hover vertical line */}
          {hovered !== null && (
            <line
              x1={toX(hovered.idx, n)} y1={PAD.top}
              x2={toX(hovered.idx, n)} y2={H - PAD.bottom}
              stroke="#9ca3af" strokeWidth={1} strokeDasharray="3,3"
            />
          )}

          {/* Hover dots */}
          {hovered !== null && (
            <>
              <circle cx={toX(hovered.idx, n)} cy={toY(data[hovered.idx].occupied)} r={4} fill="#10b981" stroke="white" strokeWidth={1.5} />
              <circle cx={toX(hovered.idx, n)} cy={toY(data[hovered.idx].vacant)}   r={4} fill="#ef4444" stroke="white" strokeWidth={1.5} />
              <circle cx={toX(hovered.idx, n)} cy={toY(data[hovered.idx].expiring)} r={4} fill="#f59e0b" stroke="white" strokeWidth={1.5} />
            </>
          )}

          {/* X labels */}
          {data.map((d, i) => (
            <text key={i} x={toX(i, n)} y={H - 5} textAnchor="middle" fontSize={9} fill="#9ca3af">
              {d.label}
            </text>
          ))}
        </svg>

        {/* Tooltip */}
        {hovered !== null && (
          <div
            className="absolute top-4 pointer-events-none z-10"
            style={{
              left: `${hovered.pct * 100}%`,
              transform: hovered.pct > 0.65 ? "translateX(calc(-100% - 8px))" : "translateX(12px)",
            }}
          >
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 px-4 py-3 min-w-[165px]">
              <p className="text-sm font-bold text-gray-900 mb-2">{data[hovered.idx].label}</p>
              <p className="text-xs text-emerald-600 mb-0.5">Occupied: {fmtVal(data[hovered.idx].occupied)}</p>
              <p className="text-xs text-red-500  mb-0.5">Vacant: {fmtVal(data[hovered.idx].vacant)}</p>
              <p className="text-xs text-amber-500">Expiring: {fmtVal(data[hovered.idx].expiring)}</p>
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-5 mt-2 justify-center">
        <span className="flex items-center gap-1.5 text-xs text-gray-500">
          <span className="w-3 h-3 bg-emerald-500 inline-block rounded-sm" />
          + Occupied
        </span>
        <span className="flex items-center gap-1.5 text-xs text-gray-500">
          <span className="w-3 h-3 bg-red-500 inline-block rounded-sm" />
          — Vacant
        </span>
        <span className="flex items-center gap-1.5 text-xs text-gray-500">
          <span
            className="inline-block"
            style={{ width: 16, height: 0, borderTop: "2px dashed #f59e0b", verticalAlign: "middle" }}
          />
          — Expiring
        </span>
      </div>
    </div>
  );
}
