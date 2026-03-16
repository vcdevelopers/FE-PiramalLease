import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  agreementsAPI,
  agreementStructuresAPI,
  allocationsAPI,
  arRulesAPI,
  escalationTemplatesAPI,
  leaseAvailabilityAPI,
  leaseNotesAPI,
  leaseDocumentsAPI,
  siteBillingConfigAPI,
  sitesAPI,
  tenantCompaniesAPI,
} from "../../../../services/api";
import PageHeader from "../../../../components/ui/PageHeader";
import {
  AGREEMENT_VIEW_TABS,
  buildLeaseCamPayload,
  calculateBufferSummary,
  calculateAnnualRentFromMonthly,
  calculateMonthlyRentFromRateAndArea,
  cleanObject,
  deriveEscalationFormFromTemplate,
  hasLeaseCamOverride,
  resolveBaseRentMonthly,
  toNumberOrNull,
} from "./constants";
import AgreementTabsNav from "./AgreementTabsNav";
import AgreementTabPager from "./AgreementTabPager";
import BasicPartiesTab from "./tabs/BasicPartiesTab";
import PropertyAllocationTab from "./tabs/PropertyAllocationTab";
import FinancialsTab from "./tabs/FinancialsTab";
import ClausesTab from "./tabs/ClausesTab";
import ARRulesTab from "./tabs/ARRulesTab";
import NotesTab from "./tabs/NotesTab";
import DocumentsTab from "./tabs/DocumentsTab";
import ReviewActionsTab from "./tabs/ReviewActionsTab";
import TenantSetupTab from "./tabs/TenantSetupTab";
import ApprovalsTab from "./tabs/ApprovalsTab";

import Button from "../../../../components/ui/Button";
import Modal from "../../../../components/ui/Modal";
import Badge from "../../../../components/ui/Badge";
import { CalendarPlus, FileText, GitMerge } from "lucide-react";

const initialBasicForm = {
  lease_id: "",
  agreement_type: "OFFICE",
  structure: "",
  tenant: "",
  site: "",
  landlord_entity: "",
  ref_code: "",
  notes: "",
};

const initialFinancialForm = {
  commencement_date: "",
  expiry_date: "",
  initial_term_months: "",
  base_rent_monthly: "",
  rate_per_sqft_monthly: "",
  annual_rent: "",
  billing_frequency: "MONTHLY",
  payment_due_date: "1ST_DAY_OF_MONTH",
  first_rent_due_date: "",
  currency: "INR",
  rent_free_days: "",
  extended_buffer_days: "",
  extended_buffer_charge_percent: "50",
  escalation_template: "",
  escalation_type: "FIXED_PERCENT",
  escalation_value: "",
  escalation_frequency_months: "12",
  first_escalation_months: "12",
  apply_to_cam: false,
  apply_to_parking: false,
  cam_policy_source: "INHERIT_SITE",
  cam_allocation_basis: "PRO_RATA",
  cam_per_sqft_monthly: "",
  cam_fixed_amount_monthly: "",
  cam_percentage_value: "",
  cam_monthly_total: "",
  deposit_amount: "",
  deposit_months_equivalent: "",
  invoice_generate_rule: "1ST_DAY_OF_MONTH",
  gst_applicable: true,
  gst_rate: "18",
};

const initialAllocationForm = {
  allocation_level: "UNIT",
  floor: "",
  unit: "",
  allocation_mode: "FULL",
  allocated_area_sqft: "",
};

const initialDocForm = {
  document_type: "AGREEMENT",
  title: "",
  description: "",
  file: null,
};

const flattenSections = (sections = [], parentPath = "") =>
  sections.flatMap((section) => {
    const pathLabel = parentPath ? `${parentPath} / ${section.name}` : section.name;
    return [
      { value: String(section.id), label: pathLabel },
      ...flattenSections(section.children || [], pathLabel),
    ];
  });

const TAB_QUERY_MAP = {
  "tenant-setup": 0,
  "basic": 1,
  "allocation": 2,
  "financials": 3,
  "clauses": 4,
  "rules": 5,
  "notes": 6,
  "documents": 7,
  "review": 8,
  "approvals": 9,
};

export default function AgreementViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => {
    const tabParam = searchParams.get("tab");
    return TAB_QUERY_MAP[tabParam] ?? 0;
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [sites, setSites] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [structures, setStructures] = useState([]);

  const [basicForm, setBasicForm] = useState(initialBasicForm);
  const [financialForm, setFinancialForm] = useState(initialFinancialForm);
  const [serverBufferSummary, setServerBufferSummary] = useState(null);

  const [allocations, setAllocations] = useState([]);
  const [allocationsLoading, setAllocationsLoading] = useState(false);
  const [allocationForm, setAllocationForm] = useState(initialAllocationForm);
  const [floorOptions, setFloorOptions] = useState([]);
  const [unitOptions, setUnitOptions] = useState([]);

  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [noteText, setNoteText] = useState("");

  const [documents, setDocuments] = useState([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [docForm, setDocForm] = useState(initialDocForm);

  const [arRulesForm, setArRulesForm] = useState({
    dispute_hold: false,
    stop_interest_on_dispute: true,
    stop_reminders_on_dispute: true,
    credit_note_allowed: true,
    credit_note_requires_approval: true,
    max_credit_note_percent: "",
    auto_reminder_enabled: true,
    reminder_days_before_due: "7",
    reminder_days_after_due: "7",
    escalation_days: "30",
  });
  const [arRuleId, setArRuleId] = useState(null);
  const [siteConfig, setSiteConfig] = useState(null);

  const [savingBasic, setSavingBasic] = useState(false);
  const [savingFinancials, setSavingFinancials] = useState(false);
  const [savingAllocation, setSavingAllocation] = useState(false);
  const [savingARRules, setSavingARRules] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [workflowModalOpen, setWorkflowModalOpen] = useState(false);
  const [availableWorkflows, setAvailableWorkflows] = useState([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState("");
  const [workflowsLoading, setWorkflowsLoading] = useState(false);
  const [attachingWorkflow, setAttachingWorkflow] = useState(false);

  const openWorkflowModal = useCallback(async () => {
    setWorkflowModalOpen(true);
    setSelectedWorkflow("");
    setWorkflowsLoading(true);
    try {
      const res = await agreementsAPI.availableApprovalWorkflows(id);
      setAvailableWorkflows(res?.results || res || []);
    } catch (err) {
      toast.error(err?.message || "Failed to load workflows");
      setAvailableWorkflows([]);
    } finally {
      setWorkflowsLoading(false);
    }
  }, [id]);

  const handleAttachWorkflow = async () => {
    if (!selectedWorkflow) {
      toast.error("Select a workflow first");
      return;
    }
    setAttachingWorkflow(true);
    try {
      await agreementsAPI.attachApprovalWorkflow(id, {
        approval_rule_id: parseInt(selectedWorkflow, 10),
      });
      toast.success("Approval workflow assigned");
      setWorkflowModalOpen(false);
      await fetchAgreement();
    } catch (err) {
      toast.error(err?.message || "Failed to assign workflow");
    } finally {
      setAttachingWorkflow(false);
    }
  };

  const fetchAgreement = async () => {
    setLoading(true);
    try {
      const res = await agreementsAPI.get(id);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const hydrateForms = (agreement) => {
    setBasicForm({
      lease_id: agreement.lease_id || "",
      agreement_type: agreement.agreement_type || "OFFICE",
      structure: agreement.structure ? String(agreement.structure) : "",
      tenant: agreement.tenant ? String(agreement.tenant) : "",
      site: agreement.site ? String(agreement.site) : "",
      landlord_entity: agreement.landlord_entity || "",
      ref_code: agreement.ref_code || "",
      notes: agreement.notes || "",
    });

    setFinancialForm({
      commencement_date: agreement.term_dates?.commencement_date || "",
      expiry_date: agreement.term_dates?.expiry_date || "",
      initial_term_months: agreement.term_dates?.initial_term_months ?? "",
      base_rent_monthly: agreement.financials?.base_rent_monthly ?? "",
      rate_per_sqft_monthly: agreement.financials?.rate_per_sqft_monthly ?? "",
      annual_rent: agreement.financials?.annual_rent ?? "",
      billing_frequency: agreement.financials?.billing_frequency || "MONTHLY",
      payment_due_date: agreement.financials?.payment_due_date || "1ST_DAY_OF_MONTH",
      first_rent_due_date: agreement.financials?.first_rent_due_date || "",
      currency: agreement.financials?.currency || "INR",
      rent_free_days: agreement.rent_free?.rent_free_days ?? "",
      extended_buffer_days: agreement.rent_free?.extended_buffer_days ?? "",
      extended_buffer_charge_percent: agreement.rent_free?.extended_buffer_charge_percent ?? 50,
      escalation_template: agreement.escalation?.template ? String(agreement.escalation.template) : "",
      escalation_type: agreement.escalation?.escalation_type || "FIXED_PERCENT",
      escalation_value: agreement.escalation?.escalation_value ?? "",
      escalation_frequency_months: agreement.escalation?.escalation_frequency_months ?? 12,
      first_escalation_months: agreement.escalation?.first_escalation_months ?? 12,
      apply_to_cam: !!agreement.escalation?.apply_to_cam,
      apply_to_parking: !!agreement.escalation?.apply_to_parking,
      cam_policy_source: hasLeaseCamOverride(agreement.cam) ? "OVERRIDE" : "INHERIT_SITE",
      cam_allocation_basis: agreement.cam?.allocation_basis || "PRO_RATA",
      cam_per_sqft_monthly: agreement.cam?.per_sqft_monthly ?? "",
      cam_fixed_amount_monthly: agreement.cam?.fixed_amount_monthly ?? "",
      cam_percentage_value: agreement.cam?.percentage_value ?? "",
      cam_monthly_total: agreement.cam?.monthly_total ?? "",
      deposit_amount: agreement.deposit?.amount ?? "",
      deposit_months_equivalent: agreement.deposit?.months_equivalent ?? "",
      invoice_generate_rule: agreement.billing?.invoice_generate_rule || "1ST_DAY_OF_MONTH",
      gst_applicable: agreement.billing?.gst_applicable ?? true,
      gst_rate: agreement.billing?.gst_rate ?? 18,
    });
  };

  const fetchLookupData = async () => {
    sitesAPI.list().then((r) => setSites(r?.results || r || [])).catch(() => setSites([]));
    tenantCompaniesAPI.list().then((r) => setTenants(r?.results || r || [])).catch(() => setTenants([]));
    escalationTemplatesAPI
      .list()
      .then((r) => setTemplates(r?.results || r || []))
      .catch(() => setTemplates([]));
    agreementStructuresAPI
      .list()
      .then((r) => setStructures(r?.results || r || []))
      .catch(() => setStructures([]));
  };

  const fetchAllocationsAndUnits = async () => {
    if (!data?.site) {
      setAllocations([]);
      setFloorOptions([]);
      setUnitOptions([]);
      return;
    }
    setAllocationsLoading(true);
    try {
      const [allocRes, tree] = await Promise.all([
        allocationsAPI.byAgreement(id),
        leaseAvailabilityAPI.tree(data.site),
      ]);
      setAllocations(allocRes?.results || allocRes || []);

      const flattenedFloors = [];
      const flattenedUnits = [];
      (tree?.towers || []).forEach((tower) => {
        (tower.floors || []).forEach((floor) => {
          flattenedFloors.push({
            id: floor.id,
            label: `${tower.name} / ${floor.label || floor.number}`,
            available: floor.available_area_sqft,
            blocked: !!floor.has_floor_allocation,
          });
          (floor.units || []).forEach((unit) => {
            flattenedUnits.push({
              id: unit.id,
              label: `${tower.name} / ${floor.label || floor.number} / ${unit.unit_no}`,
              available: unit.available_area_sqft,
              disabled: !!unit.blocked_by_floor_allocation,
            });
          });
        });
      });
      setFloorOptions(flattenedFloors);
      setUnitOptions(flattenedUnits);
    } catch {
      setAllocations([]);
      setFloorOptions([]);
      setUnitOptions([]);
    } finally {
      setAllocationsLoading(false);
    }
  };

  const fetchNotes = async () => {
    setNotesLoading(true);
    try {
      const res = await leaseNotesAPI.byAgreement(id);
      setNotes(res?.results || res || []);
    } catch {
      setNotes([]);
    } finally {
      setNotesLoading(false);
    }
  };

  const fetchDocuments = async () => {
    setDocumentsLoading(true);
    try {
      const res = await leaseDocumentsAPI.list({ agreement_id: id });
      setDocuments(res?.results || res || []);
    } catch {
      setDocuments([]);
    } finally {
      setDocumentsLoading(false);
    }
  };

  const fetchARRules = async () => {
    try {
      const res = await arRulesAPI.byAgreement(id);
      setArRuleId(res.id);
      setArRulesForm({
        dispute_hold: res.dispute_hold ?? false,
        stop_interest_on_dispute: res.stop_interest_on_dispute ?? true,
        stop_reminders_on_dispute: res.stop_reminders_on_dispute ?? true,
        credit_note_allowed: res.credit_note_allowed ?? true,
        credit_note_requires_approval: res.credit_note_requires_approval ?? true,
        max_credit_note_percent: res.max_credit_note_percent != null ? String(res.max_credit_note_percent) : "",
        auto_reminder_enabled: res.auto_reminder_enabled ?? true,
        reminder_days_before_due: String(res.reminder_days_before_due ?? 7),
        reminder_days_after_due: String(res.reminder_days_after_due ?? 7),
        escalation_days: String(res.escalation_days ?? 30),
      });
    } catch {
      /* 404 = no record yet, keep defaults */
      setArRuleId(null);
    }
    if (data?.site) {
      try {
        const sc = await siteBillingConfigAPI.bySite(data.site);
        setSiteConfig(sc);
      } catch {
        setSiteConfig(null);
      }
    }
  };

  const handleSaveARRules = async (e) => {
    e.preventDefault();
    setSavingARRules(true);
    try {
      const payload = {
        dispute_hold: arRulesForm.dispute_hold,
        stop_interest_on_dispute: arRulesForm.stop_interest_on_dispute,
        stop_reminders_on_dispute: arRulesForm.stop_reminders_on_dispute,
        credit_note_allowed: arRulesForm.credit_note_allowed,
        credit_note_requires_approval: arRulesForm.credit_note_requires_approval,
        max_credit_note_percent: arRulesForm.max_credit_note_percent !== "" ? parseFloat(arRulesForm.max_credit_note_percent) : null,
        auto_reminder_enabled: arRulesForm.auto_reminder_enabled,
        reminder_days_before_due: parseInt(arRulesForm.reminder_days_before_due, 10) || 7,
        reminder_days_after_due: parseInt(arRulesForm.reminder_days_after_due, 10) || 7,
        escalation_days: parseInt(arRulesForm.escalation_days, 10) || 30,
      };
      if (arRuleId) {
        await arRulesAPI.update(arRuleId, payload);
      } else {
        const res = await arRulesAPI.create({ ...payload, agreement: parseInt(id, 10) });
        setArRuleId(res.id);
      }
      toast.success("AR rules saved");
      goNext();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingARRules(false);
    }
  };

  useEffect(() => {
    fetchAgreement();
    fetchLookupData();
  }, [id]);

  useEffect(() => {
    if (!data) return;
    hydrateForms(data);

    if (searchParams.get("assign_workflow") === "1" && data.status === "AWAITING_WORKFLOW") {
      openWorkflowModal();
      searchParams.delete("assign_workflow");
      setSearchParams(searchParams, { replace: true });
    }
  }, [data]);

  useEffect(() => {
    setServerBufferSummary(null);
  }, [id]);

  useEffect(() => {
    if (activeTab !== 3 || !id) return;
    if (!financialForm.commencement_date) {
      setServerBufferSummary(null);
      return;
    }

    const payload = {
      term_dates: cleanObject({
        commencement_date: financialForm.commencement_date || null,
        expiry_date: financialForm.expiry_date || null,
      }),
      financials: cleanObject({
        base_rent_monthly: null,
        rate_per_sqft_monthly: toNumberOrNull(financialForm.rate_per_sqft_monthly),
      }),
      rent_free: cleanObject({
        rent_free_days: toNumberOrNull(financialForm.rent_free_days),
        extended_buffer_days: toNumberOrNull(financialForm.extended_buffer_days),
        extended_buffer_charge_percent: toNumberOrNull(financialForm.extended_buffer_charge_percent),
      }),
    };

    const timer = setTimeout(async () => {
      try {
        const res = await agreementsAPI.pricingPreview(id, payload);
        setServerBufferSummary(res?.summary || null);
      } catch {
        setServerBufferSummary(null);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [
    activeTab,
    id,
    financialForm.commencement_date,
    financialForm.expiry_date,
    financialForm.rate_per_sqft_monthly,
    financialForm.base_rent_monthly,
    financialForm.rent_free_days,
    financialForm.extended_buffer_days,
    financialForm.extended_buffer_charge_percent,
  ]);

  useEffect(() => {
    if (activeTab === 2) fetchAllocationsAndUnits();
    if (activeTab === 5) fetchARRules();
    if (activeTab === 6) fetchNotes();
    if (activeTab === 7) fetchDocuments();
  }, [activeTab, data?.site]);

  const handleEscalationTemplateChange = (templateId) => {
    const selectedTemplate = templates.find((t) => String(t.id) === String(templateId));
    const derived = deriveEscalationFormFromTemplate(selectedTemplate);
    setFinancialForm((prev) => ({
      ...prev,
      escalation_template: templateId || "",
      ...(derived || {}),
    }));
  };

  const refreshAgreementWithMessage = async (msg) => {
    if (msg) toast.success(msg);
    await fetchAgreement();
  };

  const goBack = () => setActiveTab((prev) => Math.max(prev - 1, 0));
  const goNext = () =>
    setActiveTab((prev) => Math.min(prev + 1, AGREEMENT_VIEW_TABS.length - 1));

  const handleSaveBasic = async (e) => {
    e.preventDefault();
    setSavingBasic(true);
    try {
      await agreementsAPI.update(id, {
        lease_id: basicForm.lease_id,
        agreement_type: basicForm.agreement_type,
        structure: basicForm.structure ? parseInt(basicForm.structure, 10) : null,
        tenant: basicForm.tenant ? parseInt(basicForm.tenant, 10) : null,
        primary_contact: null,
        site: basicForm.site ? parseInt(basicForm.site, 10) : null,
        landlord_entity: basicForm.landlord_entity || "",
        ref_code: basicForm.ref_code || "",
        notes: basicForm.notes || "",
      });
      await refreshAgreementWithMessage("Basic details updated");
      goNext();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingBasic(false);
    }
  };

  const handleSaveFinancials = async (e) => {
    e.preventDefault();
    setSavingFinancials(true);
    try {
      const payload = {
        term_dates: cleanObject({
          commencement_date: financialForm.commencement_date || null,
          expiry_date: financialForm.expiry_date || null,
          initial_term_months: toNumberOrNull(financialForm.initial_term_months),
        }),
        financials: cleanObject({
          base_rent_monthly: effectiveBaseRentMonthly,
          rate_per_sqft_monthly: toNumberOrNull(financialForm.rate_per_sqft_monthly),
          annual_rent: calculateAnnualRentFromMonthly(effectiveBaseRentMonthly),
          billing_frequency: financialForm.billing_frequency,
          payment_due_date: financialForm.payment_due_date,
          first_rent_due_date: financialForm.first_rent_due_date || null,
          currency: financialForm.currency || "INR",
        }),
        rent_free: cleanObject({
          rent_free_start_date: financialForm.commencement_date || null,
          rent_free_days: toNumberOrNull(financialForm.rent_free_days),
          extended_buffer_days: toNumberOrNull(financialForm.extended_buffer_days),
          extended_buffer_charge_percent: toNumberOrNull(financialForm.extended_buffer_charge_percent),
        }),
        escalation: cleanObject({
          template: financialForm.escalation_template ? parseInt(financialForm.escalation_template, 10) : null,
          escalation_type: financialForm.escalation_type,
          escalation_value: toNumberOrNull(financialForm.escalation_value),
          escalation_frequency_months: toNumberOrNull(financialForm.escalation_frequency_months) || 12,
          first_escalation_months: toNumberOrNull(financialForm.first_escalation_months) || 12,
          apply_to_cam: !!financialForm.apply_to_cam,
          apply_to_parking: !!financialForm.apply_to_parking,
        }),
        cam: buildLeaseCamPayload(financialForm),
        deposit: cleanObject({
          amount: toNumberOrNull(financialForm.deposit_amount),
          months_equivalent: toNumberOrNull(financialForm.deposit_months_equivalent),
        }),
        billing: cleanObject({
          invoice_generate_rule: financialForm.invoice_generate_rule,
          gst_applicable: !!financialForm.gst_applicable,
          gst_rate: toNumberOrNull(financialForm.gst_rate) || 18,
        }),
      };
      await agreementsAPI.bundle(id, payload);
      await refreshAgreementWithMessage("Financials updated");
      goNext();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingFinancials(false);
    }
  };

  const handleCreateAllocation = async (e) => {
    e.preventDefault();
    setSavingAllocation(true);
    try {
      const isFloor = allocationForm.allocation_level === "FLOOR";
      const targetId = isFloor ? allocationForm.floor : allocationForm.unit;
      if (!targetId) {
        toast.error(`Please select a ${isFloor ? "floor" : "unit"}`);
        setSavingAllocation(false);
        return;
      }

      const payload = {
        agreement: parseInt(id, 10),
        allocation_level: allocationForm.allocation_level,
        allocation_mode: allocationForm.allocation_mode,
        allocated_area_sqft: toNumberOrNull(allocationForm.allocated_area_sqft),
      };
      if (isFloor) payload.floor = parseInt(targetId, 10);
      else payload.unit = parseInt(targetId, 10);

      await allocationsAPI.create(payload);
      setAllocationForm(initialAllocationForm);
      toast.success("Allocation added");
      await fetchAllocationsAndUnits();
      await fetchAgreement();
      goNext();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingAllocation(false);
    }
  };

  const handleDeleteAllocation = async (allocationId) => {
    try {
      await allocationsAPI.delete(allocationId);
      toast.success("Allocation removed");
      await fetchAllocationsAndUnits();
      await fetchAgreement();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      await leaseNotesAPI.create({
        agreement: parseInt(id, 10),
        note_text: noteText.trim(),
      });
      setNoteText("");
      toast.success("Note added");
      await fetchNotes();
      await fetchAgreement();
      goNext();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await leaseNotesAPI.delete(noteId);
      toast.success("Note deleted");
      await fetchNotes();
      await fetchAgreement();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleEditNote = async (noteId, noteText) => {
    await leaseNotesAPI.update(noteId, { note_text: noteText });
    toast.success("Note updated");
    await fetchNotes();
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!docForm.file) {
      toast.error("Please select a file");
      return;
    }
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append("agreement", id);
      fd.append("document_type", docForm.document_type);
      fd.append("title", docForm.title);
      fd.append("description", docForm.description || "");
      fd.append("file", docForm.file);
      await leaseDocumentsAPI.upload(fd);
      setDocForm(initialDocForm);
      toast.success("Document uploaded");
      await fetchDocuments();
      await fetchAgreement();
      goNext();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId) => {
    try {
      await leaseDocumentsAPI.delete(docId);
      toast.success("Document deleted");
      await fetchDocuments();
      await fetchAgreement();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleEditDocument = async (docId, fields) => {
    await leaseDocumentsAPI.update(docId, fields);
    toast.success("Document updated");
    await fetchDocuments();
  };

  const runStatusAction = async (action, label) => {
    setUpdatingStatus(true);
    try {
      await action(id);
      toast.success(label);
      await fetchAgreement();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return <div className="text-center py-12 text-gray-500">Agreement not found.</div>;
  }

  const tenantOptions = tenants.map((t) => ({ value: String(t.id), label: t.legal_name || `Tenant ${t.id}` }));
  const siteOptions = sites.map((s) => ({ value: String(s.id), label: s.name || s.code || `Site ${s.id}` }));
  const templateOptions = templates.map((t) => ({ value: String(t.id), label: t.name }));
  const structureOptions = structures.map((s) => ({ value: String(s.id), label: s.name || s.code || `Structure ${s.id}` }));
  const structureSections = Array.isArray(data?.structure?.sections) ? data.structure.sections : [];
  const sectionOptions = flattenSections(structureSections);
  const hasStructure = !!(data?.structure && (data.structure.id || data.structure));
  const totalAllocatedAreaFromData = toNumberOrNull(data?.total_allocated_area);
  const totalAllocatedAreaFromAllocations = allocations.reduce(
    (sum, alloc) => sum + (toNumberOrNull(alloc.allocated_area_sqft) || 0),
    0
  );
  const totalAllocatedAreaSqft =
    totalAllocatedAreaFromData !== null ? totalAllocatedAreaFromData : totalAllocatedAreaFromAllocations;
  const effectiveBaseRentMonthly = resolveBaseRentMonthly(
    financialForm.base_rent_monthly,
    financialForm.rate_per_sqft_monthly,
    totalAllocatedAreaSqft
  );
  const localBufferSummary = calculateBufferSummary({
    commencementDate: financialForm.commencement_date,
    expiryDate: financialForm.expiry_date,
    monthlyBaseRent: effectiveBaseRentMonthly,
    primaryBufferDays: financialForm.rent_free_days,
    extendedBufferDays: financialForm.extended_buffer_days,
    extendedBufferChargePercent: financialForm.extended_buffer_charge_percent,
    allocatedAreaSqft: totalAllocatedAreaSqft,
  });
  const bufferSummary = serverBufferSummary || localBufferSummary;
  const selectedSiteId = toNumberOrNull(data?.site ?? basicForm.site);
  const selectedSite = sites.find((s) => Number(s.id) === selectedSiteId);
  const explicitRate = toNumberOrNull(financialForm.rate_per_sqft_monthly);
  const fallbackSiteRate = selectedSite ? toNumberOrNull(selectedSite.base_rate_sqft) : null;
  const effectiveRatePerSqft = explicitRate !== null ? explicitRate : fallbackSiteRate;
  const monthlyRentPreview = calculateMonthlyRentFromRateAndArea(
    allocationForm.allocated_area_sqft,
    effectiveRatePerSqft
  );

  return (
    <div>
      <PageHeader
        title={data.lease_id}
        subtitle={data.tenant_name || data.tenant_details?.legal_name || "Lease Agreement"}
        backTo="/leases/agreements"
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" icon={CalendarPlus} onClick={() => navigate(`/billing/schedules/create?agreement=${id}`)}>
              Add Schedule
            </Button>
            <Button variant="secondary" icon={FileText} onClick={() => navigate(`/billing/invoices/create?agreement=${id}`)}>
              Add Invoice
            </Button>
          </div>
        }
      />

      <AgreementTabsNav activeTab={activeTab} onChange={setActiveTab} tabs={AGREEMENT_VIEW_TABS} />

      {activeTab === 0 && (
        <TenantSetupTab
          tenantOptions={tenantOptions}
          selectedTenant={basicForm.tenant}
          onTenantSelect={(val) => setBasicForm((p) => ({ ...p, tenant: val }))}
          onTenantCreated={(newTenant) => {
            setTenants((prev) => [...prev, newTenant]);
            setBasicForm((p) => ({ ...p, tenant: String(newTenant.id) }));
            goNext();
          }}
        />
      )}

      {activeTab === 1 && (
        <BasicPartiesTab
          form={basicForm}
          setForm={setBasicForm}
          tenantOptions={tenantOptions}
          siteOptions={siteOptions}
          structureOptions={structureOptions}
          onSubmit={handleSaveBasic}
          saving={savingBasic}
        />
      )}

      {activeTab === 2 && (
        <PropertyAllocationTab
          allocationForm={allocationForm}
          setAllocationForm={setAllocationForm}
          floorOptions={floorOptions}
          unitOptions={unitOptions}
          monthlyRentPreview={monthlyRentPreview}
          effectiveRatePerSqft={effectiveRatePerSqft}
          onCreate={handleCreateAllocation}
          savingAllocation={savingAllocation}
          allocations={allocations}
          allocationsLoading={allocationsLoading}
          onDelete={handleDeleteAllocation}
        />
      )}

      {activeTab === 3 && (
        <FinancialsTab
          form={financialForm}
          setForm={setFinancialForm}
          templateOptions={templateOptions}
          onTemplateChange={handleEscalationTemplateChange}
          effectiveBaseRentMonthly={effectiveBaseRentMonthly}
          totalAllocatedAreaSqft={totalAllocatedAreaSqft}
          bufferSummary={bufferSummary}
          onSubmit={handleSaveFinancials}
          saving={savingFinancials}
        />
      )}

      {activeTab === 4 && (
        <ClausesTab
          agreementId={id}
          sectionOptions={sectionOptions}
          hasStructure={hasStructure}
        />
      )}

      {activeTab === 5 && (
        <ARRulesTab
          form={arRulesForm}
          setForm={setArRulesForm}
          onSubmit={handleSaveARRules}
          saving={savingARRules}
          arRuleId={arRuleId}
          siteConfig={siteConfig}
          agreementId={id}
        />
      )}

      {activeTab === 6 && (
        <NotesTab
          noteText={noteText}
          setNoteText={setNoteText}
          onSave={handleSaveNote}
          saving={savingNote}
          notes={notes}
          loading={notesLoading}
          onDelete={handleDeleteNote}
          onEdit={handleEditNote}
        />
      )}

      {activeTab === 7 && (
        <DocumentsTab
          form={docForm}
          setForm={setDocForm}
          onUpload={handleUploadDocument}
          uploading={uploadingDoc}
          documents={documents}
          loading={documentsLoading}
          onDelete={handleDeleteDocument}
          onEdit={handleEditDocument}
          agreementId={id}
        />
      )}

      {activeTab === 8 && (
        <ReviewActionsTab
          data={data}
          updatingStatus={updatingStatus}
          onSubmit={() => runStatusAction(agreementsAPI.submit, "Agreement submitted")}
          onActivate={() => runStatusAction(agreementsAPI.activate, "Agreement activated")}
          onTerminate={() => runStatusAction(agreementsAPI.terminate, "Agreement terminated")}
          onRefresh={fetchAgreement}
          onAttachWorkflow={openWorkflowModal}
        />
      )}

      {activeTab === 9 && (
        <ApprovalsTab agreementId={id} agreement={data} />
      )}

      <AgreementTabPager
        activeTab={activeTab}
        totalTabs={AGREEMENT_VIEW_TABS.length}
        onBack={goBack}
        onNext={goNext}
      />

      <Modal
        open={workflowModalOpen}
        onClose={() => setWorkflowModalOpen(false)}
        title="Assign Approval Workflow"
      >
        {workflowsLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : availableWorkflows.length === 0 ? (
          <div className="py-6 text-center">
            <GitMerge className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500 font-medium">No approval workflows available</p>
            <p className="text-xs text-gray-400 mt-1">Create an approval rule first in Approvals &gt; Rules.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Select an approval workflow to assign to this agreement. Once assigned, the workflow steps will be created and approvers notified.
            </p>
            <div className="space-y-2">
              {availableWorkflows.map((wf) => (
                <label
                  key={wf.id}
                  className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${
                    selectedWorkflow === String(wf.id)
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="workflow"
                    value={wf.id}
                    checked={selectedWorkflow === String(wf.id)}
                    onChange={() => setSelectedWorkflow(String(wf.id))}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{wf.name}</p>
                    {wf.description && (
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{wf.description}</p>
                    )}
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <Badge color="blue">{wf.level_count ?? "?"} level(s)</Badge>
                      {wf.overall_sla_hours != null && (
                        <span className="text-xs text-gray-400">SLA: {wf.overall_sla_hours}h</span>
                      )}
                    </div>
                  </div>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t border-gray-100">
              <Button variant="secondary" onClick={() => setWorkflowModalOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleAttachWorkflow}
                loading={attachingWorkflow}
                disabled={!selectedWorkflow}
              >
                Assign Workflow
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
