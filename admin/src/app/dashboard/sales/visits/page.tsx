"use client";

import dayjs from "dayjs";
import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import { useAuth } from "@/context/AuthContext";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import { getAccessPoints } from "@/hooks/general";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Daily Visit ID", sortable: true },
  { key: "visitDate", label: "Visit Date", sortable: true, isDate: true },
  { key: "salesPerson.name", label: "Sales Owner", sortable: false },
  { key: "beatPlan.name", label: "Beat Plan", sortable: false },
  { key: "territory", label: "Territory", sortable: true },
  {
    key: "dealerSummary",
    label: "Dealers",
    sortable: false,
    truncateWords: true,
  },
  { key: "checkInProgress", label: "Check-ins", sortable: false },
  { key: "checkOutProgress", label: "Check-outs", sortable: false },
  {
    key: "status",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
];

const filterOptions: any[] = [];

const Page: React.FC = () => {
  const formType = "Daily Visit";
  const { data, loading, error } = useFetch(formType);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;

  const { user } = useAuth();
  const operationsAllowed =
    endpoints[formType]?.operations || getAccessPoints(user, formType);

  if (loading && !updatedData && !error) return <Loader />;

  const tableData = Array.isArray(updatedData) ? updatedData : [];
  const enrichedData = tableData.map((visit: any) => {
    const selections = Array.isArray(visit?.selections) ? visit.selections : [];
    const dealerNames = selections
      .map((entry: any) =>
        typeof entry?.dealer === "string"
          ? entry.dealer
          : entry?.dealer?.name ?? ""
      )
      .filter(Boolean);
    const preview =
      dealerNames.length > 3
        ? `${dealerNames.slice(0, 3).join(", ")} +${
            dealerNames.length - 3
          } more`
        : dealerNames.join(", ");

    const totalDealers = selections.length;
    const checkedInCount = selections.filter((entry: any) => {
      const status = (entry?.status || "").toLowerCase();
      return (
        status === "checked_in" ||
        status === "checked_out" ||
        status === "completed"
      );
    }).length;
    const checkedOutCount = selections.filter((entry: any) => {
      const status = (entry?.status || "").toLowerCase();
      return status === "checked_out" || status === "completed";
    }).length;

    const latestActivity =
      selections
        .map((entry: any) => entry?.checkOut?.at || entry?.checkIn?.at || null)
        .filter(Boolean)
        .sort((a: any, b: any) => dayjs(b).valueOf() - dayjs(a).valueOf())[0] ||
      visit.updatedAt ||
      visit.createdAt ||
      visit.visitDate ||
      null;

    return {
      ...visit,
      dealerSummary: preview || "—",
      totalDealers,
      checkedInCount,
      checkedOutCount,
      latestActivity,
      checkInProgress: totalDealers ? `${checkedInCount}/${totalDealers}` : "—",
      checkOutProgress: totalDealers
        ? `${checkedOutCount}/${totalDealers}`
        : "—",
    };
  });

  const totalVisits = enrichedData.length;
  const totalLockedDealers = enrichedData.reduce(
    (sum: number, visit: any) =>
      sum + (Array.isArray(visit?.selections) ? visit.selections.length : 0),
    0
  );
  const totalCheckIns = enrichedData.reduce(
    (sum: number, visit: any) => sum + (visit.checkedInCount || 0),
    0
  );
  const totalCheckOuts = enrichedData.reduce(
    (sum: number, visit: any) => sum + (visit.checkedOutCount || 0),
    0
  );
  const completedPlans = enrichedData.filter(
    (visit: any) => visit.status === "completed"
  ).length;
  const averageDealersPerPlan = totalVisits
    ? (totalLockedDealers / Math.max(totalVisits, 1)).toFixed(1)
    : "0";
  const recentActivity =
    enrichedData
      .map((visit: any) => visit.latestActivity || visit.visitDate || null)
      .filter(Boolean)
      .sort((a: any, b: any) => dayjs(b).valueOf() - dayjs(a).valueOf())[0] ||
    null;

  const summaryCards = [
    {
      label: "Daily Visit Plans",
      value: totalVisits,
      helper: `${completedPlans} completed · ${
        totalVisits - completedPlans
      } in progress`,
    },
    {
      label: "Dealers Locked",
      value: totalLockedDealers,
      helper: totalVisits
        ? `Avg ${averageDealersPerPlan} dealers / plan`
        : "No plans yet",
    },
    {
      label: "Check-ins Completed",
      value: totalCheckIns,
      helper: totalLockedDealers
        ? `${totalLockedDealers - totalCheckIns} pending`
        : "No dealers locked",
    },
    {
      label: "Check-outs Completed",
      value: totalCheckOuts,
      helper: recentActivity
        ? `Latest activity ${dayjs(recentActivity).format("DD MMM, hh:mm A")}`
        : "No check-outs yet",
    },
  ];

  return (
    <AuthGuard>
      <Wrapper>
        <div className="space-y-3">
          <section className="space-y-3">
            <h1 className="text-2xl font-bold text-gray-800">
              Daily Visit Plans
            </h1>
            <p className="text-sm text-gray-500">
              Monitor which dealers are locked for today, how many check-ins
              have happened, and where follow-ups are pending.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {summaryCards.map((card) => (
                <div key={card.label} className="rounded-2xl bg-white p-4">
                  <p className="text-sm font-medium text-gray-500">
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-semibold text-gray-800">
                    {card.value}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">{card.helper}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <TableComponent
              type={formType}
              columns={columns}
              data={enrichedData}
              filterOptions={filterOptions}
              pagination_data={paginationData}
              operationsAllowed={operationsAllowed}
            />
          </section>
        </div>
      </Wrapper>
    </AuthGuard>
  );
};

export default Page;
