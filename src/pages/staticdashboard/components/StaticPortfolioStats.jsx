import { TrendingUp, TrendingDown } from "lucide-react";

const cn = (...a) => a.filter(Boolean).join(" ");

export default function StaticPortfolioStats({ stats }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl">
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-gray-100">
        {stats.map((s, i) => {
          const TrendIcon = s.positive ? TrendingUp : TrendingDown;
          return (
            <div key={i} className="px-6 py-4 flex items-center gap-3">
              <div
                className={cn(
                  "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0",
                  s.positive ? "bg-emerald-50" : "bg-red-50"
                )}
              >
                <TrendIcon
                  className={cn(
                    "w-5 h-5",
                    s.positive ? "text-emerald-500" : "text-red-400"
                  )}
                />
              </div>
              <div>
                <p className="text-xs text-gray-400 leading-tight">{s.label}</p>
                <p className="text-xl font-bold text-gray-900 tabular-nums leading-tight">
                  {s.value}
                </p>
                <p
                  className={cn(
                    "text-xs font-semibold leading-tight",
                    s.positive ? "text-emerald-600" : "text-red-500"
                  )}
                >
                  {s.change}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
