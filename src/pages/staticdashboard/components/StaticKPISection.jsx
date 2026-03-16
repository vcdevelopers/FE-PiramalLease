import { TrendingUp, TrendingDown, Percent, Building2, IndianRupee, BarChart2, Info, ChevronRight } from "lucide-react";

const ICONS = {
  occupancy:  Percent,
  vacant:     Building2,
  collected:  IndianRupee,
  pending:    IndianRupee,
  monthly:    IndianRupee,
  new_leases: BarChart2,
};

function KPICard({ id, label, value, change, changeLabel, subtitle, positive, onClick }) {
  const Icon = ICONS[id] || IndianRupee;
  const hasChange = !!change;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 cursor-pointer hover:shadow-md transition-shadow relative" onClick={onClick}>
      <div className="flex items-start justify-between mb-3">
        <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center">
          <Icon className="w-4 h-4 text-emerald-600" />
        </div>
        <ChevronRight className="w-4 h-4 text-gray-300 mt-1" />
      </div>
      <div className="flex items-center gap-1 mb-1">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{label}</p>
        <Info className="w-3 h-3 text-gray-300 flex-shrink-0" />
      </div>
      <p className="text-2xl font-bold text-gray-900 tabular-nums">{value}</p>
      {hasChange && (
        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
          <span
            className={`inline-flex items-center gap-0.5 text-[11px] font-semibold px-1.5 py-0.5 rounded-full ${
              positive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
            }`}
          >
            {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {change}
          </span>
          {changeLabel && <span className="text-[11px] text-gray-400">{changeLabel}</span>}
        </div>
      )}
      {subtitle && <p className="text-[11px] text-gray-400 mt-1.5">{subtitle}</p>}
    </div>
  );
}

export default function StaticKPISection({ kpis, onOccupancyClick, onVacantClick, onCollectedClick, onPendingClick, onMonthlyClick, onNewLeasesClick }) {
  const clickMap = {
    occupancy:  onOccupancyClick,
    vacant:     onVacantClick,
    collected:  onCollectedClick,
    pending:    onPendingClick,
    monthly:    onMonthlyClick,
    new_leases: onNewLeasesClick,
  };
  return (
    <div className="pt-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {kpis.slice(0, 4).map((k) => (
          <KPICard key={k.id} {...k} onClick={clickMap[k.id]} />
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
        {kpis.slice(4).map((k) => (
          <KPICard key={k.id} {...k} onClick={clickMap[k.id]} />
        ))}
      </div>
    </div>
  );
}
