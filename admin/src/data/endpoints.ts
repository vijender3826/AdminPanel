const operations = {
  read: true,
  create: true,
  update: true,
  delete: true,
};
const readOnlyOperations = {
  read: true,
  create: false,
  update: false,
  delete: false,
};
const readUpdateDeleteOperations = {
  read: true,
  create: false,
  update: true,
  delete: true,
};

export const endpoints: Record<string, { url: string; operations: any }> = {
  Brand_approved: { url: "api/brand/admin/approved", operations },
  Brand_Pending: { url: "api/brand/admin/pending", operations },
  Brand_rejected: { url: "api/brand/admin/rejected", operations },
  Brand_suspended: { url: "api/brand/admin/suspended", operations },
  Brand_admin: { url: "api/brand/admin", operations },

  User_admin: { url: "api/user/admin", operations },
  "Active User": { url: "api/user/admin/active", operations },
  User_inactive: { url: "api/user/admin/inactive", operations },
  User_suspended: { url: "api/user/admin/suspended", operations },
  User_pending_verification: {
    url: "api/user/admin/pending_verification",
    operations,
  },

  Influencer_approved: { url: "api/influencer/admin/approved", operations },
  Influencer_pending: { url: "api/influencer/admin/pending", operations },
  Influencer_rejected: { url: "api/influencer/admin/rejected", operations },
  Influencer_suspended: { url: "api/influencer/admin/suspended", operations },
  Influencer_admin: { url: "api/influencer/admin", operations },

  Videographer_approved: { url: "api/videographer/admin/approved", operations },
  Videographer_pending: { url: "api/videographer/admin/pending", operations },
  Videographer_rejected: { url: "api/videographer/admin/rejected", operations },
  Videographer_suspended: {
    url: "api/videographer/admin/suspended",
    operations,
  },
  Videographer_admin: { url: "api/videographer/admin", operations },

  Educator_approved: { url: "api/educator/admin/approved", operations },
  Educator_pending: { url: "api/educator/admin/pending", operations },
  Educator_rejected: { url: "api/educator/admin/rejected", operations },
  Educator_suspended: { url: "api/educator/admin/suspended", operations },
  Educator_admin: { url: "api/educator/admin", operations },

  Role: { url: "api/role", operations },
  Employee: { url: "api/admin", operations },
  Product: { url: "api/product", operations },
  "Unit Management": { url: "api/unit", operations },
  "Group Management": { url: "api/group", operations },
  "Sales Team": { url: "api/sales-teams", operations },
  Category: { url: "api/product-category", operations },
  "Item Master Group": { url: "api/master", operations },
  "Order Scheme": { url: "api/order-schemes", operations },
  "Beat Plan": { url: "api/sales/beat-plans", operations },
  "Packing Master": { url: "api/master/group", operations },
  "Product Scheme": { url: "api/product-schemes", operations },
  "Sub Categories": { url: "api/product-sub-category", operations },
  "Daily Visit": {
    url: "api/sales/daily-visits",
    operations: readOnlyOperations,
  },
  Order: { url: "api/orders", operations },
  Consumer: { url: "api/sales/consumers", operations },
  Headquarters: { url: "api/headquarters", operations },
  Question: { url: "api/questions", operations: operations },
  Distributor: { url: "api/sales/distributors", operations },
  Dealers: { url: "api/network/member/dealers", operations },
  Consumers: { url: "api/network/member/consumers", operations },
  Carpenters: { url: "api/network/member/carpenters", operations },
  Distributors: { url: "api/network/member/distributors", operations },
  "Sales Persons": { url: "api/network/member/sales-person", operations },
  "Workshop Owners": { url: "api/network/member/workshop-owners", operations },
  "Pending Order": {
    url: "api/orders/pending",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Advance Commitment": {
    url: "api/orders/commitments",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Split Dispatch Order": {
    url: "api/dispatch",
    operations: readUpdateDeleteOperations,
  },
  Invoice: { url: "api/finance/invoices", operations },
  "Dispatch Record": { url: "api/dispatch", operations },
  "Customer Ledger": { url: "api/finance/ledgers", operations },
  "Payment Receipt": { url: "api/finance/receipts", operations },
  "Overdue Account": { url: "api/finance/overdues", operations },
  "Pending Dispatch": { url: "api/dispatch/pending", operations },
  "Cancelled Dispatch": { url: "api/dispatch/cancelled", operations },
  "Sales Report": {
    url: "api/reports/sales",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Performance Report": {
    url: "api/reports/performance",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Finance Report": {
    url: "api/reports/finance",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Conversion Report": {
    url: "api/reports/conversions",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Customer Support": {
    url: "api/support/tickets",
    operations: { ...operations, delete: false },
  },
  "Admin Chat Inbox": {
    url: "api/chat/admin/conversations",
    operations: readOnlyOperations,
  },
  "Admin Chat Thread": {
    url: "api/chat/admin/conversations",
    operations: readOnlyOperations,
  },
  Agent: { url: "api/support/agents", operations },
  OTP: {
    url: "api/otp-logs",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  Notification: {
    url: "api/notifications",
    operations: readOnlyOperations,
  },
  City: { url: "api/location/city", operations },
  State: { url: "api/location/state", operations },
  Country: { url: "api/location/country", operations },
  Pincodes: { url: "api/location/pincode", operations },
  "Abuse Reports": {
    url: "api/abusereport",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Reward Wallets": {
    url: "api/admin/rewards/wallets",
    operations: { ...operations, create: false, update : false },
  },
  "Withdrawal Requests": {
    url: "api/admin/rewards/withdrawals",
    operations: { read: true, create: false, update: true, delete: false },
  },
  "Reward Transactions": {
    url: "api/admin/rewards/transactions",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Reward Overview": {
    url: "api/admin/rewards/overview",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Game Rounds": {
    url: "api/admin/rewards/game-rounds",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Voucher Catalog": { url: "api/admin/rewards/vouchers", operations },
  "Voucher Redemptions": {
    url: "api/admin/rewards/redemptions",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  Campaigns: { url: "api/admin/campaigns", operations },
  "Campaign Assignments": { url: "api/admin/campaigns/assignments/all", operations },
  "Campaign Metrics": { url: "api/campaigns/metrics", operations },
  "Campaign Overview": {
    url: "api/admin/campaigns/overview",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Campaign Overview Export": {
    url: "api/admin/campaigns/overview/export",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Barter Campaigns": {
    url: "api/admin/campaigns?campaignType=barter",
    operations,
  },
  "Campaign Shipments": {
    url: "api/admin/campaigns/shipments",
    operations: readOnlyOperations,
  },
  "Transactions": {
    url: "api/admin/transactions",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Platform Pricing Settings": {
    url: "api/admin/settings/platform-pricing",
    operations,
  },
  Bank: { url: "api/admin/banks", operations },

  Shoutout_admin: { url: "api/shoutout/admin/all", operations: { ...operations, create: false, update: false, } },
  Shoutout_pending: { url: "api/shoutout/admin/all?status=pending", operations: { ...operations, create: false, update: false, delete: true } },
  Shoutout_accepted: { url: "api/shoutout/admin/all?status=accepted", operations: { ...operations, create: false, update: false, delete: true } },
  Shoutout_completed: { url: "api/shoutout/admin/all?status=completed", operations: { ...operations, create: false, update: false, delete: true } },
  Shoutout_payment_pending: { url: "api/shoutout/admin/all?status=payment_pending", operations: { ...operations, create: false, update: false, delete: true } },
  Shoutout_revision_requested: { url: "api/shoutout/admin/all?status=revision_requested", operations: { ...operations, create: false, update: false, delete: true } },
  Shoutout_cancelled: { url: "api/shoutout/admin/all?status=cancelled", operations: { ...operations, create: false, update: false, delete: true } },
  Shoutout_rejected: { url: "api/shoutout/admin/all?status=rejected", operations: { ...operations, create: false, update: false, delete: true } },
  Campaign_active: { url: "api/admin/campaigns/status/active", operations },
  Campaign_pending: { url: "api/admin/campaigns/status/pending", operations },
  Campaign_completed: { url: "api/admin/campaigns/status/completed", operations },
  Campaign_cancelled: { url: "api/admin/campaigns/status/cancelled", operations },
  Campaign_draft: { url: "api/admin/campaigns/status/draft", operations },
  "Referral Code": { url: "api/referral/code", operations },
  "Referral History": {
    url: "api/referral/history",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Referral Codes Admin": {
    url: "api/admin/referral/codes",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Referral Events Admin": {
    url: "api/admin/referral/events",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Educator Applications": { url: "api/admin/learning/educators", operations },
  Webinars: { url: "api/admin/learning/webinars", operations },
  Courses: { url: "api/admin/learning/courses", operations },
  "Course Modules": { url: "api/admin/learning/modules", operations },
  "Webinar Tickets": {
    url: "api/admin/learning/tickets",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Course Enrollments": {
    url: "api/admin/learning/enrollments",
    operations: { ...operations, create: false, update: false, delete: false },
  },
  "Privacy Policy": {
    url: "api/privacy-policy",
    operations: { ...operations, delete: false },
  },
  "Terms & Conditions": {
    url: "api/terms-and-conditions",
    operations: { ...operations, delete: false },
  },
  "Refund & Cancellation": {
    url: "api/refund-and-cancellation",
    operations: { ...operations, delete: false },
  },
  Banner: { url: "api/banners", operations },
  "FAQ Category": { url: "api/faqcategory", operations },
  FAQs: { url: "api/faq", operations },
  "Blog Category": { url: "api/blog-categories", operations },
  Blog: { url: "api/blogs", operations },
  "Offers & Announcements": { url: "api/offers", operations },
  "SEO Meta": { url: "api/seo", operations },

  // Web CMS Management
  "Web CMS Reviews": { url: "api/admin/web/reviews/all", operations },
  "Web CMS FAQs": { url: "api/admin/web/faqs/all", operations },
  "Web CMS Blogs": { url: "api/admin/web/blogs/all", operations },
  "Web CMS About Us": { url: "api/admin/web/about-us/all", operations },
  "Web CMS Founder": { url: "api/admin/web/founders/all", operations },
  "Web CMS Features": { url: "api/admin/web/features/all", operations },
  "Web CMS Hero Section": { url: "api/admin/web/hero", operations },
  "Web CMS Enquiry": { url: "api/admin/enquiry/all", operations },
  "Web CMS Contact": { url: "api/admin/contact/all", operations },
  
  // Subscription Management
  SubscriptionPlan: { url: "api/admin/subscription-plans/plans", operations },
};
