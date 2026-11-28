"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import { useAuth } from "@/context/AuthContext";
import Wrapper from "@/components/common/Wrapper";
import { getAccessPoints } from "@/hooks/general";
import TableComponent from "@/components/common/Table";

const columns = [
  {
    image: true,
    key: "name",
    label: "Category",
    imageWithKey: "image",
  },
  {
    key: "description",
    label: "Description",
  },
  {
    key: "productCategoryId.name",
    label: "Parent Category",
  },
  {
    key: "status",
    isMultiPurpose: true,
    label: "Active Status?",
    multiPurposeProps: { type: "label" },
  },
  { key: "createdAt", label: "Created At", sortable: true, isDateTime: true },
  {
    sortable: true,
    key: "updatedAt",
    isDateTime: true,
    label: "Last Updated At",
  },
];

const filterOptions = [
  { label: "Subcategory", value: "name" },
  { label: "Parent Category", value: "productCategoryId.name" },
  { label: "Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Sub Categories";
  const { data, loading, error } = useFetch(formType);
  const updatedData = data?.data.result;
  const paginationData = data?.data.pagination;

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
