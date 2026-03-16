import { useState } from "react";
import StaticHeader from "./components/StaticHeader";
import StaticKPISection from "./components/StaticKPISection";
import StaticChartSection from "./components/StaticChartSection";
import StaticTablesSection from "./components/StaticTablesSection";
import StaticAlertsSection from "./components/StaticAlertsSection";
import StaticPortfolioMap from "./components/StaticPortfolioMap";
import StaticOccupancyTimeline from "./components/StaticOccupancyTimeline";
import StaticPropertiesTable from "./components/StaticPropertiesTable";
import StaticPortfolioStats from "./components/StaticPortfolioStats";
import StaticOccupancyModal from "./components/StaticOccupancyModal";
import StaticVacantAreaModal from "./components/StaticVacantAreaModal";
import StaticKPIModal from "./components/StaticKPIModal";
import StaticPendingRevenueModal from "./components/StaticPendingRevenueModal";
import { getFilteredData } from "./mockData";

export default function StaticDashboardPage() {
  const [selectedProperty, setSelectedProperty] = useState(null); // null | 1 | 2

  const [occModalOpen,    setOccModalOpen]    = useState(false);
  const [vacantModalOpen, setVacantModalOpen] = useState(false);
  const [pendingModalOpen, setPendingModalOpen] = useState(false);
  const [kpiModal,        setKpiModal]        = useState(null); // "collected" | "monthly" | "new_leases"

  // All data derived from the active property filter
  const data = getFilteredData(selectedProperty);

  return (
    <div className="min-h-screen bg-gray-50">
      <StaticHeader
        selectedProperty={selectedProperty}
        onPropertyChange={setSelectedProperty}
      />
      <div className="px-6 pb-8 space-y-5">
        <StaticKPISection
          kpis={data.kpis}
          onOccupancyClick={() => setOccModalOpen(true)}
          onVacantClick={() => setVacantModalOpen(true)}
          onCollectedClick={() => setKpiModal("collected")}
          onPendingClick={() => setPendingModalOpen(true)}
          onMonthlyClick={() => setKpiModal("monthly")}
          onNewLeasesClick={() => setKpiModal("new_leases")}
        />
        <StaticChartSection data={data} />
        <StaticTablesSection data={data} />
        <StaticAlertsSection alerts={data.alerts} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <StaticPortfolioMap properties={data.properties} />
          <StaticOccupancyTimeline data={data.occupancy_timeline} />
        </div>
        <StaticPropertiesTable properties={data.properties} />
        <StaticPortfolioStats stats={data.portfolio_stats} />
      </div>

      {occModalOpen && (
        <StaticOccupancyModal
          data={data.occupancy_modal}
          onClose={() => setOccModalOpen(false)}
        />
      )}
      {pendingModalOpen && (
        <StaticPendingRevenueModal
          data={data.pending_revenue_modal}
          onClose={() => setPendingModalOpen(false)}
        />
      )}
      {vacantModalOpen && (
        <StaticVacantAreaModal
          data={data.vacant_area_modal}
          onClose={() => setVacantModalOpen(false)}
        />
      )}
      {kpiModal === "collected" && (
        <StaticKPIModal data={data.rent_collected_modal} onClose={() => setKpiModal(null)} />
      )}
      {kpiModal === "monthly" && (
        <StaticKPIModal data={data.monthly_rent_modal} onClose={() => setKpiModal(null)} />
      )}
      {kpiModal === "new_leases" && (
        <StaticKPIModal data={data.new_leases_modal} onClose={() => setKpiModal(null)} />
      )}
    </div>
  );
}
