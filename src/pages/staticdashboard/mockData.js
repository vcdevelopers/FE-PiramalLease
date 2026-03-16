export const MOCK_DATA = {
  kpis: [
    { id: "occupancy",       label: "OCCUPANCY",          value: "85%",      change: "+2.3%",  changeLabel: "vs last month", positive: true },
    { id: "vacant",          label: "VACANT AREA",        value: "19K sqft", change: "-5,200", changeLabel: "sqft",          positive: false },
    { id: "collected",       label: "RENT COLLECTED",     value: "₹1.04Cr",  change: "-8.1%",  changeLabel: "vs target",     positive: false },
    { id: "pending",         label: "PENDING REVENUE",    value: "₹11.5L",   subtitle: "Receivables" },
    { id: "monthly",         label: "MONTHLY RENT RAISED",value: "₹1.15Cr",  subtitle: "This month" },
    { id: "new_leases",      label: "NEW LEASES",         value: "3",        subtitle: "YTD" },
  ],

  occupancy_modal: {
    current_period:  85,
    previous_period: 83,
    insights: [
      "Portfolio occupancy: 85% (107,200 / 126,200 sqft leased)",
      "Piramal Tower above 90% occupancy target",
      "Piramal Agastya needs attention",
    ],
    properties: [
      {
        name: "Piramal Tower",
        occupancy: 92,
        change: "+3.2%",
        positive: true,
        total_leasable: 52000,
        leased: 47840,
        vacant: 4160,
        tenants: [
          { name: "Abc",        leased: 12000, vacant: 0     },
          { name: "Unity Bank", leased: 18500, vacant: 1200  },
          { name: "Teb Ltd",    leased: 17340, vacant: 2960  },
        ],
      },
      {
        name: "Piramal Agastya",
        occupancy: 80,
        change: "-2.1%",
        positive: false,
        total_leasable: 74200,
        leased: 59360,
        vacant: 14840,
        tenants: [
          { name: "Infinity B Tech", leased: 22000, vacant: 4000  },
          { name: "Marvel",          leased: 37360, vacant: 10840 },
        ],
      },
    ],
  },

  rent_collected_modal: {
    title: "Rent Collected",
    section_label: "Breakdown by Property",
    rows: [
      { name: "Piramal Tower",   value: "₹74.3L collected" },
      { name: "Piramal Agastya", value: "₹29.3L collected" },
    ],
    current_label: "₹1.04Cr",
    current_sub:   "Rent collected (current period)",
    previous_label: "₹98.5L",
    previous_sub:   "Rent collected (previous period)",
    insights: [
      "Total collected this period: ₹1.04Cr (90% of rent raised)",
      "Monthly rent raised: ₹1.15Cr",
    ],
  },

  new_leases_modal: {
    title: "New Leases",
    section_label: "New leases (YTD) — breakdown",
    rows: [
      { name: "Tech Park Unit 4A", value: "₹18L/mo · 36 mo term" },
      { name: "Retail Block B",    value: "₹22L/mo · 24 mo term" },
      { name: "Office Tower 12",   value: "₹15L/mo · 36 mo term" },
    ],
    current_label: "3",
    current_sub:   "New leases signed YTD (Jan–Dec 2026)",
    previous_label: "4",
    previous_sub:   "New leases signed YTD (Jan–Dec 2025)",
    insights: [
      "New leases YTD: 3",
      "Upcoming expiries listed in table below",
    ],
  },

  monthly_rent_modal: {
    title: "Monthly Rent Raised",
    section_label: "Monthly rent raised by property",
    rows: [
      { name: "Piramal Tower",   value: "₹82.6L raised" },
      { name: "Piramal Agastya", value: "₹32.6L raised" },
    ],
    current_label: "₹1.15Cr",
    current_sub:   "Monthly rent raised (current)",
    previous_label: "₹1.13Cr",
    previous_sub:   "Monthly rent raised (previous month)",
    insights: [
      "Total monthly rent raised: ₹1.15Cr (from 5 tenant lease(s))",
      "Values align with Base Rent in Lease Agreements table",
    ],
  },

  pending_revenue_modal: {
    rows: [
      { name: "Piramal Tower",   value: "₹8.3L pending" },
      { name: "Piramal Agastya", value: "₹3.3L pending" },
    ],
    current_period_label:  "₹11.5L",
    previous_period_label: "₹12.7L",
    insights: [
      "Total pending: ₹11.5L (10% of rent raised)",
      "Click a property to view tenants within that property",
    ],
    properties: [
      {
        name: "Piramal Tower",
        details: [
          "Total Size: ~2.6–3.1 Lakh sq. ft.",
          "Location: Ganpatrao Kadam Marg, Lower Parel, Mumbai (ICRA)",
        ],
        tenants: [
          { name: "Abc",        amount: "₹12.5L" },
          { name: "Unity Bank", amount: "₹32.7L" },
          { name: "Teb Ltd",    amount: "₹26.1L" },
        ],
      },
      {
        name: "Piramal Agastya",
        details: [
          "Address: Opposite Fire Brigade, Kamani Junction, Kurla (West), Mumbai",
          "Total Leasable: ~7.42 lakh sq ft",
          "Built-up: ~7,50,000 sq ft",
          "Development Potential: ~70,000 sq ft",
          "Land Parcel: ~6.5–16.25 acres",
          "Floor Plate: ~69,000 sq ft",
        ],
        tenants: [
          { name: "Infinity B Tech", amount: "₹13.6L" },
          { name: "Marvel",          amount: "₹25.9L" },
        ],
      },
    ],
  },

  vacant_area_modal: {
    current_period_label:  "19K sqft",
    previous_period_label: "17K sqft",
    insights: [
      "Total vacant: 19,000 sqft across 2 properties",
      "Piramal Agastya – Wing A-12 vacant 68 days",
    ],
    properties: [
      {
        name: "Piramal Tower",
        vacant: 4160,
        vacant_label: "4,160 sqft vacant",
        total_leasable: 52000,
        leased: 47840,
        occupancy: 92,
        tenants: [
          { name: "Unity Bank", vacant: 1200 },
          { name: "Teb Ltd",    vacant: 2960 },
        ],
      },
      {
        name: "Piramal Agastya",
        vacant: 14840,
        vacant_label: "14,840 sqft vacant",
        total_leasable: 74200,
        leased: 59360,
        occupancy: 80,
        tenants: [
          { name: "Infinity B Tech", vacant: 4000  },
          { name: "Marvel",          vacant: 10840 },
        ],
      },
    ],
  },

  leased_vacant: [
    { label: "Piramal Tower",   leased: 47800, vacant: 4200  },
    { label: "Piramal Agastya", leased: 59400, vacant: 14800 },
  ],

  rent_due_collected: {
    collected: 7430000,
    due: 830000,
    collected_label: "₹74.3L",
    due_label: "₹8.3L",
    tenants: [
      { name: "Abc",        due_label: "₹3.4L",  col_label: "₹30.7L" },
      { name: "Unity Bank", due_label: "₹2.7L",  col_label: "₹24.3L" },
      { name: "Teb Ltd",    due_label: "₹2.2L",  col_label: "₹19.4L" },
    ],
  },

  expiry_ladder: [
    { tenant: "Abc",            time_label: "16 mo",     sqft: 2000 },
    { tenant: "Unity Bank",     time_label: "23 mo",     sqft: 3500 },
    { tenant: "Teb Ltd",        time_label: "3 yr",      sqft: 1500 },
    { tenant: "Infinity B Tech",time_label: "4 yr 1 mo", sqft: 4000 },
    { tenant: "Marvel",         time_label: "4 yr 9 mo", sqft: 7000 },
  ],

  upcoming_expiries: [
    { tenant: "Marvel",          rent: "₹25.9L", days: "502d",  id: 1, lease_id: "LSE-2026-000001", property: "Piramal Agastya",  start_date: "2024-08-01", end_date: "2027-11-15", days_remaining: "502 days", monthly_rent: "₹25.9L", security_deposit: "₹77.7L" },
    { tenant: "Abc",             rent: "₹41.3L", days: "714d",  id: 2, lease_id: "LSE-2026-000002", property: "Piramal Tower",    start_date: "2024-01-15", end_date: "2028-02-01", days_remaining: "714 days", monthly_rent: "₹41.3L", security_deposit: "₹1.24Cr" },
    { tenant: "Teb Ltd",         rent: "₹26.1L", days: "1104d", id: 3, lease_id: "LSE-2026-000003", property: "Piramal Tower",    start_date: "2023-06-01", end_date: "2029-03-15", days_remaining: "1104 days", monthly_rent: "₹26.1L", security_deposit: "₹78.3L" },
    { tenant: "Infinity B Tech", rent: "₹13.6L", days: "1503d", id: 4, lease_id: "LSE-2026-000004", property: "Piramal Agastya",  start_date: "2022-12-01", end_date: "2030-04-20", days_remaining: "1503 days", monthly_rent: "₹13.6L", security_deposit: "₹40.8L" },
    { tenant: "Kotak Bank",      rent: "₹18.2L", days: "1820d", id: 5, lease_id: "LSE-2026-000005", property: "Piramal Tower",    start_date: "2022-01-01", end_date: "2031-01-01", days_remaining: "1820 days", monthly_rent: "₹18.2L", security_deposit: "₹54.6L" },
  ],

  top_overdue: [
    { tenant: "Abc",        overdue: "₹41.3L", status: "Contractual", id: 1, email: "abc@example.com",        phone: "+91 98765 43210", address: "Piramal Tower, Lower Parel, Mumbai",      outstanding: "₹41.3L",  last_payment: "2025-12-01", active_leases: 1 },
    { tenant: "Unity Bank", overdue: "₹32.7L", status: "Contractual", id: 2, email: "unity@example.com",      phone: "+91 98765 11111", address: "Piramal Tower, Lower Parel, Mumbai",      outstanding: "₹32.7L",  last_payment: "2025-11-15", active_leases: 1 },
    { tenant: "Teb Ltd",    overdue: "₹26.1L", status: "Contractual", id: 3, email: "tebltd@example.com",     phone: "+91 98765 22222", address: "Piramal Tower, Lower Parel, Mumbai",      outstanding: "₹26.1L",  last_payment: "2025-11-01", active_leases: 1 },
    { tenant: "Marvel",     overdue: "₹25.9L", status: "Contractual", id: 4, email: "marvel@example.com",     phone: "+91 98765 33333", address: "Piramal Agastya, Kurla (West), Mumbai",   outstanding: "₹25.9L",  last_payment: "2025-10-20", active_leases: 1 },
    { tenant: "Sun Pharma", overdue: "₹9.0L",  status: "Contractual", id: 5, email: "sunpharma@example.com",  phone: "+91 98765 44444", address: "Piramal Agastya, Kurla (West), Mumbai",   outstanding: "₹9.0L",   last_payment: "2025-12-10", active_leases: 1 },
  ],

  vacant_aging: [
    { unit: "102", area: "3.2K sqft", since: "2026-01-01", days: "74d", id: 1, property: "Piramal Tower",   floor: "1st Floor", area_sqft: 3200, revenue_loss: "₹1,60,000" },
  ],

  alerts: [
    { id: 1, type: "error",   icon: "triangle", title: "Lease Expiring in 14 Days",       age: "2d ago", desc: "Abc lease expires March 15. No renewal initiated.",             site: "Piramal Tower",   siteId: 1 },
    { id: 2, type: "error",   icon: "triangle", title: "Rent Payment Overdue (61+ days)", age: "5d ago", desc: "Infinity B Tech – ₹13.6L outstanding since November.",           site: "Piramal Agastya", siteId: 2 },
    { id: 3, type: "warning", icon: "clock",    title: "High Vacancy Alert",              age: "1w ago", desc: "Piramal Agastya – Wing A-12 vacant > 60 days.",                  site: "Piramal Agastya", siteId: 2 },
  ],

  quick_actions: [
    { id: "raise",  label: "Raise Request",  sub: "Create work order request",    color: "blue",  count: null },
    { id: "open",   label: "Open Request",   sub: "View open requests",           color: "gray",  count: 3 },
    { id: "wip",    label: "WIP Request",    sub: "Requests in progress",         color: "amber", count: 2 },
    { id: "closed", label: "Close Request",  sub: "Completed / closed requests",  color: "green", count: 4 },
  ],

  occupancy_timeline: [
    { label: "Aug", occupied: 295000, vacant: 8000,  expiring: 14000 },
    { label: "Sep", occupied: 298000, vacant: 7500,  expiring: 15500 },
    { label: "Oct", occupied: 302000, vacant: 8200,  expiring: 13000 },
    { label: "Nov", occupied: 299000, vacant: 8800,  expiring: 16000 },
    { label: "Dec", occupied: 305000, vacant: 7800,  expiring: 14500 },
    { label: "Jan", occupied: 308000, vacant: 8100,  expiring: 15200 },
  ],

  properties: [
    {
      id: 1, name: "Piramal Tower", address: "Ganpatrao Kadam Marg, Lower Parel, Mumbai (ICRA)",
      size: "2.6 – 3.1 Lakh sq. ft.", occupancy: 92, status: "Active", pin_x: 30, pin_y: 45,
      details: [
        "Total Size: Approximately 2.6 – 3.1 lakh sq. ft. (CBRE India, ICRA).",
        "Location: Ganpatrao Kadam Marg, Lower Parel, Mumbai (ICRA).",
      ],
    },
    {
      id: 2, name: "Piramal Agastya", address: "Opposite Fire Brigade, Kamani Junction, Kurla (West), Mumbai",
      size: "~7.42 Lakh sq ft", occupancy: 80, status: "Active", pin_x: 58, pin_y: 40,
      details: [
        "Address: Opposite Fire Brigade, Kamani Junction, Kurla (West), Mumbai – 45,000 sqft (ref).",
        "Total Leasable Area: ~7.42 lakh sq ft (approx. 742,000 sq ft).",
        "Built-up Area: Approximately 7,50,000 sq ft (Wing A - Amiti).",
        "Development Potential: Additional ~70,000 sq ft.",
        "Land Parcel: Spread across ~6.5 to 16.25 acres, offering landscaped greenery.",
        "Floor Plate: Around 69,000 square feet.",
      ],
    },
  ],

  portfolio_stats: [
    { label: "NOI (YTD)",         value: "$18.4M", change: "+8.2%",   positive: true  },
    { label: "Tenant Requests",   value: "47",     change: "-12",     positive: false },
    { label: "Avg Days Vacant",   value: "32",     change: "-5 days", positive: false },
    { label: "Maintenance % Rev", value: "3.2%",   change: "+0.3%",   positive: true  },
  ],
};

// ── Property-filtered data ────────────────────────────────────────
// propertyId: null = all, 1 = Piramal Tower, 2 = Piramal Agastya
export function getFilteredData(propertyId) {
  if (!propertyId) return MOCK_DATA;

  const isT = propertyId === 1;

  return {
    ...MOCK_DATA,

    kpis: isT ? [
      { id: "occupancy",  label: "OCCUPANCY",           value: "92%",       change: "+3.2%", changeLabel: "vs last month", positive: true  },
      { id: "vacant",     label: "VACANT AREA",          value: "4.2K sqft", change: "-800",  changeLabel: "sqft",          positive: false },
      { id: "collected",  label: "RENT COLLECTED",       value: "₹74.3L",    change: "+2.1%", changeLabel: "vs target",     positive: true  },
      { id: "pending",    label: "PENDING REVENUE",      value: "₹8.3L",     subtitle: "Receivables"  },
      { id: "monthly",    label: "MONTHLY RENT RAISED",  value: "₹82.6L",    subtitle: "This month"   },
      { id: "new_leases", label: "NEW LEASES",           value: "2",         subtitle: "YTD"          },
    ] : [
      { id: "occupancy",  label: "OCCUPANCY",           value: "80%",        change: "-2.1%",  changeLabel: "vs last month", positive: false },
      { id: "vacant",     label: "VACANT AREA",          value: "14.8K sqft", change: "+2,000", changeLabel: "sqft",          positive: true  },
      { id: "collected",  label: "RENT COLLECTED",       value: "₹29.3L",     change: "-12.5%", changeLabel: "vs target",     positive: false },
      { id: "pending",    label: "PENDING REVENUE",      value: "₹3.3L",      subtitle: "Receivables" },
      { id: "monthly",    label: "MONTHLY RENT RAISED",  value: "₹32.6L",     subtitle: "This month"  },
      { id: "new_leases", label: "NEW LEASES",           value: "1",          subtitle: "YTD"         },
    ],

    leased_vacant: isT
      ? [{ label: "Piramal Tower",   leased: 47800, vacant: 4200  }]
      : [{ label: "Piramal Agastya", leased: 59400, vacant: 14800 }],

    rent_due_collected: isT ? {
      collected: 7430000, due: 830000,
      collected_label: "₹74.3L", due_label: "₹8.3L",
      tenants: [
        { name: "Abc",        due_label: "₹3.4L", col_label: "₹30.7L" },
        { name: "Unity Bank", due_label: "₹2.7L", col_label: "₹24.3L" },
        { name: "Teb Ltd",    due_label: "₹2.2L", col_label: "₹19.4L" },
      ],
    } : {
      collected: 2930000, due: 330000,
      collected_label: "₹29.3L", due_label: "₹3.3L",
      tenants: [
        { name: "Infinity B Tech", due_label: "₹1.3L", col_label: "₹13.6L" },
        { name: "Marvel",          due_label: "₹2.0L", col_label: "₹15.7L" },
      ],
    },

    expiry_ladder: MOCK_DATA.expiry_ladder.filter((d) =>
      isT
        ? ["Abc", "Unity Bank", "Teb Ltd"].includes(d.tenant)
        : ["Infinity B Tech", "Marvel"].includes(d.tenant)
    ),

    upcoming_expiries: MOCK_DATA.upcoming_expiries.filter((e) =>
      isT ? e.property === "Piramal Tower" : e.property === "Piramal Agastya"
    ),

    top_overdue: MOCK_DATA.top_overdue.filter((o) =>
      isT
        ? ["Abc", "Unity Bank", "Teb Ltd"].includes(o.tenant)
        : ["Infinity B Tech", "Marvel"].includes(o.tenant)
    ),

    vacant_aging: MOCK_DATA.vacant_aging.filter((v) =>
      isT ? v.property === "Piramal Tower" : v.property === "Piramal Agastya"
    ),

    alerts: MOCK_DATA.alerts.filter((a) => a.siteId === propertyId),

    properties: MOCK_DATA.properties.filter((p) => p.id === propertyId),

    occupancy_modal: isT ? {
      current_period: 92, previous_period: 89,
      insights: [
        "Piramal Tower occupancy: 92% (47,840 / 52,000 sqft leased)",
        "Above 90% occupancy target",
      ],
      properties: [MOCK_DATA.occupancy_modal.properties[0]],
    } : {
      current_period: 80, previous_period: 82,
      insights: [
        "Piramal Agastya occupancy: 80% (59,360 / 74,200 sqft leased)",
        "Wing A-12 needs attention",
      ],
      properties: [MOCK_DATA.occupancy_modal.properties[1]],
    },

    vacant_area_modal: isT ? {
      current_period_label: "4.2K sqft", previous_period_label: "3.8K sqft",
      insights: [
        "Total vacant: 4,160 sqft at Piramal Tower",
        "Minor vacancy concentrated in Unity Bank and Teb Ltd areas",
      ],
      properties: [MOCK_DATA.vacant_area_modal.properties[0]],
    } : {
      current_period_label: "14.8K sqft", previous_period_label: "17K sqft",
      insights: [
        "Total vacant: 14,840 sqft at Piramal Agastya",
        "Wing A-12 vacant 68 days",
      ],
      properties: [MOCK_DATA.vacant_area_modal.properties[1]],
    },

    rent_collected_modal: isT ? {
      title: "Rent Collected", section_label: "Breakdown by Property",
      rows: [{ name: "Piramal Tower", value: "₹74.3L collected" }],
      current_label: "₹74.3L", current_sub: "Rent collected (current period)",
      previous_label: "₹72.8L", previous_sub: "Rent collected (previous period)",
      insights: ["Total collected: ₹74.3L (90% of rent raised)", "Monthly rent raised: ₹82.6L"],
    } : {
      title: "Rent Collected", section_label: "Breakdown by Property",
      rows: [{ name: "Piramal Agastya", value: "₹29.3L collected" }],
      current_label: "₹29.3L", current_sub: "Rent collected (current period)",
      previous_label: "₹28.5L", previous_sub: "Rent collected (previous period)",
      insights: ["Total collected: ₹29.3L (90% of rent raised)", "Monthly rent raised: ₹32.6L"],
    },

    monthly_rent_modal: isT ? {
      title: "Monthly Rent Raised", section_label: "Monthly rent raised by property",
      rows: [{ name: "Piramal Tower", value: "₹82.6L raised" }],
      current_label: "₹82.6L", current_sub: "Monthly rent raised (current)",
      previous_label: "₹81.3L", previous_sub: "Monthly rent raised (previous month)",
      insights: ["Total monthly rent raised: ₹82.6L (from 3 tenants)", "Values align with Lease Agreements table"],
    } : {
      title: "Monthly Rent Raised", section_label: "Monthly rent raised by property",
      rows: [{ name: "Piramal Agastya", value: "₹32.6L raised" }],
      current_label: "₹32.6L", current_sub: "Monthly rent raised (current)",
      previous_label: "₹31.7L", previous_sub: "Monthly rent raised (previous month)",
      insights: ["Total monthly rent raised: ₹32.6L (from 2 tenants)", "Values align with Lease Agreements table"],
    },

    new_leases_modal: isT ? {
      title: "New Leases", section_label: "New leases (YTD) — breakdown",
      rows: [
        { name: "Tech Park Unit 4A", value: "₹18L/mo · 36 mo term" },
        { name: "Office Tower 12",   value: "₹15L/mo · 36 mo term" },
      ],
      current_label: "2", current_sub: "New leases signed YTD (Jan–Dec 2026)",
      previous_label: "3", previous_sub: "New leases signed YTD (Jan–Dec 2025)",
      insights: ["New leases YTD: 2", "Tower maintained strong leasing activity"],
    } : {
      title: "New Leases", section_label: "New leases (YTD) — breakdown",
      rows: [{ name: "Retail Block B", value: "₹22L/mo · 24 mo term" }],
      current_label: "1", current_sub: "New leases signed YTD (Jan–Dec 2026)",
      previous_label: "1", previous_sub: "New leases signed YTD (Jan–Dec 2025)",
      insights: ["New leases YTD: 1", "Agastya focus on wing vacancy reduction"],
    },

    pending_revenue_modal: isT ? {
      rows: [{ name: "Piramal Tower", value: "₹8.3L pending" }],
      current_period_label: "₹8.3L", previous_period_label: "₹7.9L",
      insights: ["Total pending: ₹8.3L (10% of rent raised)", "Click a property to view tenants"],
      properties: [MOCK_DATA.pending_revenue_modal.properties[0]],
    } : {
      rows: [{ name: "Piramal Agastya", value: "₹3.3L pending" }],
      current_period_label: "₹3.3L", previous_period_label: "₹4.8L",
      insights: ["Total pending: ₹3.3L (10% of rent raised)", "Click a property to view tenants"],
      properties: [MOCK_DATA.pending_revenue_modal.properties[1]],
    },

    portfolio_stats: isT ? [
      { label: "NOI (YTD)",         value: "$12.1M", change: "+9.4%",   positive: true  },
      { label: "Tenant Requests",   value: "28",     change: "-8",      positive: false },
      { label: "Avg Days Vacant",   value: "22",     change: "-3 days", positive: false },
      { label: "Maintenance % Rev", value: "2.9%",   change: "+0.2%",   positive: true  },
    ] : [
      { label: "NOI (YTD)",         value: "$6.3M",  change: "+6.1%",   positive: true  },
      { label: "Tenant Requests",   value: "19",     change: "-4",      positive: false },
      { label: "Avg Days Vacant",   value: "45",     change: "+8 days", positive: true  },
      { label: "Maintenance % Rev", value: "3.8%",   change: "+0.5%",   positive: true  },
    ],
  };
}
