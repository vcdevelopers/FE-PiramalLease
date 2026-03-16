import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ShieldCheck, Info,
  Building2, Users, FileCheck, TrendingUp, Receipt, CreditCard,
  LayoutDashboard, GitMerge, FileText,
  Eye, Plus, Pencil, Trash2, Check,
} from "lucide-react";
import { rolesAPI } from "../../../services/api";
import { useUserManagementBasePath } from "../../../contexts/UserManagementContext";
import PageHeader from "../../../components/ui/PageHeader";
import Badge from "../../../components/ui/Badge";
import Button from "../../../components/ui/Button";

const MODULE_DEFS = [
  { key: "PROPERTY",    label: "Properties",           icon: Building2,     color: "emerald" },
  { key: "TENANT",      label: "Tenant Setup",          icon: Users,         color: "blue" },
  { key: "LEASE",       label: "Lease Management",      icon: FileCheck,     color: "purple" },
  { key: "REVENUE",     label: "Rent Schedule & Revenue", icon: TrendingUp,  color: "amber" },
  { key: "AR",          label: "Invoices & AR",         icon: Receipt,       color: "orange" },
  { key: "COLLECTIONS", label: "Payments & Collections", icon: CreditCard,   color: "teal" },
  { key: "DASHBOARD",   label: "Dashboard & Analytics", icon: LayoutDashboard, color: "indigo" },
  { key: "APPROVALS",   label: "Approval Matrices",     icon: GitMerge,      color: "rose" },
  { key: "DOCUMENTS",   label: "Documents",             icon: FileText,      color: "gray" },
];

const PERM_KEYS = ["can_view", "can_create", "can_edit", "can_delete", "can_approve"];
const PERM_LABELS = { can_view: "View", can_create: "Create", can_edit: "Edit", can_delete: "Delete", can_approve: "Approve" };
const PERM_ICONS = { can_view: Eye, can_create: Plus, can_edit: Pencil, can_delete: Trash2, can_approve: Check };

const ICON_COLORS = {
  emerald: "bg-emerald-50 text-emerald-600",
  blue: "bg-blue-50 text-blue-600",
  purple: "bg-purple-50 text-purple-600",
  amber: "bg-amber-50 text-amber-600",
  orange: "bg-orange-50 text-orange-600",
  teal: "bg-teal-50 text-teal-600",
  indigo: "bg-indigo-50 text-indigo-600",
  rose: "bg-rose-50 text-rose-600",
  gray: "bg-gray-100 text-gray-600",
};

export default function RoleViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const basePath = useUserManagementBasePath();
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchRole = useCallback(async () => {
    try {
      const data = await rolesAPI.get(id);
      setRole(data);
    } catch {
      toast.error("Failed to load role details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchRole(); }, [fetchRole]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!role) return <div className="text-center py-12 text-gray-500">Role not found</div>;

  // Build a lookup from module key → permission object
  const mpByModule = {};
  (role.module_permissions || []).forEach((mp) => {
    mpByModule[mp.module] = mp;
  });

  const activeModules = MODULE_DEFS.filter((def) => {
    const mp = mpByModule[def.key];
    return mp && PERM_KEYS.some((k) => mp[k]);
  });

  return (
    <div>
      <PageHeader
        title={role.name}
        subtitle="Role Permissions"
        backTo={`${basePath}/roles`}
        actions={
          <Button
            variant="secondary"
            onClick={() => navigate(`${basePath}/roles/${id}/edit`)}
          >
            Edit Role
          </Button>
        }
      />

      {/* Role Info */}
      <div className="border-l-2 border-emerald-500 pl-5 py-5 pr-5 mb-6 rounded-r-lg">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h4 className="text-sm font-semibold text-gray-700">Role Details</h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <p className="text-xs text-gray-500">Name</p>
            <p className="text-sm font-medium text-gray-800">{role.name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Code</p>
            <p className="text-sm font-mono text-gray-800">{role.code}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Scope</p>
            <p className="text-sm text-gray-800">{role.scope_name || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Access</p>
            <p className="text-sm text-gray-800">
              {role.role_type === "ADMIN" ? "Full bypass (Admin)" : "Module permissions"}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {role.is_system && <Badge color="purple">System</Badge>}
            <Badge color={role.status === "PUBLISHED" ? "emerald" : "amber"}>
              {role.status || "DRAFT"}
            </Badge>
            <Badge color={role.is_active !== false ? "emerald" : "red"}>
              {role.is_active !== false ? "Active" : "Inactive"}
            </Badge>
          </div>
        </div>
      </div>

      {/* Info banner */}
      {role.role_type === "ADMIN" ? (
        <div className="flex items-start gap-2 mb-6 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <Info className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-700">
            This is an <strong>Admin role</strong> — it bypasses all module permission checks and has unrestricted access to everything.
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-2 mb-6 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
          <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
          <p className="text-xs text-blue-700">
            Module-level permissions for this role. To change them, edit the role.
            Only <strong>Published</strong> roles can be assigned to users.
          </p>
        </div>
      )}

      {/* Module permissions grid */}
      {activeModules.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {MODULE_DEFS.map((def) => {
            const mp = mpByModule[def.key];
            const enabledPerms = mp ? PERM_KEYS.filter((k) => mp[k]) : [];
            if (enabledPerms.length === 0) return null;
            const Icon = def.icon;
            const iconClass = ICON_COLORS[def.color] || "bg-gray-100 text-gray-500";
            return (
              <div key={def.key} className="bg-white border-2 border-emerald-200 rounded-xl p-4 shadow-sm">
                <div className="flex items-center gap-3 mb-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconClass}`}>
                    <Icon style={{ width: "1.125rem", height: "1.125rem" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800">{def.label}</p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full px-2 py-0.5 shrink-0">
                    {enabledPerms.length} perm{enabledPerms.length !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {PERM_KEYS.map((k) => {
                    const PIcon = PERM_ICONS[k];
                    const on = mp?.[k];
                    return (
                      <div
                        key={k}
                        className={`flex flex-col items-center gap-1 py-2 px-1 rounded-lg border text-center ${
                          on
                            ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                            : "bg-gray-50 border-gray-100 text-gray-300"
                        }`}
                      >
                        <PIcon className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-medium leading-none">{PERM_LABELS[k]}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modules with no access */}
      {MODULE_DEFS.filter((def) => !mpByModule[def.key] || PERM_KEYS.every((k) => !mpByModule[def.key][k])).length > 0 && (
        <div className="mt-6">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">No Access</p>
          <div className="flex flex-wrap gap-2">
            {MODULE_DEFS.filter((def) => !mpByModule[def.key] || PERM_KEYS.every((k) => !mpByModule[def.key][k])).map((def) => {
              const Icon = def.icon;
              return (
                <div key={def.key} className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-gray-400">
                  <Icon className="w-3.5 h-3.5" />
                  <span className="text-xs">{def.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
