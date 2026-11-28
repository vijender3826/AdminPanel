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
  { key: "customerName", label: "Customer", sortable: true },
  { key: "ledgerNumber", label: "Ledger No.", sortable: true },
  { key: "openingBalance", label: "Opening Balance", sortable: true, isCurrency: true },
  { key: "currentBalance", label: "Current Balance", sortable: true, isCurrency: true },
  { key: "lastTransactionDate", label: "Last Transaction", sortable: true, isDate: true },
  { key: "salesOwner", label: "Sales Owner", sortable: true },
];

const filterOptions = [
  { label: "Customer", value: "customerName" },
  { label: "Ledger No.", value: "ledgerNumber" },
  { label: "Sales Owner", value: "salesOwner" },
];

const Page: React.FC = () => {
  const formType = "Customer Ledger";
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
