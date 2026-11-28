"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import { useAuth } from "@/context/AuthContext";
import { getAccessPoints } from "@/hooks/general";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";
import OrderManagementTabs from "@/components/orders/OrderManagementTabs";

const columns = [
  { key: "_id", label: "Scheme ID", sortable: true },
  { key: "name", label: "Scheme Name", sortable: true },
  { key: "cityIds.length", label: "Cities", sortable: false },
  {
    key: "applicableProducts.length",
    label: "Applied Products",
    sortable: false,
  },
  {
    key: "rewardProducts.length",
    label: "Rewards",
    sortable: false,
  },
  {
    key: "autoApply",
    label: "Auto Apply",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "isActive",
    label: "Active",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "startDate", label: "Start Date", sortable: true, isDateTime: true },
  { key: "endDate", label: "End Date", sortable: true, isDateTime: true },
  { key: "updatedAt", label: "Last Updated", sortable: true, isDateTime: true },
];

const filterOptions = [
  { label: "Scheme Name", value: "name" },
  { label: "Status", value: "isActive" },
];

const OrderSchemesPage = () => {
  const formType = "Order Scheme";
  const { user } = useAuth();

  const { data, loading, error } = useFetch(formType);
  const tableData = data?.data?.result || data?.data?.data || data?.data || [];
  const paginationData = data?.data?.pagination;
  const operationsAllowed =
    endpoints[formType]?.operations || getAccessPoints(user, formType);

  if (loading && !tableData?.length && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <OrderManagementTabs />
        <TableComponent
          type={formType}
          columns={columns}
          data={tableData}
          filterOptions={filterOptions}
          pagination_data={paginationData}
          operationsAllowed={operationsAllowed}
        />
      </Wrapper>
    </AuthGuard>
  );
};

export default OrderSchemesPage;
