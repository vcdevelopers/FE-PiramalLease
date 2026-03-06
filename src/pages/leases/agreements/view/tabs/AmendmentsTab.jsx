import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { FilePen, Plus, X, Calendar, FileText, ChevronRight, Play, CheckCircle2, XCircle, SkipForward, Clock, ChevronDown, ChevronUp, Send } from "lucide-react";
import toast from "react-hot-toast";
import { leaseAmendmentsAPI, amendmentApprovalsAPI } from "../../../../../services/api";
import Button from "../../../../../components/ui/Button";
import Badge from "../../../../../components/ui/Badge";
import Input from "../../../../../components/ui/Input";
import Select from "../../../../../components/ui/Select";

const TYPE_OPTIONS = [
  { value: "RENT_REVISION", label: "Rent Revision" },
  { value: "AREA_CHANGE", label: "Area Change" },
  { value: "TERM_EXTENSION", label: "Term Extension" },
  { value: "RENEWAL", label: "Renewal" },
  { value: "EARLY_TERMINATION", label: "Early Termination" },
  { value: "PARTY_CHANGE", label: "Party Change" },
  { value: "CLAUSE_MODIFICATION", label: "Clause Modification" },
  { value: "ADDENDUM", label: "Addendum" },
  { value: "OTHER", label: "Other" },
];

const STATUS_COLOR = {
  PENDING: "amber",
  APPROVED: "emerald",
  REJECTED: "red",
  DRAFT: "gray",
  EXECUTED: "blue",
  PENDING_REVIEW: "amber",
  PENDING_APPROVAL: "amber",
};

const today = new Date().toISOString().slice(0, 10);

const emptyForm = {
  amendment_type: "OTHER",
  title: "",
  previous_version: "v1.0",
  new_version: "v1.1",
  is_major_version: false,
  amendment_date: today,
  effective_from: today,
  effective_to: "",
  description: "",
  reason: "",
  initiated_by: "",
  // structured data fields
  base_rent_monthly: "",
  expiry_date: "",
  initial_term_months: "",
  termination_date: "",
  new_tenant_id: "",
};

function AmendmentDataFields({ type, form, set }) {
  if (type === "RENT_REVISION") {
    return (
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
        <p className="text-xs font-medium text-amber-800 mb-2">Rent Change Details (applied on execute)</p>
        <Input
          label="New Monthly Rent"
          type="number"
          value={form.base_rent_monthly}
          onChange={set("base_rent_monthly")}
          placeholder="e.g. 105000"
        />
      </div>
    );
  }
  if (type === "TERM_EXTENSION" || type === "RENEWAL") {
    return (
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
        <p className="text-xs font-medium text-amber-800 mb-2">Term Change Details (applied on execute)</p>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="New Expiry Date"
            type="date"
            icon={Calendar}
            value={form.expiry_date}
            onChange={set("expiry_date")}
          />
          <Input
            label="New Term (months)"
            type="number"
            value={form.initial_term_months}
            onChange={set("initial_term_months")}
            placeholder="e.g. 36"
          />
        </div>
      </div>
    );
  }
  if (type === "EARLY_TERMINATION") {
    return (
      <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-xs font-medium text-red-800 mb-2">Early Termination Details (applied on execute)</p>
        <Input
          label="Termination Date"
          type="date"
          icon={Calendar}
          value={form.termination_date}
          onChange={set("termination_date")}
        />
        <p className="text-xs text-red-600 mt-1">Agreement will be marked TERMINATED on execute.</p>
      </div>
    );
  }
  if (type === "PARTY_CHANGE") {
    return (
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
        <p className="text-xs font-medium text-amber-800 mb-2">Party Change Details (applied on execute)</p>
        <Input
          label="New Tenant ID"
          type="number"
          value={form.new_tenant_id}
          onChange={set("new_tenant_id")}
          placeholder="Enter tenant ID"
        />
      </div>
    );
  }
  return null;
}

function buildAmendmentData(type, form) {
  if (type === "RENT_REVISION" && form.base_rent_monthly) {
    return { base_rent_monthly: parseFloat(form.base_rent_monthly) };
  }
  if ((type === "TERM_EXTENSION" || type === "RENEWAL") && (form.expiry_date || form.initial_term_months)) {
    const d = {};
    if (form.expiry_date) d.expiry_date = form.expiry_date;
    if (form.initial_term_months) d.initial_term_months = parseInt(form.initial_term_months, 10);
    return d;
  }
  if (type === "EARLY_TERMINATION" && form.termination_date) {
    return { termination_date: form.termination_date };
  }
  if (type === "PARTY_CHANGE" && form.new_tenant_id) {
    return { new_tenant_id: parseInt(form.new_tenant_id, 10) };
  }
  return {};
}

const STEP_CFG = {
  PENDING:  { cls: "text-amber-600 bg-amber-100",   icon: Clock,         label: "Pending" },
  APPROVED: { cls: "text-emerald-600 bg-emerald-100", icon: CheckCircle2, label: "Approved" },
  REJECTED: { cls: "text-red-600 bg-red-100",         icon: XCircle,      label: "Rejected" },
  SKIPPED:  { cls: "text-gray-500 bg-gray-100",       icon: SkipForward,  label: "Skipped" },
};

function AmendmentStepCard({ step, onAction }) {
  const [actioning, setActioning] = useState(false);
  const [showComment, setShowComment] = useState(null);
  const [comment, setComment] = useState("");
  const cfg = STEP_CFG[step.status] || STEP_CFG.PENDING;
  const Icon = cfg.icon;
  const isPending = step.status === "PENDING";

  const doAction = async (action) => {
    setActioning(true);
    try {
      await onAction(step.id, { action, comments: comment });
      setShowComment(null);
      setComment("");
    } finally {
      setActioning(false);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${cfg.cls}`}>
            <Icon className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-800">
              Step {step.step_order}: {step.step_name || `Approval Step ${step.step_order}`}
            </p>
            {step.approver_role && <p className="text-xs text-gray-500">Role: {step.approver_role}</p>}
            {step.approver_name && <p className="text-xs text-gray-500">Approver: {step.approver_name}</p>}
          </div>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${cfg.cls}`}>{cfg.label}</span>
      </div>
      {step.comments && (
        <p className="mt-2 text-xs text-gray-500 bg-gray-50 rounded px-2 py-1">
          <span className="font-medium">Comment:</span> {step.comments}
        </p>
      )}
      {isPending && !showComment && (
        <div className="mt-2 flex gap-2 flex-wrap">
          <Button size="sm" icon={CheckCircle2} loading={actioning} onClick={() => doAction("approve")}>Approve</Button>
          <Button size="sm" variant="danger" icon={XCircle} onClick={() => setShowComment("reject")}>Reject</Button>
          {!step.approval_required && (
            <Button size="sm" variant="secondary" icon={SkipForward} onClick={() => setShowComment("skip")}>Skip</Button>
          )}
        </div>
      )}
      {isPending && showComment && (
        <div className="mt-2 space-y-2">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={`Comment for ${showComment}...`}
            rows={2}
            className="w-full text-sm border border-gray-300 rounded-lg px-2 py-1.5 outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
          />
          <div className="flex gap-2">
            <Button size="sm" loading={actioning} onClick={() => doAction(showComment)}>Confirm {showComment}</Button>
            <Button size="sm" variant="secondary" onClick={() => { setShowComment(null); setComment(""); }}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AmendmentsTab({ agreementId }) {
  const navigate = useNavigate();
  const [amendments, setAmendments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [executingId, setExecutingId] = useState(null);
  const [submittingId, setSubmittingId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [approvalSteps, setApprovalSteps] = useState({});
  const [loadingSteps, setLoadingSteps] = useState({});

  const fetchAmendments = useCallback(() => {
    if (!agreementId) return;
    setLoading(true);
    leaseAmendmentsAPI
      .list({ agreement: agreementId })
      .then((r) => setAmendments(r?.results || r || []))
      .catch(() => setAmendments([]))
      .finally(() => setLoading(false));
  }, [agreementId]);

  useEffect(() => { fetchAmendments(); }, [fetchAmendments]);

  const set = (field) => (e) =>
    setForm((p) => ({ ...p, [field]: field === "is_major_version" ? e.target.checked : e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Title is required"); return; }
    setSaving(true);
    try {
      const payload = {
        agreement: parseInt(agreementId, 10),
        amendment_type: form.amendment_type,
        title: form.title,
        previous_version: form.previous_version,
        new_version: form.new_version,
        is_major_version: !!form.is_major_version,
        amendment_date: form.amendment_date,
        effective_from: form.effective_from,
        effective_to: form.effective_to || null,
        changes_summary: [],
        amendment_data: buildAmendmentData(form.amendment_type, form),
        description: form.description,
        reason: form.reason,
        initiated_by: form.initiated_by,
      };
      const created = await leaseAmendmentsAPI.create(payload);
      toast.success("Amendment created");
      setShowForm(false);
      setForm(emptyForm);
      fetchAmendments();
      navigate(`/leases/amendments/${created.id}`);
    } catch (err) {
      toast.error(err.message || "Failed to create amendment");
    } finally {
      setSaving(false);
    }
  };

  const handleExecute = async (e, amendmentId) => {
    e.stopPropagation();
    setExecutingId(amendmentId);
    try {
      await leaseAmendmentsAPI.execute(amendmentId);
      toast.success("Amendment executed — lease fields updated");
      fetchAmendments();
    } catch (err) {
      toast.error(err.message || "Failed to execute amendment");
    } finally {
      setExecutingId(null);
    }
  };

  const handleSubmitForApproval = async (e, amendmentId) => {
    e.stopPropagation();
    setSubmittingId(amendmentId);
    try {
      await leaseAmendmentsAPI.submit(amendmentId);
      toast.success("Amendment submitted for approval");
      fetchAmendments();
    } catch (err) {
      toast.error(err.message || "Failed to submit");
    } finally {
      setSubmittingId(null);
    }
  };

  const fetchApprovalSteps = async (amendmentId) => {
    setLoadingSteps((p) => ({ ...p, [amendmentId]: true }));
    try {
      const res = await amendmentApprovalsAPI.byAmendment(amendmentId);
      setApprovalSteps((p) => ({ ...p, [amendmentId]: Array.isArray(res) ? res : res?.results || [] }));
    } finally {
      setLoadingSteps((p) => ({ ...p, [amendmentId]: false }));
    }
  };

  const toggleExpand = (amendmentId) => {
    if (expandedId === amendmentId) {
      setExpandedId(null);
    } else {
      setExpandedId(amendmentId);
      if (!approvalSteps[amendmentId]) fetchApprovalSteps(amendmentId);
    }
  };

  const handleApprovalAction = async (stepId, payload, amendmentId) => {
    try {
      await amendmentApprovalsAPI.action(stepId, payload);
      toast.success(`Step ${payload.action}d`);
      fetchApprovalSteps(amendmentId);
      fetchAmendments();
    } catch (err) {
      toast.error(err.message || "Action failed");
      throw err;
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FilePen className="w-4 h-4 text-emerald-600" />
          <h4 className="text-sm font-semibold text-gray-700">Amendments</h4>
          {amendments.length > 0 && (
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{amendments.length}</span>
          )}
        </div>
        {!showForm && (
          <Button icon={Plus} onClick={() => setShowForm(true)} className="text-sm">
            Add Amendment
          </Button>
        )}
      </div>

      {/* Inline create form */}
      {showForm && (
        <div className="border border-emerald-200 rounded-xl bg-emerald-50/30 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" />
              <h5 className="text-sm font-semibold text-gray-700">New Amendment</h5>
            </div>
            <button
              type="button"
              onClick={() => { setShowForm(false); setForm(emptyForm); }}
              className="p-1 rounded text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Row 1 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Select
                label="Amendment Type"
                value={form.amendment_type}
                onChange={set("amendment_type")}
                options={TYPE_OPTIONS}
              />
              <Input
                label="Title *"
                icon={FileText}
                value={form.title}
                onChange={set("title")}
                placeholder="e.g. Rent revision FY2025"
                required
              />
              <Input
                label="Initiated By"
                value={form.initiated_by}
                onChange={set("initiated_by")}
                placeholder="Name or role"
              />
            </div>

            {/* Row 2 — Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input label="Amendment Date" type="date" icon={Calendar} value={form.amendment_date} onChange={set("amendment_date")} required />
              <Input label="Effective From" type="date" icon={Calendar} value={form.effective_from} onChange={set("effective_from")} required />
              <Input label="Effective To" type="date" icon={Calendar} value={form.effective_to} onChange={set("effective_to")} />
            </div>

            {/* Row 3 — Versions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Input label="Previous Version" value={form.previous_version} onChange={set("previous_version")} />
              <Input label="New Version" value={form.new_version} onChange={set("new_version")} />
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_major_version}
                    onChange={set("is_major_version")}
                    className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Major version
                </label>
              </div>
            </div>

            {/* Per-type structured data fields */}
            <AmendmentDataFields type={form.amendment_type} form={form} set={set} />

            {/* Reason & Description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Reason</label>
                <textarea
                  rows={2}
                  value={form.reason}
                  onChange={set("reason")}
                  placeholder="Why is this amendment needed?"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={set("description")}
                  placeholder="Details of the changes..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" type="button" onClick={() => { setShowForm(false); setForm(emptyForm); }}>
                Cancel
              </Button>
              <Button type="submit" loading={saving} icon={Plus}>
                Create Amendment
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Amendments list */}
      {loading ? (
        <div className="flex justify-center py-10">
          <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : amendments.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-gray-200 rounded-xl">
          <FilePen className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-500">No amendments yet</p>
          <p className="text-xs text-gray-400 mt-1">Click "Add Amendment" to record a change to this lease.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {amendments.map((a) => {
            const isExpanded = expandedId === a.id;
            const steps = approvalSteps[a.id] || [];
            const stepsLoading = loadingSteps[a.id];
            const isDraft = !a.approval_status || a.approval_status === "DRAFT" || a.approval_status === "PENDING_REVIEW";
            const isPendingApproval = a.approval_status === "PENDING_APPROVAL";
            return (
              <div key={a.id}>
                <div
                  onClick={() => navigate(`/leases/amendments/${a.id}`)}
                  className={`bg-white border border-gray-200 ${isExpanded ? "rounded-t-xl border-b-0" : "rounded-xl"} px-4 py-3 flex items-center gap-4 cursor-pointer hover:border-emerald-300 hover:bg-emerald-50/20 transition-colors`}
                >
                  <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-gray-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{a.title || `Amendment ${a.amendment_id}`}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {a.amendment_type?.replace(/_/g, " ")} · {a.amendment_id} · Effective {a.effective_from || "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right hidden sm:block">
                      <p className="text-xs text-gray-400">{a.amendment_date}</p>
                      <p className="text-xs text-gray-400">{a.previous_version} → {a.new_version}</p>
                    </div>
                    <Badge color={STATUS_COLOR[a.approval_status] || "gray"}>
                      {a.approval_status || "DRAFT"}
                    </Badge>
                    {isDraft && (
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={Send}
                        loading={submittingId === a.id}
                        onClick={(e) => handleSubmitForApproval(e, a.id)}
                        className="text-xs"
                      >
                        Submit
                      </Button>
                    )}
                    {a.approval_status === "APPROVED" && (
                      <Button
                        size="sm"
                        icon={Play}
                        loading={executingId === a.id}
                        onClick={(e) => handleExecute(e, a.id)}
                        className="text-xs"
                      >
                        Execute
                      </Button>
                    )}
                    {isPendingApproval && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); toggleExpand(a.id); }}
                        className="p-1 rounded hover:bg-gray-100 text-amber-500"
                        title="View approval steps"
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    )}
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                </div>
                {isExpanded && (
                  <div className="border-x border-b border-amber-200 rounded-b-xl px-4 pb-4 pt-3 bg-amber-50/20 space-y-2">
                    <p className="text-xs font-medium text-amber-700 mb-2">Approval Steps</p>
                    {stepsLoading ? (
                      <div className="flex items-center gap-2 text-xs text-gray-500 py-2">
                        <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                        Loading steps...
                      </div>
                    ) : steps.length === 0 ? (
                      <p className="text-xs text-gray-400 py-2">No approval steps found.</p>
                    ) : (
                      steps
                        .slice()
                        .sort((x, y) => x.step_order - y.step_order)
                        .map((step) => (
                          <AmendmentStepCard
                            key={step.id}
                            step={step}
                            onAction={(stepId, payload) => handleApprovalAction(stepId, payload, a.id)}
                          />
                        ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
