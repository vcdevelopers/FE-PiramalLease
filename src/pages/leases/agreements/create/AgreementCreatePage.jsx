import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  agreementsAPI,
  allocationsAPI,
  arGlobalSettingsAPI,
  billingRulesAPI,
  creditRulesAPI,
  disputeRulesAPI,
  escalationTemplatesAPI,
  leaseAvailabilityAPI,
  leaseNotesAPI,
  leaseDocumentsAPI,
  leaseRulesAPI,
  sitesAPI,
  tenantCompaniesAPI,
  tenantContactsAPI,
  agreementStructuresAPI,
} from "../../../../services/api";
import PageHeader from "../../../../components/ui/PageHeader";
import Button from "../../../../components/ui/Button";
import Card from "../../../../components/ui/Card";
import AgreementTabsNav from "../view/AgreementTabsNav";
import AgreementTabPager from "../view/AgreementTabPager";
import {
  AGREEMENT_CREATE_TABS,
  buildLeaseCamPayload,
  calculateBufferSummary,
  calculateAnnualRentFromMonthly,
  calculateMonthlyRentFromRateAndArea,
  cleanObject,
  deriveEscalationFormFromTemplate,
  hasLeaseCamOverride,
  resolveBaseRentMonthly,
  toNumberOrNull,
} from "../view/constants";
import TenantSetupTab from "../view/tabs/TenantSetupTab";
import BasicPartiesTab from "../view/tabs/BasicPartiesTab";
import PropertyAllocationTab from "../view/tabs/PropertyAllocationTab";
import FinancialsTab from "../view/tabs/FinancialsTab";
import ClausesTab from "../view/tabs/ClausesTab";
import NotesTab from "../view/tabs/NotesTab";
import DocumentsTab from "../view/tabs/DocumentsTab";
import ReviewActionsTab from "../view/tabs/ReviewActionsTab";
import CollectionsRulesStep from "./CollectionsRulesStep";

const initialBasicForm = {
  lease_id: "",
  agreement_type: "OFFICE",
  structure: "",
  tenant: "",
  site: "",
  primary_contact: "",
  landlord_entity: "",
  ref_code: "",
  notes: "",
};

const initialFinancialForm = {
  // LeaseTermDates
  commencement_date: "",
  expiry_date: "",
  initial_term_months: "",
  lock_in_start_date: "",
  lock_in_end_date: "",
  lock_in_months: "",
  notice_renewal_days: "90",
  notice_landlord_days: "90",
  notice_tenant_days: "90",
  // LeaseRentFree
  rent_free_days: "",
  extended_buffer_days: "",
  extended_buffer_charge_percent: "50",
  fitout_start_date: "",
  fitout_end_date: "",
  cam_during_fitout: false,
  fitout_completion_cert_required: false,
  // LeaseFinancials — rent entry
  rent_entry_mode: "RATE",
  base_rent_monthly: "",
  rate_per_sqft_monthly: "",
  billing_frequency: "MONTHLY",
  payment_due_date: "1ST_DAY_OF_MONTH",
  first_rent_due_date: "",
  currency: "INR",
  // LeaseEscalation
  escalation_template: "",
  escalation_type: "FIXED_PERCENT",
  escalation_value: "",
  escalation_frequency_months: "12",
  first_escalation_months: "12",
  apply_to_cam: false,
  apply_to_parking: false,
  // LeaseCAM
  cam_policy_source: "INHERIT_SITE",
  cam_allocation_basis: "PRO_RATA",
  cam_per_sqft_monthly: "",
  cam_fixed_amount_monthly: "",
  cam_percentage_value: "",
  cam_monthly_total: "",
  // LeaseDeposit
  deposit_amount: "",
  deposit_months_equivalent: "",
  held_by: "",
  refund_conditions: "",
  interest_bearing: false,
  interest_rate: "",
  // LeaseBilling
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

// Tabs up to and including this index are accessible before the agreement is
// created. Tab 4 (Collections & Rules) lets users pre-select rule templates
// that are then included in the create payload when Basic & Parties is saved.
const PRECREATE_ACCESSIBLE_MAX_TAB = 4;

export default function AgreementCreatePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(0);
  const [agreementId, setAgreementId] = useState(null);
  const [data, setData] = useState(null);
  const [loadingAgreement, setLoadingAgreement] = useState(false);

  const [tenants, setTenants] = useState([]);
  const [sites, setSites] = useState([]);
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

  const [tenantContacts, setTenantContacts] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(false);

  const [savingBasic, setSavingBasic] = useState(false);
  const [savingFinancials, setSavingFinancials] = useState(false);
  const [savingAllocation, setSavingAllocation] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Collections & Rules step — scope-level templates (no agreement ID needed)
  const [collectionsTemplates, setCollectionsTemplates] = useState(null);
  const [collectionsLoading, setCollectionsLoading] = useState(false);
  const [selectedBillingId, setSelectedBillingId] = useState("");
  const [selectedDisputeId, setSelectedDisputeId] = useState("");
  const [selectedCreditId, setSelectedCreditId] = useState("");
  // Override forms — null means no template selected; non-null = editable copy of template values
  const [billingOverrideForm, setBillingOverrideForm] = useState(null);
  const [disputeOverrideForm, setDisputeOverrideForm] = useState(null);
  const [creditOverrideForm, setCreditOverrideForm] = useState(null);
  const [savingCollections, setSavingCollections] = useState(false);
  // Agreement-level attached rules (fetched after agreement exists)
  const [attachedRules, setAttachedRules] = useState({});

  // AR policy form — initialized from ARGlobalSettings on mount, editable in the step
  const AR_RULES_DEFAULTS = {
    dispute_hold: false,
    stop_interest_on_dispute: true,
    stop_reminders_on_dispute: true,
    credit_note_allowed: true,
    credit_note_requires_approval: true,
    max_credit_note_percent: "",
    auto_reminder_enabled: true,
    reminder_days_before_due: 7,
    reminder_days_after_due: 7,
    escalation_days: 30,
  };
  const [createARRulesForm, setCreateARRulesForm] = useState(AR_RULES_DEFAULTS);

  // Fetch tenant contacts whenever the selected tenant changes
  useEffect(() => {
    const tenantId = basicForm.tenant;
    if (!tenantId) {
      setTenantContacts([]);
      return;
    }
    setContactsLoading(true);
    tenantContactsAPI
      .list({ tenant_company: tenantId })
      .then((r) => setTenantContacts(r?.results || r || []))
      .catch(() => setTenantContacts([]))
      .finally(() => setContactsLoading(false));
  }, [basicForm.tenant]);

  // Re-seed escalation form from template (handles both new selection and reset)
  const handleTemplateChange = (templateId) => {
    setFinancialForm((prev) => {
      const next = { ...prev, escalation_template: templateId };
      if (templateId) {
        const tmpl = templates.find((t) => String(t.id) === String(templateId));
        const derived = deriveEscalationFormFromTemplate(tmpl);
        if (derived) return { ...next, ...derived };
      }
      return next;
    });
  };

  const fetchCollectionsTemplates = async () => {
    setCollectionsLoading(true);
    try {
      const res = await agreementsAPI.arRuleTemplatesForScope();
      setCollectionsTemplates(res);
    } catch { /* silent */ }
    finally { setCollectionsLoading(false); }
  };

  const fetchAttachedRules = async () => {
    if (!agreementId) return;
    try {
      const res = await agreementsAPI.availableArRuleTemplates(agreementId);
      setAttachedRules(res.attached || {});
      // Refresh templates too (scope may have changed between steps)
      setCollectionsTemplates({
        billing_templates: res.billing_templates,
        dispute_templates: res.dispute_templates,
        credit_templates: res.credit_templates,
      });
    } catch { /* silent */ }
  };

  const fetchAgreementARRules = async () => {
    if (!agreementId) return;
    try {
      const res = await leaseRulesAPI.get(agreementId);
      const arRules = res?.ar_rules;
      if (!arRules) return;
      setCreateARRulesForm((prev) => ({
        ...prev,
        ...arRules,
        max_credit_note_percent:
          arRules.max_credit_note_percent == null ? "" : arRules.max_credit_note_percent,
      }));
    } catch { /* silent */ }
  };

  const handleSaveCollections = async () => {
    setSavingCollections(true);
    try {
      if (agreementId) {
        // Agreement already exists — use attach API (detach+replace if needed), passing override values
        const applyRule = async (api, newTemplateId, existing, overrideForm) => {
          if (!newTemplateId) return; // "" = no change
          if (existing) await api.delete(existing.id);
          await api.attachToAgreement(parseInt(newTemplateId, 10), agreementId, overrideForm || undefined);
        };
        await applyRule(billingRulesAPI, selectedBillingId, attachedRules.billing, billingOverrideForm);
        await applyRule(disputeRulesAPI, selectedDisputeId, attachedRules.dispute, disputeOverrideForm);
        await applyRule(creditRulesAPI, selectedCreditId, attachedRules.credit, creditOverrideForm);
        await leaseRulesAPI.update(agreementId, {
          ar_rules: {
            ...createARRulesForm,
            max_credit_note_percent:
              createARRulesForm.max_credit_note_percent === ""
                ? null
                : createARRulesForm.max_credit_note_percent,
          },
        });
        await fetchAttachedRules();
        await fetchAgreementARRules();
        toast.success("Collections & Rules saved");
        // Clear selections now that they are persisted on the agreement
        setSelectedBillingId("");
        setSelectedDisputeId("");
        setSelectedCreditId("");
        goNext(agreementId);
      } else {
        // Pre-creation: keep selections in state — handleSubmit will include them
        // in the create payload when the user saves Basic & Parties
        toast.success("Rule selections saved — complete Basic & Parties to create the agreement");
      }
    } catch (err) {
      toast.error(err.message || "Failed to save rule selections");
    } finally {
      setSavingCollections(false);
    }
  };

  useEffect(() => {
    sitesAPI.list().then((r) => setSites(r?.results || r || [])).catch(() => setSites([]));
    tenantCompaniesAPI.list().then((r) => setTenants(r?.results || r || [])).catch(() => setTenants([]));
    escalationTemplatesAPI
      .list({ status: "ACTIVE" })
      .then((r) => setTemplates(r?.results || r || []))
      .catch(() => setTemplates([]));
    agreementStructuresAPI
      .list()
      .then((r) => {
        const list = r?.results || r || [];
        setStructures(list);
        const def = list.find((s) => s.is_default);
        if (def) {
          setBasicForm((prev) => prev.structure ? prev : { ...prev, structure: String(def.id) });
        }
      })
      .catch(() => setStructures([]));
    // Seed AR policy defaults from scope ARGlobalSettings
    arGlobalSettingsAPI.list()
      .then((res) => {
        const gs = (res?.results || res)?.[0];
        if (gs) {
          setCreateARRulesForm((prev) => ({
            ...prev,
            dispute_hold: gs.default_dispute_hold_collection ?? prev.dispute_hold,
            stop_interest_on_dispute: gs.default_stop_interest_on_dispute ?? prev.stop_interest_on_dispute,
            stop_reminders_on_dispute: gs.default_stop_reminders_on_dispute ?? prev.stop_reminders_on_dispute,
            credit_note_requires_approval: gs.credit_note_requires_approval ?? prev.credit_note_requires_approval,
          }));
        }
      })
      .catch(() => { /* keep model defaults */ });
  }, []);

  useEffect(() => {
    // Tab 4 (Collections & Rules): always fetch scope templates; also fetch
    // attached rules when agreement already exists
    if (activeTab === 4) {
      fetchCollectionsTemplates();
      if (agreementId) {
        fetchAttachedRules();
        fetchAgreementARRules();
      }
      return;
    }
    if (!agreementId) return;
    if (activeTab === 2) fetchAllocationsAndUnits();
    if (activeTab === 6) fetchNotes();
    if (activeTab === 7) fetchDocuments();
    // Tab 8 (Review): refresh attached rules summary
    if (activeTab === 8 && agreementId) fetchAttachedRules();
  }, [activeTab, agreementId, data?.site, basicForm.site]);

  useEffect(() => {
    setServerBufferSummary(null);
  }, [agreementId]);

  // Template seeding is now handled directly in handleTemplateChange —
  // no separate useEffect needed.

  // Seed override forms from the selected template whenever the selection or template list changes
  useEffect(() => {
    if (!selectedBillingId || !collectionsTemplates) { setBillingOverrideForm(null); return; }
    const tmpl = collectionsTemplates.billing_templates?.find((t) => String(t.id) === String(selectedBillingId));
    if (!tmpl) { setBillingOverrideForm(null); return; }
    setBillingOverrideForm({
      name: tmpl.name,
      charge_type: tmpl.charge_type,
      calculation_method: tmpl.calculation_method,
      rate: tmpl.rate ?? "",
      amount: tmpl.amount ?? "",
      max_cap_amount: tmpl.max_cap_amount ?? "",
      grace_period_days: tmpl.grace_period_days ?? 0,
      trigger_mode: tmpl.trigger_mode,
    });
  }, [selectedBillingId, collectionsTemplates]);

  useEffect(() => {
    if (!selectedDisputeId || !collectionsTemplates) { setDisputeOverrideForm(null); return; }
    const tmpl = collectionsTemplates.dispute_templates?.find((t) => String(t.id) === String(selectedDisputeId));
    if (!tmpl) { setDisputeOverrideForm(null); return; }
    setDisputeOverrideForm({
      name: tmpl.name,
      condition_type: tmpl.condition_type,
      operator: tmpl.operator,
      threshold_value: tmpl.threshold_value ?? "",
      action_description: tmpl.action_description ?? "",
      route_to_role: tmpl.route_to_role ?? "",
      trigger_mode: tmpl.trigger_mode,
    });
  }, [selectedDisputeId, collectionsTemplates]);

  useEffect(() => {
    if (!selectedCreditId || !collectionsTemplates) { setCreditOverrideForm(null); return; }
    const tmpl = collectionsTemplates.credit_templates?.find((t) => String(t.id) === String(selectedCreditId));
    if (!tmpl) { setCreditOverrideForm(null); return; }
    setCreditOverrideForm({
      name: tmpl.name,
      trigger_type: tmpl.trigger_type,
      trigger_mode: tmpl.trigger_mode,
      variance_threshold: tmpl.variance_threshold ?? "",
      variance_basis: tmpl.variance_basis,
      max_credit_amount: tmpl.max_credit_amount ?? "",
      auto_approve: !!tmpl.auto_approve,
    });
  }, [selectedCreditId, collectionsTemplates]);

  useEffect(() => {
    if (activeTab !== 3 || !agreementId) return;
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
        base_rent_monthly:
          financialForm.rent_entry_mode === "MANUAL"
            ? toNumberOrNull(financialForm.base_rent_monthly)
            : null,
        rate_per_sqft_monthly:
          financialForm.rent_entry_mode !== "MANUAL"
            ? toNumberOrNull(financialForm.rate_per_sqft_monthly)
            : null,
      }),
      rent_free: cleanObject({
        rent_free_days: toNumberOrNull(financialForm.rent_free_days),
        extended_buffer_days: toNumberOrNull(financialForm.extended_buffer_days),
        extended_buffer_charge_percent: toNumberOrNull(financialForm.extended_buffer_charge_percent),
      }),
    };

    const timer = setTimeout(async () => {
      try {
        const res = await agreementsAPI.pricingPreview(agreementId, payload);
        setServerBufferSummary(res?.summary || null);
      } catch {
        setServerBufferSummary(null);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [
    activeTab,
    agreementId,
    financialForm.commencement_date,
    financialForm.expiry_date,
    financialForm.rent_entry_mode,
    financialForm.rate_per_sqft_monthly,
    financialForm.base_rent_monthly,
    financialForm.rent_free_days,
    financialForm.extended_buffer_days,
    financialForm.extended_buffer_charge_percent,
  ]);

  const hydrateForms = (agreement) => {
    setBasicForm({
      lease_id: agreement.lease_id || "",
      agreement_type: agreement.agreement_type || "OFFICE",
      structure: agreement.structure ? String(agreement.structure) : "",
      tenant: agreement.tenant ? String(agreement.tenant) : "",
      site: agreement.site ? String(agreement.site) : "",
      primary_contact: agreement.primary_contact ? String(agreement.primary_contact) : "",
      landlord_entity: agreement.landlord_entity || "",
      ref_code: agreement.ref_code || "",
      notes: agreement.notes || "",
    });

    const hasManualRent = !!(agreement.financials?.base_rent_monthly) && !agreement.financials?.rate_per_sqft_monthly;
    setFinancialForm({
      // LeaseTermDates
      commencement_date: agreement.term_dates?.commencement_date || "",
      expiry_date: agreement.term_dates?.expiry_date || "",
      initial_term_months: agreement.term_dates?.initial_term_months ?? "",
      lock_in_start_date: agreement.term_dates?.lock_in_start_date || "",
      lock_in_end_date: agreement.term_dates?.lock_in_end_date || "",
      lock_in_months: agreement.term_dates?.lock_in_months ?? "",
      notice_renewal_days: agreement.term_dates?.notice_renewal_days ?? "90",
      notice_landlord_days: agreement.term_dates?.notice_landlord_days ?? "90",
      notice_tenant_days: agreement.term_dates?.notice_tenant_days ?? "90",
      // LeaseRentFree
      rent_free_days: agreement.rent_free?.rent_free_days ?? "",
      extended_buffer_days: agreement.rent_free?.extended_buffer_days ?? "",
      extended_buffer_charge_percent: agreement.rent_free?.extended_buffer_charge_percent ?? 50,
      fitout_start_date: agreement.rent_free?.fitout_start_date || "",
      fitout_end_date: agreement.rent_free?.fitout_end_date || "",
      cam_during_fitout: !!agreement.rent_free?.cam_during_fitout,
      fitout_completion_cert_required: !!agreement.rent_free?.fitout_completion_cert_required,
      // LeaseFinancials
      rent_entry_mode: hasManualRent ? "MANUAL" : "RATE",
      base_rent_monthly: agreement.financials?.base_rent_monthly ?? "",
      rate_per_sqft_monthly: agreement.financials?.rate_per_sqft_monthly ?? "",
      billing_frequency: agreement.financials?.billing_frequency || "MONTHLY",
      payment_due_date: agreement.financials?.payment_due_date || "1ST_DAY_OF_MONTH",
      first_rent_due_date: agreement.financials?.first_rent_due_date || "",
      currency: agreement.financials?.currency || "INR",
      // LeaseEscalation
      escalation_template: agreement.escalation?.template ? String(agreement.escalation.template) : "",
      escalation_type: agreement.escalation?.escalation_type || "FIXED_PERCENT",
      escalation_value: agreement.escalation?.escalation_value ?? "",
      escalation_frequency_months: agreement.escalation?.escalation_frequency_months ?? 12,
      first_escalation_months: agreement.escalation?.first_escalation_months ?? 12,
      apply_to_cam: !!agreement.escalation?.apply_to_cam,
      apply_to_parking: !!agreement.escalation?.apply_to_parking,
      // LeaseCAM
      cam_policy_source: hasLeaseCamOverride(agreement.cam) ? "OVERRIDE" : "INHERIT_SITE",
      cam_allocation_basis: agreement.cam?.allocation_basis || "PRO_RATA",
      cam_per_sqft_monthly: agreement.cam?.per_sqft_monthly ?? "",
      cam_fixed_amount_monthly: agreement.cam?.fixed_amount_monthly ?? "",
      cam_percentage_value: agreement.cam?.percentage_value ?? "",
      cam_monthly_total: agreement.cam?.monthly_total ?? "",
      // LeaseDeposit
      deposit_amount: agreement.deposit?.amount ?? "",
      deposit_months_equivalent: agreement.deposit?.months_equivalent ?? "",
      held_by: agreement.deposit?.held_by || "",
      refund_conditions: agreement.deposit?.refund_conditions || "",
      interest_bearing: !!agreement.deposit?.interest_bearing,
      interest_rate: agreement.deposit?.interest_rate ?? "",
      // LeaseBilling
      invoice_generate_rule: agreement.billing?.invoice_generate_rule || "1ST_DAY_OF_MONTH",
      gst_applicable: agreement.billing?.gst_applicable ?? true,
      gst_rate: agreement.billing?.gst_rate ?? 18,
    });
  };

  const fetchAgreement = async (targetId) => {
    if (!targetId) return;
    setLoadingAgreement(true);
    try {
      const res = await agreementsAPI.get(targetId);
      setData(res);
      hydrateForms(res);
    } catch {
      setData(null);
    } finally {
      setLoadingAgreement(false);
    }
  };

  const fetchAllocationsAndUnits = async () => {
    if (!agreementId) return;
    const selectedSite = data?.site || toNumberOrNull(basicForm.site);
    if (!selectedSite) {
      setAllocations([]);
      setFloorOptions([]);
      setUnitOptions([]);
      return;
    }

    setAllocationsLoading(true);
    try {
      const [allocRes, tree] = await Promise.all([
        allocationsAPI.byAgreement(agreementId),
        leaseAvailabilityAPI.tree(selectedSite),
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
    if (!agreementId) return;
    setNotesLoading(true);
    try {
      const res = await leaseNotesAPI.byAgreement(agreementId);
      setNotes(res?.results || res || []);
    } catch {
      setNotes([]);
    } finally {
      setNotesLoading(false);
    }
  };

  const fetchDocuments = async () => {
    if (!agreementId) return;
    setDocumentsLoading(true);
    try {
      const res = await leaseDocumentsAPI.list({ agreement_id: agreementId });
      setDocuments(res?.results || res || []);
    } catch {
      setDocuments([]);
    } finally {
      setDocumentsLoading(false);
    }
  };

  const goBack = () => setActiveTab((prev) => Math.max(prev - 1, 0));
  const goNext = (targetAgreementId = agreementId) => {
    const nextTab = Math.min(activeTab + 1, AGREEMENT_CREATE_TABS.length - 1);
    if (nextTab > PRECREATE_ACCESSIBLE_MAX_TAB && !targetAgreementId) {
      toast.error("Save Basic & Parties first");
      return;
    }
    setActiveTab(nextTab);
  };
  const goToTab = (tabIndex) => {
    if (tabIndex > PRECREATE_ACCESSIBLE_MAX_TAB && !agreementId) {
      toast.error("Create agreement in Basic & Parties first");
      return;
    }
    setActiveTab(tabIndex);
  };

  const ensureAgreement = () => {
    if (agreementId) return true;
    toast.error("Create agreement in Basic & Parties first");
    return false;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavingBasic(true);
    try {
      const payload = {
        lease_id: basicForm.lease_id,
        agreement_type: basicForm.agreement_type,
        structure: basicForm.structure ? parseInt(basicForm.structure, 10) : null,
        tenant: basicForm.tenant ? parseInt(basicForm.tenant, 10) : null,
        primary_contact: basicForm.primary_contact ? parseInt(basicForm.primary_contact, 10) : null,
        site: basicForm.site ? parseInt(basicForm.site, 10) : null,
        landlord_entity: basicForm.landlord_entity || "",
        ref_code: basicForm.ref_code || "",
        notes: basicForm.notes || "",
      };

      let currentId = agreementId;
      if (currentId) {
        await agreementsAPI.update(currentId, payload);
        toast.success("Basic details updated");
      } else {
        // Include pre-selected rule template IDs and AR policy so the serializer
        // atomically attaches templates and creates the ARRule at creation time
        const createPayload = { ...payload, status: "DRAFT" };
        if (selectedBillingId) {
          createPayload.selected_billing_rule_id = parseInt(selectedBillingId, 10);
          if (billingOverrideForm) createPayload.billing_rule_override = billingOverrideForm;
        }
        if (selectedDisputeId) {
          createPayload.selected_dispute_rule_id = parseInt(selectedDisputeId, 10);
          if (disputeOverrideForm) createPayload.dispute_rule_override = disputeOverrideForm;
        }
        if (selectedCreditId) {
          createPayload.selected_credit_rule_id = parseInt(selectedCreditId, 10);
          if (creditOverrideForm) createPayload.credit_rule_override = creditOverrideForm;
        }
        createPayload.ar_rules = {
          ...createARRulesForm,
          max_credit_note_percent: createARRulesForm.max_credit_note_percent === "" ? null : createARRulesForm.max_credit_note_percent,
        };
        const created = await agreementsAPI.create(createPayload);
        currentId = created.id;
        setAgreementId(created.id);
        toast.success("Draft agreement created");
      }

      await fetchAgreement(currentId);
      goNext(currentId);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingBasic(false);
    }
  };

  const handleSaveFinancials = async (e) => {
    e.preventDefault();
    if (!ensureAgreement()) return;
    setSavingFinancials(true);
    try {
      const payload = {
        term_dates: cleanObject({
          commencement_date: financialForm.commencement_date || null,
          expiry_date: financialForm.expiry_date || null,
          initial_term_months: toNumberOrNull(financialForm.initial_term_months),
          lock_in_start_date: financialForm.lock_in_start_date || null,
          lock_in_end_date: financialForm.lock_in_end_date || null,
          lock_in_months: toNumberOrNull(financialForm.lock_in_months),
          notice_renewal_days: toNumberOrNull(financialForm.notice_renewal_days) ?? 90,
          notice_landlord_days: toNumberOrNull(financialForm.notice_landlord_days) ?? 90,
          notice_tenant_days: toNumberOrNull(financialForm.notice_tenant_days) ?? 90,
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
          fitout_start_date: financialForm.fitout_start_date || null,
          fitout_end_date: financialForm.fitout_end_date || null,
          cam_during_fitout: !!financialForm.cam_during_fitout,
          fitout_completion_cert_required: !!financialForm.fitout_completion_cert_required,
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
          held_by: financialForm.held_by || "",
          refund_conditions: financialForm.refund_conditions || "",
          interest_bearing: !!financialForm.interest_bearing,
          interest_rate: financialForm.interest_bearing ? toNumberOrNull(financialForm.interest_rate) : null,
        }),
        billing: cleanObject({
          invoice_generate_rule: financialForm.invoice_generate_rule,
          gst_applicable: !!financialForm.gst_applicable,
          gst_rate: toNumberOrNull(financialForm.gst_rate) || 18,
        }),
      };

      await agreementsAPI.bundle(agreementId, payload);
      toast.success("Financials updated");
      await fetchAgreement(agreementId);
      goNext();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingFinancials(false);
    }
  };

  const handleCreateAllocation = async (e) => {
    e.preventDefault();
    if (!ensureAgreement()) return;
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
        agreement: parseInt(agreementId, 10),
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
      await fetchAgreement(agreementId);
      goNext();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingAllocation(false);
    }
  };

  const handleDeleteAllocation = async (allocationId) => {
    if (!ensureAgreement()) return;
    try {
      await allocationsAPI.delete(allocationId);
      toast.success("Allocation removed");
      await fetchAllocationsAndUnits();
      await fetchAgreement(agreementId);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!ensureAgreement()) return;
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      await leaseNotesAPI.create({
        agreement: parseInt(agreementId, 10),
        note_text: noteText.trim(),
      });
      setNoteText("");
      toast.success("Note added");
      await fetchNotes();
      await fetchAgreement(agreementId);
      goNext();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!ensureAgreement()) return;
    try {
      await leaseNotesAPI.delete(noteId);
      toast.success("Note deleted");
      await fetchNotes();
      await fetchAgreement(agreementId);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!ensureAgreement()) return;
    if (!docForm.file) {
      toast.error("Please select a file");
      return;
    }
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append("agreement", agreementId);
      fd.append("document_type", docForm.document_type);
      fd.append("title", docForm.title);
      fd.append("description", docForm.description || "");
      fd.append("file", docForm.file);
      await leaseDocumentsAPI.upload(fd);
      setDocForm(initialDocForm);
      toast.success("Document uploaded");
      await fetchDocuments();
      await fetchAgreement(agreementId);
      goNext();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId) => {
    if (!ensureAgreement()) return;
    try {
      await leaseDocumentsAPI.delete(docId);
      toast.success("Document deleted");
      await fetchDocuments();
      await fetchAgreement(agreementId);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const runStatusAction = async (action, label) => {
    if (!ensureAgreement()) return;
    setUpdatingStatus(true);
    try {
      await action(agreementId);
      toast.success(label);
      await fetchAgreement(agreementId);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const tenantOptions = tenants.map((t) => ({ value: String(t.id), label: t.legal_name || `Tenant ${t.id}` }));
  const siteOptions = sites.map((s) => ({ value: String(s.id), label: s.name || s.code || `Site ${s.id}` }));
  const templateOptions = [{ value: "", label: "— No Template —" }, ...templates.map((t) => ({ value: String(t.id), label: t.name }))];
  const structureOptions = structures.map((s) => ({ value: String(s.id), label: s.name }));
  const contactOptions = tenantContacts.map((c) => ({
    value: String(c.id),
    label: [c.first_name, c.last_name].filter(Boolean).join(" ") || c.email || `Contact ${c.id}`,
  }));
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
  // In MANUAL mode: use the directly entered monthly rent, ignoring rate×area.
  // In RATE mode (default): derive from rate × allocated area, falling back to base_rent_monthly.
  const effectiveBaseRentMonthly =
    financialForm.rent_entry_mode === "MANUAL"
      ? toNumberOrNull(financialForm.base_rent_monthly)
      : resolveBaseRentMonthly(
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
        title={agreementId ? `Agreement Wizard: ${basicForm.lease_id || agreementId}` : "Create Agreement Wizard"}
        subtitle="API-driven multi-step flow"
        backTo="/leases/agreements"
        actions={
          agreementId ? (
            <Button size="sm" variant="secondary" onClick={() => navigate(`/leases/agreements/${agreementId}`)}>
              Open Detail Page
            </Button>
          ) : null
        }
      />
      <AgreementTabsNav activeTab={activeTab} onChange={goToTab} tabs={AGREEMENT_CREATE_TABS} />

      {/* Tabs up to PRECREATE_ACCESSIBLE_MAX_TAB are accessible before creation.
          All tabs beyond that threshold require an existing agreement. */}
      {activeTab > PRECREATE_ACCESSIBLE_MAX_TAB && !agreementId ? (
        <Card className="p-6 max-w-3xl">
          <p className="text-sm text-gray-700">
            Create the agreement first in <strong>Basic & Parties</strong>. This generates a draft and enables all
            remaining tabs with real API calls.
          </p>
          <div className="mt-4">
            <Button type="button" variant="secondary" onClick={() => setActiveTab(1)}>
              Go to Basic & Parties
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {activeTab === 0 && (
            <TenantSetupTab
              tenantOptions={tenantOptions}
              selectedTenant={basicForm.tenant}
              onTenantSelect={(val) => setBasicForm((p) => ({ ...p, tenant: val, primary_contact: "" }))}
              onTenantCreated={(newTenant) => {
                setTenants((prev) => [...prev, newTenant]);
                setBasicForm((p) => ({ ...p, tenant: String(newTenant.id), primary_contact: "" }));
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
              contactOptions={contactOptions}
              contactsLoading={contactsLoading}
              onSubmit={handleSubmit}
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
              onTemplateChange={handleTemplateChange}
              effectiveBaseRentMonthly={effectiveBaseRentMonthly}
              totalAllocatedAreaSqft={totalAllocatedAreaSqft}
              bufferSummary={bufferSummary}
              onSubmit={handleSaveFinancials}
              saving={savingFinancials}
            />
          )}

          {/* Tab 4 — Collections & Rules (primary selection step) */}
          {activeTab === 4 && (
            <CollectionsRulesStep
              templates={collectionsTemplates}
              selectedBillingId={selectedBillingId}
              selectedDisputeId={selectedDisputeId}
              selectedCreditId={selectedCreditId}
              onBillingChange={setSelectedBillingId}
              onDisputeChange={setSelectedDisputeId}
              onCreditChange={setSelectedCreditId}
              billingOverrideForm={billingOverrideForm}
              disputeOverrideForm={disputeOverrideForm}
              creditOverrideForm={creditOverrideForm}
              onBillingOverrideChange={setBillingOverrideForm}
              onDisputeOverrideChange={setDisputeOverrideForm}
              onCreditOverrideChange={setCreditOverrideForm}
              attached={attachedRules}
              arRulesForm={createARRulesForm}
              onArRulesChange={setCreateARRulesForm}
              loading={collectionsLoading}
              saving={savingCollections}
              onSave={handleSaveCollections}
            />
          )}

          {activeTab === 5 && (
            <ClausesTab
              agreementId={agreementId}
              sectionOptions={sectionOptions}
              hasStructure={hasStructure}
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
            />
          )}

          {activeTab === 8 && (
            <>
              {/* Read-only Collections & Rules summary — shows final override values */}
              {(() => {
                // Build final values for each rule type using priority:
                // 1. persisted attached rule  2. override form  3. raw template  4. null
                const resolveBillingFinal = () => {
                  if (attachedRules.billing) return attachedRules.billing;
                  if (billingOverrideForm) return billingOverrideForm;
                  if (selectedBillingId) return collectionsTemplates?.billing_templates?.find((t) => String(t.id) === selectedBillingId) || null;
                  return null;
                };
                const resolveDisputeFinal = () => {
                  if (attachedRules.dispute) return attachedRules.dispute;
                  if (disputeOverrideForm) return disputeOverrideForm;
                  if (selectedDisputeId) return collectionsTemplates?.dispute_templates?.find((t) => String(t.id) === selectedDisputeId) || null;
                  return null;
                };
                const resolveCreditFinal = () => {
                  if (attachedRules.credit) return attachedRules.credit;
                  if (creditOverrideForm) return creditOverrideForm;
                  if (selectedCreditId) return collectionsTemplates?.credit_templates?.find((t) => String(t.id) === selectedCreditId) || null;
                  return null;
                };
                const billingFinal = resolveBillingFinal();
                const disputeFinal = resolveDisputeFinal();
                const creditFinal = resolveCreditFinal();

                const CHARGE_TYPE_LABELS = { LATE_PAYMENT_FEE: "Late Fee", INTEREST: "Interest", PENALTY: "Penalty", ADMINISTRATIVE_FEE: "Admin Fee", OTHER: "Other" };
                const CALC_LABELS = { FLAT: "Flat", PERCENTAGE_OF_OUTSTANDING: "% Outstanding", PERCENTAGE_OF_RENT: "% Rent", PER_DAY: "Per Day" };
                const TMODE_LABELS = { MANUAL: "Manual", AUTO: "Auto" };
                const COND_LABELS = { INVOICE_AMOUNT: "Invoice Amount", DISPUTE_COUNT: "Dispute Count", OVERDUE_DAYS: "Overdue Days", INVOICE_AGE: "Invoice Age" };
                const OP_LABELS = { GT: ">", GTE: "≥", LT: "<", LTE: "≤", EQ: "=" };
                const TT_LABELS = { PAYMENT_VARIANCE: "Payment Variance", DISCOUNT_REQUEST: "Discount Request", RETURN_REQUEST: "Return", BILLING_ERROR: "Billing Error", SERVICE_CREDIT: "Service Credit", GOODWILL: "Goodwill" };
                const VB_LABELS = { PERCENTAGE: "%", FIXED_AMOUNT: "₹ Fixed" };

                const Row = ({ label, val }) => val != null && val !== "" ? (
                  <div className="flex justify-between gap-2">
                    <span className="text-gray-400">{label}</span>
                    <span className="font-medium text-gray-700 text-right">{String(val)}</span>
                  </div>
                ) : null;

                return (
                  <div className="mb-4 p-4 border border-gray-200 rounded-xl bg-white space-y-3">
                    <p className="text-sm font-semibold text-gray-800">Attached Collections &amp; Rules</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {/* Billing */}
                      <div className="p-2.5 border border-orange-100 rounded-lg bg-orange-50/30 text-xs space-y-1">
                        <p className="text-[10px] font-semibold text-orange-600 uppercase tracking-wide mb-1.5">Billing Rule</p>
                        {billingFinal ? (
                          <>
                            <p className="font-semibold text-gray-800 truncate">{billingFinal.name}</p>
                            <Row label="Type" val={CHARGE_TYPE_LABELS[billingFinal.charge_type] ?? billingFinal.charge_type} />
                            <Row label="Method" val={CALC_LABELS[billingFinal.calculation_method] ?? billingFinal.calculation_method} />
                            {(billingFinal.calculation_method || "").startsWith("PERCENTAGE")
                              ? <Row label="Rate" val={billingFinal.rate != null ? `${billingFinal.rate}%` : null} />
                              : <Row label="Amount" val={billingFinal.amount != null ? `₹${billingFinal.amount}` : null} />}
                            <Row label="Grace" val={billingFinal.grace_period_days != null ? `${billingFinal.grace_period_days}d` : null} />
                            <Row label="Max cap" val={billingFinal.max_cap_amount != null ? `₹${billingFinal.max_cap_amount}` : null} />
                            <Row label="Trigger" val={TMODE_LABELS[billingFinal.trigger_mode] ?? billingFinal.trigger_mode} />
                          </>
                        ) : <p className="text-gray-400 italic">None selected</p>}
                      </div>

                      {/* Dispute */}
                      <div className="p-2.5 border border-purple-100 rounded-lg bg-purple-50/30 text-xs space-y-1">
                        <p className="text-[10px] font-semibold text-purple-600 uppercase tracking-wide mb-1.5">Dispute Rule</p>
                        {disputeFinal ? (
                          <>
                            <p className="font-semibold text-gray-800 truncate">{disputeFinal.name}</p>
                            <Row label="Condition" val={COND_LABELS[disputeFinal.condition_type] ?? disputeFinal.condition_type} />
                            <Row label="Operator" val={OP_LABELS[disputeFinal.operator] ?? disputeFinal.operator} />
                            <Row label="Threshold" val={disputeFinal.threshold_value} />
                            <Row label="Route to" val={disputeFinal.route_to_role} />
                            <Row label="Trigger" val={TMODE_LABELS[disputeFinal.trigger_mode] ?? disputeFinal.trigger_mode} />
                            {disputeFinal.action_description && (
                              <p className="text-gray-500 truncate text-[10px]">{disputeFinal.action_description}</p>
                            )}
                          </>
                        ) : <p className="text-gray-400 italic">None selected</p>}
                      </div>

                      {/* Credit */}
                      <div className="p-2.5 border border-teal-100 rounded-lg bg-teal-50/30 text-xs space-y-1">
                        <p className="text-[10px] font-semibold text-teal-600 uppercase tracking-wide mb-1.5">Credit Rule</p>
                        {creditFinal ? (
                          <>
                            <p className="font-semibold text-gray-800 truncate">{creditFinal.name}</p>
                            <Row label="Trigger" val={TT_LABELS[creditFinal.trigger_type] ?? creditFinal.trigger_type} />
                            <Row label="Basis" val={VB_LABELS[creditFinal.variance_basis] ?? creditFinal.variance_basis} />
                            <Row label="Threshold" val={creditFinal.variance_threshold != null ? `${creditFinal.variance_threshold}` : null} />
                            <Row label="Max amount" val={creditFinal.max_credit_amount != null ? `₹${creditFinal.max_credit_amount}` : null} />
                            <Row label="Auto-approve" val={creditFinal.auto_approve ? "Yes" : "No"} />
                            <Row label="Mode" val={TMODE_LABELS[creditFinal.trigger_mode] ?? creditFinal.trigger_mode} />
                          </>
                        ) : <p className="text-gray-400 italic">None selected</p>}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Read-only AR Policy summary */}
              <div className="mb-6 p-4 border border-blue-200 rounded-xl bg-white space-y-2">
                <p className="text-sm font-semibold text-gray-800">Agreement AR Policy</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-1.5 text-xs">
                  {[
                    { label: "Hold on dispute",         val: createARRulesForm.dispute_hold },
                    { label: "Stop interest on dispute", val: createARRulesForm.stop_interest_on_dispute },
                    { label: "Stop reminders on dispute",val: createARRulesForm.stop_reminders_on_dispute },
                    { label: "Credit notes allowed",     val: createARRulesForm.credit_note_allowed },
                    { label: "Requires approval",        val: createARRulesForm.credit_note_requires_approval },
                    { label: "Auto reminders",           val: createARRulesForm.auto_reminder_enabled },
                  ].map(({ label, val }) => (
                    <div key={label} className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${val ? "bg-emerald-400" : "bg-gray-300"}`} />
                      <span className="text-gray-500">{label}:</span>
                      <span className={`font-medium ${val ? "text-emerald-700" : "text-gray-400"}`}>{val ? "Yes" : "No"}</span>
                    </div>
                  ))}
                  {[
                    { label: "Max credit note %",    val: createARRulesForm.max_credit_note_percent || "—" },
                    { label: "Remind before due",    val: `${createARRulesForm.reminder_days_before_due}d` },
                    { label: "Remind after due",     val: `${createARRulesForm.reminder_days_after_due}d` },
                    { label: "Escalation days",      val: `${createARRulesForm.escalation_days}d` },
                  ].map(({ label, val }) => (
                    <div key={label} className="flex items-center gap-1.5">
                      <span className="text-gray-500">{label}:</span>
                      <span className="font-medium text-gray-700">{val}</span>
                    </div>
                  ))}
                </div>
              </div>

              <ReviewActionsTab
                data={data || { status: "DRAFT", agreement_type: basicForm.agreement_type, version_number: 1 }}
                updatingStatus={updatingStatus}
                onSubmit={() => runStatusAction(agreementsAPI.submit, "Agreement submitted")}
                onActivate={() => runStatusAction(agreementsAPI.activate, "Agreement activated")}
                onTerminate={() => runStatusAction(agreementsAPI.terminate, "Agreement terminated")}
                onRefresh={() => fetchAgreement(agreementId)}
              />
            </>
          )}
        </>
      )}

      <AgreementTabPager
        activeTab={activeTab}
        totalTabs={AGREEMENT_CREATE_TABS.length}
        onBack={goBack}
        onNext={goNext}
        disableNext={activeTab > PRECREATE_ACCESSIBLE_MAX_TAB && !agreementId}
      />

      {loadingAgreement && (
        <div className="flex justify-center py-4">
          <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
