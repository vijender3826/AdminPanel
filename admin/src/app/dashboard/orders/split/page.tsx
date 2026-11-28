"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import { useAuth } from "@/context/AuthContext";
import Wrapper from "@/components/common/Wrapper";
import { getAccessPoints } from "@/hooks/general";
import { useSearchParams } from "next/navigation";
import TableComponent from "@/components/common/Table";
import SplitDispatchForm from "@/components/orders/SplitDispatchForm";
import OrderManagementTabs from "@/components/orders/OrderManagementTabs";

const dispatchStatusOptions = ["pending", "confirmed", "cancelled"];

const columns = [
  { key: "_id", label: "Dispatch ID", sortable: true },
  { key: "orderSnapshot.orderCode", label: "Order Ref", sortable: true },
  {
    key: "orderSnapshot.buyerBusinessName",
    key2: "orderSnapshot.buyerName",
    joiner: " • ",
    label: "Buyer",
    fallback: "-",
    transform: "capitalize",
  },
  {
    key: "orderSnapshot.sellerName",
    label: "Assigned Seller",
    fallback: "-",
    transform: "capitalize",
  },
  { key: "packageCount", label: "Packages", sortable: true },
  { key: "totalQuantity", label: "Total Qty", sortable: true },
  {
    key: "carriers",
    label: "Carriers",
    fallback: "-",
    transform: "capitalize",
  },
  {
    key: "dispatchDate",
    label: "Dispatch Date",
    sortable: true,
    isDate: true,
  },
  {
    key: "status",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "select",
      placeholder: "Update status",
      options: dispatchStatusOptions,
    },
  },
  {
    key: "createdAt",
    label: "Created On",
    sortable: true,
    isDateTime: true,
  },
  {
    key: "updatedAt",
    label: "Last Updated",
    sortable: true,
    isDateTime: true,
  },
];

const filterOptions = [
  { label: "Order Ref", value: "orderSnapshot.orderCode" },
  { label: "Buyer", value: "orderSnapshot.buyerName" },
  { label: "Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Dispatch Record";
  const { data, loading, error } = useFetch(formType);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;
  const searchParams = useSearchParams();
  const sourceOrderId = searchParams.get("source");

  const { user } = useAuth();
  const operationsAllowed =
    endpoints[formType]?.operations || getAccessPoints(user, formType);

  if (loading && !updatedData && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <OrderManagementTabs />
        {sourceOrderId && <SplitDispatchForm orderId={sourceOrderId} />}
        <TableComponent
          type={formType}
          columns={columns}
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
