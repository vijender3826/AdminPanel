import { FormField } from "@/hooks/types";

export const subscriptionPlanType: FormField[] = [
  // === BASIC INFORMATION ===
  {
    type: "text",
    name: "name",
    label: "Plan Name",
    placeholder: "e.g., Basic Plan, Premium Plan",
    required: true,
    maxLength: 100,
  },
  {
    type: "text",
    name: "description",
    label: "Description",
    placeholder: "Describe what this plan offers",
    required: false,
    maxLength: 500,
  },
  {
    type: "select",
    name: "tier",
    label: "Plan Tier",
    placeholder: "Select the tier level",
    required: true,
    options: [
      { label: "Basic", value: "basic" },
      { label: "Standard", value: "standard" },
      { label: "Premium", value: "premium" },
      { label: "Enterprise", value: "enterprise" },
    ],
  },

  // === PRICING ===
  {
    type: "number",
    name: "price",
    label: "Price (₹)",
    placeholder: "Enter price in rupees",
    required: true,
    min: 0,
  },
  {
    type: "select",
    name: "billingCycle",
    label: "Billing Cycle",
    placeholder: "Select billing period",
    required: true,
    options: [
      { label: "Monthly", value: "monthly" },
      { label: "Quarterly", value: "quarterly" },
      { label: "Yearly", value: "yearly" },
    ],
  },
  {
    type: "number",
    name: "durationDays",
    label: "Duration (Days)",
    placeholder: "e.g., 30, 90, 365",
    required: true,
    min: 1,
  },

  // === APPLICATION LIMITS - NEW REQUIRED FIELDS ===
  {
    type: "select",
    name: "limitType",
    label: "Application Limit Type",
    placeholder: "Select limit type",
    required: true,
    options: [
      { label: "Unlimited", value: "unlimited" },
      { label: "Manual (Set a Limit)", value: "manual" },
    ],
  },
  {
    type: "number",
    name: "applicationLimit",
    label: "Max Campaign Applications",
    placeholder: "e.g., 40, 100",
    required: false,
    min: 1,
    conditional: {
      field: "limitType",
      value: "manual",
    },
  },

  // === PERMISSIONS - OPTIONAL ===
  {
    type: "checkbox",
    name: "canApplyToCampaigns",
    label: "Can Apply to Campaigns",
    required: false,
  },
  {
    type: "checkbox",
    name: "canEditProfile",
    label: "Can Edit Profile",
    required: false,
  },
  {
    type: "checkbox",
    name: "canSetCustomRates",
    label: "Can Set Custom Rates",
    required: false,
  },
  {
    type: "checkbox",
    name: "canAccessAnalytics",
    label: "Can Access Analytics",
    required: false,
  },
  {
    type: "checkbox",
    name: "premiumSupport",
    label: "Premium Support",
    required: false,
  },

  // === STATUS & VISIBILITY ===
  {
    type: "select",
    name: "status",
    label: "Status",
    placeholder: "Select plan status",
    required: true,
    options: [
      { label: "Active", value: "active" },
      { label: "Inactive", value: "inactive" },
      { label: "Archived", value: "archived" },
    ],
  },
  {
    type: "checkbox",
    name: "isVisible",
    label: "Visible to Users",
    required: false,
  },
  {
    type: "checkbox",
    name: "showOnWebsite",
    label: "Show on Website Pricing Page",
    required: false,
  },
  {
    type: "checkbox",
    name: "isDefault",
    label: "Default Plan",
    required: false,
  },
];
