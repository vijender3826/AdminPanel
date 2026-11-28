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
  { key: "customerId", label: "Customer ID", sortable: true },
  { key: "name", label: "Customer Name", sortable: true },
  { key: "phone", label: "Phone", sortable: true },
  { key: "channel", label: "Channel", sortable: true },
  { key: "city", label: "City", sortable: true },
  {
    key: "status",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  {
    key: "createdAt",
    label: "Onboarded On",
    sortable: true,
    isDate: true,
  },
];

const filterOptions = [
  { label: "Customer Name", value: "name" },
  { label: "City", value: "city" },
  { label: "Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Consumer";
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
