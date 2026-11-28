"use client";

import useFetch from "@/hooks/useFetch";
import { endpoints } from "@/data/endpoints";
import AuthGuard from "@/components/AuthGuard";
import Loader from "@/components/common/Loader";
import Wrapper from "@/components/common/Wrapper";
import TableComponent from "@/components/common/Table";

const columns = [
  { key: "_id", label: "Assignment ID", sortable: true },

  { key: "campaign", label: "Campaign ID", sortable: true },

  { key: "campaignName", label: "Campaign", sortable: true },

  { key: "acceptorName", label: "Assignee", sortable: true },

  { key: "acceptorUserId", label: "User ID", sortable: true },

  { key: "acceptorProfileId", label: "Profile ID", sortable: true },

  { key: "acceptorRole", label: "Role", sortable: true },

  {
    key: "paymentStatus", // ✅ replaced from old "status"
    label: "Payment Status",
    isMultiPurpose: true,
    multiPurposeProps: { type: "label" },
    sortable: true,
  },

  // {
  //   key: "escrowReleased",
  //   label: "Escrow",
  //   isMultiPurpose: true,
  //   multiPurposeProps: {
  //     type: "label",
  //     map: {
  //       true: "Released",
  //       false: "Locked",
  //     },
  //   },
    // sortable: true,
  // },

  { key: "createdAt", label: "Created", isDateTime: true, sortable: true },
];

const filterOptions = [
  { label: "Campaign", value: "campaignName" },
  { label: "Assignee", value: "acceptorName" },
  { label: "Role", value: "acceptorRole" },
  { label: "Status", value: "status" },
  { label: "Payment Status", value: "paymentStatus" },
];

const Page = () => {
  const formType = "Campaign Assignments";
  const { data, loading, error } = useFetch(endpoints[formType]?.url);
  const updatedData = data?.data?.result;
  const paginationData = data?.data?.pagination;
  const operationsAllowed = endpoints[formType]?.operations;

  if (loading && !updatedData && !error) return <Loader />;

  return (
    <AuthGuard>
      <Wrapper>
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Campaign Assignments</h1>
          <p className="text-gray-600">Manage assignments and track payment status for campaign collaborators</p>
        </div>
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
