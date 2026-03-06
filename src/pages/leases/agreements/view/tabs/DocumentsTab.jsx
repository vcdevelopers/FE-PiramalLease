import { useState, useEffect, useCallback } from "react";
import { Download, Pencil, X, CheckCircle2, XCircle, SkipForward, Clock, ChevronDown, ChevronUp, Link2 } from "lucide-react";
import toast from "react-hot-toast";
import Card from "../../../../../components/ui/Card";
import Button from "../../../../../components/ui/Button";
import Input from "../../../../../components/ui/Input";
import Select from "../../../../../components/ui/Select";
import EmptyState from "../../../../../components/ui/EmptyState";
import Badge from "../../../../../components/ui/Badge";
import { LEASE_DOC_TYPE_OPTIONS } from "../constants";
import { leaseLinkedDocumentsAPI, documentApprovalsAPI } from "../../../../../services/api";

const DOC_STEP_CFG = {
  PENDING:  { cls: "text-amber-600 bg-amber-100",    icon: Clock,        label: "Pending" },
  APPROVED: { cls: "text-emerald-600 bg-emerald-100", icon: CheckCircle2, label: "Approved" },
  REJECTED: { cls: "text-red-600 bg-red-100",          icon: XCircle,     label: "Rejected" },
  SKIPPED:  { cls: "text-gray-500 bg-gray-100",        icon: SkipForward, label: "Skipped" },
};

function DocApprovalStepCard({ step, onAction }) {
  const [actioning, setActioning] = useState(false);
  const [showComment, setShowComment] = useState(null);
  const [comment, setComment] = useState("");
  const cfg = DOC_STEP_CFG[step.status] || DOC_STEP_CFG.PENDING;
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
    <div className="flex items-start gap-3 py-2 border-b border-gray-100 last:border-0">
      <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${cfg.cls}`}>
        <Icon className="w-3 h-3" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-gray-800">
          Step {step.step_order}: {step.step_name || `Step ${step.step_order}`}
        </p>
        {step.approver_role && <p className="text-[10px] text-gray-500">Role: {step.approver_role}</p>}
        {step.comments && <p className="text-[10px] text-gray-400 mt-0.5">"{step.comments}"</p>}
        {isPending && !showComment && (
          <div className="mt-1.5 flex gap-1.5 flex-wrap">
            <button
              onClick={() => doAction("approve")}
              disabled={actioning}
              className="text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5 hover:bg-emerald-100"
            >
              {actioning ? "…" : "Approve"}
            </button>
            <button
              onClick={() => setShowComment("reject")}
              className="text-[10px] font-medium text-red-600 bg-red-50 border border-red-200 rounded px-2 py-0.5 hover:bg-red-100"
            >
              Reject
            </button>
            {!step.approval_required && (
              <button
                onClick={() => setShowComment("skip")}
                className="text-[10px] font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded px-2 py-0.5 hover:bg-gray-100"
              >
                Skip
              </button>
            )}
          </div>
        )}
        {isPending && showComment && (
          <div className="mt-1.5 space-y-1.5">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`Comment for ${showComment}...`}
              rows={2}
              className="w-full text-xs border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-emerald-500 resize-none"
            />
            <div className="flex gap-1.5">
              <button
                onClick={() => doAction(showComment)}
                disabled={actioning}
                className="text-[10px] font-medium text-white bg-emerald-600 rounded px-2 py-0.5 hover:bg-emerald-700"
              >
                {actioning ? "…" : `Confirm ${showComment}`}
              </button>
              <button
                onClick={() => { setShowComment(null); setComment(""); }}
                className="text-[10px] font-medium text-gray-600 bg-gray-100 rounded px-2 py-0.5 hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
      <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0 ${cfg.cls}`}>{cfg.label}</span>
    </div>
  );
}

function LinkedDocumentsSection({ agreementId }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [steps, setSteps] = useState({});
  const [loadingSteps, setLoadingSteps] = useState({});

  const fetchDocs = useCallback(() => {
    if (!agreementId) return;
    setLoading(true);
    leaseLinkedDocumentsAPI
      .byAgreement(agreementId)
      .then((r) => setDocs(Array.isArray(r) ? r : r?.results || []))
      .catch(() => setDocs([]))
      .finally(() => setLoading(false));
  }, [agreementId]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  const fetchSteps = async (docId) => {
    setLoadingSteps((p) => ({ ...p, [docId]: true }));
    try {
      const res = await documentApprovalsAPI.byDocument(docId);
      setSteps((p) => ({ ...p, [docId]: Array.isArray(res) ? res : res?.results || [] }));
    } finally {
      setLoadingSteps((p) => ({ ...p, [docId]: false }));
    }
  };

  const toggleExpand = (docId) => {
    if (expandedId === docId) {
      setExpandedId(null);
    } else {
      setExpandedId(docId);
      if (!steps[docId]) fetchSteps(docId);
    }
  };

  const handleAction = async (stepId, payload, docId) => {
    try {
      await documentApprovalsAPI.action(stepId, payload);
      toast.success(`Step ${payload.action}d`);
      fetchSteps(docId);
    } catch (err) {
      toast.error(err.message || "Action failed");
      throw err;
    }
  };

  if (loading) return (
    <div className="flex justify-center py-6">
      <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (docs.length === 0) return (
    <p className="text-xs text-gray-400 text-center py-4">No linked documents requiring approval.</p>
  );

  return (
    <div className="space-y-2">
      {docs.map((doc) => {
        const docSteps = steps[doc.id] || [];
        const pending = docSteps.filter((s) => s.status === "PENDING").length;
        const isExpanded = expandedId === doc.id;
        return (
          <div key={doc.id} className="border border-gray-200 rounded-xl overflow-hidden">
            <div
              className="flex items-center justify-between px-4 py-3 bg-white cursor-pointer hover:bg-gray-50"
              onClick={() => toggleExpand(doc.id)}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Link2 className="w-4 h-4 text-blue-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{doc.title || doc.document_type}</p>
                  <p className="text-xs text-gray-500">{doc.document_type}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {pending > 0 && (
                  <Badge color="amber">{pending} pending</Badge>
                )}
                {isExpanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
              </div>
            </div>
            {isExpanded && (
              <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
                {loadingSteps[doc.id] ? (
                  <p className="text-xs text-gray-400">Loading steps...</p>
                ) : docSteps.length === 0 ? (
                  <p className="text-xs text-gray-400">No approval steps for this document.</p>
                ) : (
                  <div>
                    {docSteps
                      .slice()
                      .sort((a, b) => a.step_order - b.step_order)
                      .map((step) => (
                        <DocApprovalStepCard
                          key={step.id}
                          step={step}
                          onAction={(stepId, payload) => handleAction(stepId, payload, doc.id)}
                        />
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function DocumentsTab({
  form,
  setForm,
  onUpload,
  uploading,
  documents,
  loading,
  onDelete,
  onEdit,
  agreementId,
}) {
  const [editingDoc, setEditingDoc] = useState(null); // full doc object when editing
  const [editFields, setEditFields] = useState({ title: "", description: "", document_type: "" });
  const [editSaving, setEditSaving] = useState(false);

  const startEdit = (doc) => {
    setEditingDoc(doc);
    setEditFields({
      title: doc.title || "",
      description: doc.description || "",
      document_type: doc.document_type || "",
    });
  };

  const cancelEdit = () => {
    setEditingDoc(null);
    setEditFields({ title: "", description: "", document_type: "" });
  };

  const handleSaveEdit = async () => {
    if (!editFields.title.trim()) return;
    setEditSaving(true);
    try {
      await onEdit(editingDoc.id, {
        title: editFields.title.trim(),
        description: editFields.description || "",
        document_type: editFields.document_type,
      });
      cancelEdit();
    } finally {
      setEditSaving(false);
    }
  };

  const setField = (k) => (e) => setEditFields((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="space-y-4">
      {/* Upload form (hidden while editing) */}
      {!editingDoc && (
        <Card className="p-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Upload Lease Document</h3>
          <form onSubmit={onUpload} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Document Type"
              value={form.document_type}
              onChange={(e) => setForm((p) => ({ ...p, document_type: e.target.value }))}
              options={LEASE_DOC_TYPE_OPTIONS}
            />
            <Input
              label="Title"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              required
            />
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">File <span className="text-red-500">*</span></label>
              <input
                type="file"
                onChange={(e) => setForm((p) => ({ ...p, file: e.target.files?.[0] || null }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" loading={uploading}>Upload Document</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Edit form (shown instead of upload form when editing) */}
      {editingDoc && (
        <Card className="p-6 border-2 border-blue-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-700">Edit Document</h3>
            <button type="button" onClick={cancelEdit} className="p-1 rounded-lg hover:bg-gray-100 text-gray-500">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Document Type"
              value={editFields.document_type}
              onChange={setField("document_type")}
              options={LEASE_DOC_TYPE_OPTIONS}
            />
            <Input
              label="Title"
              value={editFields.title}
              onChange={setField("title")}
              required
            />
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
              <textarea
                rows={3}
                value={editFields.description}
                onChange={setField("description")}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
              />
            </div>
            <p className="sm:col-span-2 text-xs text-gray-400">
              File cannot be replaced — to update the file, delete this document and upload a new one.
            </p>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" type="button" onClick={cancelEdit} disabled={editSaving}>Cancel</Button>
            <Button type="button" onClick={handleSaveEdit} loading={editSaving}>Save Changes</Button>
          </div>
        </Card>
      )}

      {/* Documents list */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : documents.length === 0 ? (
          <EmptyState title="No documents" description="Upload lease documents for this agreement." />
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Title</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Size</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Uploaded</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {documents.map((doc) => (
                <tr
                  key={doc.id}
                  className={`hover:bg-gray-50 ${editingDoc?.id === doc.id ? "bg-blue-50" : ""}`}
                >
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-800">{doc.title}</p>
                    {doc.description && (
                      <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[240px]">{doc.description}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{doc.document_type}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {doc.file_size ? `${(doc.file_size / 1024).toFixed(1)} KB` : "—"}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {/* View / Download */}
                      {doc.file && (
                        <a
                          href={doc.file}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                          title="View / Download"
                        >
                          <Download className="w-3.5 h-3.5" />
                          View
                        </a>
                      )}
                      {/* Edit */}
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
                        onClick={() => startEdit(doc)}
                        title="Edit document details"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      {/* Delete */}
                      <button
                        type="button"
                        className="text-xs text-red-500 hover:text-red-600 font-medium"
                        onClick={() => onDelete(doc.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Linked Documents with Approval Steps */}
      {agreementId && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Link2 className="w-4 h-4 text-blue-500" />
            <h4 className="text-sm font-semibold text-gray-700">Linked Documents & Approvals</h4>
          </div>
          <LinkedDocumentsSection agreementId={agreementId} />
        </div>
      )}
    </div>
  );
}
