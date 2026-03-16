import { useState } from "react";
import { Layers } from "lucide-react";

export default function StaticPortfolioMap({ properties }) {
  const [heatmap, setHeatmap] = useState(false);

  const pinColor = (occupancy) => {
    if (occupancy >= 90) return "#10b981";
    if (occupancy >= 75) return "#f59e0b";
    return "#ef4444";
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-800">Portfolio Map</h3>
        <button
          onClick={() => setHeatmap((h) => !h)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            heatmap
              ? "bg-emerald-700 hover:bg-emerald-800 text-white"
              : "bg-emerald-600 hover:bg-emerald-700 text-white"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Heatmap
        </button>
      </div>

      {/* Map SVG */}
      <div className="bg-slate-100 rounded-xl overflow-hidden" style={{ height: 220 }}>
        <svg viewBox="0 0 600 220" className="w-full h-full">
          {/* Sky gradient background */}
          <defs>
            <linearGradient id="sky-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
            {heatmap && (
              <>
                <radialGradient id="heat-1" cx="30%" cy="45%" r="25%">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="heat-2" cx="58%" cy="40%" r="25%">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
              </>
            )}
          </defs>

          {/* Background */}
          <rect width={600} height={220} fill="url(#sky-grad)" />

          {/* Rolling terrain hills — back layer */}
          <path
            d="M0,165 Q50,130 100,145 Q160,160 200,125 Q250,90 300,108 Q350,125 400,95 Q450,68 510,88 Q555,102 600,92 L600,220 L0,220 Z"
            fill="#b8c7d4"
          />
          {/* Mid layer */}
          <path
            d="M0,185 Q70,165 130,175 Q190,185 240,158 Q290,135 340,152 Q400,172 460,158 Q510,148 570,155 Q585,158 600,160 L600,220 L0,220 Z"
            fill="#c8d5de"
          />
          {/* Front layer */}
          <path
            d="M0,205 Q80,195 150,200 Q220,205 280,190 Q330,178 390,188 Q450,198 530,192 Q565,189 600,191 L600,220 L0,220 Z"
            fill="#d8e2e8"
          />

          {/* Heatmap overlays */}
          {heatmap && <rect width={600} height={220} fill="url(#heat-1)" />}
          {heatmap && <rect width={600} height={220} fill="url(#heat-2)" />}

          {/* Property pins */}
          {properties.map((p) => {
            const x = (p.pin_x / 100) * 600;
            const y = (p.pin_y / 100) * 220;
            const color = pinColor(p.occupancy);
            return (
              <g key={p.id} style={{ cursor: "pointer" }}>
                {/* Drop shadow */}
                <ellipse cx={x} cy={y + 20} rx={9} ry={3.5} fill="rgba(0,0,0,0.18)" />
                {/* Outer glow ring */}
                <circle cx={x} cy={y} r={20} fill={color} opacity={0.2} />
                {/* Pin body */}
                <circle cx={x} cy={y} r={15} fill={color} stroke="white" strokeWidth={2.5} />
                {/* Pin icon - location marker */}
                <path
                  d="M0,-6 C-3.5,-6 -6,-3.5 -6,0 C-6,4.5 0,9 0,9 C0,9 6,4.5 6,0 C6,-3.5 3.5,-6 0,-6 Z"
                  transform={`translate(${x},${y - 1})`}
                  fill="white"
                  opacity={0.95}
                />
                <circle cx={x} cy={y - 1} r={2.2} fill={color} />
                {/* Label */}
                <rect
                  x={x - 45}
                  y={y + 22}
                  width={90}
                  height={18}
                  rx={4}
                  fill="white"
                  stroke={color}
                  strokeWidth={1}
                  opacity={0.9}
                />
                <text x={x} y={y + 34} textAnchor="middle" fontSize={8} fill="#374151" fontWeight="600">
                  {p.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-5 mt-3">
        <span className="flex items-center gap-1.5 text-xs text-gray-600">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
          ≥90%
        </span>
        <span className="flex items-center gap-1.5 text-xs text-gray-600">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
          75–89%
        </span>
        <span className="flex items-center gap-1.5 text-xs text-gray-600">
          <span className="w-2.5 h-2.5 rounded-full bg-red-400 inline-block" />
          &lt;75%
        </span>
      </div>
    </div>
  );
}
