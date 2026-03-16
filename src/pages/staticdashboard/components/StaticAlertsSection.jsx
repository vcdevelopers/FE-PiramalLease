import { useState } from "react";
import { Bell, AlertTriangle, Clock, MapPin, Check, X, Plus } from "lucide-react";

const ICON_MAP = { triangle: AlertTriangle, clock: Clock };

const STYLES = {
  error:   { border: "border-l-4 border-red-400",   bg: "bg-red-50",   iconColor: "text-red-500"   },
  warning: { border: "border-l-4 border-amber-400", bg: "bg-amber-50", iconColor: "text-amber-500" },
};

function CreateTaskModal({ alert, onClose }) {
  const [title, setTitle] = useState(alert ? `Follow up: ${alert.title}` : "");
  const [notes, setNotes] = useState("");
  const [date,  setDate]  = useState("");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-base font-bold text-gray-900">Create Task</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          <input
            type="text"
            placeholder="Task title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
          <textarea
            placeholder="Notes / reminder"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-y"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          />
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
          >
            Save Task
          </button>
        </div>
      </div>
    </div>
  );
}

export default function StaticAlertsSection({ alerts }) {
  const [dismissed,   setDismissed]   = useState(new Set());
  const [acknowledged, setAcknowledged] = useState(new Set());
  const [taskAlert,   setTaskAlert]   = useState(null); // alert object for CreateTaskModal

  const visible     = alerts.filter((a) => !dismissed.has(a.id));
  const actionCount = visible.filter((a) => !acknowledged.has(a.id)).length;

  const dismiss     = (id) => setDismissed((p)    => new Set([...p, id]));
  const acknowledge = (id) => setAcknowledged((p) => new Set([...p, id]));

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <Bell className="w-4 h-4 text-gray-600" />
            Alerts
            {actionCount > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-100 text-red-700">
                {actionCount} action required
              </span>
            )}
          </h3>
        </div>

        {visible.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-6">No active alerts</p>
        )}

        <div className="space-y-3">
          {visible.map((alert) => {
            const style  = STYLES[alert.type] || STYLES.warning;
            const Icon   = ICON_MAP[alert.icon] || AlertTriangle;
            const isAcked = acknowledged.has(alert.id);

            return (
              <div
                key={alert.id}
                className={`rounded-r-xl p-4 transition-opacity ${style.border} ${style.bg} ${isAcked ? "opacity-60" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${style.iconColor}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-gray-800 leading-snug">{alert.title}</p>
                      <span className="text-[10px] text-gray-400 whitespace-nowrap flex-shrink-0 mt-0.5">{alert.age}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{alert.desc}</p>
                    <div className="flex items-center gap-3 mt-2.5 flex-wrap">
                      <button className="text-xs text-emerald-600 font-medium hover:underline flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {alert.site} &rsaquo;
                      </button>
                      {!isAcked && (
                        <button
                          onClick={() => acknowledge(alert.id)}
                          className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1 transition-colors"
                        >
                          <Check className="w-3 h-3" /> Acknowledge
                        </button>
                      )}
                      <button
                        onClick={() => dismiss(alert.id)}
                        className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setTaskAlert(alert)}
                        className="text-xs text-emerald-600 font-medium hover:underline flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" /> Create Task
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {taskAlert && (
        <CreateTaskModal alert={taskAlert} onClose={() => setTaskAlert(null)} />
      )}
    </>
  );
}
