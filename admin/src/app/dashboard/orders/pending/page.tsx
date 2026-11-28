"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import { useAuth } from "@/context/AuthContext";
import Wrapper from "@/components/common/Wrapper";
import OrderManagementTabs from "@/components/orders/OrderManagementTabs";
import { getAccessPoints } from "@/hooks/general";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Order ID", sortable: true },
  { key: "customer.name", label: "Customer Name", sortable: true },
  { key: "customer.phone", label: "Contact", sortable: true },
  {
    sortable: false,
    label: "Primary Item",
    key: "items[0].product.name",
    key2: "items[0].itemGroup.packing",
  },
  { key: "totalAmount", label: "Order Value", sortable: true },
  {
    key: "createdAt",
    label: "Created On",
    sortable: true,
    isDate: true,
  },
  {
    key: "status",
    label: "Current Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
];

const filterOptions = [
  { label: "Customer Name", value: "customer.name" },
  { label: "Status", value: "status" },
  { label: "Created On", value: "createdAt" },
];

const Page: React.FC = () => {
  const formType = "Pending Order";
  const endpoint = endpoints[formType]?.url ?? formType;
  const { data, loading, error } = useFetch(endpoint);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;

  const { user } = useAuth();
  const operationsAllowed =
    endpoints[formType]?.operations || getAccessPoints(user, formType);

  if (loading && !updatedData && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <OrderManagementTabs />
        <TableComponent
          type={formType}
          columns={columns as any}
          data={updatedData ?? []}
          filterOptions={filterOptions}
          pagination_data={paginationData}
          operationsAllowed={operationsAllowed}
        />
      </Wrapper>
    </AuthGuard>
  );
};

export default Page;
