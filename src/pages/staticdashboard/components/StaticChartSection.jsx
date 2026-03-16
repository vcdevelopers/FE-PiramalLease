import { useState } from "react";
import { Clock, BarChart2, TrendingUp, Activity, ChevronDown, X } from "lucide-react";

const cn = (...a) => a.filter(Boolean).join(" ");
const PIE_COLORS = ["#10b981", "#f59e0b", "#6366f1", "#f43f5e", "#06b6d4"];

function parseLakh(str) {
  return Math.round(parseFloat(str.replace(/[₹L,\s]/g, "")) * 100000);
}

// ─── Toggle ───────────────────────────────────────────────────────
function ChartToggle({ active, onChange }) {
  const types = [
    { id: "pie",  Icon: Clock      },
    { id: "bar",  Icon: BarChart2  },
    { id: "line", Icon: TrendingUp },
    { id: "area", Icon: Activity   },
  ];
  return (
    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
      {types.map(({ id, Icon }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={cn(
            "p-1.5 rounded transition-colors",
            active === id ? "bg-emerald-50 text-emerald-600" : "text-gray-400 hover:text-gray-600"
          )}
        >
          <Icon className="w-3.5 h-3.5" />
        </button>
      ))}
    </div>
  );
}

// ─── SVG Components ───────────────────────────────────────────────

function GroupedBarSVG({ data, series, H = 200 }) {
  const W = 380;
  const PAD = { top: 28, right: 16, bottom: 42, left: 12 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;
  const maxVal = Math.max(...data.flatMap((d) => series.map((s) => d[s.key])));
  const groupW = cW / data.length;
  const barGap = 4;
  const barW = (groupW * 0.65 - barGap) / series.length;
  const groupPad = groupW * 0.175;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
      {data.map((d, gi) => {
        const gx = PAD.left + gi * groupW + groupPad;
        return (
          <g key={gi}>
            {series.map((s, si) => {
              const val = d[s.key];
              const bH = Math.max(4, (val / maxVal) * cH);
              const bX = gx + si * (barW + barGap);
              const bY = PAD.top + cH - bH;
              const lbl = val >= 1000 ? `${(val / 1000).toFixed(1)}K` : val;
              return (
                <g key={si}>
                  <rect x={bX} y={bY} width={barW} height={bH} rx={3} fill={s.color} />
                  <text x={bX + barW / 2} y={bY - 5} textAnchor="middle" fontSize={9} fill={s.color} fontWeight="600">
                    {lbl}
                  </text>
                </g>
              );
            })}
            <text
              x={gx + (series.length * (barW + barGap)) / 2 - barGap / 2}
              y={H - 8}
              textAnchor="middle"
              fontSize={10}
              fill="#6b7280"
            >
              {d.label.length > 15 ? d.label.slice(0, 14) + "…" : d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// Generic donut — supports 2–N slices stacked via dashoffset
function DonutSVG({ slices, H = 150, innerLabel, innerSub }) {
  const W = 200;
  const R = 50, cx = 82, cy = H * 0.5, strokeW = 20;
  const circ = 2 * Math.PI * R;
  let cumArc = 0;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
      {slices.map((s, i) => {
        const arc = (s.value / slices.reduce((a, b) => a + b.value, 0)) * circ;
        const dashOffset = circ * 0.25 - cumArc;
        cumArc += arc;
        return (
          <circle key={i} cx={cx} cy={cy} r={R} fill="none"
            stroke={s.color} strokeWidth={strokeW}
            strokeDasharray={`${arc} ${circ - arc}`}
            strokeDashoffset={dashOffset}
          />
        );
      })}
      {innerLabel && (
        <>
          <text x={cx} y={cy + 6} textAnchor="middle" fontSize={20} fontWeight="700" fill="#111827">{innerLabel}</text>
          {innerSub && <text x={cx} y={cy + 19} textAnchor="middle" fontSize={8} fill="#6b7280">{innerSub}</text>}
        </>
      )}
      {/* Legend */}
      {slices.map((s, i) => (
        <g key={`leg-${i}`} transform={`translate(148, ${cy - (slices.length - 1) * 13 + i * 26})`}>
          <rect x={0} y={-9} width={8} height={8} rx={1.5} fill={s.color} />
          <text x={12} y={0} fontSize={11} fontWeight="700" fill={s.color}>{s.label}</text>
          {s.sublabel && <text x={12} y={13} fontSize={8} fill="#6b7280">{s.sublabel}</text>}
        </g>
      ))}
    </svg>
  );
}

function LineSVG({ data, series, H = 200 }) {
  const W = 380;
  const PAD = { top: 28, right: 16, bottom: 42, left: 12 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;
  const maxVal = Math.max(...data.flatMap((d) => series.map((s) => d[s.key])));
  const xStep = data.length > 1 ? cW / (data.length - 1) : cW / 2;
  const xOff  = data.length > 1 ? 0 : cW / 2;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
      {series.map((s) => {
        const pts = data.map((d, i) => ({
          x: PAD.left + xOff + i * xStep,
          y: PAD.top + cH - Math.max(4, (d[s.key] / maxVal) * cH),
        }));
        return (
          <g key={s.key}>
            <polyline
              points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none" stroke={s.color} strokeWidth={2.5}
              strokeLinecap="round" strokeLinejoin="round"
            />
            {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4} fill={s.color} />)}
          </g>
        );
      })}
      {data.map((d, i) => (
        <text key={i} x={PAD.left + xOff + i * xStep} y={H - 8}
          textAnchor="middle" fontSize={10} fill="#6b7280"
        >
          {(d.label || "").length > 12 ? (d.label || "").slice(0, 11) + "…" : (d.label || "")}
        </text>
      ))}
    </svg>
  );
}

function AreaSVG({ data, series, H = 200 }) {
  const W = 380;
  const PAD = { top: 28, right: 16, bottom: 42, left: 12 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;
  const maxVal = Math.max(...data.flatMap((d) => series.map((s) => d[s.key])));
  const xStep = data.length > 1 ? cW / (data.length - 1) : cW / 2;
  const xOff  = data.length > 1 ? 0 : cW / 2;
  const baseY = PAD.top + cH;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
      {series.map((s) => {
        const pts = data.map((d, i) => ({
          x: PAD.left + xOff + i * xStep,
          y: PAD.top + cH - Math.max(4, (d[s.key] / maxVal) * cH),
        }));
        const areaPts = [
          `${pts[0].x},${baseY}`,
          ...pts.map((p) => `${p.x},${p.y}`),
          `${pts[pts.length - 1].x},${baseY}`,
        ].join(" ");
        return (
          <g key={s.key}>
            <polygon points={areaPts} fill={s.color} fillOpacity={0.15} />
            <polyline
              points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none" stroke={s.color} strokeWidth={2.5}
              strokeLinecap="round" strokeLinejoin="round"
            />
            {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={4} fill={s.color} />)}
          </g>
        );
      })}
      {data.map((d, i) => (
        <text key={i} x={PAD.left + xOff + i * xStep} y={H - 8}
          textAnchor="middle" fontSize={10} fill="#6b7280"
        >
          {(d.label || "").length > 12 ? (d.label || "").slice(0, 11) + "…" : (d.label || "")}
        </text>
      ))}
    </svg>
  );
}

function ExpiryBarSVG({ H = 200 , data }) {
  const W = 380;
  const PAD = { top: 30, right: 10, bottom: 42, left: 10 };
  const cW = W - PAD.left - PAD.right;
  const cH = H - PAD.top - PAD.bottom;
  const maxVal = Math.max(...data.map((d) => d.sqft));
  const slotW = cW / data.length;
  const barW = slotW * 0.52;
  const barPad = (slotW - barW) / 2;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }}>
      {data.map((d, i) => {
        const bH = Math.max(8, (d.sqft / maxVal) * cH);
        const bX = PAD.left + i * slotW + barPad;
        const bY = PAD.top + cH - bH;
        const cx2 = bX + barW / 2;
        return (
          <g key={i}>
            <text x={cx2} y={bY - 5} textAnchor="middle" fontSize={9} fill="#10b981" fontWeight="600">{d.time_label}</text>
            <rect x={bX} y={bY} width={barW} height={bH} rx={4} fill="#10b981" />
            <text x={cx2} y={H - 8} textAnchor="middle" fontSize={9} fill="#6b7280">
              {d.tenant.length > 10 ? d.tenant.slice(0, 9) + "…" : d.tenant}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ─── Per-chart content renderers ──────────────────────────────────

const LEASED_VACANT_SERIES = [
  { key: "leased", color: "#10b981" },
  { key: "vacant", color: "#f59e0b" },
];

function Chart1Content({ type, data, isModal }) {
  const H = isModal ? 300 : 200;
  const dH = isModal ? 230 : 150;

  if (type === "bar")  return <GroupedBarSVG data={data.leased_vacant} series={LEASED_VACANT_SERIES} H={H} />;
  if (type === "line") return <LineSVG       data={data.leased_vacant} series={LEASED_VACANT_SERIES} H={H} />;
  if (type === "area") return <AreaSVG       data={data.leased_vacant} series={LEASED_VACANT_SERIES} H={H} />;
  // pie
  const totalLeased = data.leased_vacant.reduce((s, d) => s + d.leased, 0);
  const totalVacant = data.leased_vacant.reduce((s, d) => s + d.vacant, 0);
  const pct = Math.round((totalLeased / (totalLeased + totalVacant)) * 100);
  return (
    <DonutSVG
      H={dH}
      innerLabel={`${pct}%`}
      innerSub="Leased"
      slices={[
        { value: totalLeased, color: "#10b981", label: `${(totalLeased / 1000).toFixed(1)}K`, sublabel: "Leased" },
        { value: totalVacant, color: "#f59e0b", label: `${(totalVacant / 1000).toFixed(1)}K`, sublabel: "Vacant" },
      ]}
    />
  );
}

function Chart2Content({ type, data, isModal }) {
  const H = isModal ? 300 : 200;
  const dH = isModal ? 200 : 150;
  const { collected, due, collected_label, due_label, tenants } = data.rent_due_collected;

  if (type === "pie") {
    const pct = Math.round((collected / (collected + due)) * 100);
    return (
      <>
        <DonutSVG
          H={dH}
          innerLabel={`${pct}%`}
          innerSub="Collected"
          slices={[
            { value: collected, color: "#10b981", label: collected_label, sublabel: "Collected" },
            { value: due,       color: "#f59e0b", label: due_label,       sublabel: "Due"       },
          ]}
        />
        <div className="mt-3 border-t border-gray-100 pt-3">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Tenant Wise</p>
          <div className="space-y-2">
            {tenants.map((t) => (
              <div key={t.name} className="flex items-center justify-between text-xs">
                <span className="text-gray-700 font-medium">{t.name}</span>
                <span className="text-gray-500">Due {t.due_label} · Col. {t.col_label}</span>
              </div>
            ))}
          </div>
        </div>
      </>
    );
  }

  const tenantData = tenants.map((t) => ({
    label: t.name,
    col:   parseLakh(t.col_label),
    due:   parseLakh(t.due_label),
  }));
  const series = [
    { key: "col", color: "#10b981" },
    { key: "due", color: "#f59e0b" },
  ];
  if (type === "bar")  return <GroupedBarSVG data={tenantData} series={series} H={H} />;
  if (type === "line") return <LineSVG       data={tenantData} series={series} H={H} />;
  if (type === "area") return <AreaSVG       data={tenantData} series={series} H={H} />;
}

function Chart3Content({ type, data, isModal }) {
  const H = isModal ? 300 : 200;
  const dH = isModal ? 230 : 150;

  if (type === "bar") return <ExpiryBarSVG data={data.expiry_ladder} H={H} />;
  if (type === "pie") {
    return (
      <DonutSVG
        H={dH}
        slices={data.expiry_ladder.map((d, i) => ({
          value:    d.sqft,
          color:    PIE_COLORS[i % PIE_COLORS.length],
          label:    `${(d.sqft / 1000).toFixed(1)}K`,
          sublabel: d.tenant.length > 10 ? d.tenant.slice(0, 9) + "…" : d.tenant,
        }))}
      />
    );
  }
  const ladderData = data.expiry_ladder.map((d) => ({ label: d.tenant, sqft: d.sqft }));
  const series = [{ key: "sqft", color: "#10b981" }];
  if (type === "line") return <LineSVG data={ladderData} series={series} H={H} />;
  if (type === "area") return <AreaSVG data={ladderData} series={series} H={H} />;
}

// ─── Expand Modal ─────────────────────────────────────────────────

function ChartExpandModal({ chartId, title, subtitle, type, onTypeChange, data, onClose }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden flex flex-col"
        style={{ maxHeight: "90vh" }}
      >
        {/* Header */}
        <div className="bg-emerald-600 px-6 py-5 flex items-start justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">{title}</h2>
            {subtitle && <p className="text-sm text-emerald-100 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-3">
            <div onClick={(e) => e.stopPropagation()}>
              <ChartToggle active={type} onChange={onTypeChange} />
            </div>
            <button onClick={onClose} className="text-white/80 hover:text-white ml-1">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5">
          {chartId === "chart1" && (
            <>
              <Chart1Content type={type} data={data} isModal />
              {type !== "pie" && (
                <div className="flex items-center gap-4 mt-2 px-1">
                  <span className="flex items-center gap-1.5 text-xs text-gray-500"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />Leased</span>
                  <span className="flex items-center gap-1.5 text-xs text-gray-500"><span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />Vacant</span>
                </div>
              )}
            </>
          )}
          {chartId === "chart2" && <Chart2Content type={type} data={data} isModal />}
          {chartId === "chart3" && <Chart3Content type={type} data={data} isModal />}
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

// ─── Main Component ───────────────────────────────────────────────

export default function StaticChartSection({ data }) {
  const [chart1, setChart1] = useState("bar");
  const [chart2, setChart2] = useState("pie");
  const [chart3, setChart3] = useState("bar");

  const [expanded, setExpanded]     = useState(null);   // "chart1" | "chart2" | "chart3" | null
  const [expandType, setExpandType] = useState("bar");

  function openExpand(chartId, type) {
    setExpanded(chartId);
    setExpandType(type);
  }

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── Chart 1: Leased vs Vacant ── */}
        <div
          className="bg-white border border-gray-200 rounded-xl p-5 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => openExpand("chart1", chart1)}
        >
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-800">Leased vs Vacant</h3>
              <p className="text-xs text-gray-400 mt-0.5">By property</p>
            </div>
            <ChartToggle active={chart1} onChange={setChart1} />
          </div>
          <Chart1Content type={chart1} data={data} isModal={false} />
          {chart1 !== "pie" && (
            <div className="flex items-center gap-4 mt-1 px-2">
              <span className="flex items-center gap-1.5 text-xs text-gray-500"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />Leased</span>
              <span className="flex items-center gap-1.5 text-xs text-gray-500"><span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />Vacant</span>
            </div>
          )}
        </div>

        {/* ── Chart 2: Rent Due vs Collected ── */}
        <div
          className="bg-white border border-gray-200 rounded-xl p-5 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => openExpand("chart2", chart2)}
        >
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-800">Rent Due vs Collected</h3>
              <p className="text-xs text-gray-400 mt-0.5">By project · Tenant wise</p>
            </div>
            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              <button className="flex items-center gap-1 border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-600 hover:bg-gray-50">
                Piramal Tower <ChevronDown className="w-3 h-3" />
              </button>
              <ChartToggle active={chart2} onChange={setChart2} />
            </div>
          </div>
          <Chart2Content type={chart2} data={data} isModal={false} />
        </div>

        {/* ── Chart 3: Lease Expiry Ladder ── */}
        <div
          className="bg-white border border-gray-200 rounded-xl p-5 cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => openExpand("chart3", chart3)}
        >
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-gray-800">Lease Expiry Ladder</h3>
              <p className="text-xs text-gray-400 mt-0.5">Tenant wise · 30/60/90</p>
            </div>
            <ChartToggle active={chart3} onChange={setChart3} />
          </div>
          <Chart3Content type={chart3} data={data} isModal={false} />
        </div>
      </div>

      {expanded && (
        <ChartExpandModal
          chartId={expanded}
          title={
            expanded === "chart1" ? "Leased vs Vacant" :
            expanded === "chart2" ? "Rent Due vs Collected" :
            "Lease Expiry Ladder"
          }
          subtitle={
            expanded === "chart1" ? "By property" :
            expanded === "chart2" ? "By project · Tenant wise" :
            "Tenant wise · 30/60/90"
          }
          type={expandType}
          onTypeChange={setExpandType}
          data={data}
          onClose={() => setExpanded(null)}
        />
      )}
    </>
  );
}
