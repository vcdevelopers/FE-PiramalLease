import { useState, useEffect, useCallback } from "react";
import { CheckCircle2, XCircle, SkipForward, Clock, AlertCircle, Loader2, Lock, GitMerge } from "lucide-react";
import toast from "react-hot-toast";
import Card from "../../../../../components/ui/Card";
import Button from "../../../../../components/ui/Button";
import Badge from "../../../../../components/ui/Badge";
import { agreementApprovalsAPI, getActiveScopeId } from "../../../../../services/api";
import { useAuth } from "../../../../../contexts/AuthContext";

const STATUS_CONFIG = {
  PENDING: { color: "amber", icon: Clock, label: "Pending" },
  APPROVED: { color: "emerald", icon: CheckCircle2, label: "Approved" },
  REJECTED: { color: "red", icon: XCircle, label: "Rejected" },
  SKIPPED: { color: "gray", icon: SkipForward, label: "Skipped" },
};

function ApprovalStepCard({ step, onAction, locked, canApprove }) {
  const [actioning, setActioning] = useState(false);
  const [comment, setComment] = useState("");
  const [showComment, setShowComment] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const cfg = STATUS_CONFIG[step.status] || STATUS_CONFIG.PENDING;
  const StatusIcon = cfg.icon;
  const isPending = step.status === "PENDING";

  const handleAction = async (action) => {
    if (action !== "approve" && !showComment) {
      setPendingAction(action);
      setShowComment(true);
      return;
    }
    setActioning(true);
    try {
      await onAction(step.id, { action, comments: comment });
      setShowComment(false);
      setComment("");
      setPendingAction(null);
    } finally {
      setActioning(false);
    }
  };

  const confirmWithComment = () => {
    if (pendingAction) handleAction(pendingAction);
  };

  return (
    <div className={`border rounded-xl p-4 bg-white transition-shadow ${locked ? "border-gray-100 opacity-60" : "border-gray-200 hover:shadow-sm"}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 ${
            locked ? "bg-gray-100 text-gray-400" :
            step.status === "APPROVED" ? "bg-emerald-100 text-emerald-600" :
            step.status === "REJECTED" ? "bg-red-100 text-red-600" :
            step.status === "SKIPPED" ? "bg-gray-100 text-gray-500" :
            "bg-amber-100 text-amber-600"
          }`}>
            {locked ? <Lock className="w-4 h-4" /> : <StatusIcon className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900">
              Step {step.step_order}: {step.step_name || `Approval Step ${step.step_order}`}
            </p>
            {step.approver_role && (
              <p className="text-xs text-gray-500 mt-0.5">Required role: {step.approver_role}</p>
            )}
            {step.approver_name && (
              <p className="text-xs text-gray-500">Approver: {step.approver_name}</p>
            )}
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          <Badge color={cfg.color}>{cfg.label}</Badge>
        </div>
      </div>

      {step.comments && (
        <div className="mt-3 p-2 bg-gray-50 rounded-lg text-xs text-gray-600">
          <span className="font-medium">Comment:</span> {step.comments}
        </div>
      )}

      {step.actioned_at && (
        <p className="mt-2 text-xs text-gray-400">
          Actioned: {new Date(step.actioned_at).toLocaleString()}
        </p>
      )}

      {locked && isPending && (
        <p className="mt-3 text-xs text-gray-400 flex items-center gap-1">
          <Lock className="w-3 h-3" /> Waiting for prior steps to complete
        </p>
      )}

      {isPending && !locked && canApprove && !showComment && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => handleAction("approve")}
            loading={actioning}
            icon={CheckCircle2}
          >
            Approve
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => handleAction("reject")}
            loading={actioning}
            icon={XCircle}
          >
            Reject
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleAction("skip")}
            loading={actioning}
            icon={SkipForward}
          >
            Skip
          </Button>
        </div>
      )}

      {isPending && !locked && !canApprove && (
        <p className="mt-3 text-xs text-gray-400 italic">You do not have permission to action this step.</p>
      )}

      {isPending && showComment && (
        <div className="mt-3 space-y-2">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={`Add a comment for ${pendingAction}...`}
            rows={2}
            className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none resize-none"
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={confirmWithComment} loading={actioning}>
              Confirm {pendingAction}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => { setShowComment(false); setComment(""); setPendingAction(null); }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ApprovalsTab({ agreementId, agreement }) {
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { user, memberships, activeModulePermissions } = useAuth();
  const isAdmin = user?.is_superuser || user?.is_staff;
  const approvalPerms = activeModulePermissions?.APPROVALS || {};
  const hasApprovePermission = isAdmin || approvalPerms.can_approve === true;

  // Active role name + code (mirroring backend _validate_agreement_approval_access)
  const activeMembership = memberships?.find((m) => String(m.scope_id) === String(getActiveScopeId()));
  const activeRoleName = activeMembership?.role_name || "";
  const activeRoleCode = activeMembership?.role_code || "";

  // Returns true if this user can action the given step:
  //   1. is admin, OR
  //   2. has module-level approve permission AND
  //      a. step has no assigned approver OR assigned approver is current user AND
  //      b. step has no required role OR user's role name/code matches (case-insensitive)
  const canActionStep = (step) => {
    if (isAdmin) return true;
    if (!hasApprovePermission) return false;
    if (step.approver && step.approver !== user?.id) return false;
    if (!step.approver_role) return true;
    const required = step.approver_role.toLowerCase();
    return (
      activeRoleName.toLowerCase() === required ||
      activeRoleCode.toLowerCase() === required
    );
  };

  const fetchApprovals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await agreementApprovalsAPI.byAgreement(agreementId);
      const list = Array.isArray(res) ? res : res?.results || [];
      setApprovals(list);
    } catch (err) {
      setError(err.message || "Failed to load approval steps");
    } finally {
      setLoading(false);
    }
  }, [agreementId]);

  useEffect(() => {
    fetchApprovals();
  }, [fetchApprovals]);

  const handleAction = async (stepId, payload) => {
    try {
      await agreementApprovalsAPI.action(stepId, payload);
      toast.success(`Step ${payload.action}d successfully`);
      await fetchApprovals();
    } catch (err) {
      toast.error(err.message || `Failed to ${payload.action} step`);
      throw err;
    }
  };

  if (loading) {
    return (
      <Card className="p-8 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
        <span className="ml-3 text-sm text-gray-500">Loading approval steps...</span>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <div className="flex items-center gap-3 text-red-600">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={fetchApprovals} className="mt-4">
          Retry
        </Button>
      </Card>
    );
  }

  const sorted = approvals.slice().sort((a, b) => a.step_order - b.step_order);

  // Determine the lowest step_order that is still PENDING — only that step is actionable
  const lowestPendingOrder = sorted.find((a) => a.status === "PENDING")?.step_order ?? null;

  const allComplete = approvals.length > 0 && approvals.every((a) => a.status === "APPROVED" || a.status === "SKIPPED");
  const anyRejected = approvals.some((a) => a.status === "REJECTED");
  const pending = approvals.filter((a) => a.status === "PENDING");

  const workflowName = agreement?.approval_rule_name || null;

  return (
    <Card className="p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Approval Workflow</h2>
          {workflowName && (
            <p className="text-xs text-purple-700 bg-purple-50 border border-purple-100 rounded-full px-2.5 py-0.5 mt-1 inline-block">
              Template: {workflowName}
            </p>
          )}
          {approvals.length > 0 && (
            <p className="text-xs text-gray-500 mt-1">
              {approvals.length} step{approvals.length !== 1 ? "s" : ""} total
              {pending.length > 0 && ` · ${pending.length} pending`}
            </p>
          )}
        </div>
        <Button size="sm" variant="secondary" onClick={fetchApprovals}>
          Refresh
        </Button>
      </div>

      {approvals.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <GitMerge className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm font-medium">No approval steps yet</p>
          <p className="text-xs mt-1 max-w-xs mx-auto">
            {agreement?.status === "AWAITING_WORKFLOW"
              ? "Assign an approval workflow from the Review + Actions tab to start the approval process."
              : agreement?.status === "DRAFT"
              ? "Submit the agreement for review, then assign an approval workflow."
              : "Once an approval workflow is assigned to this agreement, steps will appear here."}
          </p>
        </div>
      ) : (
        <>
          {allComplete && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-700 text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              All steps complete — agreement is ready to activate.
            </div>
          )}
          {anyRejected && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-sm">
              <XCircle className="w-4 h-4 shrink-0" />
              One or more steps were rejected. Contact the approver or resubmit the agreement.
            </div>
          )}

          <div className="space-y-3">
            {sorted.map((step) => {
              const isLocked = step.status === "PENDING" && step.step_order !== lowestPendingOrder;
              return (
                <ApprovalStepCard
                  key={step.id}
                  step={step}
                  onAction={handleAction}
                  locked={isLocked}
                  canApprove={canActionStep(step)}
                />
              );
            })}
          </div>
        </>
      )}
    </Card>
  );
}
