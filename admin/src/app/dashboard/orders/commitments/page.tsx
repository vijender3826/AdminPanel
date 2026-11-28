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
  { key: "_id", label: "Commitment ID", sortable: true },
  {
    key: ["buyer.name", "buyer.businessName"],
    key2: "buyer.role",
    label: "Buyer",
    sortable: true,
    joiner: " • ",
    transform: "capitalize",
  },
  {
    key: ["seller.name", "seller.businessName"],
    key2: "seller.role",
    label: "Seller",
    sortable: true,
    joiner: " • ",
    transform: "capitalize",
  },
  {
    key: ["items[0].product.name", "items[0].itemGroup.packing"],
    label: "Primary Item",
    sortable: false,
    joiner: " • ",
  },
  {
    key: "finalAmount",
    label: "Committed Value",
    sortable: true,
    isCurrency: true,
  },
  {
    key: "paymentStatus",
    label: "Payment Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
    transform: "uppercase",
  },
  {
    key: "status",
    label: "Order Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
    transform: "uppercase",
  },
  {
    key: "createdAt",
    label: "Created On",
    sortable: true,
    isDateTime: true,
  },
];

const filterOptions = [
  { label: "Buyer", value: "buyer.name" },
  { label: "Seller", value: "seller.name" },
  { label: "Primary Item", value: "items[0].product.name" },
  { label: "Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Advance Commitment";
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
