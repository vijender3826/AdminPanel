"use client";

import dayjs from "dayjs";
import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import { usePathname } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

type SummaryCard = {
  label: string;
  helper: string;
  value: string | number;
};

type NetworkStats = {
  totalMembers: number;
  activeMembers: number;
  inactiveMembers: number;
  uniqueStates: number;
  uniqueCities: number;
  linkedSalesPersons: number;
  linkedDistributors: number;
  linkedDealers: number;
  linkedCarpenters: number;
  lastOnboarded: string | null;
  lastUpdated: string | null;
};

type NetworkConfig = {
  title: string;
  columns: any[];
  formType: string;
  description: string;
  filterOptions: { label: string; value: string }[];
  buildCards: (stats: NetworkStats) => SummaryCard[];
};

const DEFAULT_STATS: NetworkStats = {
  totalMembers: 0,
  activeMembers: 0,
  inactiveMembers: 0,
  uniqueStates: 0,
  uniqueCities: 0,
  linkedSalesPersons: 0,
  linkedDistributors: 0,
  linkedDealers: 0,
  linkedCarpenters: 0,
  lastOnboarded: null,
  lastUpdated: null,
};

const formatDate = (value?: string | null) =>
  value ? dayjs(value).format("DD MMM YYYY") : "—";

const formatDateTime = (value?: string | null) =>
  value ? dayjs(value).format("DD MMM YYYY, hh:mm A") : "No updates yet";

const formatNumber = (value: number) => value.toLocaleString();

const SLUG_CONFIG: Record<string, NetworkConfig> = {
  "sales-persons": {
    formType: "Sales Persons",
    title: "Sales Personnel",
    description:
      "Monitor the active sales force, their territory coverage, and recent onboarding progress.",
    columns: [
      { key: "_id", label: "ID", sortable: true },
      { key: "code", label: "Code", sortable: true },
      { key: "name", label: "Name", sortable: true },
      // { key: "businessName", label: "Business Name", sortable: true },
      { key: "phone", label: "Phone", sortable: true },
      { key: "email", label: "Email", sortable: true },
      {
        key: "status",
        label: "Status",
        sortable: true,
        isMultiPurpose: true,
        multiPurposeProps: { type: "label" },
      },
      { key: "addressCity", label: "City", sortable: true },
      { key: "addressState", label: "State", sortable: true },
    ],
    filterOptions: [
      { label: "Name", value: "name" },
      { label: "Code", value: "code" },
      { label: "Phone", value: "phone" },
    ],
    buildCards: (stats) => {
      const avgPerState =
        stats.uniqueStates > 0
          ? (stats.totalMembers / stats.uniqueStates).toFixed(1)
          : "0.0";
      return [
        {
          label: "Total Sales Personnel",
          value: formatNumber(stats.totalMembers),
          helper: `${formatNumber(stats.activeMembers)} active · ${formatNumber(
            stats.inactiveMembers
          )} inactive`,
        },
        {
          label: "Territory Coverage",
          value: formatNumber(stats.uniqueStates),
          helper: `${formatNumber(stats.uniqueCities)} cities mapped`,
        },
        {
          label: "Avg Reps per State",
          value: avgPerState,
          helper: stats.uniqueStates
            ? `Across ${formatNumber(stats.uniqueStates)} states`
            : "Awaiting territory mapping",
        },
        {
          label: "Last Onboarded",
          value: formatDate(stats.lastOnboarded),
          helper: formatDateTime(stats.lastUpdated),
        },
      ];
    },
  },
  distributors: {
    formType: "Distributors",
    title: "Distributors",
    description:
      "Track distribution partners, mapped sales owners, and coverage footprint across regions.",
    columns: [
      { key: "_id", label: "ID", sortable: true },
      { key: "code", label: "Code", sortable: true },
      { key: "name", label: "Distributor Name", sortable: true },
      { key: "businessName", label: "Business Name" },
      { key: "phone", label: "Phone", sortable: true },
      { key: "email", label: "Email", sortable: true },
      { key: "salesPersonName", label: "Sales Person", sortable: true },
      {
        key: "status",
        sortable: true,
        label: "Status",
        isMultiPurpose: true,
        multiPurposeProps: { type: "label" },
      },
      { key: "addressCity", label: "City" },
      { key: "addressState", label: "State" },
      { key: "createdAt", label: "Created On", isDateTime: true },
      { key: "updatedAt", label: "Last Updated", isDateTime: true },
    ],
    filterOptions: [
      { label: "Distributor Name", value: "name" },
      { label: "Code", value: "code" },
      { label: "Sales Person", value: "salesPersonName" },
    ],
    buildCards: (stats) => [
      {
        label: "Total Distributors",
        value: formatNumber(stats.totalMembers),
        helper: `${formatNumber(stats.activeMembers)} active · ${formatNumber(
          stats.inactiveMembers
        )} inactive`,
      },
      {
        label: "Sales Owners Linked",
        value: formatNumber(stats.linkedSalesPersons),
        helper: stats.linkedSalesPersons
          ? "Assigned field representatives"
          : "No owners linked yet",
      },
      {
        label: "Regional Footprint",
        value: formatNumber(stats.uniqueStates),
        helper: `${formatNumber(stats.uniqueCities)} cities covered`,
      },
      {
        label: "Last Onboarded",
        value: formatDate(stats.lastOnboarded),
        helper: formatDateTime(stats.lastUpdated),
      },
    ],
  },
  dealers: {
    formType: "Dealers",
    title: "Dealers",
    description:
      "See dealer network depth, distributor alignment, and sales owner assignments at a glance.",
    columns: [
      { key: "_id", label: "ID", sortable: true },
      { key: "code", label: "Code", sortable: true },
      { key: "name", label: "Dealer Name", sortable: true },
      { key: "businessName", label: "Business Name" },
      { key: "phone", label: "Phone", sortable: true },
      { key: "email", label: "Email", sortable: true },
      { key: "distributorName", label: "Distributor", sortable: true },
      { key: "salesPersonName", label: "Sales Person", sortable: true },
      {
        key: "status",
        sortable: true,
        label: "Status",
        isMultiPurpose: true,
        multiPurposeProps: { type: "label" },
      },
      { key: "addressCity", label: "City" },
      { key: "addressState", label: "State" },
      { key: "createdAt", label: "Created On", isDateTime: true },
      { key: "updatedAt", label: "Last Updated", isDateTime: true },
    ],
    filterOptions: [
      { label: "Dealer Name", value: "name" },
      { label: "Distributor", value: "distributorName" },
      { label: "Sales Person", value: "salesPersonName" },
    ],
    buildCards: (stats) => [
      {
        label: "Total Dealers",
        value: formatNumber(stats.totalMembers),
        helper: `${formatNumber(stats.activeMembers)} active · ${formatNumber(
          stats.inactiveMembers
        )} inactive`,
      },
      {
        label: "Distributor Coverage",
        value: formatNumber(stats.linkedDistributors),
        helper: stats.linkedDistributors
          ? "Distributors supplying these dealers"
          : "No distributors linked yet",
      },
      {
        label: "Sales Owners Linked",
        value: formatNumber(stats.linkedSalesPersons),
        helper: stats.linkedSalesPersons
          ? "Sales reps managing dealer accounts"
          : "No sales owners assigned",
      },
      {
        label: "Last Onboarded",
        value: formatDate(stats.lastOnboarded),
        helper: formatDateTime(stats.lastUpdated),
      },
    ],
  },
  consumers: {
    formType: "Consumers",
    title: "Consumers",
    description:
      "Measure direct consumer reach, dealer engagement, and coverage across key markets.",
    columns: [
      { key: "_id", label: "ID", sortable: true },
      { key: "name", label: "Consumer Name", sortable: true },
      { key: "phone", label: "Phone", sortable: true },
      { key: "email", label: "Email", sortable: true },
      { key: "dealerName", label: "Dealer", sortable: true },
      { key: "distributorName", label: "Distributor" },
      { key: "salesPersonName", label: "Sales Person" },
      {
        key: "status",
        label: "Status",
        sortable: true,
        isMultiPurpose: true,
        multiPurposeProps: { type: "label" },
      },
      { key: "addressCity", label: "City" },
      { key: "addressState", label: "State" },
      { key: "createdAt", label: "Created On", isDateTime: true },
      { key: "updatedAt", label: "Last Updated", isDateTime: true },
    ],
    filterOptions: [
      { label: "Consumer Name", value: "name" },
      { label: "Dealer", value: "dealerName" },
      { label: "Sales Person", value: "salesPersonName" },
    ],
    buildCards: (stats) => [
      {
        label: "Total Consumers",
        value: formatNumber(stats.totalMembers),
        helper: `${formatNumber(stats.activeMembers)} active · ${formatNumber(
          stats.inactiveMembers
        )} inactive`,
      },
      {
        label: "Dealer Touchpoints",
        value: formatNumber(stats.linkedDealers),
        helper: stats.linkedDealers
          ? "Dealers serving these consumers"
          : "No dealers linked yet",
      },
      {
        label: "Distributor Support",
        value: formatNumber(stats.linkedDistributors),
        helper: stats.linkedDistributors
          ? "Distributors mapped in hierarchy"
          : "No distributors linked yet",
      },
      {
        label: "Last Onboarded",
        value: formatDate(stats.lastOnboarded),
        helper: formatDateTime(stats.lastUpdated),
      },
    ],
  },
  carpenters: {
    formType: "Carpenters",
    title: "Carpenter Network",
    description:
      "Stay on top of skilled carpenters, their dealer relationships, and regional distribution.",
    columns: [
      { key: "_id", label: "ID", sortable: true },
      { key: "name", label: "Carpenter Name", sortable: true },
      { key: "phone", label: "Phone", sortable: true },
      { key: "email", label: "Email", sortable: true },
      { key: "dealerName", label: "Dealer", sortable: true },
      { key: "distributorName", label: "Distributor" },
      { key: "salesPersonName", label: "Sales Person" },
      {
        key: "status",
        label: "Status",
        sortable: true,
        isMultiPurpose: true,
        multiPurposeProps: { type: "label" },
      },
      { key: "addressCity", label: "City" },
      { key: "addressState", label: "State" },
      { key: "createdAt", label: "Created On", isDateTime: true },
      { key: "updatedAt", label: "Last Updated", isDateTime: true },
    ],
    filterOptions: [
      { label: "Carpenter Name", value: "name" },
      { label: "Dealer", value: "dealerName" },
      { label: "Sales Person", value: "salesPersonName" },
    ],
    buildCards: (stats) => [
      {
        label: "Total Carpenters",
        value: formatNumber(stats.totalMembers),
        helper: `${formatNumber(stats.activeMembers)} active · ${formatNumber(
          stats.inactiveMembers
        )} inactive`,
      },
      {
        label: "Dealers Linked",
        value: formatNumber(stats.linkedDealers),
        helper: stats.linkedDealers
          ? "Dealers supporting these carpenters"
          : "No dealers linked yet",
      },
      {
        label: "Territory Coverage",
        value: formatNumber(stats.uniqueStates),
        helper: `${formatNumber(stats.uniqueCities)} cities engaged`,
      },
      {
        label: "Last Onboarded",
        value: formatDate(stats.lastOnboarded),
        helper: formatDateTime(stats.lastUpdated),
      },
    ],
  },
  "workshop-owners": {
    formType: "Workshop Owners",
    title: "Workshop Owners",
    description:
      "Review workshop partnerships, carpenter connections, and geographical spread.",
    columns: [
      { key: "_id", label: "ID", sortable: true },
      { key: "name", label: "Workshop Owner", sortable: true },
      { key: "phone", label: "Phone", sortable: true },
      { key: "email", label: "Email", sortable: true },
      { key: "carpenterName", label: "Carpenter", sortable: true },
      { key: "dealerName", label: "Dealer" },
      { key: "salesPersonName", label: "Sales Person" },
      {
        key: "status",
        label: "Status",
        sortable: true,
        isMultiPurpose: true,
        multiPurposeProps: { type: "label" },
      },
      { key: "addressCity", label: "City" },
      { key: "addressState", label: "State" },
      { key: "createdAt", label: "Created On", isDateTime: true },
      { key: "updatedAt", label: "Last Updated", isDateTime: true },
    ],
    filterOptions: [
      { label: "Owner Name", value: "name" },
      { label: "Carpenter", value: "carpenterName" },
      { label: "Sales Person", value: "salesPersonName" },
    ],
    buildCards: (stats) => [
      {
        label: "Total Workshop Owners",
        value: formatNumber(stats.totalMembers),
        helper: `${formatNumber(stats.activeMembers)} active · ${formatNumber(
          stats.inactiveMembers
        )} inactive`,
      },
      {
        label: "Carpenters Linked",
        value: formatNumber(stats.linkedCarpenters),
        helper: stats.linkedCarpenters
          ? "Carpenters collaborating with workshops"
          : "No carpenters linked yet",
      },
      {
        label: "Dealer Support",
        value: formatNumber(stats.linkedDealers),
        helper: stats.linkedDealers
          ? "Dealers serving these workshops"
          : "No dealers linked yet",
      },
      {
        label: "Last Onboarded",
        value: formatDate(stats.lastOnboarded),
        helper: formatDateTime(stats.lastUpdated),
      },
    ],
  },
};

const NetworkTable = ({ config }: { config: NetworkConfig }) => {
  const { data, loading, error } = useFetch(config.formType);
  const tableData = data?.data?.result || data?.data?.data || data?.data || [];
  const paginationData = data?.data?.pagination;
  const operationsAllowed = endpoints[config.formType]?.operations;

  if (loading && !tableData?.length && !error) return <Loader />;

  return (
    <TableComponent
      type={config.formType}
      columns={config.columns}
      data={tableData}
      filterOptions={config.filterOptions}
      pagination_data={paginationData}
      operationsAllowed={operationsAllowed}
    />
  );
};

const SalesNetworkPage = () => {
  const pathname = usePathname();
  const path: any = pathname.split("/").pop();
  const config = SLUG_CONFIG[path];

  if (!config) {
    return (
      <AuthGuard>
        <Wrapper>
          <div className="text-sm text-gray-500">
            The requested network view is not available.
          </div>
        </Wrapper>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <Wrapper>
        <NetworkContent config={config} />
      </Wrapper>
    </AuthGuard>
  );
};

const NetworkContent = ({ config }: { config: NetworkConfig }) => {
  const statsEndpoint = `${endpoints[config.formType]?.url}/stats`;
  const { data: statsData, loading: statsLoading } = useFetch(statsEndpoint);
  const stats: NetworkStats = {
    ...DEFAULT_STATS,
    ...(statsData?.data || {}),
  };
  const cards = config.buildCards(stats);

  return (
    <>
      <div className="mb-3">
        <section>
          <h1 className="text-2xl font-bold text-iconBlack">{config.title}</h1>
          <p className="text-sm text-iconBlack mb-4">{config.description}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {cards.map((card) => (
              <div key={card.label} className="rounded-2xl bg-whiteBg p-4">
                <p className="text-sm font-medium text-iconBlack">
                  {card.label}
                </p>
                <p className="mt-2 text-2xl font-semibold text-iconBlack">
                  {statsLoading ? "…" : card.value}
                </p>
                <p className="mt-1 text-sm text-iconBlack">
                  {statsLoading ? "Calculating…" : card.helper}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
      <NetworkTable config={config} />
    </>
  );
};

export default SalesNetworkPage;
