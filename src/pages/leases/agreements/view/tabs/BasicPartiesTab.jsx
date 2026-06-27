import { FileText, Users, Building2, StickyNote, Hash, Briefcase, AlertCircle, UserCircle } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../../../../components/ui/Button";
import Input from "../../../../../components/ui/Input";
import Select from "../../../../../components/ui/Select";
import { AGREEMENT_TYPE_OPTIONS } from "../constants";

export default function BasicPartiesTab({
  form,
  setForm,
  tenantOptions,
  siteOptions,
  structureOptions,
  contactOptions = [],
  contactsLoading = false,
  onSubmit,
  saving,
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Agreement */}
      <div className="border-l-2 border-emerald-500 pl-5 py-5 pr-5 rounded-r-lg">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="w-4 h-4 text-emerald-600" />
          <h4 className="text-sm font-semibold text-gray-700">Agreement</h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <Input
            label="Lease ID"
            icon={Hash}
            value={form.lease_id}
            onChange={(e) => setForm((p) => ({ ...p, lease_id: e.target.value }))}
            required
          />
          <Select
            label="Agreement Type"
            value={form.agreement_type}
            onChange={(e) => setForm((p) => ({ ...p, agreement_type: e.target.value }))}
            options={AGREEMENT_TYPE_OPTIONS}
          />
          <div>
            <Select
              label="Structure"
              value={form.structure}
              onChange={(e) => setForm((p) => ({ ...p, structure: e.target.value }))}
              options={[{ value: "", label: "— Select Structure —" }, ...(structureOptions ?? [])]}
            />
            {(structureOptions ?? []).length === 0 && (
              <p className="mt-1 flex items-center gap-1 text-xs text-amber-600">
                <AlertCircle className="w-3 h-3 shrink-0" />
                No structures found.{" "}
                <Link to="/leases/agreement-structures/create" className="underline underline-offset-2 font-medium hover:text-amber-800">
                  Create one →
                </Link>
              </p>
            )}
          </div>
          <Input
            label="Reference Code"
            icon={Briefcase}
            value={form.ref_code}
            onChange={(e) => setForm((p) => ({ ...p, ref_code: e.target.value }))}
          />
          <Input
            label="Landlord Entity"
            icon={Building2}
            value={form.landlord_entity}
            onChange={(e) => setForm((p) => ({ ...p, landlord_entity: e.target.value }))}
          />
        </div>
      </div>

      {/* Parties */}
      <div className="border-l-2 border-emerald-500 pl-5 py-5 pr-5 bg-gray-50 rounded-r-lg">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-emerald-600" />
          <h4 className="text-sm font-semibold text-gray-700">Parties</h4>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <Select
            label="Tenant"
            value={form.tenant}
            onChange={(e) => setForm((p) => ({ ...p, tenant: e.target.value, primary_contact: "" }))}
            options={tenantOptions}
          />
          <Select
            label="Site"
            value={form.site}
            onChange={(e) => setForm((p) => ({ ...p, site: e.target.value }))}
            options={siteOptions}
          />
        </div>
      </div>

      {/* Primary Contact */}
      <div className="border-l-2 border-emerald-500 pl-5 py-5 pr-5 rounded-r-lg">
        <div className="flex items-center gap-2 mb-4">
          <UserCircle className="w-4 h-4 text-emerald-600" />
          <h4 className="text-sm font-semibold text-gray-700">Primary Contact</h4>
        </div>
        {!form.tenant ? (
          <p className="text-xs text-gray-400">Select a tenant above to load contacts.</p>
        ) : contactsLoading ? (
          <p className="text-xs text-gray-400">Loading contacts…</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <Select
              label="Primary Contact"
              value={form.primary_contact}
              onChange={(e) => setForm((p) => ({ ...p, primary_contact: e.target.value }))}
              options={[
                { value: "", label: contactOptions.length === 0 ? "— No contacts found —" : "— None —" },
                ...contactOptions,
              ]}
            />
            {contactOptions.length === 0 && (
              <div className="flex items-end pb-1">
                <p className="text-xs text-amber-600 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  No contacts for this tenant yet.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Notes */}
      <div className="border-l-2 border-emerald-500 pl-5 py-5 pr-5 bg-gray-50 rounded-r-lg">
        <div className="flex items-center gap-2 mb-4">
          <StickyNote className="w-4 h-4 text-emerald-600" />
          <h4 className="text-sm font-semibold text-gray-700">Notes</h4>
        </div>
        <textarea
          rows={4}
          value={form.notes}
          onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          placeholder="Add any additional notes about this agreement..."
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          Save Basic & Parties
        </Button>
      </div>
    </form>
  );
}
