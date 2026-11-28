import { FormField } from "@/hooks/types";
import { includes } from "@/hooks/polyfills";

const seoPageSlugField: FormField = {
  type: "select",
  name: "pageSlug",
  required: true,
  label: "Page Slug",
  placeholder: "Select page slug",
  options: [
    { value: "global", label: "global" },
    { value: "home", label: "home" },
    { value: "about-us", label: "about-us" },
    { value: "blogs", label: "blogs" },
    { value: "blog-detail", label: "blog-detail" },
    { value: "contact-us", label: "contact-us" },
    { value: "enquiry", label: "enquiry" },
    { value: "privacy-policy", label: "privacy-policy" },
    { value: "terms-and-conditions", label: "terms-and-conditions" },
    { value: "refund-policy", label: "refund-policy" },
  ],
};

export const seoGlobalType: FormField[] = [
  seoPageSlugField,
  {
    type: "text",
    name: "siteTitleTemplate",
    label: "Site Title Template",
    placeholder: "e.g. %s | CollabSkool",
  },
  {
    type: "text",
    name: "googleTagManagerId",
    label: "Google Tag Manager ID",
    placeholder: "GTM-XXXXXXX",
  },
  {
    type: "text",
    name: "ogTitle",
    widthFull: true,
    label: "Open Graph Title",
    placeholder: "Title shown when shared",
  },
  {
    rows: 2,
    type: "textarea",
    name: "ogDescription",
    widthFull: true,
    label: "Open Graph Description",
    placeholder: "Description shown when shared",
  },
  {
    type: "text",
    name: "ogImage",
    widthFull: true,
    label: "Open Graph Image URL",
    placeholder: "https://example.com/og-image.jpg",
  },
  {
    type: "text",
    name: "ogUrl",
    widthFull: true,
    label: "Open Graph URL",
    placeholder: "https://example.com/page",
  },
  {
    type: "text",
    name: "ogType",
    label: "Open Graph Type",
    placeholder: "website / article",
  },
  {
    type: "text",
    name: "googleTagManagerHeadId",
    widthFull: true,
    label: "GTM Head ID",
    placeholder: "Used for the head script",
  },
  {
    type: "text",
    name: "googleTagManagerBodyId",
    widthFull: true,
    label: "GTM Body ID",
    placeholder: "Used for the body noscript",
  },
  {
    rows: 4,
    type: "textarea",
    widthFull: true,
    name: "robotsTxt",
    label: "robots.txt Manager",
    placeholder: "Optional custom robots.txt content",
  },
  {
    rows: 4,
    type: "textarea",
    widthFull: true,
    name: "sitemapXml",
    label: "sitemap.xml Manager",
    placeholder: "Optional custom sitemap.xml content",
  },
  {
    type: "file",
    name: "favicon",
    widthFull: true,
    label: "Favicon Upload",
  },
  {
    type: "text",
    name: "instagramUrl",
    widthFull: true,
    label: "Instagram URL",
    placeholder: "https://instagram.com/your-page",
  },
  {
    type: "text",
    name: "youtubeUrl",
    widthFull: true,
    label: "YouTube URL / Handle",
    placeholder: "https://youtube.com/@your-channel or @your-channel",
  },
  {
    type: "text",
    name: "linkedinUrl",
    widthFull: true,
    label: "LinkedIn URL",
    placeholder: "https://linkedin.com/company/your-page",
  },
  {
    type: "text",
    name: "twitterTitle",
    widthFull: true,
    label: "Twitter Title",
    placeholder: "Twitter share title",
  },
  {
    rows: 2,
    type: "textarea",
    name: "twitterDescription",
    widthFull: true,
    label: "Twitter Description",
    placeholder: "Twitter share description",
  },
  {
    type: "text",
    name: "twitterImage",
    widthFull: true,
    label: "Twitter Image URL",
    placeholder: "https://example.com/twitter-image.jpg",
  },
  {
    type: "text",
    name: "twitterCard",
    label: "Twitter Card Type",
    placeholder: "summary / summary_large_image",
  },
];

export const seoPageType: FormField[] = [
  seoPageSlugField,
  {
    rows: 1,
    type: "textarea",
    name: "metaTitle",
    required: true,
    label: "Meta Title",
    placeholder: "SEO title",
  },
  {
    rows: 2,
    required: true,
    widthFull: true,
    type: "textarea",
    name: "metaDescription",
    label: "Meta Description",
    placeholder: "SEO description",
  },
  {
    widthFull: true,
    type: "arrayOfString",
    name: "metaKeywords",
    label: "Meta Keywords",
    placeholder: "Add keyword and press enter",
  },
  {
    type: "text",
    name: "canonicalUrl",
    widthFull: true,
    label: "Canonical URL",
    placeholder: "https://example.com/page",
  },
  {
    type: "choose",
    name: "noIndex",
    label: "No Index?",
  },
  {
    type: "choose",
    name: "noFollow",
    label: "No Follow?",
  },
  {
    type: "text",
    name: "ogTitle",
    widthFull: true,
    label: "Open Graph Title",
    placeholder: "Title shown when shared",
  },
  {
    rows: 2,
    type: "textarea",
    name: "ogDescription",
    widthFull: true,
    label: "Open Graph Description",
    placeholder: "Description shown when shared",
  },
  {
    type: "text",
    name: "ogImage",
    widthFull: true,
    label: "Open Graph Image URL",
    placeholder: "https://example.com/og-image.jpg",
  },
  {
    type: "text",
    name: "ogUrl",
    widthFull: true,
    label: "Open Graph URL",
    placeholder: "https://example.com/page",
  },
  {
    type: "text",
    name: "ogType",
    label: "Open Graph Type",
    placeholder: "website / article",
  },
  {
    type: "text",
    name: "twitterTitle",
    widthFull: true,
    label: "Twitter Title",
    placeholder: "Twitter share title",
  },
  {
    rows: 2,
    type: "textarea",
    name: "twitterDescription",
    widthFull: true,
    label: "Twitter Description",
    placeholder: "Twitter share description",
  },
  {
    type: "text",
    name: "twitterImage",
    widthFull: true,
    label: "Twitter Image URL",
    placeholder: "https://example.com/twitter-image.jpg",
  },
  {
    type: "text",
    name: "twitterCard",
    label: "Twitter Card Type",
    placeholder: "summary / summary_large_image",
  },
];

export const seoType: FormField[] = seoGlobalType;

export const taskType: FormField[] = [];

export const blogType: FormField[] = [
  {
    type: "text",
    name: "title",
    maxLength: 100,
    required: true,
    label: "Title",
    placeholder: "Enter blog title",
  },
  {
    type: "text",
    name: "slug",
    label: "Slug",
    placeholder: "Enter slug (auto-generated if empty)",
  },
  {
    type: "select",
    options: [],
    required: true,
    label: "Blog Category",
    name: "category",
    placeholder: "Select Blog Category",
  },
  {
    rows: 1,
    name: "summary",
    label: "Summary",
    widthFull: true,
    type: "textarea",
    placeholder: "Short description",
  },
  {
    required: true,
    name: "content",
    widthFull: true,
    label: "Content",
    type: "richTextEditor",
  },
  {
    type: "file",
    required: true,
    name: "featureImage",
    label: "Upload Blog Image",
  },
  {
    name: "tags",
    label: "Tags",
    type: "arrayOfString",
    placeholder: "Add a tag and press enter",
  },
];

export const faqType: FormField[] = [
  {
    options: [],
    required: true,
    type: "select",
    label: "Category",
    name: "category",
    placeholder: "Select FAQ Category",
  },
  {
    type: "text",
    name: "pageSlug",
    label: "Page Slug",
    placeholder: "Enter page slug (optional, e.g. pricing)",
  },
  {
    name: "isActive",
    label: "Active?",
    type: "choose",
  },
  {
    type: "text",
    name: "question",
    label: "Question",
    placeholder: "Enter FAQ Question",
    required: true,
    maxLength: 200,
    widthFull: true,
  },
  {
    rows: 3,
    type: "textarea",
    name: "answer",
    label: "Answer",
    placeholder: "Enter FAQ Answer",
    required: true,
    widthFull: true,
  },
];

export const privacyType: FormField[] = [
  {
    type: "text",
    name: "version",
    maxLength: 100,
    required: true,
    label: "Content Version",
    placeholder: "Update Version",
  },
  {
    type: "text",
    name: "title",
    label: "Title",
    placeholder: "Optional display title",
  },
  {
    name: "isActive",
    label: "Active?",
    type: "choose",
  },
  {
    required: true,
    name: "content",
    widthFull: true,
    label: "Content",
    type: "richTextEditor",
  },
];

export const refundPolicyType: FormField[] = [
  ...privacyType,
  {
    required: false,
    name: "cancellationContent",
    widthFull: true,
    label: "Cancellation Policy (optional)",
    type: "richTextEditor",
  },
];

export const walletAdjustType: FormField[] = [
  {
    type: "text",
    name: "userId",
    label: "User ID",
    required: true,
    placeholder: "Enter user ID",
  },
  {
    type: "number",
    name: "coins",
    label: "Coins (+/-)",
    required: true,
    placeholder: "e.g. 50 or -25",
  },
  {
    type: "textarea",
    name: "reason",
    label: "Reason",
    placeholder: "Note for the adjustment",
  },
];

export const withdrawalRequestType: FormField[] = [
  {
    type: "select",
    name: "status",
    label: "Status",
    required: true,
    options: [
      { value: "in_progress", label: "In Progress" },
      { value: "pending", label: "Pending" },
      { value: "approved", label: "Approved" },
      { value: "completed", label: "Completed" },
      { value: "rejected", label: "Rejected" },
    ],
    placeholder: "Select status",
  },
  {
    type: "select",
    name: "method",
    label: "Payment Method",
    options: [
      { value: "bank", label: "Bank Transfer" },
      { value: "razorpay", label: "Razorpay" },
      { value: "stripe", label: "Stripe" },
    ],
    placeholder: "Select method",
  },
  {
    type: "text",
    name: "destination",
    label: "Destination",
    placeholder: "UPI ID or bank account / reference",
  },
  {
    type: "text",
    name: "paymentReference",
    label: "Payment Reference",
    placeholder: "Reference / UTR / payout id",
  },
  {
    type: "text",
    name: "transactionId",
    label: "Transaction ID",
    placeholder: "Transaction id from payment gateway",
  },
  {
    type: "textarea",
    name: "notes",
    label: "Notes",
    placeholder: "Internal admin note",
  },
];

export const voucherCatalogType: FormField[] = [
  {
    type: "text",
    name: "skuId",
    label: "SKU ID",
    required: true,
    placeholder: "Provider SKU ID",
  },
  {
    type: "text",
    name: "provider",
    label: "Provider",
    required: true,
    placeholder: "gyftr / external",
  },
  {
    type: "number",
    name: "faceValue",
    label: "Face Value",
    required: true,
    placeholder: "₹ value",
  },
  {
    type: "number",
    name: "costCoins",
    label: "Cost (Coins)",
    required: true,
    placeholder: "Coins required",
  },
  {
    type: "select",
    name: "status",
    label: "Status",
    options: [
      { value: "available", label: "available" },
      { value: "reserved", label: "reserved" },
      { value: "issued", label: "issued" },
      { value: "failed", label: "failed" },
    ],
    placeholder: "Select status",
  },
  {
    type: "text",
    name: "code",
    label: "Voucher Code (optional)",
    placeholder: "If pre-issued",
  },
  {
    type: "date",
    name: "expiresAt",
    label: "Expires At",
  },
];

export const campaignTypeForm: FormField[] = [
  {
    type: "text",
    name: "name",
    label: "Campaign Name",
    required: true,
    placeholder: "Enter campaign name",
  },
  {
    type: "date",
    name: "startDate",
    label: "Start Date",
    required: true,
  },
  {
    type: "date",
    name: "endDate",
    label: "End Date",
    required: true,
  },
  {
    rows: 3,
    widthFull: true,
    type: "textarea",
    name: "description",
    label: "Description",
    placeholder: "What is this campaign about?",
  },
  {
    type: "select",
    name: "audienceScope",
    label: "Audience Scope",
    options: [
      { value: "pan_india", label: "Pan-India" },
      { value: "state", label: "State-specific" },
      { value: "city", label: "City-specific" },
    ],
    required: true,
  },
  {
    type: "select",
    name: "brand",
    label: "Brand",
    options: [],
    placeholder: "Select brand",
  },
  {
    type: "select",
    name: "followerRange",
    label: "Influencer Follower Range",
    options: [
      { value: "1k-10k", label: "1k–10k" },
      { value: "10k-100k", label: "10k–100k" },
      { value: "100k+", label: "100k+" },
    ],
  },
  {
    type: "select",
    name: "campaignType",
    label: "Campaign Type",
    required: true,
    options: [
      { value: "paid", label: "Paid" },
      { value: "barter", label: "Barter" },
      { value: "hybrid", label: "Hybrid (fee + commission)" },
    ],
  },
  {
    type: "arrayOfString",
    name: "audienceLocations",
    label: "Locations",
    placeholder: "Enter state or city",
  },
  {
    type: "arrayOfString",
    name: "interests",
    label: "Audience Interests",
    placeholder: "Fashion, Tech, Food...",
  },
  {
    type: "arrayOfString",
    name: "deliverables",
    label: "Deliverables",
    placeholder: "IG Reel, Story, YouTube integration...",
  },
  {
    type: "number",
    name: "budget",
    label: "Budget",
    placeholder: "Total budget",
    required: true,
  },
  {
    type: "select",
    name: "status",
    label: "Status",
    options: [
      { value: "draft", label: "Draft" },
      { value: "pending", label: "Pending" },
      { value: "active", label: "Active" },
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ],
  },
];

export const campaignAssignmentType: FormField[] = [
  {
    type: "select",
    name: "campaign",
    label: "Campaign",
    required: true,
    options: [],
    placeholder: "Select campaign (e.g. Summer Sale 2025)",
  },
  {
    type: "select",
    name: "influencer",
    label: "Influencer",
    required: true,
    options: [],
    placeholder: "Select influencer",
  },
  {
    type: "number",
    name: "agreedFee",
    label: "Agreed Fee",
    placeholder: "Fee (if paid/hybrid, e.g. 5000)",
  },
  {
    type: "number",
    name: "commissionRate",
    label: "Commission %",
    placeholder: "Commission percentage (e.g. 10)",
  },
  {
    type: "text",
    name: "paymentStatus",
    label: "Payment Status",
    isDisabled: true,
    placeholder: "Pending / Paid / Released",
  },
  {
    type: "select",
    name: "status",
    label: "Status",
    options: [
      { value: "invited", label: "Invited" },
      { value: "accepted", label: "Accepted" },
      { value: "declined", label: "Declined" },
      { value: "in_progress", label: "In Progress" },
      { value: "submitted", label: "Submitted" },
      { value: "approved", label: "Approved" },
      { value: "paid", label: "Paid" },
    ],
  },
  {
    type: "choose",
    name: "escrowReleased",
    label: "Escrow Released",
  },
  {
    type: "textarea",
    name: "reviewNotes",
    label: "Review Notes",
    rows: 3,
    placeholder: "Internal notes about the assignment or payment review",
  },
  {
    widthFull: true,
    type: "arrayOfString",
    name: "deliverables",
    label: "Deliverables",
    placeholder: "IG Reel, Story, YT integration…",
  },
];

export const webinarType: FormField[] = [
  {
    type: "text",
    name: "title",
    label: "Title",
    required: true,
    placeholder: "e.g. Mastering Reels in 30 Days",
  },
  {
    type: "textarea",
    name: "description",
    label: "Description",
    rows: 2,
    placeholder: "Short summary of the webinar",
  },
  {
    type: "text",
    name: "category",
    label: "Category",
    placeholder: "Fashion, Tech, Health…",
  },
  {
    type: "select",
    name: "hostingPlatform",
    label: "Hosting",
    options: [
      { value: "zoom", label: "Zoom" },
      { value: "agora", label: "Agora" },
      { value: "other", label: "Other" },
    ],
  },
  {
    type: "date",
    name: "scheduleAt",
    label: "Schedule At",
    required: true,
    placeholder: "YYYY-MM-DD",
  },

  { type: "number", name: "price", label: "Price", placeholder: "0 for free" },
  { type: "choose", name: "isFree", label: "Is Free?" },
  {
    type: "choose",
    name: "commissionEnabled",
    label: "Enable Commission?",
  },
  {
    type: "number",
    name: "commissionRate",
    label: "Commission %",
    placeholder: "0-100",
  },
  {
    type: "select",
    name: "status",
    label: "Status",
    options: [
      { value: "draft", label: "Draft" },
      { value: "scheduled", label: "Scheduled" },
      { value: "live", label: "Live" },
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ],
  },
  {
    type: "select",
    name: "educator",
    label: "Educator",
    required: true,
    placeholder: "Select educator",
    options: [],
  },
  {
    type: "file",
    name: "coverImage",
    label: "Cover Image",
    accept: "image/*",
    placeholder: "Upload cover image",
  },
];

export const courseType: FormField[] = [
  {
    type: "text",
    name: "title",
    label: "Title",
    required: true,
    placeholder: "e.g. YouTube Monetization 101",
  },
  {
    type: "textarea",
    name: "description",
    label: "Description",
    rows: 2,
    placeholder: "Course overview",
  },
  {
    type: "text",
    name: "category",
    label: "Category",
    placeholder: "Marketing, Design…",
  },

  { type: "number", name: "price", label: "Price", placeholder: "0 for free" },
  { type: "choose", name: "isFree", label: "Is Free?" },

  {
    type: "number",
    name: "commissionRate",
    label: "Commission %",
    placeholder: "0-100",
  },

  {
    type: "select",
    name: "educator",
    label: "Educator",
    required: true,
    options: [],
    placeholder: "Select educator",
  },
  {
    type: "choose",
    name: "commissionEnabled",
    label: "Enable Commission?",
  },
  {
    type: "select",
    name: "status",
    label: "Status",
    options: [
      { value: "draft", label: "Draft" },
      { value: "published", label: "Published" },
      { value: "archived", label: "Archived" },
    ],
  },
  {
    type: "file",
    name: "coverImage",
    label: "Cover Image",
    placeholder: "Upload cover image",
    accept: "image/*",
  },
];

export const courseModuleType: FormField[] = [
  {
    type: "text",
    name: "title",
    label: "Module Title",
    required: true,
    placeholder: "e.g. Introduction",
  },
  { type: "number", name: "order", label: "Order", placeholder: "1" },
  {
    type: "select",
    name: "course",
    label: "Course",
    required: true,
    options: [],
    placeholder: "Select course",
  },
  {
    widthFull: true,
    name: "lessons",
    label: "Lessons",
    type: "dynamicObject",
  },
];

export const userType: FormField[] = [
  {
    type: "text",
    label: "First Name",
    name: "firstName",
    placeholder: "Enter first name",
    required: true,
  },
  {
    type: "text",
    label: "Last Name",
    name: "lastName",
    required: true,
    placeholder: "Enter last name",
  },
  {
    type: "text",
    label: "Username",
    name: "username",
    placeholder: "Enter username",
    required: true,
  },
  {
    name: "email",
    type: "email",
    required: true,
    label: "Email",
    placeholder: "Enter email",
  },
  {
    maxLength: 15,
    required: true,
    label: "Mobile Number",
    name: "mobile",
    type: "stringNumeric",
    placeholder: "Enter mobile number",
  },
  {
    type: "password",
    label: "Password",
    name: "password",
    placeholder: "Enter password",
  },
  {
    type: "date",
    label: "Date of Birth",
    name: "dateOfBirth",
    placeholder: "Select date of birth",
  },
  {
    type: "text",
    label: "Country Code",
    name: "countryCode",
    placeholder: "e.g. +91",
    required: true,
  },
  {
    type: "select",
    label: "Gender",
    name: "gender",
    placeholder: "Select gender",
    options: [
      { label: "Male", value: "male" },
      { label: "Female", value: "female" },
      { label: "Other", value: "other" },
      { label: "Prefer not to say", value: "prefer_not_to_say" },
    ],
    required: true,
  },
  {
    type: "textarea",
    label: "Interests",
    name: "interests",
    placeholder: "Comma separated interests",
  },
  {
    type: "select",
    label: "Role",
    name: "role",
    placeholder: "Select role",
    options: [
      { label: "General User", value: "general_user" },
      { label: "Influencer", value: "influencer" },
      { label: "Brand", value: "brand" },
      { label: "Educator", value: "educator" },
      { label: "Videographer", value: "videographer" },
    ],
    required: true,
  },
  {
    type: "select",
    label: "User Status",
    name: "status",
    placeholder: "Select status",
    options: [
      { label: "Active", value: "active" },
      { label: "Inactive", value: "inactive" },
      { label: "Suspended", value: "suspended" },
      { label: "Pending Verification", value: "pending_verification" },
    ],
    required: true,
  },
  {
    type: "text",
    label: "Referral Code",
    name: "referralCode",
    placeholder: "Enter referral code",
  },
  {
    type: "textarea",
    label: "Bio",
    name: "bio",
    placeholder: "Write a short bio",
  },
  {
    type: "file",
    label: "Hero Image",
    name: "heroImage",
    accept: "image/*",
  },
  {
    type: "file",
    label: "Avatar",
    name: "avatar",
    accept: "image/*",
  },
];

export const brandType: FormField[] = [
  {
    type: "text",
    label: "First Name",
    name: "firstName",
    placeholder: "Owner first name",
  },
  {
    type: "text",
    label: "Last Name",
    name: "lastName",
    placeholder: "Owner last name",
    required: true,
  },
  {
    type: "text",
    label: "Username",
    name: "username",
    placeholder: "Enter username",
  },
  {
    name: "email",
    type: "email",
    label: "Email",
    placeholder: "Enter email",
    required: true,
  },
  {
    maxLength: 15,
    required: true,
    label: "Mobile Number",
    name: "mobile",
    type: "stringNumeric",
    placeholder: "Enter mobile number",
  },
  {
    type: "text",
    label: "Country Code",
    name: "countryCode",
    placeholder: "e.g. +91",
  },

  {
    type: "text",
    label: "Headline",
    name: "headline",
    placeholder: "Enter headline",
  },
  {
    type: "text",
    label: "Location",
    name: "location",
    placeholder: "Enter location",
  },
  {
    type: "select",
    label: "Gender",
    name: "gender",
    placeholder: "Select gender",
    options: [
      { label: "male", value: "Male" },
      { label: "female", value: "Female" },
      { label: "other", value: "Other" },
      { label: "prefer_not_to_say", value: "Prefer not to say" },
    ],
  },
  {
    type: "text",
    label: "Interests",
    name: "interests",
    placeholder: "Comma separated interests",
  },
  {
    type: "select",
    name: "userStatus",
    label: "Account Status",
    placeholder: "Select user status",
    options: [
      { value: "active", label: "Active" },
      { value: "inactive", label: "Inactive" },
      { value: "suspended", label: "Suspended" },
      { value: "pending_verification", label: "Pending Verification" },
    ],
  },
  {
    type: "text",
    label: "Company Name",
    name: "companyName",
    placeholder: "Enter company name",
    required: true,
  },

  {
    type: "text",
    label: "Website",
    name: "website",
    placeholder: "https://example.com",
  },
  {
    type: "text",
    label: "Industry",
    name: "industry",
    placeholder: "Enter industry",
  },

  {
    type: "text",
    label: "GSTIN",
    name: "gstin",
    placeholder: "Enter GSTIN",
  },
  {
    type: "text",
    label: "PAN",
    name: "pan",
    placeholder: "Enter PAN",
  },
  {
    type: "text",
    label: "MSME",
    name: "msme",
    placeholder: "Enter MSME number",
  },

  {
    type: "text",
    label: "Address Line 1",
    name: "address.line1",
    placeholder: "Enter address line 1",
  },
  {
    type: "text",
    label: "City",
    name: "address.city",
    placeholder: "Enter city",
  },
  {
    type: "text",
    label: "State",
    name: "address.state",
    placeholder: "Enter state",
  },
  {
    type: "text",
    label: "Country",
    name: "address.country",
    placeholder: "Enter country",
  },
  {
    type: "text",
    label: "Postal Code",
    name: "address.postalCode",
    placeholder: "Enter postal / ZIP code",
  },
  {
    type: "textarea",
    label: "Bio",
    name: "bio",
    placeholder: "Write a short bio",
  },

  {
    type: "select",
    label: "Status",
    name: "status",
    placeholder: "Select brand status",
    required: true,
    options: [
      { label: "pending", value: "pending" },
      { label: "approved", value: "approved" },
      { label: "rejected", value: "rejected" },
      { label: "suspended", value: "suspended" },
    ],
  },
  {
    type: "textarea",
    label: "Company Bio",
    name: "companyBio",
    placeholder: "Write a short company description",
  },
  {
    type: "file",
    label: "Logo",
    name: "logo",
    placeholder: "Upload logo",
    accept: "image/*",
  },
  {
    type: "file",
    label: "Registration Document",
    name: "registrationDoc",
    placeholder: "Upload registration document",
    accept: "application/pdf,image/*",
  },
];

export const adminType: FormField[] = [
  {
    type: "text",
    required: true,
    name: "username",
    label: "Employee Name",
    placeholder: "Enter employee name",
  },
  {
    name: "email",
    type: "email",
    label: "Email",
    required: true,
    placeholder: "Enter your email",
    validation: (value) => (includes(value, "@") ? null : "Invalid email"),
  },
  {
    name: "role",
    type: "select",
    required: true,
    label: "Employee Role",
    placeholder: "Select user role",
    options: [],
  },
  {
    type: "text",
    name: "password",
    label: "Enter Password",
    placeholder: "Enter password",
  },
  {
    type: "choose",
    name: "status",
    label: "Do you want to activate this employee?",
    required: false,
  },
];

export const influencerType: FormField[] = [
  // ------------------ BASIC INFO ------------------

  {
    type: "text",
    name: "firstName",
    required: true,
    label: "First Name",
    maxLength: 50,
    placeholder: "Enter first name",
  },
  {
    type: "text",
    name: "lastName",
    required: true,
    label: "Last Name",
    maxLength: 50,
    placeholder: "Enter last name",
  },
  {
    type: "text",
    name: "username",
    required: true,
    label: "Username",
    maxLength: 50,
    placeholder: "Enter username",
  },
  {
    type: "select",
    name: "userStatus",
    required: true,
    label: "Account Status",
    options: [
      { value: "active", label: "Active" },
      { value: "inactive", label: "Inactive" },
      { value: "banned", label: "Banned" },
    ],
    placeholder: "Select account status",
  },

  {
    type: "email",
    name: "email",
    required: true,
    label: "Email",
    placeholder: "Enter email",
  },
  {
    type: "text",
    name: "mobile",
    required: true,
    label: "Mobile Number",
    maxLength: 20,
    placeholder: "Enter mobile number",
  },
  {
    type: "text",
    name: "countryCode",
    required: true,
    label: "Country Code",
    maxLength: 5,
    placeholder: "e.g. +44",
  },

  // ------------------ PROFILE DETAILS ------------------
  {
    type: "text",
    name: "userWebsite",
    label: "Website",
    placeholder: "Enter website URL",
  },

  {
    type: "text",
    name: "headline",
    label: "Headline",
    placeholder: "Headline (e.g. Travel creator)",
  },
  {
    type: "text",
    name: "location",
    label: "Location",
    placeholder: "City, Country",
  },
  {
    type: "select",
    name: "gender",
    label: "Gender",
    options: [
      { value: "female", label: "Female" },
      { value: "male", label: "Male" },
      { value: "other", label: "Other" },
    ],
    placeholder: "Select gender",
  },

  // ------------------ INTERESTS / NICHES / LANGUAGES ------------------
  {
    type: "select",
    name: "interests",
    label: "Interests",
    options: [], // dynamic
    placeholder: "Select interests",
  },
  {
    type: "select",
    name: "niches",
    label: "Niches",
    options: [], // dynamic
    placeholder: "Select niches",
  },
  {
    type: "select",
    name: "languages",
    label: "Languages",
    options: [], // dynamic
    placeholder: "Select languages",
  },

  // ------------------ SOCIAL LINKS ------------------
  {
    type: "text",
    name: "social.instagram",
    label: "Instagram URL",
    placeholder: "Enter Instagram URL",
  },
  {
    type: "text",
    name: "social.twitter",
    label: "Twitter URL",
    placeholder: "Enter Twitter URL",
  },
  {
    type: "text",
    name: "social.linkedin",
    label: "LinkedIn URL",
    placeholder: "Enter LinkedIn URL",
  },

  // ------------------ BANK DETAILS ------------------
  {
    type: "br",
    name: "bank_details_heading",
    label: "Bank Details",
  },
  {
    type: "select",
    name: "bankName",
    label: "Bank Name",
    placeholder: "Select bank name",
    options: [],
    required: true,
  },
  {
    type: "text",
    name: "accountHolderName",
    label: "Account Holder Name",
    placeholder: "Enter account holder name",
    required: true,
  },
  {
    type: "text",
    name: "accountNumber",
    label: "Account Number",
    placeholder: "Enter account number",
    required: true,
  },
  {
    type: "text",
    name: "ifscCode",
    label: "IFSC Code",
    placeholder: "Enter IFSC code",
    required: true,
  },
  {
    type: "text",
    name: "branchName",
    label: "Branch Name",
    placeholder: "Enter branch name (optional)",
  },
  {
    type: "text",
    name: "branchLocation",
    label: "Branch Location",
    placeholder: "Enter branch location (optional)",
  },
  {
    type: "text",
    name: "upiId",
    label: "UPI ID",
    placeholder: "Enter UPI ID (optional)",
  },

  // ------------------ PLATFORMS INFO ------------------
  // {
  //   type: "group",
  //   name: "platforms.instagram",
  //   label: "Instagram Platform",
  //   fields: [
  //     {
  //       type: "text",
  //       name: "handle",
  //       label: "Handle",
  //       placeholder: "@username",
  //     },
  //     { type: "number", name: "followers", label: "Followers" },
  //     { type: "number", name: "engagementRate", label: "Engagement Rate (%)" },
  //   ],
  // },
  // {
  //   type: "group",
  //   name: "platforms.youtube",
  //   label: "YouTube Platform",
  //   fields: [
  //     { type: "text", name: "handle", label: "Handle" },
  //     { type: "number", name: "subscribers", label: "Subscribers" },
  //     { type: "number", name: "engagementRate", label: "Engagement Rate (%)" },
  //   ],
  // },
  // {
  //   type: "group",
  //   name: "platforms.facebook",
  //   label: "Facebook Platform",
  //   fields: [
  //     { type: "text", name: "handle", label: "Handle" },
  //     { type: "number", name: "followers", label: "Followers" },
  //     { type: "number", name: "engagementRate", label: "Engagement Rate (%)" },
  //   ],
  // },

  // ------------------ PERFORMANCE ------------------
  {
    type: "number",
    name: "followers",
    label: "Total Followers",
    placeholder: "Enter total followers",
  },
  {
    type: "number",
    name: "engagementRate",
    label: "Overall Engagement Rate (%)",
    placeholder: "Enter engagement rate",
  },

  // ------------------ INSIGHTS ------------------
  {
    type: "select",
    name: "insights.topCountries",
    label: "Top Countries",
    options: [], // dynamic
    placeholder: "Select countries",
  },
  {
    type: "select",
    name: "insights.genderSplit",
    label: "Gender Split (%)",
    // fields: [
    //   { type: "number", name: "male", label: "Male (%)" },
    //   { type: "number", name: "female", label: "Female (%)" },
    //   { type: "number", name: "other", label: "Other (%)" },
    // ],
  },
  // {
  //   type: "arrayGroup",
  //   name: "insights.ageGroups",
  //   label: "Age Groups",
  //   fields: [
  //     { type: "text", name: "range", label: "Age Range" },
  //     { type: "number", name: "percent", label: "Percentage" },
  //   ],
  // },

  // ------------------ PORTFOLIO ------------------
  // {
  //   type: "arrayGroup",
  //   name: "portfolio",
  //   label: "Portfolio Items",
  //   fields: [
  //     {
  //       type: "file",
  //       name: "file",
  //       label: "Upload Image/Video",
  //       required: true,
  //     },
  //     {
  //       type: "text",
  //       name: "caption",
  //       label: "Caption",
  //       placeholder: "Enter caption",
  //     },
  //     {
  //       type: "select",
  //       name: "type",
  //       label: "Media Type",
  //       options: [
  //         { value: "image", label: "Image" },
  //         { value: "video", label: "Video" },
  //       ],
  //       required: true,
  //     },
  //   ],
  // },

  // ------------------ SHOUTOUT ------------------
  // {
  //   type: "group",
  //   name: "shoutout",
  //   label: "Shoutout Pricing",
  //   fields: [
  //     { type: "number", name: "price", label: "Price" },
  //     { type: "number", name: "deliveryDays", label: "Delivery Days" },
  //     {
  //       type: "select",
  //       name: "isEnabled",
  //       label: "Is Enabled?",
  //       options: [
  //         { value: true, label: "Enabled" },
  //         { value: false, label: "Disabled" },
  //       ],
  //     },
  //   ],
  // },

  // ------------------ OTHER TOGGLES ------------------
  {
    type: "select",
    name: "birthdayWishesEnabled",
    label: "Birthday Wishes Feature",
    options: [
      { value: true, label: "Enabled" },
      { value: false, label: "Disabled" },
    ],
  },
  {
    type: "textarea",
    name: "bio",
    label: "Bio",
    rows: 1,
    placeholder: "Short bio",
  },

  // ------------------ EARNINGS (READONLY?) ------------------
  // {
  //   type: "",
  //   name: "earnings",
  //   label: "Earnings Overview",
  //   fields: [
  //     { type: "number", name: "total", label: "Total Earnings" },
  //     { type: "number", name: "pending", label: "Pending Earnings" },
  //     { type: "number", name: "available", label: "Available Earnings" },
  //   ],
  // },

  // ------------------ MEDIA ------------------
  {
    type: "file",
    name: "avatar",
    required: true,
    label: "Upload Avatar Image",
  },
  {
    type: "file",
    name: "heroImage",
    label: "Upload Hero Image",
  },

  // ------------------ FINAL ------------------
];

export const departmentType: FormField[] = [
  {
    min: 2,
    type: "text",
    name: "name",
    maxLength: 50,
    required: true,
    label: "Department Name",
    placeholder: "e.g., Finance",
  },
  {
    min: 2,
    rows: 1,
    maxLength: 500,
    type: "textarea",
    name: "description",
    label: "Department Description",
    placeholder: "Enter Description",
  },
];

export const videographerType: FormField[] = [
  {
    type: "text",
    name: "firstName",
    required: true,
    label: "First Name",
    maxLength: 50,
    placeholder: "Enter first name",
  },
  {
    type: "text",
    name: "lastName",
    required: true,
    label: "Last Name",
    maxLength: 50,
    placeholder: "Enter last name",
  },
  {
    type: "text",
    name: "username",
    required: true,
    label: "Username",
    maxLength: 50,
    placeholder: "Enter username",
  },
  {
    type: "select",
    name: "userId",
    required: true,
    label: "User ID",
    options: [],
    placeholder: "Select linked user",
  },
  {
    type: "email",
    name: "email",
    required: true,
    label: "Email",
    placeholder: "Enter email",
  },
  {
    type: "text",
    name: "mobile",
    required: true,
    label: "Mobile Number",
    maxLength: 20,
    placeholder: "Enter mobile number",
  },
  {
    type: "text",
    name: "countryCode",
    required: true,
    label: "Country Code",
    maxLength: 5,
    placeholder: "e.g. +91",
  },
  {
    type: "select",
    name: "userStatus",
    label: "User Status",
    options: [
      { value: "active", label: "Active" },
      { value: "inactive", label: "Inactive" },
      { value: "pending_verification", label: "Pending Verification" },
      { value: "suspended", label: "Suspended" },
    ],
    placeholder: "Select status",
  },
  {
    type: "textarea",
    name: "bio",
    label: "Bio",
    placeholder: "Short bio or intro",
  },
  {
    type: "arrayOfString",
    name: "categories",
    label: "Categories",
    placeholder: "Event Shoot, Product Shoot, Brand Story...",
  },
  {
    type: "arrayOfString",
    name: "skills",
    label: "Skills",
    placeholder: "Editing, Cinematography, Drone Shooting...",
  },
  {
    type: "arrayOfString",
    name: "languages",
    label: "Languages",
    placeholder: "English, Hindi...",
  },
  {
    type: "arrayOfString",
    name: "equipments",
    label: "Equipment",
    placeholder: "Camera, Lens, Drone, Lighting...",
  },
  {
    type: "arrayOfString",
    name: "pricingPackages",
    label: "Pricing Packages (hourly/daily/project)",
    placeholder: "Hourly - 5k, Daily - 20k, Project - 50k...",
  },
  {
    type: "arrayOfString",
    name: "portfolio",
    label: "Portfolio Links",
    placeholder: "Add video links or file URLs",
  },
  {
    type: "arrayOfString",
    name: "workExperience",
    label: "Work Experience Highlights",
    placeholder: "Brand videos, Events, Reels...",
  },
  {
    type: "select",
    name: "status",
    label: "Videographer Status",
    options: [
      { value: "pending", label: "Pending" },
      { value: "approved", label: "Approved" },
      { value: "rejected", label: "Rejected" },
      { value: "suspended", label: "Suspended" },
    ],
    placeholder: "Select status",
  },
];

export const countryFormField: FormField[] = [
  {
    type: "text",
    name: "name",
    label: "Country Name",
    placeholder: "Enter country name",
    required: true,
  },
  {
    type: "text",
    name: "code",
    label: "Country Code",
    placeholder: "Enter Country Code",
    required: true,
  },
];

export const stateFormField: FormField[] = [
  {
    options: [],
    required: true,
    type: "select",
    label: "Country",
    name: "countryId",
    placeholder: "Select country",
  },
  {
    type: "text",
    name: "name",
    label: "State Name",
    placeholder: "Enter State name",
    required: true,
  },
  {
    type: "text",
    name: "code",
    label: "State Code",
    placeholder: "Enter State Code",
    required: true,
  },
];

export const cityFormField: FormField[] = [
  {
    options: [],
    required: true,
    type: "select",
    label: "Country",
    name: "countryId",
    placeholder: "Select country",
  },
  {
    options: [],
    required: true,
    type: "select",
    label: "State",
    name: "stateId",
    placeholder: "Select state",
  },
  {
    type: "text",
    name: "name",
    label: "City Name",
    placeholder: "Enter City name",
    required: true,
  },
];

export const pincodeField: FormField[] = [
  {
    options: [],
    required: true,
    type: "select",
    label: "Country",
    name: "countryId",
    placeholder: "Select the country where the area is located",
  },
  {
    options: [],
    required: true,
    type: "select",
    label: "State / Province",
    name: "stateId",
    placeholder: "Choose the state or province",
  },
  {
    options: [],
    required: true,
    type: "select",
    label: "City / District",
    name: "cityId",
    placeholder: "Select the city or district",
  },
  {
    type: "text",
    name: "name",
    label: "Area or Locality Name",
    placeholder: "e.g., Downtown, Industrial Area, Old Town",
    required: true,
  },
  {
    type: "text",
    required: true,
    name: "code",
    label: "Postal / ZIP Code",
    placeholder: "Enter the postal or ZIP code (e.g., 00100)",
  },
];

export const userFormFields: FormField[] = [
  {
    type: "text",
    label: "First Name",
    name: "firstName",
    placeholder: "Enter first name",
    required: true,
  },
  {
    type: "text",
    label: "Last Name",
    name: "lastName",
    placeholder: "Enter last name",
    required: true,
  },
  {
    type: "text",
    label: "Username",
    name: "username",
    placeholder: "Enter username",
    required: true,
  },
  {
    type: "email",
    label: "Email",
    name: "email",
    placeholder: "Enter email",
    required: true,
  },
  {
    type: "stringNumeric",
    label: "Mobile Number",
    name: "mobile",
    placeholder: "Enter mobile number",
    required: true,
    maxLength: 15,
  },
  {
    type: "password",
    label: "Password",
    name: "password",
    placeholder: "Enter password",
  },
  {
    type: "date",
    label: "Date of Birth",
    name: "dateOfBirth",
    placeholder: "Select date of birth",
  },
  {
    type: "text",
    label: "Country Code",
    name: "countryCode",
    placeholder: "e.g. +91",
    required: true,
  },
  {
    type: "select",
    label: "Gender",
    name: "gender",
    placeholder: "Select gender",
    required: true,
    options: [
      { label: "Male", value: "male" },
      { label: "Female", value: "female" },
      { label: "Other", value: "other" },
      { label: "Prefer not to say", value: "prefer_not_to_say" },
    ],
  },
  {
    type: "select",
    label: "Role",
    name: "role",
    placeholder: "Select role",
    required: true,
    options: [
      { label: "General User", value: "general_user" },
      { label: "Influencer", value: "influencer" },
      { label: "Brand", value: "brand" },
      { label: "Educator", value: "educator" },
      { label: "Videographer", value: "videographer" },
    ],
  },
  {
    type: "select",
    label: "Status",
    name: "status",
    placeholder: "Select status",
    required: true,
    options: [
      { label: "Active", value: "active" },
      { label: "Inactive", value: "inactive" },
      { label: "Suspended", value: "suspended" },
      { label: "Pending Verification", value: "pending_verification" },
    ],
  },
  {
    type: "text",
    label: "Headline",
    name: "headline",
    placeholder: "Enter headline",
  },
  {
    type: "text",
    label: "Location",
    name: "location",
    placeholder: "Enter location",
  },
  {
    type: "text",
    label: "City",
    name: "city",
    placeholder: "Enter city",
  },
  {
    type: "text",
    label: "State",
    name: "state",
    placeholder: "Enter state",
  },
  {
    type: "text",
    label: "Country",
    name: "country",
    placeholder: "Enter country",
  },
  {
    type: "textarea",
    label: "Bio",
    name: "bio",
    placeholder: "Write a short bio",
  },
  {
    type: "arrayOfString",
    label: "Interests",
    name: "interests",
    placeholder: "Comma separated interests",
  },
  {
    type: "file",
    label: "Avatar",
    name: "avatar",
    accept: "image/*",
  },
  {
    type: "file",
    label: "Hero Image",
    name: "heroImage",
    accept: "image/*",
  },
];

export const brandFormFields: FormField[] = [
  {
    type: "select",
    label: "Linked User",
    name: "userId",
    placeholder: "Select linked user",
    required: true,
    options: [],
  },
  {
    type: "text",
    label: "Company Name",
    name: "companyName",
    placeholder: "Enter company name",
    required: true,
  },
  {
    type: "text",
    label: "Website",
    name: "website",
    placeholder: "https://example.com",
  },
  {
    type: "textarea",
    label: "Company Bio",
    name: "companyBio",
    placeholder: "Write a short company description",
  },
  {
    type: "text",
    label: "City",
    name: "city",
    placeholder: "Enter city",
  },
  {
    type: "text",
    label: "State",
    name: "state",
    placeholder: "Enter state",
  },
  {
    type: "text",
    label: "Country",
    name: "country",
    placeholder: "Enter country",
  },
  {
    type: "text",
    label: "GSTIN",
    name: "gstin",
    placeholder: "Enter GSTIN",
  },
  {
    type: "text",
    label: "PAN",
    name: "pan",
    placeholder: "Enter PAN",
  },
  {
    type: "text",
    label: "MSME",
    name: "msme",
    placeholder: "Enter MSME number",
  },
  {
    type: "select",
    label: "Status",
    name: "status",
    placeholder: "Select brand status",
    required: true,
    options: [
      { label: "Pending", value: "pending" },
      { label: "Approved", value: "approved" },
      { label: "Rejected", value: "rejected" },
      { label: "Suspended", value: "suspended" },
    ],
  },
  {
    type: "file",
    label: "Logo",
    name: "logo",
    accept: "image/*",
  },
  {
    type: "file",
    label: "Registration Document",
    name: "registrationDoc",
    accept: "application/pdf,image/*",
  },
];

export const influencerFormFields: FormField[] = [
  {
    type: "select",
    label: "Linked User",
    name: "userId",
    placeholder: "Select linked user",
    required: true,
    options: [],
  },
  {
    type: "text",
    label: "City",
    name: "city",
    placeholder: "Enter city",
  },
  {
    type: "text",
    label: "State",
    name: "state",
    placeholder: "Enter state",
  },
  {
    type: "text",
    label: "Country",
    name: "country",
    placeholder: "Enter country",
  },
  {
    type: "textarea",
    label: "Bio",
    name: "bio",
    placeholder: "Short bio or intro",
  },
  {
    type: "arrayOfString",
    label: "Niches",
    name: "niches",
    placeholder: "Fashion, travel, tech...",
  },
  {
    type: "arrayOfString",
    label: "Languages",
    name: "languages",
    placeholder: "English, Hindi...",
  },
  {
    type: "number",
    label: "Total Followers",
    name: "followers",
    placeholder: "Enter total followers",
  },
  {
    type: "number",
    label: "Engagement Rate (%)",
    name: "engagementRate",
    placeholder: "Enter engagement rate",
  },
  {
    type: "select",
    label: "Status",
    name: "status",
    placeholder: "Select status",
    options: [
      { label: "Pending", value: "pending" },
      { label: "Approved", value: "approved" },
      { label: "Rejected", value: "rejected" },
    ],
  },
];

export const videographerFormFields: FormField[] = [
  {
    type: "select",
    label: "Linked User",
    name: "userId",
    placeholder: "Select linked user",
    required: true,
    options: [],
  },
  {
    type: "text",
    label: "City",
    name: "city",
    placeholder: "Enter city",
  },
  {
    type: "text",
    label: "State",
    name: "state",
    placeholder: "Enter state",
  },
  {
    type: "text",
    label: "Country",
    name: "country",
    placeholder: "Enter country",
  },
  {
    type: "textarea",
    label: "Bio",
    name: "bio",
    placeholder: "Short bio or intro",
  },
  {
    type: "arrayOfString",
    label: "Categories",
    name: "categories",
    placeholder: "Event shoot, product shoot, brand story...",
  },
  {
    type: "arrayOfString",
    label: "Skills",
    name: "skills",
    placeholder: "Editing, cinematography, drone shooting...",
  },
  {
    type: "arrayOfString",
    label: "Languages",
    name: "languages",
    placeholder: "English, Hindi...",
  },
  {
    type: "text",
    label: "Content Style",
    name: "contentStyle",
    placeholder: "Cinematic, documentary, vibrant...",
  },
  {
    type: "select",
    label: "Visibility",
    name: "visibility",
    placeholder: "Select visibility",
    options: [
      { label: "Public", value: "public" },
      { label: "Private", value: "private" },
    ],
  },
  {
    type: "select",
    label: "Status",
    name: "status",
    placeholder: "Select status",
    options: [
      { label: "Pending", value: "pending" },
      { label: "Approved", value: "approved" },
      { label: "Rejected", value: "rejected" },
      { label: "Suspended", value: "suspended" },
    ],
  },
];

export const blogcatType: FormField[] = [
  {
    type: "text",
    name: "name",
    label: "Name",
    required: true,
    placeholder: "Enter Blog category Name",
  },
  {
    type: "text",
    name: "slug",
    label: "Slug",
    placeholder: "Enter slug (auto-generated if empty)",
  },
  {
    name: "isActive",
    label: "Active?",
    type: "choose",
  },
  {
    rows: 1,
    widthFull: true,
    type: "textarea",
    name: "description",
    label: "Description",
    placeholder: "Enter Blog category Description",
  },
];

export const faqcatType: FormField[] = [
  {
    type: "text",
    name: "name",
    label: "Name",
    required: true,
    placeholder: "Enter FAQ category Name",
  },
  {
    rows: 1,
    type: "textarea",
    label: "Description",
    name: "description",
    placeholder: "Enter FAQ category Description",
  },
];

export const doctorFormFields = [
  {
    required: true,
    type: "text",
    name: "firstName",
    label: "First Name",
    placeholder: "Enter first name",
  },
  {
    type: "text",
    name: "lastName",
    required: true,
    label: "Last Name",
    placeholder: "Enter last name",
  },
  {
    type: "email",
    name: "email",
    label: "Email Address",
    placeholder: "Enter doctor's email",
    required: true,
  },
  {
    type: "text",
    name: "password",
    label: "Password",
    placeholder: "Enter a secure password (min 8 characters)",
    required: true,
  },
  {
    type: "text",
    name: "phoneNumber",
    label: "Phone Number",
    placeholder: "Enter phone number with country code",
    required: true,
  },
  {
    type: "select",
    name: "status",
    label: "Account Status",
    required: true,
    options: [
      { label: "Active", value: "Active" },
      { label: "Inactive", value: "Inactive" },
      { label: "Suspended", value: "Suspended" },
      { label: "Blacklisted", value: "Blacklisted" },
    ],
  },
  {
    type: "select",
    name: "gender",
    label: "Gender",
    required: true,
    options: [
      { label: "Male", value: "Male" },
      { label: "Female", value: "Female" },
      { label: "Other", value: "Other" },
      { label: "Prefer not to say", value: "Prefer not to say" },
    ],
  },
  {
    type: "choose",
    name: "twoFactorAuth",
    label: "Enable Two-Factor Authentication",
    defaultValue: false,
  },
  {
    type: "textarea",
    name: "bio",
    rows: 7,
    label: "Professional Bio",
    placeholder: "Write a short professional bio (max 500 chars)",
    maxLength: 500,
  },
  {
    type: "file",
    name: "profilePicture",
    label: "Profile Picture",
    accept: "image/*",
    maxSize: 2 * 1024 * 1024, // 2MB
    hint: "Upload JPG/logo.png format, max size 2MB",
  },
];

export const employeeType: FormField[] = [];

export const testimonialType: FormField[] = [
  {
    name: "name",
    type: "text",
    required: true,
    label: "Full Name",
    placeholder: "Enter full name",
  },
  {
    options: [
      { value: "Active", label: "active" },
      { value: "In Active", label: "inactive" },
    ],
    type: "select",
    name: "status",
    required: true,
    placeholder: "Select status",
    label: "Do you want to activate this Testimonial?",
  },
  {
    options: [
      { value: 1, label: 1 },
      { value: 2, label: 2 },
      { value: 3, label: 3 },
      { value: 4, label: 4 },
      { value: 5, label: 5 },
    ],
    type: "select",
    name: "rating",
    required: true,
    label: "Star Rating",
    placeholder: "Select star rating",
  },
  {
    rows: 7,
    required: true,
    name: "review",
    type: "textarea",
    label: "Customer Review",
    placeholder: "Write your testimonial here",
  },
  {
    type: "file",
    required: true,
    name: "image",
    label: "Upload Profile Image",
  },
];

export const reviewType: FormField[] = [
  {
    type: "select",
    name: "userId",
    label: "Review For (User ID)",
    placeholder: "Enter user ID",
    required: true,
  },
  {
    options: [
      { value: 1, label: "⭐ 1" },
      { value: 2, label: "⭐ 2" },
      { value: 3, label: "⭐ 3" },
      { value: 4, label: "⭐ 4" },
      { value: 5, label: "⭐ 5" },
    ],
    type: "select",
    name: "rating",
    required: true,
    label: "Star Rating",
    placeholder: "Select star rating",
  },
  {
    rows: 7,
    required: true,
    name: "review",
    type: "textarea",
    label: "Customer Review",
    placeholder: "Write your review here",
  },
];

// Web CMS Form Types
export const webCMSReviewType: FormField[] = [
  {
    type: "text",
    name: "name",
    required: true,
    label: "Reviewer Name",
    placeholder: "Enter reviewer name",
  },
  {
    type: "text",
    name: "role",
    required: true,
    label: "Role/Title",
    placeholder: "e.g., Brand Manager",
  },
  {
    rows: 4,
    type: "textarea",
    name: "message",
    required: true,
    label: "Review Message",
    widthFull: true,
    placeholder: "Enter the review message",
  },
  {
    type: "file",
    name: "imageUrl",
    label: "Image",
    widthFull: true,
    accept: "image/*",
  },
  {
    type: "number",
    name: "displayOrder",
    label: "Display Order",
    placeholder: "Order in which to display",
  },
  {
    type: "checkbox",
    name: "isActive",
    label: "Active",
  },
];

export const webCMSFaqType: FormField[] = [
  {
    type: "text",
    name: "question",
    required: true,
    label: "Question",
    widthFull: true,
    placeholder: "Enter FAQ question",
  },
  {
    rows: 4,
    type: "textarea",
    name: "answer",
    required: true,
    label: "Answer",
    widthFull: true,
    placeholder: "Enter answer",
  },
  {
    type: "text",
    name: "category",
    label: "Category",
    placeholder: "e.g., General, Shoutouts",
  },
  {
    type: "number",
    name: "displayOrder",
    label: "Display Order",
    placeholder: "Order in which to display",
  },
  {
    type: "checkbox",
    name: "isActive",
    label: "Active",
  },
];

export const webCMSBlogType: FormField[] = [
  {
    type: "text",
    name: "title",
    required: true,
    label: "Blog Title",
    widthFull: true,
    placeholder: "Enter blog title",
  },
  {
    type: "text",
    name: "slug",
    label: "Slug",
    widthFull: true,
    placeholder: "auto-slug-here",
  },
  {
    rows: 2,
    type: "textarea",
    name: "description",
    required: true,
    label: "Description",
    widthFull: true,
    placeholder: "Short description for preview",
  },
  {
    rows: 6,
    type: "textarea",
    name: "content",
    required: true,
    label: "Blog Content",
    widthFull: true,
    placeholder: "Full blog content",
  },
  {
    type: "text",
    name: "category",
    label: "Category",
    placeholder: "e.g., Tips, Trends",
  },
  {
    type: "file",
    name: "imageUrl",
    label: "Featured Image",
    widthFull: true,
    accept: "image/*",
  },
  {
    type: "number",
    name: "readTime",
    label: "Read Time (minutes)",
    placeholder: "5",
  },
  {
    type: "date",
    name: "date",
    label: "Published Date",
  },
  {
    type: "number",
    name: "displayOrder",
    label: "Display Order",
    placeholder: "Order in which to display",
  },
  {
    type: "checkbox",
    name: "isFeature",
    label: "Featured Blog",
  },
  {
    type: "checkbox",
    name: "isActive",
    label: "Active",
  },
];

export const webCMSAboutUsType: FormField[] = [
  {
    type: "text",
    name: "title",
    required: true,
    label: "Title",
    widthFull: true,
    placeholder: "Enter section title",
  },
  {
    rows: 5,
    type: "textarea",
    name: "description",
    required: true,
    label: "Description",
    widthFull: true,
    placeholder: "Enter about us description",
  },
  {
    type: "file",
    name: "mainImageUrl",
    label: "Main Image",
    widthFull: true,
    accept: "image/*",
  },
  {
    type: "text",
    name: "sectionType",
    label: "Section Type",
    placeholder: "e.g., main, secondary",
  },
  {
    type: "checkbox",
    name: "isActive",
    label: "Active",
  },
  {
    type: "text",
    name: "journeyLabel",
    label: "Journey Section Label",
    widthFull: true,
    placeholder: "e.g., \"Journey of CollabSkool\"",
  },
  {
    type: "text",
    name: "journeyMainTitle",
    label: "Journey Main Title",
    widthFull: true,
    placeholder: "e.g., \"Founder & Visionary of CollabSkool\"",
  },
  {
    type: "timeline",
    name: "journeyTimeline",
    label: "Journey Timeline Sections",
    widthFull: true,
  },
];

export const webCMSFounderType: FormField[] = [
  {
    type: "text",
    name: "name",
    required: true,
    label: "Founder Name",
    placeholder: "Enter founder name",
  },
  {
    type: "text",
    name: "title",
    required: true,
    label: "Title/Position",
    placeholder: "e.g., Founder & CEO",
  },
  {
    rows: 4,
    type: "textarea",
    name: "description",
    required: true,
    label: "Bio/Description",
    widthFull: true,
    placeholder: "Enter founder bio",
  },
  {
    type: "file",
    name: "imageUrl",
    label: "Profile Image",
    widthFull: true,
    accept: "image/*",
  },
  {
    type: "text",
    name: "socialLinks.instagram",
    label: "Instagram URL",
    placeholder: "https://instagram.com/username",
  },
  {
    type: "text",
    name: "socialLinks.linkedin",
    label: "LinkedIn URL",
    placeholder: "https://linkedin.com/in/username",
  },
  {
    type: "checkbox",
    name: "isActive",
    label: "Active",
  },
];

export const webCMSFeatureType: FormField[] = [
  {
    type: "text",
    name: "title",
    required: true,
    label: "Feature Title",
    placeholder: "Enter feature title",
  },
  {
    rows: 3,
    type: "textarea",
    name: "description",
    required: true,
    label: "Feature Description",
    widthFull: true,
    placeholder: "Enter feature description",
  },
  {
    type: "file",
    name: "phoneImageUrl",
    label: "Phone Image",
    widthFull: true,
    accept: "image/*",
  },
  {
    type: "number",
    name: "displayOrder",
    label: "Display Order",
    placeholder: "Order in which to display",
  },
  {
    type: "checkbox",
    name: "isActive",
    label: "Active",
  },
];

export const webCMSEnquiryType: FormField[] = [
  {
    type: "text",
    name: "userType",
    required: true,
    label: "User Type",
    isDisabled: true,
    placeholder: "User type (auto-filled)",
  },
  {
    type: "text",
    name: "name",
    required: true,
    label: "Name",
    isDisabled: true,
    placeholder: "Name (auto-filled)",
  },
  {
    type: "text",
    name: "email",
    required: true,
    label: "Email",
    isDisabled: true,
    placeholder: "Email (auto-filled)",
  },
  {
    type: "text",
    name: "phone",
    required: true,
    label: "Phone",
    isDisabled: true,
    placeholder: "Phone (auto-filled)",
  },
  {
    type: "select",
    name: "status",
    required: true,
    label: "Status",
    options: [
      { label: "Pending", value: "pending" },
      { label: "Contacted", value: "contacted" },
      { label: "Completed", value: "completed" },
    ],
    placeholder: "Select status",
    widthFull: true,
  },
  {
    type: "textarea",
    name: "notes",
    label: "Notes",
    rows: 4,
    placeholder: "Add internal notes about this enquiry",
    widthFull: true,
  },
];

export const webCMSContactType: FormField[] = [
  {
    type: "text",
    name: "name",
    required: true,
    label: "Name",
    isDisabled: true,
    placeholder: "Name (auto-filled)",
  },
  {
    type: "text",
    name: "email",
    required: true,
    label: "Email",
    isDisabled: true,
    placeholder: "Email (auto-filled)",
  },
  {
    type: "text",
    name: "phone",
    required: true,
    label: "Phone",
    isDisabled: true,
    placeholder: "Phone (auto-filled)",
  },
  {
    type: "textarea",
    name: "message",
    label: "Message",
    rows: 4,
    isDisabled: true,
    placeholder: "Message (auto-filled)",
    widthFull: true,
  },
  {
    type: "select",
    name: "status",
    required: true,
    label: "Status",
    options: [
      { label: "Pending", value: "pending" },
      { label: "Read", value: "read" },
      { label: "Responded", value: "responded" },
    ],
    placeholder: "Select status",
    widthFull: true,
  },
];

export const webCMSHeroType: FormField[] = [
  {
    type: "text",
    name: "subtitleText",
    required: true,
    label: "Subtitle Text",
    placeholder: "e.g., The Ultimate Platform",
  },
  {
    type: "text",
    name: "mainTitle",
    required: true,
    label: "Main Title",
    placeholder: "e.g., Connecting Creators, Brands & Fans",
    widthFull: true,
  },
  {
    type: "file",
    name: "leftPhoneImage",
    label: "Left Phone Image",
    widthFull: true,
    accept: "image/*",
  },
  {
    type: "file",
    name: "centerPhoneImage",
    label: "Center Phone Image",
    widthFull: true,
    accept: "image/*",
  },
  {
    type: "file",
    name: "rightPhoneImage",
    label: "Right Phone Image",
    widthFull: true,
    accept: "image/*",
  },
  {
    type: "text",
    name: "buttonText",
    required: true,
    label: "Button Text",
    placeholder: "e.g., Get The Mobile App",
  },
  {
    type: "text",
    name: "buttonLink",
    required: true,
    label: "Button Link",
    placeholder: "e.g., #download",
  },
  {
    type: "checkbox",
    name: "isActive",
    label: "Active",
  },
];
