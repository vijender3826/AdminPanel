"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "ID", sortable: true },
  { key: "name", label: "Headquarter Name", sortable: true },
  { key: "contactPerson", label: "Contact Person", sortable: true },
  { key: "phone", label: "Phone", sortable: true },
  { key: "email", label: "Email", sortable: true },
  { key: "status", label: "Status", sortable: true },
  { key: "cityName", label: "City", sortable: true },
  { key: "stateName", label: "State", sortable: true },
  { key: "countryName", label: "Country", sortable: true },
  { key: "pincodeCode", label: "Pincode" },
];

const filterOptions = [
  { label: "Headquarter Name", value: "name" },
  { label: "City", value: "cityName" },
  { label: "State", value: "stateName" },
  { label: "Status", value: "status" },
];

const HeadquartersPage = () => {
  const formType = "Headquarters";
  const endpoint = endpoints[formType]?.url;
  const { data, loading, error } = useFetch(endpoint);
  const tableData =
    data?.data?.result || data?.data?.data || data?.data || [];
  const paginationData = data?.data?.pagination;
  const operationsAllowed = endpoints[formType]?.operations;

  if (loading && !tableData?.length && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <TableComponent
          type={formType}
          columns={columns}
          data={tableData}
          filterOptions={filterOptions}
          pagination_data={paginationData}
          operationsAllowed={operationsAllowed}
        />
      </Wrapper>
    </AuthGuard>
  );
};

export default HeadquartersPage;
