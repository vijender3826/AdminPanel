export const shoutoutColumns = [
  { key: "_id", label: "ID" },
  { key: "creator.name", label: "Creator Name" },
  { key: "creator.email", label: "Creator Email" },
  { key: "creator.mobile", label: "Creator Mobile" },
  { key: "creatorRole", label: "Creator Role" },
  { key: "targetUserType", label: "Target Type" },
  { key: "shoutoutForId", label: "Shoutout For Id" },
  { key: "occasion", label: "Occasion" },
  { key: "budget", label: "Budget", isCurrency: "INR" },
  { key: "paymentDetails.platformFee", label: "Platform Fee", isCurrency: "INR" },
  { key: "status", label: "Status", sortable: true },
  { key: "paymentStatus", label: "Payment Status", sortable: true },
  { key: "createdAt", label: "Created At", isDateTime: true },
];

export const shoutoutFilters = [
  { label: "Shoutout ID", value: "_id" },
  { label: "Creator Email", value: "creator.email" },
  { label: "Shoutout For", value: "shoutoutFor.name" },
  { label: "Target Type", value: "targetUserType" },
  { label: "Status", value: "status" },
  { label: "Payment Status", value: "paymentStatus" },
  { label: "Payment Flow", value: "paymentDetails.status" },
  { label: "Occasion", value: "occasion" },
];
