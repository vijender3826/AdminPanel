"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

// ----------------- COMPLETE MODEL COLUMNS -----------------
const columns = [
  { key: "_id", label: "Brand ID" },
  { key: "userId", label: "User ID" },

  // BASIC INFO
  { key: "companyName", label: "Company Name" },
  { key: "website", label: "Website" },
  { key: "industry", label: "Industry" },
  { key: "companyBio", label: "Company Bio" },

  // REGISTRATION INFO
  { key: "gstin", label: "GSTIN" },
  { key: "pan", label: "PAN" },
  { key: "msme", label: "MSME" },
  {
    key: "registrationDoc",
    label: "Registration Document",
    isDocument: true,
  },

  // ADDRESS INFO (flatten address)
  { key: "address.line1", label: "Address Line 1" },
  { key: "address.city", label: "City" },
  { key: "address.state", label: "State" },
  { key: "address.country", label: "Country" },
  { key: "address.postalCode", label: "Postal Code" },

  // STATUS + DATES
  {
    key: "status",
    sortable: true,
    isMultiPurpose: true,
    label: "Status",
    multiPurposeProps: { type: "label" },
  },
  {
    key: "createdAt",
    label: "Created At",
    isDateTime: true,
    sortable: true,
  },
  {
    key: "updatedAt",
    label: "Updated At",
    isDateTime: true,
    sortable: true,
  },
];

// ------------------- FILTER OPTIONS -------------------
const filterOptions = [
  { label: "Brand ID", value: "_id" },
  { label: "Company Name", value: "companyName" },
  { label: "Industry", value: "industry" },
  { label: "GSTIN", value: "gstin" },
  { label: "PAN", value: "pan" },
  { label: "MSME", value: "msme" },
  { label: "Status", value: "status" },
  { label: "City", value: "address.city" },
];

const Page: React.FC = () => {
  const formType = "Brand";

  const { data, loading, error } = useFetch(endpoints[formType]?.url);

  const updatedData = data?.data?.result || [];
  const paginationData = data?.data?.pagination;

  let operationsAllowed = endpoints[formType]?.operations || {};
  operationsAllowed = { ...operationsAllowed, create: false, delete: false };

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
