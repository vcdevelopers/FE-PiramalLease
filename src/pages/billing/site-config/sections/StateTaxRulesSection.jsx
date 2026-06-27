import { Plus, Trash2, Landmark } from "lucide-react";

const SPLIT_OPTIONS = [
  { value: "IGST", label: "IGST" },
  { value: "CGST_SGST", label: "CGST + SGST" },
];

/**
 * Editor for SiteBillingConfig.state_tax_rules JSONField.
 * Backend structure: [{ state, split, cgst_rate, sgst_rate }]
 */
export default function StateTaxRulesSection({ form, setForm, readOnly }) {
  const rows = form.state_tax_rules ?? [];

  const setRows = (next) => setForm((prev) => ({ ...prev, state_tax_rules: next }));

  const addRow = () =>
    setRows([...rows, { state: "", split: "CGST_SGST", cgst_rate: "", sgst_rate: "" }]);

  const removeRow = (idx) => setRows(rows.filter((_, i) => i !== idx));

  const setRow = (idx, field, value) =>
    setRows(rows.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Landmark className="w-4 h-4 text-purple-600" />
          <h3 className="text-sm font-semibold text-gray-800">State Tax Rules</h3>
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={addRow}
            className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-800 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Add Rule
          </button>
        )}
      </div>
      <p className="text-xs text-gray-500">
        Per-state GST split overrides. Used when tenant state differs from the site state.
      </p>
      {rows.length === 0 ? (
        <p className="text-xs text-gray-400 italic">No state tax rules configured.</p>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-5 gap-2 text-xs font-medium text-gray-500 px-2">
            <span className="col-span-1">State</span>
            <span className="col-span-1">Split</span>
            <span className="col-span-1">CGST %</span>
            <span className="col-span-1">SGST %</span>
            <span />
          </div>
          {rows.map((row, idx) => (
            <div key={idx} className="grid grid-cols-5 gap-2 items-center p-2 border border-gray-200 rounded-lg">
              <input
                type="text"
                value={row.state}
                onChange={(e) => setRow(idx, "state", e.target.value)}
                placeholder="e.g. MH"
                readOnly={readOnly}
                maxLength={35}
                className="text-sm border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <select
                value={row.split}
                disabled={readOnly}
                onChange={(e) => setRow(idx, "split", e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {SPLIT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={row.cgst_rate}
                onChange={(e) => setRow(idx, "cgst_rate", e.target.value)}
                placeholder="9"
                readOnly={readOnly}
                className="text-sm border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={row.sgst_rate}
                onChange={(e) => setRow(idx, "sgst_rate", e.target.value)}
                placeholder="9"
                readOnly={readOnly}
                className="text-sm border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-emerald-500"
              />
              {!readOnly ? (
                <button type="button" onClick={() => removeRow(idx)} className="text-red-400 hover:text-red-600 justify-self-center">
                  <Trash2 className="w-4 h-4" />
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Normalize rows for backend — convert rate strings to numbers */
export function serializeStateTaxRules(rows = []) {
  return rows
    .filter((r) => r.state.trim())
    .map((r) => ({
      state: r.state.trim(),
      split: r.split,
      cgst_rate: parseFloat(r.cgst_rate) || 0,
      sgst_rate: parseFloat(r.sgst_rate) || 0,
    }));
}

/** Convert backend array → editable rows (rates as strings for inputs) */
export function deserializeStateTaxRules(arr = []) {
  return arr.map((r) => ({
    state: r.state ?? "",
    split: r.split ?? "CGST_SGST",
    cgst_rate: r.cgst_rate != null ? String(r.cgst_rate) : "",
    sgst_rate: r.sgst_rate != null ? String(r.sgst_rate) : "",
  }));
}
