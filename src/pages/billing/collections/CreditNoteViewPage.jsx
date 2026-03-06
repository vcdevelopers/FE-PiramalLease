import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { creditNotesAPI } from "../../../services/api";
import PageHeader from "../../../components/ui/PageHeader";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";

const STATUS_COLOR = {
  DRAFT: "gray",
  PENDING_APPROVAL: "amber",
  APPROVED: "blue",
  APPLIED: "emerald",
  REJECTED: "red",
  CANCELLED: "gray",
};

export default function CreditNoteViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showApplyConfirm, setShowApplyConfirm] = useState(false);

  useEffect(() => {
    setLoading(true);
    creditNotesAPI.get(id).then(setData).catch(() => setData(null)).finally(() => setLoading(false));
  }, [id]);

  const refresh = () => creditNotesAPI.get(id).then(setData);

  const handleApprove = async () => {
    setActing(true);
    try {
      await creditNotesAPI.approve(id);
      toast.success("Credit note approved");
      refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActing(false);
    }
  };

  const handleReject = async () => {
    setActing(true);
    try {
      await creditNotesAPI.reject(id, rejectReason);
      toast.success("Credit note rejected");
      setShowRejectForm(false);
      setRejectReason("");
      refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActing(false);
    }
  };

  const handleApply = async () => {
    setActing(true);
    try {
      await creditNotesAPI.apply(id);
      toast.success("Credit note applied to invoice");
      setShowApplyConfirm(false);
      refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActing(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!data) return <div className="text-center py-12 text-gray-500">Credit note not found</div>;

  const inv = data.invoice_details;
  const canApprove = data.status === "DRAFT" || data.status === "PENDING_APPROVAL";
  const canApply = data.status === "APPROVED";

  return (
    <div>
      <PageHeader
        title={data.credit_note_number}
        subtitle={data.reason}
        backTo="/billing/collections/credit-notes"
        actions={
          <div className="flex gap-2">
            {canApprove && (
              <Button size="sm" onClick={handleApprove} loading={acting && !showRejectForm}>
                Approve
              </Button>
            )}
            {canApprove && !showRejectForm && (
              <Button variant="danger" size="sm" onClick={() => setShowRejectForm(true)}>
                Reject
              </Button>
            )}
            {canApply && !showApplyConfirm && (
              <Button size="sm" variant="secondary" onClick={() => setShowApplyConfirm(true)}>
                Apply to Invoice
              </Button>
            )}
          </div>
        }
      />

      {/* Inline reject form */}
      {showRejectForm && (
        <Card className="p-4 mb-4 max-w-2xl border-red-200 bg-red-50">
          <p className="text-sm font-medium text-red-700 mb-2">Reject this credit note</p>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Rejection reason (optional)"
            rows={2}
            className="w-full text-sm border border-red-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-red-400 resize-none bg-white mb-3"
          />
          <div className="flex gap-2">
            <Button size="sm" variant="danger" onClick={handleReject} loading={acting}>
              Confirm Reject
            </Button>
            <Button size="sm" variant="secondary" onClick={() => { setShowRejectForm(false); setRejectReason(""); }}>
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {/* Inline apply confirm */}
      {showApplyConfirm && (
        <Card className="p-4 mb-4 max-w-2xl border-blue-200 bg-blue-50">
          <p className="text-sm font-medium text-blue-700 mb-1">Apply credit note to invoice?</p>
          <p className="text-xs text-blue-600 mb-3">
            This will reduce the invoice balance by ₹{data.amount}. This action cannot be undone.
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleApply} loading={acting}>Confirm Apply</Button>
            <Button size="sm" variant="secondary" onClick={() => setShowApplyConfirm(false)}>Cancel</Button>
          </div>
        </Card>
      )}

      <Card className="p-6 max-w-2xl">
        <div className="flex gap-2 mb-4">
          <Badge color={STATUS_COLOR[data.status] || "gray"}>{data.status}</Badge>
        </div>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div><dt className="text-gray-500">Credit Note #</dt><dd className="font-medium">{data.credit_note_number}</dd></div>
          <div><dt className="text-gray-500">Amount</dt><dd className="font-medium">₹{data.amount}</dd></div>
          <div><dt className="text-gray-500">Date</dt><dd>{data.credit_note_date}</dd></div>
          <div><dt className="text-gray-500">Reason</dt><dd>{data.reason}</dd></div>
          <div><dt className="text-gray-500">Approved By</dt><dd>{data.approved_by_name ?? "—"}</dd></div>
          {data.rejection_reason && (
            <div className="col-span-2">
              <dt className="text-gray-500">Rejection Reason</dt>
              <dd className="text-red-600">{data.rejection_reason}</dd>
            </div>
          )}
          {data.reason_details && (
            <div className="col-span-2">
              <dt className="text-gray-500">Reason Details</dt>
              <dd>{data.reason_details}</dd>
            </div>
          )}
        </dl>
        {inv && (
          <div className="mt-6 pt-4 border-t">
            <h4 className="text-sm font-semibold mb-2">Linked Invoice</h4>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-gray-600 text-sm">#{inv.invoice_number}</span>
              <span className="text-gray-400">·</span>
              <span className="text-sm">Total: ₹{inv.total_amount}</span>
              <Button variant="ghost" size="sm" onClick={() => navigate(`/billing/invoices/${inv.id}`)}>
                View Invoice
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
