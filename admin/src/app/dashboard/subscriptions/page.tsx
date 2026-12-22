"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import { useAuth } from "@/context/AuthContext";
import { getAccessPoints } from "@/hooks/general";
import TableComponent from "@/components/common/Table";

// ============================================================
// SUBSCRIPTION PLAN COLUMNS
// ============================================================
const columns = [
  { key: "_id", label: "Plan ID", sortable: true },
  { key: "name", label: "Plan Name", sortable: true },
  { key: "tier", label: "Tier", sortable: true },
  {
    key: "description",
    label: "Description",
    sortable: false,
    isTruncated: true,
  },
  {
    key: "price",
    label: "Price (₹)",
    sortable: true,
    isNumber: true,
  },
  {
    key: "durationDays",
    label: "Duration (Days)",
    sortable: true,
    isNumber: true,
  },
  {
    key: "billingCycle",
    label: "Billing Cycle",
    sortable: true,
  },
  {
    key: "limitType",
    label: "Limit Type",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "applicationLimit",
    label: "Max Applications",
    sortable: true,
    isNumber: true,
  },
  {
    key: "featuresCount",
    label: "Features Count",
    sortable: false,
    isNumber: true,
  },
  {
    key: "status",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "select",
      options: ["active", "inactive", "archived"],
      confirmNote: "Only active plans can be seen in the app and on the website.",
    },
  },
  {
    key: "showOnWebsite",
    label: "On Website",
    sortable: false,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "select",
      options: ["true", "false"],
      optionLabels: { true: "Shown", false: "Hidden" },
      confirmNote: "This changes the website pricing page only. The app keeps showing the plan.",
    },
  },
  {
    key: "isVisible",
    label: "Visible",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "isDefault",
    label: "Default Plan",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "canApplyToCampaigns",
    label: "Can Apply",
    sortable: false,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "premiumSupport",
    label: "Premium Support",
    sortable: false,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "createdAt", label: "Created At", sortable: true, isDateTime: true },
  { key: "updatedAt", label: "Updated At", sortable: true, isDateTime: true },
];

// ============================================================
// FILTER OPTIONS
// ============================================================
const filterOptions = [
  { label: "Plan Name", value: "name" },
  { label: "Tier", value: "tier" },
  { label: "Limit Type", value: "limitType" },
  { label: "Status", value: "status" },
  { label: "Billing Cycle", value: "billingCycle" },
  { label: "Visible", value: "isVisible" },
  { label: "Default Plan", value: "isDefault" },
];

// ============================================================
// SUBSCRIPTION PLANS PAGE COMPONENT
// ============================================================
const SubscriptionPlansPage: React.FC = () => {
  const formType = "SubscriptionPlan";
  const { data, loading, error } = useFetch(formType);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;

  const { user } = useAuth();
  const operationsAllowed =
    endpoints[formType]?.operations || getAccessPoints(user, formType);

  if (loading && !updatedData && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <TableComponent
          type={formType}
          columns={columns}
          data={updatedData}
          filterOptions={filterOptions}
          pagination_data={paginationData}
          operationsAllowed={operationsAllowed}
        />
      </Wrapper>
    </AuthGuard>
  );
};

export default SubscriptionPlansPage;
