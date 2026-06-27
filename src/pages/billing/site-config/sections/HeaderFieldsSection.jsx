import { Plus, Trash2, FileText } from "lucide-react";

/**
 * Editor for SiteBillingConfig.header_fields JSONField.
 * Backend structure: { field_name: is_required (bool) }
 * UI: list of { name, required } rows → converted to/from that dict on save.
 */
export default function HeaderFieldsSection({ form, setForm, readOnly }) {
  // Represent header_fields as an array of { name, required } for easy editing
  const rows = form.header_fields_rows ?? [];

  const setRows = (next) =>
    setForm((prev) => ({ ...prev, header_fields_rows: next }));

  const addRow = () => setRows([...rows, { name: "", required: false }]);

  const removeRow = (idx) => setRows(rows.filter((_, i) => i !== idx));

  const setRow = (idx, field, value) =>
    setRows(rows.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-semibold text-gray-800">Invoice Header Fields</h3>
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={addRow}
            className="flex items-center gap-1 text-xs text-emerald-600 hover:text-emerald-800 font-medium"
          >
            <Plus className="w-3.5 h-3.5" /> Add Field
          </button>
        )}
      </div>
      <p className="text-xs text-gray-500">
        Custom fields shown on invoice headers. Mark required fields — they must be filled before an invoice is sent.
      </p>
      {rows.length === 0 ? (
        <p className="text-xs text-gray-400 italic">No custom header fields configured.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((row, idx) => (
            <div key={idx} className="flex items-center gap-3 p-2 border border-gray-200 rounded-lg">
              <input
                type="text"
                value={row.name}
                onChange={(e) => setRow(idx, "name", e.target.value)}
                placeholder="Field name (e.g. PO Number)"
                readOnly={readOnly}
                className="flex-1 text-sm border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-emerald-500"
              />
              <label className="flex items-center gap-1.5 text-xs text-gray-600 whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={row.required}
                  disabled={readOnly}
                  onChange={(e) => setRow(idx, "required", e.target.checked)}
                  className="rounded"
                />
                Required
              </label>
              {!readOnly && (
                <button type="button" onClick={() => removeRow(idx)} className="text-red-400 hover:text-red-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Convert rows array → backend dict format */
export function serializeHeaderFields(rows = []) {
  return Object.fromEntries(rows.filter((r) => r.name.trim()).map((r) => [r.name.trim(), r.required]));
}

/** Convert backend dict → rows array */
export function deserializeHeaderFields(dict = {}) {
  return Object.entries(dict).map(([name, required]) => ({ name, required: !!required }));
}
