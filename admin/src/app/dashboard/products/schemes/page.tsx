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
  { key: "name", label: "Scheme Name", sortable: true },
  { key: "code", label: "Scheme Code", sortable: true },
  { key: "applicableProducts", label: "Products Covered", sortable: true },
  {
    key: "validFrom",
    label: "Valid From",
    sortable: true,
    isDate: true,
  },
  {
    key: "validTo",
    label: "Valid Till",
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
  { label: "Scheme Name", value: "name" },
  { label: "Code", value: "code" },
  { label: "Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Product Scheme";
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
