/* -------------------- ICON IMPORTS -------------------- */
import {
  FaUser,
  FaTags,
  FaHome,
  FaUsers,
  FaHeadset,
  FaUserTag,
  FaUsersCog,
  FaBuilding,
  FaCheckCircle,
  FaTimesCircle,
  // FaChalkboardTeacher,
  FaFileAlt,
  FaImages,
  FaQuestionCircle,
  FaFolderOpen,
  FaBlog,
  FaVideo,
  FaBullhorn,
  FaSearch,
  FaGamepad,
  FaGift,
  FaCoins,
  FaHistory,
  FaChartLine,
  // FaHandshake,
  // FaTruckLoading,
  // FaCalendarCheck,
  // FaClipboardCheck,
  // FaFileInvoiceDollar,
  // FaTasks,
  // FaStore,
  // FaSitemap,
  // FaLayerGroup,
  // FaShoppingCart,
  // FaReceipt,
  // FaFileAlt,
  // FaIndustry,
  // FaRegClock,
  FaTicketAlt,
  FaEnvelope,
  FaComment,
  // FaClipboard,
} from "react-icons/fa";

import {
  MdBlock,
  MdPending,
  MdOutlineMap,
  MdManageAccounts,
  MdOutlineSupportAgent,
  MdOutlineLocalPostOffice,
} from "react-icons/md";

import { RiKey2Line } from "react-icons/ri";
import { IoIosNotifications } from "react-icons/io";
import { GiEarthAsiaOceania } from "react-icons/gi";
import { HiOutlineBuildingOffice2 } from "react-icons/hi2";

/* -------------------- SIDEBAR TABS -------------------- */
export const tabs = [
  /* -------------------- DASHBOARD -------------------- */
  {
    id: 100,
    icon: FaHome,
    label: "Executive Dashboard",
    href: "/dashboard",
    pageTitle: "Sales & Business Overview",
    permission: "viewDashboard",
    tabs: [],
  },

  {
    id: 1900,
    icon: FaHeadset,
    label: "Shoutouts",
    href: "",
    pageTitle: "Manage Shoutout Requests",
    permission: "shoutouts",
    tabs: [
      {
        id: 1901,
        icon: FaHeadset,
        label: "All Shoutouts",
        permission: "shoutoutsAll",
        pageTitle: "All Shoutout Requests",
        href: "/dashboard/shoutouts/all",
      },
      {
        id: 1902,
        icon: MdPending,
        label: "Pending",
        permission: "shoutoutsPending",
        pageTitle: "Pending Shoutouts",
        href: "/dashboard/shoutouts/pending",
      },
      {
        id: 1903,
        icon: FaCheckCircle,
        label: "Accepted",
        permission: "shoutoutsAccepted",
        pageTitle: "Accepted Shoutouts",
        href: "/dashboard/shoutouts/accepted",
      },
      {
        id: 1904,
        icon: FaCheckCircle,
        label: "Completed",
        permission: "shoutoutsCompleted",
        pageTitle: "Completed Shoutouts",
        href: "/dashboard/shoutouts/completed",
      },
      // {
      //   id: 1905,
      //   icon: FaTimesCircle,
      //   label: "Payment Pending",
      //   permission: "shoutoutsPaymentPending",
      //   pageTitle: "Payment Pending",
      //   href: "/dashboard/shoutouts/payment_pending",
      // },
      // {
      //   id: 1906,
      //   icon: FaTimesCircle,
      //   label: "Revisions",
      //   permission: "shoutoutsRevisions",
      //   pageTitle: "Revision Requested",
      //   href: "/dashboard/shoutouts/revision_requested",
      // },
      {
        id: 1907,
        icon: MdBlock,
        label: "Cancelled",
        permission: "shoutoutsCancelled",
        pageTitle: "Cancelled Shoutouts",
        href: "/dashboard/shoutouts/cancelled",
      },
      {
        id: 1908,
        icon: MdBlock,
        label: "Rejected",
        permission: "shoutoutsRejected",
        pageTitle: "Rejected Shoutouts",
        href: "/dashboard/shoutouts/rejected",
      },
    ],
  },

  {
    id: 3,
    icon: FaUsersCog,
    label: "User & Access Control",
    pageTitle: "User Roles & Permissions",
    permission: "accessControl",
    href: "",
    tabs: [
      {
        id: 32,
        icon: FaUsers,
        href: "/dashboard/employees",
        label: "Manage Employees",
        pageTitle: "Manage Employees",
        permission: "manageEmployees",
      },
      {
        id: 33,
        icon: MdManageAccounts,
        label: "Roles & Permissions",
        href: "/dashboard/role-management",
        pageTitle: "Role Management",
        permission: "roleManagement",
      },
    ],
  },
  {
    id: 1700,
    icon: FaGift,
    label: "Referrals",
    href: "",
    pageTitle: "Referral Insights",
    permission: "referrals",
    tabs: [
      {
        id: 1701,
        icon: FaGift,
        label: "Referral Codes",
        href: "/dashboard/referrals/codes",
        pageTitle: "Referral Codes",
        permission: "referralCodes",
      },
      {
        id: 1702,
        icon: FaUsers,
        label: "Referral Events",
        href: "/dashboard/referrals/events",
        pageTitle: "Referral Events",
        permission: "referralEvents",
      },
    ],
  },
  // {
  //   id: 1800,
  //   icon: FaChalkboardTeacher,
  //   label: "Learning & Webinars",
  //   href: "",
  //   pageTitle: "Educators & Content",
  //   permission: "learningModule",
  //   tabs: [
  //     {
  //       id: 1801,
  //       icon: FaChalkboardTeacher,
  //       label: "Educator Applications",
  //       href: "/dashboard/learning/educators",
  //       pageTitle: "Educator Applications",
  //       permission: "educatorApps",
  //     },
  //     {
  //       id: 1802,
  //       icon: FaGamepad,
  //       label: "Webinars",
  //       href: "/dashboard/learning/webinars",
  //       pageTitle: "Webinars",
  //       permission: "webinars",
  //     },
  //     {
  //       id: 1803,
  //       icon: FaHeadset,
  //       label: "Webinar Tickets",
  //       href: "/dashboard/learning/tickets",
  //       pageTitle: "Webinar Tickets",
  //       permission: "webinarTickets",
  //     },
  //     {
  //       id: 1804,
  //       icon: FaChalkboardTeacher,
  //       label: "Courses",
  //       href: "/dashboard/learning/courses",
  //       pageTitle: "Courses",
  //       permission: "courses",
  //     },
  //     {
  //       id: 1805,
  //       icon: FaChalkboardTeacher,
  //       label: "Course Modules",
  //       href: "/dashboard/learning/modules",
  //       pageTitle: "Course Modules",
  //       permission: "courseModules",
  //     },
  //     {
  //       id: 1806,
  //       icon: FaUsersCog,
  //       label: "Enrollments",
  //       href: "/dashboard/learning/enrollments",
  //       pageTitle: "Enrollments",
  //       permission: "courseEnrollments",
  //     },
  //   ],
  // },

  /* -------------------- = USER MANAGEMENT -------------------- */
  {
    id: 300,
    icon: FaUser,
    label: "User Management",
    href: "",
    pageTitle: "Manage App Users",
    permission: "userManagement",
    tabs: [
      {
        id: 301,
        icon: FaCheckCircle,
        label: "All Users",
        permission: "viewActiveUsers",
        pageTitle: "All Users",
        href: "/dashboard/user/all",
      },
      {
        id: 301,
        icon: FaCheckCircle,
        label: "Active Users",
        permission: "viewActiveUsers",
        pageTitle: "Active Users",
        href: "/dashboard/user/active",
      },
      // {
      //   id: 302,
      //   icon: MdPending,
      //   label: "Pending Verification",
      //   permission: "viewPendingVerificationUsers",
      //   pageTitle: "Users Pending Verification",
      //   href: "/dashboard/user/pending_verification",
      // },
      {
        id: 303,
        icon: FaTimesCircle,
        label: "Inactive Users",
        permission: "viewInactiveUsers",
        pageTitle: "Inactive Users",
        href: "/dashboard/user/inactive",
      },
      {
        id: 304,
        icon: MdBlock,
        label: "Suspended Users",
        permission: "viewSuspendedUsers",
        pageTitle: "Suspended Users",
        href: "/dashboard/user/suspended",
      },
    ],
  },

  /* -------------------- BRAND MANAGEMENT -------------------- */
  {
    id: 400,
    icon: FaBuilding,
    label: "Brand Management",
    href: "",
    pageTitle: "Manage Brand Accounts",
    permission: "brandManagement",
    tabs: [
      {
        id: 401,
        icon: FaCheckCircle,
        label: "All Brands",
        permission: "viewApprovedBrands",
        pageTitle: "All Brands",
        href: "/dashboard/brand/all",
      },
      {
        id: 401,
        icon: FaCheckCircle,
        label: "Approved Brands",
        permission: "viewApprovedBrands",
        pageTitle: "Approved Brand Accounts",
        href: "/dashboard/brand/approved",
      },
      {
        id: 402,
        icon: MdPending,
        label: "Pending Brands",
        permission: "viewPendingBrands",
        pageTitle: "Pending Brand Applications",
        href: "/dashboard/brand/pending",
      },
      {
        id: 403,
        icon: FaTimesCircle,
        label: "Rejected Brands",
        permission: "viewRejectedBrands",
        pageTitle: "Rejected Brand Applications",
        href: "/dashboard/brand/rejected",
      },
      {
        id: 404,
        icon: MdBlock,
        label: "Suspended Brands",
        permission: "viewSuspendedBrands",
        pageTitle: "Suspended Brand Accounts",
        href: "/dashboard/brand/suspended",
      },
    ],
  },

  /* -------------------- INFLUENCER MANAGEMENT -------------------- */
  {
    id: 500,
    icon: FaUserTag,
    label: "Influencer Management",
    href: "",
    pageTitle: "Manage Influencer Accounts",
    permission: "influencerManagement",
    tabs: [
      {
        id: 505,
        icon: FaCheckCircle,
        label: "Private Creator Leads",
        permission: "viewApprovedInfluencers",
        pageTitle: "Private Creator Leads",
        href: "/dashboard/influencer/leads",
      },
      {
        id: 501,
        icon: FaCheckCircle,
        label: "All Influencers",
        permission: "viewApprovedInfluencers",
        pageTitle: "All Influencers",
        href: "/dashboard/influencer/all",
      },
      {
        id: 501,
        icon: FaCheckCircle,
        label: "Approved Influencers",
        permission: "viewApprovedInfluencers",
        pageTitle: "Approved Influencers",
        href: "/dashboard/influencer/approved",
      },
      {
        id: 502,
        icon: MdPending,
        label: "Pending Influencers",
        permission: "viewPendingInfluencers",
        pageTitle: "Pending Influencer Applications",
        href: "/dashboard/influencer/pending",
      },
      {
        id: 503,
        icon: FaTimesCircle,
        label: "Rejected Influencers",
        permission: "viewRejectedInfluencers",
        pageTitle: "Rejected Influencer Applications",
        href: "/dashboard/influencer/rejected",
      },
      {
        id: 504,
        icon: MdBlock,
        label: "Suspended Influencers",
        permission: "viewSuspendedInfluencers",
        pageTitle: "Suspended Influencer Accounts",
        href: "/dashboard/influencer/suspended",
      },
    ],
  },

  /* -------------------- VIDEOGRAPHER MANAGEMENT -------------------- */
  {
    id: 560,
    icon: FaVideo,
    label: "Videographer Management",
    href: "",
    pageTitle: "Manage Videographer Accounts",
    permission: "videographerManagement",
    tabs: [
      {
        id: 561,
        icon: FaCheckCircle,
        label: "All Videographers",
        permission: "viewApprovedVideographers",
        pageTitle: "All Videographers",
        href: "/dashboard/videographer/all",
      },
      {
        id: 562,
        icon: FaCheckCircle,
        label: "Approved Videographers",
        permission: "viewApprovedVideographers",
        pageTitle: "Approved Videographers",
        href: "/dashboard/videographer/approved",
      },
      {
        id: 563,
        icon: MdPending,
        label: "Pending Videographers",
        permission: "viewPendingVideographers",
        pageTitle: "Pending Videographer Applications",
        href: "/dashboard/videographer/pending",
      },
      {
        id: 564,
        icon: FaTimesCircle,
        label: "Rejected Videographers",
        permission: "viewRejectedVideographers",
        pageTitle: "Rejected Videographer Applications",
        href: "/dashboard/videographer/rejected",
      },
      {
        id: 565,
        icon: MdBlock,
        label: "Suspended Videographers",
        permission: "viewSuspendedVideographers",
        pageTitle: "Suspended Videographer Accounts",
        href: "/dashboard/videographer/suspended",
      },
      {
        id: 566,
        icon: FaChartLine,
        label: "Analytics",
        permission: "videographerAnalytics",
        pageTitle: "Videographer Analytics",
        href: "/dashboard/videographer/analytics",
      },
    ],
  },

  /* -------------------- EDUCATOR MANAGEMENT -------------------- */
  // {
  //   id: 600,
  //   icon: FaChalkboardTeacher,
  //   label: "Educator Management",
  //   href: "",
  //   pageTitle: "Manage Educator Accounts",
  //   permission: "educatorManagement",
  //   tabs: [
  //     {
  //       id: 601,
  //       icon: FaCheckCircle,
  //       label: "All Educators",
  //       permission: "viewApprovedEducators",
  //       pageTitle: "All Educators",
  //       href: "/dashboard/educator/all",
  //     },
  //     {
  //       id: 601,
  //       icon: FaCheckCircle,
  //       label: "Approved Educators",
  //       permission: "viewApprovedEducators",
  //       pageTitle: "Approved Educators",
  //       href: "/dashboard/educator/approved",
  //     },
  //     {
  //       id: 602,
  //       icon: MdPending,
  //       label: "Pending Educators",
  //       permission: "viewPendingEducators",
  //       pageTitle: "Pending Educator Applications",
  //       href: "/dashboard/educator/pending",
  //     },
  //     {
  //       id: 603,
  //       icon: FaTimesCircle,
  //       label: "Rejected Educators",
  //       permission: "viewRejectedEducators",
  //       pageTitle: "Rejected Educator Applications",
  //       href: "/dashboard/educator/rejected",
  //     },
  //     {
  //       id: 604,
  //       icon: MdBlock,
  //       label: "Suspended Educators",
  //       permission: "viewSuspendedEducators",
  //       pageTitle: "Suspended Educator Accounts",
  //       href: "/dashboard/educator/suspended",
  //     },
  //   ],
  // },

  /* -------------------- CONTENT MANAGEMENT -------------------- */
  {
    id: 1200,
    icon: FaFileAlt,
    label: "Content Management",
    href: "",
    pageTitle: "Manage Site Content",
    permission: "contentManagement",
    tabs: [
      {
        id: 1201,
        icon: FaFileAlt,
        label: "Privacy & Data Protection",
        href: "/dashboard/cms/privacy-policy",
        pageTitle: "Privacy & Data Protection",
        permission: "managePrivacyPolicy",
      },
      {
        id: 1202,
        icon: FaFileAlt,
        label: "Terms of Service",
        href: "/dashboard/cms/terms-and-conditions",
        pageTitle: "Terms of Service",
        permission: "manageTerms",
      },
      {
        id: 1203,
        icon: FaFileAlt,
        label: "Refund & Cancellation Policy",
        href: "/dashboard/cms/refund-and-cancellation",
        pageTitle: "Refund & Cancellation Policy",
        permission: "manageRefundPolicy",
      },
      {
        id: 1204,
        icon: FaImages,
        label: "Site Banners & Hero",
        href: "/dashboard/cms/banners",
        pageTitle: "Banner Management",
        permission: "manageBanners",
      },
      {
        id: 1205,
        icon: FaQuestionCircle,
        label: "FAQs & Help",
        href: "/dashboard/cms/faqs",
        pageTitle: "FAQs & Help",
        permission: "manageFaqs",
      },
      {
        id: 1206,
        icon: FaFolderOpen,
        label: "FAQ Categories",
        href: "/dashboard/cms/faq-categories",
        pageTitle: "FAQ Categories",
        permission: "manageFaqCategories",
      },
      {
        id: 1207,
        icon: FaFolderOpen,
        label: "Blog Categories",
        href: "/dashboard/cms/blog-categories",
        pageTitle: "Blog Categories",
        permission: "manageBlogCategories",
      },
      {
        id: 1208,
        icon: FaBlog,
        label: "Editorial Blogs",
        href: "/dashboard/cms/blogs",
        pageTitle: "Editorial Blogs",
        permission: "manageBlogs",
      },
      {
        id: 1209,
        icon: FaBullhorn,
        label: "Offers / Announcements",
        href: "/dashboard/cms/offers",
        pageTitle: "Offers & Announcements",
        permission: "manageOffers",
      },
      {
        id: 1210,
        icon: FaSearch,
        label: "SEO Meta Library",
        href: "/dashboard/cms/seo",
        pageTitle: "SEO Meta Details",
        permission: "manageSeo",
      },
      {
        id: 1211,
        icon: FaFileAlt,
        label: "Web CMS",
        href: "",
        pageTitle: "Website Content Management",
        permission: "manageWebCms",
        tabs: [
          {
            id: 12111,
            icon: FaQuestionCircle,
            label: "Reviews",
            href: "/dashboard/cms/web-cms/reviews",
            pageTitle: "Manage Reviews",
            permission: "manageWebCmsReviews",
          },
          {
            id: 12112,
            icon: FaQuestionCircle,
            label: "FAQs",
            href: "/dashboard/cms/web-cms/faqs",
            pageTitle: "Manage FAQs",
            permission: "manageWebCmsFaqs",
          },
          {
            id: 12113,
            icon: FaBlog,
            label: "Blogs",
            href: "/dashboard/cms/web-cms/blogs",
            pageTitle: "Manage Blogs",
            permission: "manageWebCmsBlogs",
          },
          {
            id: 12114,
            icon: FaFileAlt,
            label: "About Us",
            href: "/dashboard/cms/web-cms/about-us",
            pageTitle: "Manage About Us",
            permission: "manageWebCmsAboutUs",
          },
          {
            id: 12115,
            icon: FaUser,
            label: "Founder",
            href: "/dashboard/cms/web-cms/founder",
            pageTitle: "Manage Founder",
            permission: "manageWebCmsFounder",
          },
          {
            id: 12116,
            icon: FaBullhorn,
            label: "Features",
            href: "/dashboard/cms/web-cms/features",
            pageTitle: "Manage Features",
            permission: "manageWebCmsFeatures",
          },
          {
            id: 12119,
            icon: FaHome,
            label: "Hero Section",
            href: "/dashboard/cms/web-cms/hero",
            pageTitle: "Manage Hero Section",
            permission: "manageWebCmsHero",
          },
          {
            id: 12117,
            icon: FaEnvelope,
            label: "Enquiries",
            href: "/dashboard/cms/web-cms/enquiry",
            pageTitle: "Manage Enquiries",
            permission: "manageWebCmsEnquiry",
          },
          {
            id: 12118,
            icon: FaComment,
            label: "Contact Messages",
            href: "/dashboard/cms/web-cms/contact",
            pageTitle: "Manage Contact Messages",
            permission: "manageWebCmsContact",
          },
        ],
      },
    ],
  },

  /* -------------------- REWARDS & GAMIFICATION -------------------- */
  {
    id: 1500,
    icon: FaGamepad,
    label: "Rewards & Play",
    href: "",
    pageTitle: "Reward Engine",
    permission: "rewardEngine",
    tabs: [
      {
        id: 1500,
        icon: FaChartLine,
        label: "Rewards Overview",
        href: "/dashboard/rewards/overview",
        pageTitle: "Rewards Overview",
        permission: "rewardOverview",
      },
      {
        id: 1501,
        icon: FaCoins,
        label: "Wallets",
        href: "/dashboard/rewards/wallets",
        pageTitle: "Reward Wallets",
        permission: "rewardWallets",
      },
      {
        id: 1502,
        icon: FaHistory,
        label: "Transactions",
        href: "/dashboard/rewards/transactions",
        pageTitle: "Reward Transactions",
        permission: "rewardTransactions",
      },
      {
        id: 1506,
        icon: FaCoins,
        label: "Withdrawals",
        href: "/dashboard/rewards/withdrawals",
        pageTitle: "Withdrawal Requests",
        permission: "rewardWithdrawals",
      },
      {
        id: 1503,
        icon: FaGamepad,
        label: "Game Rounds",
        href: "/dashboard/rewards/game-rounds",
        pageTitle: "Game Rounds",
        permission: "rewardGameRounds",
      },
      // {
      //   id: 1504,
      //   icon: FaGift,
      //   label: "Voucher Catalog",
      //   href: "/dashboard/rewards/vouchers",
      //   pageTitle: "Voucher Catalog",
      //   permission: "rewardVouchers",
      // },
      // {
      //   id: 1505,
      //   icon: FaBullhorn,
      //   label: "Redemptions",
      //   href: "/dashboard/rewards/redemptions",
      //   pageTitle: "Voucher Redemptions",
      //   permission: "rewardRedemptions",
      // },
    ],
  },
  {
    id: 1600,
    icon: FaBullhorn,
    label: "Campaigns",
    href: "",
    pageTitle: "Campaign Management",
    permission: "campaigns",
    tabs: [
      {
        id: 1601,
        icon: FaChartLine,
        label: "Campaign Overview",
        href: "/dashboard/campaigns/overview",
        pageTitle: "Campaign Overview",
        permission: "campaignOverview",
      },
      {
        id: 1602,
        icon: FaGift,
        label: "Manage Campaigns",
        href: "/dashboard/campaigns/manage",
        pageTitle: "Manage Campaigns",
        permission: "campaignManage",
      },

      {
        id: 1604,
        icon: FaCheckCircle,
        label: "Active Campaigns",
        href: "/dashboard/campaigns/active",
        pageTitle: "Active Campaigns",
        permission: "campaignManage",
      },
      {
        id: 1605,
        icon: MdPending,
        label: "Pending Campaigns",
        href: "/dashboard/campaigns/pending",
        pageTitle: "Pending Campaigns",
        permission: "campaignManage",
      },
      {
        id: 1606,
        icon: FaTimesCircle,
        label: "Cancelled Campaigns",
        href: "/dashboard/campaigns/cancelled",
        pageTitle: "Cancelled Campaigns",
        permission: "campaignManage",
      },
      {
        id: 1607,
        icon: FaCheckCircle,
        label: "Completed Campaigns",
        href: "/dashboard/campaigns/completed",
        pageTitle: "Completed Campaigns",
        permission: "campaignManage",
      },
      {
        id: 1603,
        icon: FaUsersCog,
        label: "Assignments",
        href: "/dashboard/campaigns/assignments",
        pageTitle: "Campaign Assignments",
        permission: "campaignAssignments",
      },
      // {
      //   id: 1608,
      //   icon: FaFolderOpen,
      //   label: "Draft Campaigns",
      //   href: "/dashboard/campaigns/draft",
      //   pageTitle: "Draft Campaigns",
      //   permission: "campaignManage",
      // },
      // {
      //   id: 1609,
      //   icon: FaHandshake,
      //   label: "Barter Campaigns",
      //   href: "/dashboard/campaigns/barter",
      //   pageTitle: "Barter Campaigns",
      //   permission: "campaignManage",
      // },
      // {
      //   id: 1610,
      //   icon: FaTruckLoading,
      //   label: "Shipments",
      //   href: "/dashboard/campaigns/shipments",
      //   pageTitle: "Campaign Shipments",
      //   permission: "campaignManage",
      // },
    ],
  },
  {
    id: 1620,
    icon: FaHistory,
    label: "Transactions",
    href: "",
    pageTitle: "Payment Transactions",
    permission: "transactions",
    tabs: [
      {
        id: 1621,
        icon: FaHistory,
        label: "Payment Transactions",
        href: "/dashboard/transactions",
        pageTitle: "Payment Transactions",
        permission: "transactions",
      },
      
      
    ],
  },
  {
    id: 1650,
    icon: FaCoins,
    label: "Pricing Settings",
    href: "",
    pageTitle: "Global Pricing Configuration",
    permission: "platformSettings",
    tabs: [
      {
        id: 1651,
        icon: FaCoins,
        label: "Global Pricing",
        href: "/dashboard/settings/platform-pricing",
        pageTitle: "Global Pricing Settings",
        permission: "platformPricing",
      },
    ],
  },

  /* -------------------- SUBSCRIPTION MANAGEMENT -------------------- */
  {
    id: 1700,
    icon: FaTicketAlt,
    label: "Subscription Plans",
    href: "/dashboard/subscriptions",
    pageTitle: "Manage Subscription Plans",
    permission: "subscriptionManagement",
    tabs: [],
  },

  // /* -------------------- SUPPORT & HELPDESK -------------------- */
  {
    id: 1300,
    icon: FaHeadset,
    label: "Support & Helpdesk",
    pageTitle: "Customer Support",
    permission: "supportModule",
    href: "",
    tabs: [
      {
        id: 1301,
        icon: FaTicketAlt,
        label: "Support Tickets",
        href: "/dashboard/support",
        pageTitle: "View All Tickets",
        permission: "viewSupportTickets",
      },
      {
        id: 1302,
        icon: IoIosNotifications,
        label: "Notifications",
        href: "/dashboard/notifications",
        pageTitle: "Notification Center",
        permission: "viewNotifications",
      },
      {
        id: 1304,
        icon: FaComment,
        label: "Live Chat",
        href: "/dashboard/chat",
        pageTitle: "Conversation Archive",
        permission: "viewSupportTickets",
      },
      {
        id: 1303,
        icon: FaHeadset,
        label: "Support Agents",
        href: "/dashboard/agents",
        pageTitle: "Manage Support Team",
        permission: "manageSupportAgents",
      },
    ],
  },

  // /* -------------------- SYSTEM RECORDS -------------------- */
  {
    id: 1400,
    icon: MdManageAccounts,
    label: "System Records",
    href: "",
    pageTitle: "System Management",
    permission: "accessSystemRecords",
    tabs: [
      {
        id: 1401,
        icon: RiKey2Line,
        label: "OTP Logs",
        href: "/dashboard/otp-logs",
        pageTitle: "OTP History",
        permission: "viewOtpLogs",
      },
      {
        id: 1402,
        icon: GiEarthAsiaOceania,
        label: "Manage Countries",
        href: "/dashboard/countries",
        pageTitle: "Country Management",
        permission: "manageCountries",
      },
      {
        id: 1403,
        icon: MdOutlineMap,
        label: "Manage States",
        href: "/dashboard/states",
        pageTitle: "State Management",
        permission: "manageStates",
      },
      {
        id: 1404,
        icon: HiOutlineBuildingOffice2,
        label: "Manage Cities",
        href: "/dashboard/cities",
        pageTitle: "City Management",
        permission: "manageCities",
      },
      {
        id: 1405,
        icon: MdOutlineLocalPostOffice,
        label: "Manage Pincodes",
        href: "/dashboard/pincodes",
        pageTitle: "Pincode Management",
        permission: "managePincodes",
      },
      {
        id: 1406,
        icon: FaBuilding,
        label: "Bank Master",
        href: "/dashboard/banks",
        pageTitle: "Bank Management",
        permission: "manageBanks",
      },
      {
        id: 1407,
        icon: MdOutlineSupportAgent,
        label: "Abuse Reports",
        href: "/dashboard/reports",
        pageTitle: "User-Reported Content",
        permission: "manageAbuseReports",
      },
    ],
  },
];

/* -------------------- TYPES & HELPERS -------------------- */

type TabItem = {
  id: number;
  icon: any;
  href: string;
  label: string;
  tabs?: TabItem[];
  pageTitle: string;
  permission: string;
};

export const reverseFormatPermission = (
  formattedPermission: string,
): string => {
  return formattedPermission
    .replace(/\s+/g, "")
    .replace(/^\w/, (str) => str.toLowerCase());
};

export const flattenTabs = (tabList: TabItem[]): TabItem[] => {
  const flatList: TabItem[] = [];

  const formatPermission = (permission: string): string => {
    return permission
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toLowerCase())
      .trim()
      .replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const recurse = (tabs: TabItem[], parent?: string) => {
    for (const tab of tabs) {
      const permission = formatPermission(tab.permission);
      const { tabs: nested, ...rest } = tab;

      if (nested && nested.length > 0) recurse(nested, tab.label);
      else
        flatList.push({
          ...rest,
          permission,
          ...(parent ? { parent } : {}),
        });
    }
  };

  recurse(tabList);
  return flatList;
};

export const combineParentTabs = (tabList: TabItem[]): TabItem[] => {
  const combinedList: TabItem[] = [];

  tabList.forEach((tab: any) => {
    if (tab.parent) {
      let parentTab = combinedList.find((item) => item.label === tab.parent);

      if (!parentTab) {
        parentTab = {
          id: Date.now(),
          icon: tab.icon,
          label: tab.parent,
          href: "",
          tabs: [],
          pageTitle: `${tab.parent} Overview`,
          permission: tab.parent,
        };
        combinedList.push(parentTab);
      }

      parentTab.tabs?.push({
        id: tab.id,
        label: tab.label,
        href: tab.href,
        pageTitle: tab.pageTitle,
        permission: tab.permission,
        icon: tab.icon || FaTags,
      });
    } else {
      combinedList.push({
        id: tab.id,
        label: tab.label,
        href: tab.href,
        pageTitle: tab.pageTitle,
        permission: tab.permission,
        icon: tab.icon || FaTags,
      });
    }
  });

  return combinedList;
};
