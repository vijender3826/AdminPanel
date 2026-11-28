// import { endpoints } from "@/data/endpoints";
import { FormField } from "@/hooks/types";
// import useFetch from "@/hooks/useFetch";

export const brandType: FormField[] = [
  {
    type: "text",
    name: "name",
    label: "Registered Brand Name",
    placeholder: "Provide the full registered brand name",
    required: true,
    maxLength: 50,
  },
  {
    type: "select",
    name: "status",
    required: true,
    value: "Active",
    label: "Current Brand Status",
    placeholder: "Select the current status",
    options: [
      { label: "active", value: "Active" },
      { label: "inActive", value: "In Active" },
    ],
  },
  {
    type: "file",
    name: "image",
    label: "Brand Logo Upload",
    placeholder:
      "Upload the official brand logo (PNG, JPG, or SVG recommended)",
  },
];

export const brandDetailType: FormField[] = [
  // Authorized Representative
  {
    type: "text",
    name: "authorizedRepresentativeName",
    label: "Authorized Representative Name",
    placeholder: "Enter full name of the authorized representative",
    required: true,
    maxLength: 100,
  },
  {
    type: "text",
    name: "authorizedRepresentativeDesignation",
    label: "Representative Designation",
    placeholder: "e.g., Director, Partner, Manager",
    required: true,
    maxLength: 100,
  },
  {
    type: "text",
    name: "authorizedRepresentativeContactNumber",
    label: "Representative Contact Number",
    placeholder: "Enter mobile number with country code",
    required: true,
    maxLength: 20,
  },
  {
    type: "email",
    name: "authorizedRepresentativeEmail",
    label: "Representative Email Address",
    placeholder: "Enter official email of the representative",
    required: true,
  },

  // Company Information
  {
    type: "text",
    name: "companyName",
    label: "Registered Company Name",
    placeholder: "Enter the legally registered company name",
    required: true,
  },
  {
    type: "text",
    name: "companyType",
    label: "Company Type",
    placeholder: "e.g., Private Limited, Partnership, Proprietorship",
    required: true,
  },
  {
    type: "text",
    name: "registrationNumber",
    label: "Company Registration Number",
    placeholder: "Enter government-issued registration number",
    required: true,
  },
  {
    type: "text",
    name: "gstNumber",
    label: "GST Number",
    placeholder: "Enter 15-digit GSTIN",
    required: true,
  },
  {
    type: "text",
    name: "panNumber",
    label: "PAN Number",
    placeholder: "Enter 10-character PAN number",
    required: true,
  },
  {
    type: "text",
    name: "tanNumber",
    label: "TAN Number",
    placeholder: "Enter 10-character TAN number",
    required: true,
  },
  {
    type: "text",
    name: "importExportCode",
    label: "Import Export Code (IEC)",
    placeholder: "Enter IEC code if applicable",
  },
  {
    type: "text",
    name: "msmeRegistrationNumber",
    label: "MSME Registration Number",
    placeholder: "Enter MSME registration number (if available)",
  },
  {
    type: "text",
    name: "shopEstablishmentLicenseNumber",
    label: "Shop Establishment License Number",
    placeholder: "Enter license number (if applicable)",
  },

  // Primary Contact Information
  {
    type: "text",
    name: "primaryContactName",
    label: "Primary Contact Name",
    placeholder: "Enter full name of primary contact",
    required: true,
    maxLength: 100,
  },
  {
    type: "text",
    name: "primaryContactDesignation",
    label: "Primary Contact Designation",
    placeholder: "e.g., Sales Head, Operations Manager",
    required: true,
    maxLength: 50,
  },
  {
    type: "email",
    name: "primaryContactEmail",
    label: "Primary Contact Email",
    placeholder: "Enter email of primary contact",
    required: true,
  },
  {
    type: "text",
    name: "primaryContactPhone",
    label: "Primary Contact Phone",
    placeholder: "Enter phone number of primary contact",
    required: true,
  },

  // Secondary Contact (Optional)
  {
    type: "text",
    name: "secondaryContactName",
    label: "Secondary Contact Name",
    placeholder: "Enter full name of secondary contact",
  },
  {
    type: "text",
    name: "secondaryContactDesignation",
    label: "Secondary Contact Designation",
    placeholder: "e.g., Assistant Manager, Coordinator",
  },
  {
    type: "email",
    name: "secondaryContactEmail",
    label: "Secondary Contact Email",
    placeholder: "Enter email of secondary contact",
  },
  {
    type: "text",
    name: "secondaryContactPhone",
    label: "Secondary Contact Phone",
    placeholder: "Enter phone number of secondary contact",
  },

  // Support
  {
    type: "email",
    name: "supportEmail",
    label: "Customer Support Email",
    placeholder: "Enter email for customer queries",
    required: true,
  },
  {
    type: "text",
    name: "supportPhone",
    label: "Customer Support Phone",
    placeholder: "Enter helpline/contact number",
    required: true,
  },
  // Social Media
  {
    type: "url",
    name: "facebookUrl",
    label: "Facebook Page URL",
    placeholder: "Enter official Facebook page link",
  },
  {
    type: "text",
    name: "instagramHandle",
    label: "Instagram Handle",
    placeholder: "@yourbrand",
  },
  {
    type: "text",
    name: "twitterHandle",
    label: "Twitter Handle",
    placeholder: "@yourbrand",
  },
  {
    type: "url",
    name: "linkedInUrl",
    label: "LinkedIn Profile / Page URL",
    placeholder: "Enter LinkedIn company profile URL",
  },
  {
    type: "url",
    name: "youtubeChannel",
    label: "YouTube Channel URL",
    placeholder: "Enter YouTube channel link",
  },

  // Financial
  {
    type: "text",
    name: "bankName",
    label: "Bank Name",
    placeholder: "Enter the bank’s name",
    required: true,
  },
  {
    type: "text",
    name: "accountNumber",
    label: "Bank Account Number",
    placeholder: "Enter account number",
    required: true,
  },
  {
    type: "text",
    name: "ifscCode",
    label: "Bank IFSC Code",
    placeholder: "Enter valid IFSC code (e.g., HDFC0001234)",
    required: true,
  },
  {
    type: "text",
    name: "accountHolderName",
    label: "Account Holder Name",
    placeholder: "Enter account holder’s full name",
    required: true,
  },
  {
    type: "select",
    name: "paymentMethod",
    label: "Preferred Payment Method",
    placeholder: "Select payment method",
    required: true,
    options: [
      { label: "Bank Transfer", value: "Bank Transfer" },
      { label: "UPI", value: "UPI" },
      { label: "Cheque", value: "Cheque" },
      { label: "Cash", value: "Cash" },
    ],
  },
  {
    type: "select",
    name: "paymentCycle",
    label: "Payment Cycle",
    placeholder: "Select payment cycle",
    required: true,
    options: [
      { label: "Daily", value: "Daily" },
      { label: "Weekly", value: "Weekly" },
      { label: "Monthly", value: "Monthly" },
      { label: "Quarterly", value: "Quarterly" },
      { label: "Annually", value: "Annually" },
    ],
  },
  {
    type: "file",
    name: "registrationCertificate",
    label: "Registration Certificate",
    placeholder: "Upload certificate in PDF/logo.png/logo.png",
    required: true,
  },
  {
    type: "file",
    name: "gstCertificate",
    label: "GST Certificate",
    placeholder: "Upload GST certificate in PDF/logo.png/logo.png",
    required: true,
  },
  {
    type: "file",
    name: "panCardCopy",
    label: "PAN Card Copy",
    placeholder: "Upload scanned PAN card copy",
    required: true,
  },
  {
    type: "file",
    name: "msmeCertificate",
    label: "MSME Certificate",
    placeholder: "Upload MSME certificate",
  },
  {
    type: "file",
    name: "shopEstablishmentLicenseCopy",
    label: "Shop Establishment License Copy",
    placeholder: "Upload copy of license",
  },
  // {
  //   widthFull: true,
  //   type: "businesshours",
  //   name: "businessHours",
  //   label: "Business Hours",
  //   placeholder: "Specify working days and timings (e.g., Mon–Fri, 9AM–6PM)"
  // },
];

export const productImageDetailType: FormField[] = [
  {
    type: "file",
    maxImages: 10,
    name: "image",
    multiple: true,
    required: true,
    widthFull: true,
    label: "Upload Product Images",
    placeholder: "Upload Product Images in JPG/logo.png",
  },
];

// const useFormData = (formType: string) => {
//   const url = `${endpoints[formType]?.url}?pagination=false&&fields=_id,name`;
//   const { data, loading, error } = useFetch(url);

//   const updatedData = data?.data?.result ?? [];

//   return {
//     loading,
//     error,
//     updatedData,
//   };
// };

export const productType: FormField[] = [
  {
    type: "text",
    name: "name",
    label: "Product Title",
    placeholder: "Enter a clear and descriptive product title",
    required: true,
    maxLength: 150,
  },
  {
    type: "textarea",
    name: "description",
    label: "Product Description",
    placeholder:
      "Provide a detailed description of the product, including key features and benefits",
    required: true,
    rows: 1,
  },
  {
    type: "select",
    name: "productCategoryId",
    label: "Main Category",
    placeholder: "Choose the primary category for this product",
    required: true,
    options: [],
  },
  {
    type: "select",
    name: "productSubCategoryId",
    label: "Subcategory",
    placeholder: "Choose a subcategory (optional)",
    options: [],
  },
  {
    type: "select",
    name: "productSubChildCategoryId",
    label: "SubChildCategory",
    placeholder: "Choose a SubChildCategory (optional)",
    options: [],
  },
  {
    type: "select",
    name: "productTypeId",
    label: "Product Type",
    placeholder: "Select a specific product type (if applicable)",
    options: [],
  },
  {
    type: "select",
    name: "brandId",
    label: "Brand",
    placeholder: "Select the product brand",
    required: true,
    options: [],
  },
  {
    type: "select",
    name: "condition",
    label: "Condition",
    placeholder: "Select product condition",
    required: true,
    options: [
      { label: "new", value: "New" },
      { label: "used", value: "Used" },
    ],
  },
  {
    type: "number",
    name: "price",
    label: "Selling Price",
    placeholder: "Enter the selling price",
    required: true,
  },
  {
    type: "number",
    name: "originalPrice",
    label: "Original Price",
    placeholder: "Enter the original market price",
    required: true,
  },
  {
    type: "number",
    name: "quantity",
    label: "Available Quantity",
    placeholder: "Enter total stock available",
    required: true,
  },
  {
    type: "select",
    name: "userId",
    label: "Assigned User",
    placeholder: "Select the user associated with this product",
    required: true,
    options: [],
  },
  {
    type: "select",
    name: "userAddressId",
    label: "User Address",
    placeholder: "Select the address related to this user/product",
    required: true,
    options: [],
  },
  {
    type: "number",
    name: "weight",
    required: true,
    placeholder: "Enter weight",
    label: "Product Weight (In gms)",
  },
  {
    type: "select",
    label: "Shipping Cost",
    name: "shippingCost",
    placeholder: "Select",
    required: true,
    options: [
      { label: "shared", value: "Shared" },
      { label: "seller", value: "Seller" },
    ],
  },
  {
    widthFull: true,
    name: "attributes",
    type: "dynamicObject",
    label: "Custom Product Attributes",
  },
  {
    type: "choose",
    name: "flagged",
    label: "Flagged Content",
    placeholder: "Mark if the product is flagged",
  },
  {
    type: "choose",
    name: "nsfwContent",
    label: "NSFW Content",
    placeholder: "Mark if product contains NSFW content",
  },
  {
    rows: 3,
    widthFull: true,
    type: "textarea",
    name: "flaggedReason",
    label: "Reason for Flagging",
    placeholder: "Enter reason if the product was flagged",
  },
];

export const unitType: FormField[] = [
  {
    rows: 1,
    name: "name",
    type: "text",
    required: true,
    label: "Unit Name",
    placeholder:
      "Enter a clear and descriptive unit name (e.g., 'Kilogram', 'Litre', 'Piece', 'Box')",
  },
  {
    rows: 1,
    name: "symbol",
    type: "text",
    required: true,
    label: "Unit Symbol",
    placeholder:
      "Enter the standard symbol for this unit (e.g., 'kg', 'L', 'pcs', 'bx')",
  },
  {
    name: "active",
    label: "Unit Status",
    type: "choose",
    placeholder:
      "Select whether this unit should be Active (available for selection) or Inactive (hidden from use)",
  },
];

export const categoryType: FormField[] = [
  {
    rows: 1,
    name: "name",
    type: "text",
    required: true,
    label: "Category Name",
    placeholder:
      "Enter a clear and specific category name (e.g., 'Clothing', 'Electronics', 'Health & Wellness')",
  },
  {
    name: "status",
    label: "Category Status",
    type: "choose",
    placeholder:
      "Select whether this category should be Active (visible) or Inactive (hidden)",
  },
  {
    type: "choose",
    name: "featured",
    label: "Featured Category",
    placeholder:
      "Mark this category as Featured to highlight it on the homepage or promotions",
  },
  {
    name: "order",
    type: "number",
    required: true,
    label: "Category Order",
    placeholder: "Enter Category Order",
  },
  {
    rows: 1,
    required: true,
    type: "textarea",
    name: "description",
    label: "Category Description",
    placeholder:
      "Provide a detailed description of this category (e.g., highlight key products, benefits, or special features)",
  },
  {
    type: "file",
    name: "image",
    label: "Category Cover Image",
    placeholder:
      "Upload a high-quality image (recommended size: 1200x600px) that best represents this category",
  },
  {
    widthFull: true,
    name: "attributes",
    type: "dynamicObject",
    label: "Add Product Attributes",
  },
];

export const subCategoryType: FormField[] = [
  {
    name: "name",
    type: "text",
    required: true,
    label: "Category Name",
    placeholder:
      "Enter a clear and concise category name (e.g., 'Pain Relief', 'Vitamins')",
  },
  {
    type: "select",
    options: [],
    required: true,
    label: "Parent Category",
    name: "productCategoryId",
    placeholder: "Select Parent Category",
  },
  {
    name: "status",
    label: "Activate Category",
    type: "choose",
    placeholder: "Select whether this category should be active or inactive",
  },
  {
    rows: 7,
    required: true,
    type: "textarea",
    name: "description",
    label: "Category Description",
    placeholder:
      "Provide a brief yet informative description of this category to help users understand its purpose",
  },
  {
    type: "file",
    name: "image",
    label: "Upload Category Cover Image",
    placeholder:
      "Choose a high-quality image that visually represents this category",
  },
];

export const productTypeFormType: FormField[] = [
  {
    name: "name",
    type: "text",
    required: true,
    label: "Category Name",
    placeholder:
      "Enter a clear and concise category name (e.g., 'Pain Relief', 'Vitamins')",
  },
  {
    type: "select",
    options: [],
    required: true,
    label: "Parent Category",
    name: "productCategoryId",
    placeholder: "Select Parent Category",
  },
];

export const subChildCategoryType: FormField[] = [
  {
    name: "name",
    type: "text",
    required: true,
    label: "Category Name",
    placeholder:
      "Enter a clear and concise category name (e.g., 'Pain Relief', 'Vitamins')",
  },
  {
    type: "select",
    options: [],
    required: true,
    label: "Parent Category",
    name: "productSubCategoryId",
    placeholder: "Select Parent Category",
  },
  {
    name: "status",
    label: "Activate Category",
    type: "choose",
    placeholder: "Select whether this category should be active or inactive",
  },
  {
    rows: 7,
    required: true,
    type: "textarea",
    name: "description",
    label: "Category Description",
    placeholder:
      "Provide a brief yet informative description of this category to help users understand its purpose",
  },
  {
    type: "file",
    name: "image",
    label: "Upload Category Cover Image",
    placeholder:
      "Choose a high-quality image that visually represents this category",
  },
];

export const groupMasterType: FormField[] = [
  {
    name: "name",
    type: "text",
    required: true,
    label: "Group Name",
    placeholder:
      "Enter a unique name to identify this product group (e.g., Pain Relief Essentials)",
    maxLength: 150,
  },
  {
    name: "description",
    type: "textarea",
    label: "Group Description",
    rows: 1,
    placeholder:
      "Optionally add a short description that explains what products belong to this group",
  },
  {
    name: "status",
    type: "select",
    required: true,
    label: "Group Status",
    placeholder: "Select whether the group should be active or inactive",
    options: [
      { label: "Active", value: "Active" },
      { label: "Inactive", value: "Inactive" },
    ],
  },
];

export const productModelType: FormField[] = [
  {
    name: "name",
    type: "text",
    required: true,
    label: "Product Name",
    placeholder:
      "Enter the product name as it should appear in listings (e.g., Nikit Pain Reliever)",
    maxLength: 150,
  },
  {
    name: "code",
    type: "text",
    label: "Product Code",
    placeholder:
      "Provide an internal or SKU code so the product can be referenced quickly",
    maxLength: 50,
  },
  {
    name: "active",
    type: "choose",
    label: "Active Status",
    placeholder:
      "Toggle to publish the product immediately or keep it inactive for later",
  },
  {
    name: "description",
    type: "textarea",
    label: "Product Description",
    rows: 1,
    placeholder:
      "Summarize the product, highlight key features, or note regulatory messaging",
  },
  {
    name: "featured",
    type: "choose",
    label: "Featured Product",
    placeholder:
      "Toggle to showcase this product in featured sections across the platform",
  },
];

export const itemMasterGroupType: FormField[] = [
  {
    name: "group",
    type: "select",
    required: true,
    label: "Select Group",
    placeholder: "Choose the group this item belongs to",
    options: [],
  },
  {
    name: "product",
    type: "select",
    required: true,
    label: "Select Product",
    placeholder: "Choose the product to link with this group",
    options: [],
  },
  {
    name: "unit",
    type: "select",
    required: true,
    label: "Unit Of Measure",
    placeholder: "Select the unit associated with this packing",
    options: [],
  },
  {
    name: "packing",
    type: "text",
    required: true,
    label: "Packing",
    placeholder: "Specify the packing (e.g., 1kg, 500ml, 30 tablets)",
  },
  {
    name: "stdPacking",
    type: "number",
    required: true,
    label: "Standard Packing Quantity",
    placeholder: "Enter the standard pack quantity (e.g., 12)",
    min: 1,
  },
  {
    name: "hsn",
    type: "text",
    label: "HSN Code",
    placeholder: "Provide the HSN code if applicable",
  },
  {
    name: "mrp",
    type: "number",
    label: "Maximum Retail Price (MRP)",
    placeholder: "Enter the MRP for this pack",
    min: 0,
  },
  {
    name: "mrpDiscount",
    type: "number",
    label: "MRP Discount (%)",
    placeholder: "Enter the discount percentage on MRP",
    min: 0,
  },
  {
    name: "listPrice",
    type: "number",
    label: "List Price",
    placeholder: "Enter the list price for this pack",
    min: 0,
  },
  {
    name: "awp",
    type: "number",
    label: "Averaged Wholesale Price (AWP)",
    placeholder: "Enter the wholesale price for this pack",
    min: 0,
  },
  {
    name: "status",
    type: "select",
    required: true,
    label: "Status",
    placeholder: "Select the current status for this item master group",
    options: [
      { label: "Active", value: "Active" },
      { label: "Inactive", value: "Inactive" },
    ],
  },
];
