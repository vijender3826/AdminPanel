"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";
import { useAuth } from "@/context/AuthContext";
import { getAccessPoints } from "@/hooks/general";

const columns = [
  { key: "receiptNumber", label: "Receipt No.", sortable: true },
  { key: "invoiceNumber", label: "Invoice No.", sortable: true },
  { key: "customerName", label: "Customer", sortable: true },
  { key: "amountReceived", label: "Amount Received", sortable: true, isCurrency: true },
  {
    key: "receivedOn",
    label: "Received On",
    sortable: true,
    isDate: true,
  },
  {
    key: "paymentMode",
    label: "Payment Mode",
    sortable: true,
  },
];

const filterOptions = [
  { label: "Receipt No.", value: "receiptNumber" },
  { label: "Invoice No.", value: "invoiceNumber" },
  { label: "Customer", value: "customerName" },
];

const Page: React.FC = () => {
  const formType = "Payment Receipt";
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

export default Page;
