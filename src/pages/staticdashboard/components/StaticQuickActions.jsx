import { useNavigate } from "react-router-dom";
import { Sparkles, FileText, Wrench, FileCheck, Clock, CheckCircle } from "lucide-react";

const cn = (...a) => a.filter(Boolean).join(" ");

const ICON_CFG = {
  raise:  { Icon: Wrench,       bg: "bg-blue-100",    ic: "text-blue-500"    },
  open:   { Icon: FileCheck,    bg: "bg-gray-100",    ic: "text-gray-500"    },
  wip:    { Icon: Clock,        bg: "bg-amber-100",   ic: "text-amber-500"   },
  closed: { Icon: CheckCircle,  bg: "bg-emerald-100", ic: "text-emerald-600" },
};

const BADGE_CFG = {
  blue:  "bg-blue-100 text-blue-700",
  gray:  "bg-gray-100 text-gray-700",
  amber: "bg-amber-100 text-amber-700",
  green: "bg-emerald-100 text-emerald-700",
};

export default function StaticQuickActions({ actions }) {
  const navigate = useNavigate();

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 h-full">
      <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2 mb-4">
        <Sparkles className="w-4 h-4 text-emerald-500" />
        Quick Actions
      </h3>

      <button
        onClick={() => navigate("/leases/agreements/create")}
        className="w-full bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-colors mb-4"
      >
        <FileText className="w-4 h-4" />
        Create Lease
      </button>

      <div className="space-y-0.5">
        {actions.map((action) => {
          const cfg = ICON_CFG[action.id] || ICON_CFG.open;
          const { Icon } = cfg;
          return (
            <div
              key={action.id}
              className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0", cfg.bg)}>
                  <Icon className={cn("w-4 h-4", cfg.ic)} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">{action.label}</p>
                  <p className="text-xs text-gray-400">{action.sub}</p>
                </div>
              </div>
              {action.count != null && (
                <span
                  className={cn(
                    "text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0",
                    BADGE_CFG[action.color] || BADGE_CFG.gray
                  )}
                >
                  {action.count}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
