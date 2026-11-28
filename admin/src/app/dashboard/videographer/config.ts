export const videographerColumns = [
  { key: "_id", label: "Application ID" },
  { key: "userId.firstName", label: "First Name" },
  { key: "userId.lastName", label: "Last Name" },
  { key: "userId.username", label: "Username" },
  { key: "userId.email", label: "Email" },
  { key: "userId.mobile", label: "Mobile" },
  { key: "categories", label: "Categories", isArray: true },
  { key: "skills", label: "Skills", isArray: true },
  { key: "pricingPackages", label: "Pricing Packages", isArray: true },
  { key: "equipments", label: "Equipment", isArray: true },
  {
    key: "status",
    label: "Status",
    sortable: true,
    isMultiPurpose: true,
    multiPurposeProps: {
      type: "select",
      options: ["pending", "approved", "rejected", "suspended"],
    },
  },
  {
    key: "createdAt",
    label: "Applied At",
    isDateTime: true,
    sortable: true,
  },
  { key: "userId.status", label: "User Status" },
];

export const videographerFilters = [
  { label: "Videographer ID", value: "_id" },
  { label: "User ID", value: "userId" },
  { label: "Categories", value: "categories" },
  { label: "Skills", value: "skills" },
  { label: "Status", value: "status" },
];
