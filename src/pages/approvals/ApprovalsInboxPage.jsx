import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, XCircle, SkipForward, RefreshCw, Inbox, ExternalLink, Clock } from "lucide-react";
import toast from "react-hot-toast";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import { agreementApprovalsAPI, amendmentApprovalsAPI, documentApprovalsAPI, agreementsAPI } from "../../services/api";

const STATUS_COLOR = { PENDING: "amber", APPROVED: "emerald", REJECTED: "red", SKIPPED: "gray" };

const TYPE_CONFIG = {
  agreement: { label: "Agreement", color: "blue",    api: agreementApprovalsAPI },
  amendment:  { label: "Amendment", color: "purple",  api: amendmentApprovalsAPI },
  document:   { label: "Document",  color: "gray",   api: documentApprovalsAPI },
};

function CommentRow({ onConfirm, onCancel, loading, label }) {
  const [comment, setComment] = useState("");
  return (
    <div className="mt-2 flex flex-col gap-2">
      <textarea
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
        rows={2}
        placeholder="Add a comment (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>Cancel</Button>
        <Button type="button" size="sm" loading={loading} onClick={() => onConfirm(comment)}>{label}</Button>
      </div>
    </div>
  );
}

function InboxRow({ step, onRefresh }) {
  const navigate = useNavigate();
  const [actioning, setActioning] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const typeCfg = TYPE_CONFIG[step._type] || TYPE_CONFIG.agreement;

  const doAction = async (action, comment) => {
    setActioning(true);
    try {
      await typeCfg.api.action(step.id, { action, comments: comment || "" });
      toast.success(action === "approve" ? "Step approved" : action === "reject" ? "Step rejected" : "Step skipped");
      setExpanded(null);
      onRefresh();
    } catch (err) {
      toast.error(err.message || "Action failed");
    } finally {
      setActioning(false);
    }
  };

  const waitingDays = step.created_at
    ? Math.floor((Date.now() - new Date(step.created_at)) / 86400000)
    : null;

  const linkTo =
    step._type === "amendment"
      ? `/leases/amendments/${step.amendment}`
      : step._type === "document"
      ? `/leases/agreements/${step.agreement}`
      : `/leases/agreements/${step.agreement}`;

  const linkLabel =
    step._type === "amendment"
      ? step.amendment_title || `Amendment #${step.amendment}`
      : step.agreement_lease_id || `Agreement #${step.agreement}`;

  return (
    <div className="p-4 border border-gray-200 rounded-xl bg-white hover:border-gray-300 transition-colors">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <Badge color={STATUS_COLOR[step.status] || "gray"}>{step.status}</Badge>
            <Badge color={typeCfg.color}>{typeCfg.label}</Badge>
            <span className="text-xs text-gray-400">Step {step.step_order}</span>
            {waitingDays !== null && step.status === "PENDING" && (
              <span className="text-xs text-amber-600 font-medium">
                {waitingDays === 0 ? "Received today" : `Waiting ${waitingDays}d`}
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-gray-900 truncate">{step.step_name}</p>
          {step.step_description && (
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{step.step_description}</p>
          )}
          <div className="flex items-center gap-4 mt-2 flex-wrap text-xs text-gray-500">
            <span>
              <span className="font-medium text-gray-700">{typeCfg.label}:</span>{" "}
              <button
                onClick={() => navigate(linkTo)}
                className="text-emerald-600 hover:underline inline-flex items-center gap-1"
              >
                {linkLabel}
                <ExternalLink className="w-3 h-3" />
              </button>
            </span>
            {step.agreement_tenant_name && (
              <span>
                <span className="font-medium text-gray-700">Tenant:</span> {step.agreement_tenant_name}
              </span>
            )}
            {step.approver_role && (
              <span>
                <span className="font-medium text-gray-700">Role:</span> {step.approver_role}
              </span>
            )}
          </div>
        </div>

        {step.status === "PENDING" && (
          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" icon={CheckCircle2} loading={actioning && !expanded} onClick={() => doAction("approve", "")} className="text-xs">
              Approve
            </Button>
            <Button size="sm" variant="danger" icon={XCircle} onClick={() => setExpanded(expanded === "reject" ? null : "reject")} className="text-xs">
              Reject
            </Button>
            {!step.approval_required && (
              <Button size="sm" variant="secondary" icon={SkipForward} onClick={() => setExpanded(expanded === "skip" ? null : "skip")} className="text-xs">
                Skip
              </Button>
            )}
          </div>
        )}

        {step.status !== "PENDING" && step.actioned_at && (
          <div className="text-xs text-gray-400 shrink-0">
            {new Date(step.actioned_at).toLocaleDateString()}
          </div>
        )}
      </div>

      {expanded === "reject" && (
        <CommentRow label="Confirm Reject" loading={actioning} onConfirm={(c) => doAction("reject", c)} onCancel={() => setExpanded(null)} />
      )}
      {expanded === "skip" && (
        <CommentRow label="Confirm Skip" loading={actioning} onConfirm={(c) => doAction("skip", c)} onCancel={() => setExpanded(null)} />
      )}

      {step.comments && step.status !== "PENDING" && (
        <p className="mt-2 text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2 border border-gray-100">
          <span className="font-medium">Comment: </span>{step.comments}
        </p>
      )}
    </div>
  );
}

const STATUS_FILTERS = ["PENDING", "APPROVED", "REJECTED", "SKIPPED", ""];
const TYPE_FILTERS = ["", "agreement", "amendment", "document"];

export default function ApprovalsInboxPage() {
  const navigate = useNavigate();
  const [mainTab, setMainTab] = useState("approvals");
  const [steps, setSteps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [typeFilter, setTypeFilter] = useState("");
  const [awaitingAgreements, setAwaitingAgreements] = useState([]);
  const [awaitingLoading, setAwaitingLoading] = useState(false);

  const fetchSteps = async () => {
    setLoading(true);
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const [agreementSteps, amendmentSteps, documentSteps] = await Promise.all([
        agreementApprovalsAPI.list(params).then((r) => (r?.results || r || []).map((s) => ({ ...s, _type: "agreement" }))),
        amendmentApprovalsAPI.list(params).then((r) => (r?.results || r || []).map((s) => ({ ...s, _type: "amendment" }))),
        documentApprovalsAPI.list(params).then((r) => (r?.results || r || []).map((s) => ({ ...s, _type: "document" }))),
      ]);
      const all = [...agreementSteps, ...amendmentSteps, ...documentSteps].sort(
        (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
      );
      setSteps(all);
    } catch (err) {
      toast.error(err.message || "Failed to load approvals");
      setSteps([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAwaitingWorkflow = async () => {
    setAwaitingLoading(true);
    try {
      const res = await agreementsAPI.awaitingWorkflow();
      setAwaitingAgreements(res?.results || res || []);
    } catch (err) {
      toast.error(err.message || "Failed to load agreements");
      setAwaitingAgreements([]);
    } finally {
      setAwaitingLoading(false);
    }
  };

  useEffect(() => { fetchSteps(); }, [statusFilter]);
  useEffect(() => {
    if (mainTab === "awaiting-workflow") fetchAwaitingWorkflow();
  }, [mainTab]);

  const filtered = typeFilter ? steps.filter((s) => s._type === typeFilter) : steps;
  const pendingCount = steps.filter((s) => s.status === "PENDING").length;

  return (
    <div>
      {/* Main tab switcher */}
      <div className="flex gap-1 mb-5 bg-gray-100 p-1 rounded-xl w-fit">
        <button
          onClick={() => setMainTab("approvals")}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            mainTab === "approvals" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
          }`}
        >
          Approvals Inbox
          {pendingCount > 0 && (
            <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-[10px] bg-amber-500 text-white rounded-full">
              {pendingCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setMainTab("awaiting-workflow")}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            mainTab === "awaiting-workflow" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
          }`}
        >
          Awaiting Workflow
          {awaitingAgreements.length > 0 && (
            <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-[10px] bg-blue-500 text-white rounded-full">
              {awaitingAgreements.length}
            </span>
          )}
        </button>
      </div>

      {mainTab === "awaiting-workflow" ? (
        <div>
          <div className="flex justify-end mb-3">
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchAwaitingWorkflow} loading={awaitingLoading}>
              Refresh
            </Button>
          </div>
          {awaitingLoading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : awaitingAgreements.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Clock className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">No agreements awaiting workflow</p>
              <p className="text-sm text-gray-400 mt-1">All submitted agreements have been assigned an approval workflow.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {awaitingAgreements.map((agreement) => (
                <div key={agreement.id} className="p-4 border border-blue-200 rounded-xl bg-blue-50 flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge color="blue">Awaiting Workflow</Badge>
                      <span className="text-xs text-gray-500">{agreement.agreement_type}</span>
                    </div>
                    <p className="text-sm font-semibold text-gray-900">{agreement.lease_id}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{agreement.tenant_name || `Agreement #${agreement.id}`}</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/leases/agreements/${agreement.id}?tab=review&assign_workflow=1`)}
                  >
                    Assign Workflow
                    <ExternalLink className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Filter bar */}
          <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Status filters */}
              {STATUS_FILTERS.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    statusFilter === s
                      ? "bg-emerald-100 text-emerald-700 border border-emerald-300"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {s || "All"}
                  {s === "PENDING" && pendingCount > 0 && (
                    <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 text-[10px] bg-amber-500 text-white rounded-full">
                      {pendingCount}
                    </span>
                  )}
                </button>
              ))}

              {/* Divider */}
              <span className="w-px h-5 bg-gray-300 mx-1" />

              {/* Type filters */}
              {TYPE_FILTERS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    typeFilter === t
                      ? "bg-blue-100 text-blue-700 border border-blue-300"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {t ? TYPE_CONFIG[t].label : "All Types"}
                </button>
              ))}
            </div>
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchSteps} loading={loading}>
              Refresh
            </Button>
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Inbox className="w-12 h-12 text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">No approval steps found</p>
              <p className="text-sm text-gray-400 mt-1">
                {statusFilter === "PENDING"
                  ? "No pending approvals — you're all caught up."
                  : "No steps match the selected filters."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((step) => (
                <InboxRow key={`${step._type}-${step.id}`} step={step} onRefresh={fetchSteps} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
