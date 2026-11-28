export const campaignColumns = [
  { key: "_id", label: "ID" },
  { key: "name", label: "Campaign", sortable: true },
  { key: "description", label: "Description" },
  { key: "campaignType", label: "Type" },
  { key: "startDate", label: "Start Date", isDateTime: true },
  { key: "endDate", label: "End Date", isDateTime: true },
  { key: "audienceScope", label: "Scope" },
  { key: "followerRange", label: "Follower Range" },
  { key: "budget", label: "Budget", sortable: true, isCurrency: "INR" },
  { key: "paymentDetails.status", label: "Payment", sortable: true },
  { key: "deliverables.reelsCount", label: "Reels" },
  { key: "deliverables.storiesCount", label: "Stories" },
  { key: "deliverables.postsCount", label: "Posts" },
  { key: "deliverables.videosCount", label: "Videos" },
  {
    key: "status",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "select",
      options: ["draft", "pending", "active", "completed", "cancelled", "refunded"],
    },
  },
  { key: "createdAt", label: "Created", isDateTime: true },
  { key: "updatedAt", label: "Updated", isDateTime: true },
];

export const campaignFilters = [
  { label: "Name", value: "name" },
  { label: "Description", value: "description" },
  { label: "Type", value: "campaignType" },
  { label: "Scope", value: "audienceScope" },
  { label: "Payment", value: "paymentDetails.status" },
  { label: "Status", value: "status" },
];
