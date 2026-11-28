"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "ID" },
  { key: "referrer", label: "Referrer" },
  { key: "referrerEmail", label: "Referrer Email" },
  { key: "referred", label: "Referred" },
  { key: "referredEmail", label: "Referred Email" },
  { key: "code", label: "Code" },
  { key: "bonusCoins", label: "Bonus" },
  { key: "createdAt", label: "Created", isDateTime: true },
];

const filterOptions = [
  { label: "Code", value: "code" },
  { label: "Referrer", value: "referrerEmail" },
];

const Page = () => {
  const formType = "Referral Events Admin";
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
