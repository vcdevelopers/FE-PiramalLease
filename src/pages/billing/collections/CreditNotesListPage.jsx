import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, CheckCircle2, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { creditNotesAPI } from "../../../services/api";
import Button from "../../../components/ui/Button";
import Card from "../../../components/ui/Card";
import Badge from "../../../components/ui/Badge";
import EmptyState from "../../../components/ui/EmptyState";

const STATUS_COLOR = {
  DRAFT: "gray",
  PENDING_APPROVAL: "amber",
  APPROVED: "blue",
  APPLIED: "emerald",
  REJECTED: "red",
  CANCELLED: "gray",
};

export default function CreditNotesListPage() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(null); // CN id being actioned

  const fetchList = () => {
    setLoading(true);
    creditNotesAPI.list()
      .then((r) => setData(r?.results || r || []))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchList(); }, []);

  const handleApprove = async (e, cnId) => {
    e.stopPropagation();
    setActing(cnId);
    try {
      await creditNotesAPI.approve(cnId);
      toast.success("Credit note approved");
      fetchList();
    } catch (err) {
      toast.error(err.message || "Failed to approve");
    } finally {
      setActing(null);
    }
  };

  const handleReject = async (e, cnId) => {
    e.stopPropagation();
    setActing(cnId);
    try {
      await creditNotesAPI.reject(cnId, "");
      toast.success("Credit note rejected");
      fetchList();
    } catch (err) {
      toast.error(err.message || "Failed to reject");
    } finally {
      setActing(null);
    }
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button icon={Plus} onClick={() => navigate("/billing/collections/credit-notes/create")}>
          New Credit Note
        </Button>
      </div>
      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : data.length === 0 ? (
          <EmptyState
            title="No credit notes"
            actionLabel="New Credit Note"
            onAction={() => navigate("/billing/collections/credit-notes/create")}
          />
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Credit Note #</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Amount</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Reason</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.map((cn) => (
                <tr
                  key={cn.id}
                  onClick={() => navigate(`/billing/collections/credit-notes/${cn.id}`)}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  <td className="px-4 py-3 text-sm font-medium text-gray-800">{cn.credit_note_number}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">₹{cn.amount}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{cn.reason?.replace(/_/g, " ")}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{cn.credit_note_date}</td>
                  <td className="px-4 py-3">
                    <Badge color={STATUS_COLOR[cn.status] || "gray"}>{cn.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {cn.status === "PENDING_APPROVAL" && (
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={(e) => handleApprove(e, cn.id)}
                          disabled={acting === cn.id}
                          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {acting === cn.id ? "…" : "Approve"}
                        </button>
                        <button
                          onClick={(e) => handleReject(e, cn.id)}
                          disabled={acting === cn.id}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1 hover:bg-red-100 disabled:opacity-50"
                        >
                          <XCircle className="w-3 h-3" />
                          Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
