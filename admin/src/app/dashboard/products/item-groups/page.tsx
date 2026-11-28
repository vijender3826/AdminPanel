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
  { key: "_id", label: "Item ID", sortable: true },
  { key: "group.name", label: "Group Name", sortable: true },
  { key: "product.name", label: "Product Name", sortable: true },
  { key: "packing", label: "Packing", sortable: true, key2: "unit.symbol" },
  { key: "stdPacking", label: "Std Packing", sortable: true },
  { key: "hsn", label: "HSN Code", sortable: true },
  {
    key: "mrp",
    label: "MRP",
    sortable: true,
    isCurrency: true,
  },
  {
    key: "mrpDiscount",
    label: "MRP Discount (%)",
    sortable: true,
  },
  {
    key: "listPrice",
    label: "List Price",
    sortable: true,
    isCurrency: true,
  },
  {
    key: "awp",
    label: "AWP",
    sortable: true,
    isCurrency: true,
  },
  {
    key: "status",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
  },
  { key: "createdAt", label: "Created At", sortable: true, isDateTime: true },
  { key: "updatedAt", label: "Updated At", sortable: true, isDateTime: true },
];

const filterOptions = [
  { label: "Group Name", value: "group.name" },
  { label: "Product Name", value: "product.name" },
  { label: "HSN Code", value: "hsn" },
  { label: "Packing", value: "packing" },
  { label: "Status", value: "status" },
];

const Page: React.FC = () => {
  const formType = "Item Master Group";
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
