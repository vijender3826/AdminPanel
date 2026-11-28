"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  {
    key: "_id",
    label: "Pincode ID",
    sortable: true,
  },
  {
    key: "name",
    label: "Area Name",
    sortable: true,
  },
  {
    key: "code",
    label: "Postal Code",
    sortable: true,
  },
  {
    key: "cityName",
    label: "City Name",
    sortable: true,
  },
  {
    key: "stateName",
    label: "State Name",
  },
  {
    key: "stateCode",
    label: "State Code",
  },
  {
    key: "countryName",
    label: "Country Name",
  },
  {
    key: "countryCode",
    label: "Country Code",
  },
];

const filterOptions = [
  { label: "Area Name", value: "name" },
  { label: "Postal Code", value: "code" },
  { label: "City Name", value: "cityName" },
  { label: "State Name", value: "stateName" },
];

const Page: React.FC = () => {
  const formType = "Pincodes";
  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;
  const operationsAllowed = endpoints[formType]?.operations;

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
