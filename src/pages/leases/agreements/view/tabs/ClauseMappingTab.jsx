import { BookOpen, ChevronDown, ChevronUp, Link2, Plus, Trash2 } from "lucide-react";
import Button from "../../../../../components/ui/Button";
import Card from "../../../../../components/ui/Card";
import Input from "../../../../../components/ui/Input";
import Select from "../../../../../components/ui/Select";

const createEmptyMapping = () => ({
  clause_id: "",
  section_id: "",
  custom_config: {},
  custom_body_text: "",
});

export default function ClauseMappingTab({
  loading,
  saving,
  mappings,
  setMappings,
  clauseOptions,
  sectionOptions,
  hasStructure,
  onSubmit,
}) {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const rows = mappings.length > 0 ? mappings : [createEmptyMapping()];

  const updateRow = (index, patch) => {
    const next = rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row));
    setMappings(next);
  };

  const addRow = () => {
    setMappings([...rows, createEmptyMapping()]);
  };

  const removeRow = (index) => {
    const next = rows.filter((_, rowIndex) => rowIndex !== index);
    setMappings(next.length ? next : [createEmptyMapping()]);
  };

  const moveRow = (index, direction) => {
    const next = [...rows];
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= next.length) return;
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
    setMappings(next);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 max-w-4xl">
      <div className="flex items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-sm">
        <Link2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
        <div>
          <p className="font-medium text-emerald-800">Map Clause Library templates to this agreement</p>
          <p className="text-emerald-700 text-xs mt-0.5">
            This tab links reusable Clause Library entries to agreement sections.
            Legal terms for this agreement are configured in the <strong>Legal Config</strong> tab.
          </p>
        </div>
      </div>

      {!hasStructure && (
        <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm">
          <BookOpen className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <p className="text-amber-800">
            Agreement structure is not selected yet. You can still pick clauses now, but section mapping will be
            available after selecting a structure in <strong>Basic &amp; Parties</strong>.
          </p>
        </div>
      )}

      {rows.map((row, index) => (
        <Card key={`${index}-${row.clause_id || "new"}`} className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-700">Mapping {index + 1}</p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => moveRow(index, -1)}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                title="Move up"
              >
                <ChevronUp className="w-4 h-4 text-gray-500" />
              </button>
              <button
                type="button"
                disabled={index === rows.length - 1}
                onClick={() => moveRow(index, 1)}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
                title="Move down"
              >
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>
              <Button type="button" variant="ghost" onClick={() => removeRow(index)} icon={Trash2}>
                Remove
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Select
              label="Clause Template"
              value={row.clause_id || ""}
              onChange={(e) => updateRow(index, { clause_id: e.target.value })}
              options={clauseOptions}
              placeholder="Select clause"
            />
            <Select
              label={hasStructure ? "Agreement Section" : "Agreement Section (requires structure)"}
              value={row.section_id || ""}
              onChange={(e) => updateRow(index, { section_id: e.target.value })}
              options={sectionOptions}
              placeholder={hasStructure ? "Select section" : "Select structure first"}
              disabled={!hasStructure}
            />
          </div>
          <Input
            label="Custom Body Text (optional)"
            value={row.custom_body_text || ""}
            onChange={(e) => updateRow(index, { custom_body_text: e.target.value })}
            placeholder="Override default clause text for this agreement"
          />
        </Card>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" icon={Plus} onClick={addRow}>
          Add Clause Mapping
        </Button>
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          Save Clause Mapping
        </Button>
      </div>
    </form>
  );
}
