"use client";

import dayjs from "dayjs";
import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import { useAuth } from "@/context/AuthContext";
import Wrapper from "@/components/common/Wrapper";
import { getAccessPoints } from "@/hooks/general";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Plan Id", sortable: true },
  { key: "name", label: "Beat Plan", sortable: true },
  { key: "salesPerson", label: "Sales Owner", sortable: true },
  { key: "territory", label: "Territory", sortable: true },
  {
    key: "planDealerCount",
    label: "Dealers",
    sortable: true,
  },
  {
    key: "notificationTime",
    label: "Reminder",
    sortable: false,
    isTime: true,
  },
  {
    key: "effectiveFrom",
    label: "Effective From",
    sortable: true,
    isDate: true,
  },
  {
    key: "effectiveTo",
    label: "Effective To",
    sortable: true,
    isDate: true,
  },
  {
    key: "status",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
];

const filterOptions = [
  { label: "Beat Plan", value: "name" },
  { label: "Sales Owner", value: "salesPerson" },
  { label: "Territory", value: "territory" },
];

const Page: React.FC = () => {
  const formType = "Beat Plan";
  const { data, loading, error } = useFetch(formType);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;

  const { user } = useAuth();
  const operationsAllowed =
    endpoints[formType]?.operations || getAccessPoints(user, formType);

  if (loading && !updatedData && !error) return <Loader />;

  const tableData = Array.isArray(updatedData) ? updatedData : [];
  const totalPlans = tableData.length;
  const activePlans = tableData.filter(
    (plan: any) => plan.status === "active"
  ).length;
  const draftPlans = tableData.filter(
    (plan: any) => plan.status === "draft"
  ).length;
  const inactivePlans = tableData.filter(
    (plan: any) => plan.status === "inactive"
  ).length;

  const uniqueSalesOwners = new Set(
    tableData.map((plan: any) => plan.salesPerson).filter(Boolean)
  ).size;

  const totalDealerTargets = tableData.reduce(
    (sum: number, plan: any) => sum + (plan.planDealerCount ?? 0),
    0
  );
  const avgDealersPerPlan = totalPlans
    ? Math.round(totalDealerTargets / totalPlans)
    : 0;

  const reminderSlots = tableData
    .map((plan: any) => plan.notificationTime)
    .filter(Boolean);

  const reminderFrequency = reminderSlots.reduce(
    (acc: Record<string, number>, slot: string) => {
      acc[slot] = (acc[slot] ?? 0) + 1;
      return acc;
    },
    {}
  );
  const mostFrequentReminder =
    (
      Object.entries(reminderFrequency) as Array<[string, number]>
    ).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const summaryCards = [
    {
      label: "Total Beat Plans",
      value: totalPlans,
      helper: `${activePlans} active · ${draftPlans} drafts · ${inactivePlans} inactive`,
    },
    {
      label: "Dealer Coverage",
      value: totalDealerTargets,
      helper: totalDealerTargets
        ? `≈ ${avgDealersPerPlan || 0} dealers per plan`
        : "No dealers mapped",
    },
    {
      label: "Sales Owners Assigned",
      value: uniqueSalesOwners,
      helper: uniqueSalesOwners
        ? "Owners managing beat coverage"
        : "No owners assigned yet",
    },
    {
      label: "Reminder Slots",
      value: reminderSlots.length || "—",
      helper: mostFrequentReminder
        ? `Popular slot ${dayjs(
            mostFrequentReminder,
            ["HH:mm", "HH:mm:ss"]
          ).format("hh:mm A")}`
        : "No reminders configured",
    },
  ];

  return (
    <AuthGuard>
      <Wrapper>
        <div className="space-y-3">
          <section className="space-y-3">
            <h1 className="text-2xl font-bold text-gray-800">Beat Plans</h1>
            <p className="text-sm text-gray-500">
              Coordinate master dealer pools per territory, keep an eye on
              activation states, and ensure reminders go out on time.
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
              data={updatedData}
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
