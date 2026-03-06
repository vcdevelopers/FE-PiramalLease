import { Building2, Layers, MapPin, ChevronRight, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useScope } from "../../contexts/ScopeContext";

const SCOPE_ICONS = {
  ORG: Building2,
  COMPANY: Layers,
  ENTITY: MapPin,
  SITE: MapPin,
};

const SCOPE_COLORS = {
  ORG:     { bg: "bg-emerald-50", text: "text-emerald-700", badge: "bg-emerald-100 text-emerald-700" },
  COMPANY: { bg: "bg-blue-50",    text: "text-blue-700",    badge: "bg-blue-100 text-blue-700" },
  ENTITY:  { bg: "bg-purple-50",  text: "text-purple-700",  badge: "bg-purple-100 text-purple-700" },
  SITE:    { bg: "bg-amber-50",   text: "text-amber-700",   badge: "bg-amber-100 text-amber-700" },
};

function scopeBreadcrumb(scope) {
  const parts = [];
  if (scope.org?.name)     parts.push(scope.org.name);
  if (scope.company?.name) parts.push(scope.company.name);
  if (scope.entity?.name)  parts.push(scope.entity.name);
  if (scope.site?.name)    parts.push(scope.site.name);
  // Remove last element if it equals scope.name (avoid duplicate)
  if (parts.length > 1 && parts[parts.length - 1] === scope.name) parts.pop();
  return parts.join(" › ");
}

export default function ScopeSelectPage() {
  const { memberships, user, logout, clearNeedsScopeSelection } = useAuth();
  const { switchScope } = useScope();
  const navigate = useNavigate();

  const handleSelect = (membership) => {
    switchScope(membership.scope_id, membership.scope_type, membership.scope_name);
    clearNeedsScopeSelection();
    navigate("/", { replace: true });
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-7 h-7 text-emerald-600" />
          </div>
          <h1 className="text-xl font-semibold text-gray-800">Select Workspace</h1>
          <p className="text-sm text-gray-500 mt-1">
            {user?.first_name
              ? `Welcome, ${user.first_name}. `
              : ""}
            Choose the workspace you want to work in.
          </p>
        </div>

        {/* Scope cards */}
        <div className="space-y-2">
          {memberships.map((m) => {
            const Icon = SCOPE_ICONS[m.scope_type] || Building2;
            const colors = SCOPE_COLORS[m.scope_type] || SCOPE_COLORS.ORG;
            const breadcrumb = scopeBreadcrumb({
              name: m.scope_name,
              org: m.org,
              company: m.company,
              entity: m.entity,
              site: m.site,
            });

            return (
              <button
                key={m.scope_id}
                onClick={() => handleSelect(m)}
                className="w-full flex items-center gap-4 px-5 py-4 bg-white border border-gray-200 rounded-xl hover:border-emerald-300 hover:shadow-sm transition-all text-left group cursor-pointer"
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${colors.bg}`}>
                  <Icon className={`w-5 h-5 ${colors.text}`} />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{m.scope_name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${colors.badge}`}>
                      {m.scope_type}
                    </span>
                    {breadcrumb && (
                      <span className="text-xs text-gray-400 truncate">{breadcrumb}</span>
                    )}
                  </div>
                  {m.role_name && (
                    <p className="text-xs text-gray-400 mt-0.5">Role: {m.role_name}</p>
                  )}
                </div>

                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-emerald-500 shrink-0 transition-colors" />
              </button>
            );
          })}
        </div>

        {/* Logout link */}
        <div className="mt-8 text-center">
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
