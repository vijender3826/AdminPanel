import Userform from "../forms/Userform";
import BlogForm from "../forms/BlogForm";
import CityForm from "../forms/CityForm";
import AdminForm from "../forms/Adminform";
import StateForm from "../forms/StateForm";

import BannerForm from "../forms/BannerForm";
import BankForm from "../forms/BankForm";
import Couponform from "../forms/Couponform";
import DoctorForm from "../forms/DoctorForm";
import FAQCatForm from "../forms/FAQCatForm";
import ReviewForm from "../forms/ReviewForm";
import ManageRoleForm from "../crud/Roleform";
import BlogCatForm from "../forms/BlogCatForm";
import PincodeForm from "../forms/PincodeForm";
import CountryForm from "../forms/CountryForm";
import PrivacyForm from "../forms/PrivacyForm";
import CategoryForm from "../forms/CategoryForm";
import BrandForm from "../crud/product/BrandForm";
import AgentForm from "../forms/HelpDeskAgentModal";
import DepartmentForm from "../forms/DepartmentForm";
import SubCategoryForm from "../forms/SubCategoryForm";
import TestimonialForm from "../forms/TestimonialForm";
import ProductTypeForm from "../forms/ProductTypeForm";
import EditHelpDeskUser from "../forms/EditHelpDeskUser";
import ConfirmationModal from "../crud/ConfirmationModal";
import AdvancedBulkUploadComponent from "./BulkUploadComponent";
import SubChildCategoryForm from "../forms/SubChildCategoryForm";
import UnitForm from "../forms/UnitForm";
import GroupForm from "../forms/GroupForm";
import OrderForm from "../forms/OrderForm";
import BeatPlanForm from "../forms/BeatPlanForm";
import QuestionForm from "../forms/QuestionForm";
import HeadquarterForm from "../forms/HeadquarterForm";
import OrderSchemeForm from "../forms/OrderSchemeForm";
import ProductModelForm from "../forms/ProductModelForm";
import VisitOutcomeForm from "../forms/VisitOutcomeForm";
import SalesNetworkForm from "../forms/SalesNetworkForm";
import SplitDispatchForm from "../orders/SplitDispatchForm";
import ItemMasterGroupForm from "../forms/ItemMasterGroupForm";
import UserActiveform from "../forms/UserActiveform";
import Brand_approvedForm from "../forms/Brand_approvedForm";
import UserInActiveform from "../forms/UserInActiveform";
import Influencer_approvedForm from "../forms/Influencer_approvedForm";
import EducatorForm from "../forms/EducatorForm";
import SEOForm from "../forms/SEOForm";
import FAQForm from "../forms/FAQForm";
import OfferForm from "../forms/OfferForm";
import WalletAdjustForm from "../forms/WalletAdjustForm";
import VoucherCatalogForm from "../forms/VoucherCatalogForm";
import CampaignForm from "../forms/CampaignForm";
import CampaignAssignmentForm from "../forms/CampaignAssignmentForm";
import WebinarForm from "../forms/WebinarForm";
import CourseForm from "../forms/CourseForm";
import CourseModuleForm from "../forms/CourseModuleForm";
import EducatorApplicationForm from "../forms/EducatorApplicationForm";
import VideographerForm from "../forms/VideographerForm";
import WebCMSReviewForm from "../forms/WebCMSReviewForm";
import WebCMSFaqForm from "../forms/WebCMSFaqForm";
import WebCMSBlogForm from "../forms/WebCMSBlogForm";
import WebCMSAboutUsForm from "../forms/WebCMSAboutUsForm";
import WebCMSFounderForm from "../forms/WebCMSFounderForm";
import WebCMSFeatureForm from "../forms/WebCMSFeatureForm";
import WebCMSHeroForm from "../crud/WebCMSHeroForm";
import WebCMSEnquiryForm from "../forms/WebCMSEnquiryForm";
import WebCMSContactForm from "../forms/WebCMSContactForm";
import SubscriptionPlanForm from "../forms/SubscriptionPlanForm";
import WithdrawalRequestForm from "../forms/WithdrawalRequestForm";

interface FormRendererProps {
  data: any;
  onClose?: any;
  formType: string;
  setPaginate?: any;
  setFilteredData?: any;
  refreshData?: () => Promise<void> | void;
}

const FormRenderer: React.FC<FormRendererProps> = (props: any) => {
  switch (props.formType) {
    case "Banner":
      return <BannerForm {...props} />;
    case "Bank":
      return <BankForm {...props} />;
    case "Agent":
      return <AgentForm {...props} />;
    case "Customer Support":
      return <EditHelpDeskUser {...props} />;
    case "Product Type":
      return <ProductTypeForm {...props} />;
    case "Import":
      return <AdvancedBulkUploadComponent {...props} />;
    case "Privacy Policy":
      return <PrivacyForm {...props} />;
    case "Terms & Conditions":
      return <PrivacyForm {...props} />;
    case "FAQs":
      return <FAQForm {...props} />;
    case "Refund & Cancellation":
      return <PrivacyForm {...props} />;
    case "Doctors":
      return <DoctorForm {...props} />;
    case "Departments":
      return <DepartmentForm {...props} />;
    case "Country":
      return <CountryForm {...props} />;
    case "Headquarters":
      return <HeadquarterForm {...props} />;
    case "Sales Persons":
      return <SalesNetworkForm {...props} networkRole="sales-person" />;
    case "Distributors":
      return <SalesNetworkForm {...props} networkRole="distributors" />;
    case "Dealers":
      return <SalesNetworkForm {...props} networkRole="dealers" />;
    case "Consumers":
      return <SalesNetworkForm {...props} networkRole="consumers" />;
    case "Carpenters":
      return <SalesNetworkForm {...props} networkRole="carpenters" />;
    case "Workshop Owners":
      return <SalesNetworkForm {...props} networkRole="workshop-owners" />;
    case "Pincodes":
      return <PincodeForm {...props} />;
    case "State":
      return <StateForm {...props} />;
    case "City":
      return <CityForm {...props} />;
    case "Blog":
      return <BlogForm {...props} />;
    case "Blog Category":
      return <BlogCatForm {...props} />;
    case "FAQ Category":
      return <FAQCatForm {...props} />;
    case "Coupon":
      return <Couponform {...props} />;
    case "Employee":
      return <AdminForm {...props} />;
    case "User":
      return <Userform {...props} />;
    case "User_admin":
      return <Userform {...props} />;
    case "Active User":
      return <UserActiveform {...props} />;
    case "User_inactive":
      return <UserInActiveform {...props} />;
    case "User_suspended":
    case "User_pending_verification":
      return <UserInActiveform {...props} />;
    case "Brand_admin":
      return <Brand_approvedForm {...props} />;
    case "Brand_approved":
    case "Brand_Pending":
    case "Brand_pending":
    case "Brand_rejected":
    case "Brand_suspended":
      return <Brand_approvedForm {...props} />;
    case "Influencer_approved":
    case "Influencer_admin":
    case "Influencer_pending":
    case "Influencer_rejected":
    case "Influencer_suspended":
      return <Influencer_approvedForm {...props} />;
    case "Educator_approved":
    case "Educator_admin":
    case "Educator_pending":
    case "Educator_rejected":
    case "Educator_suspended":
      return <EducatorForm {...props} />;
    case "Educator Applications":
      return <EducatorApplicationForm {...props} />;
    case "Beat Plan":
      return <BeatPlanForm {...props} />;
    case "Daily Visit":
    case "Visit Log":
      return <VisitOutcomeForm {...props} />;
    case "Group Management":
      return <GroupForm {...props} />;
    case "Order":
      return <OrderForm {...props} />;
    case "Split Dispatch":
      return <SplitDispatchForm {...props} />;
    case "Pending Dispatch":
      return <SplitDispatchForm {...props} />;
    case "Order Scheme":
      return <OrderSchemeForm {...props} />;
    case "Question":
      return <QuestionForm {...props} />;
    case "Item Master Group":
      return <ItemMasterGroupForm {...props} />;
    case "Product":
      return <ProductModelForm {...props} />;
    case "Testimonial":
      return <TestimonialForm {...props} />;
    case "Category":
      return <CategoryForm {...props} />;
    case "Unit Management":
      return <UnitForm {...props} />;
    case "Sub Categories":
      return <SubCategoryForm {...props} />;
    case "Brand":
      return <BrandForm {...props} />;
    case "SEO Meta":
      return <SEOForm {...props} />;
    case "Offers & Announcements":
      return <OfferForm {...props} />;
    case "Reward Wallets":
      return <WalletAdjustForm {...props} />;
    case "Voucher Catalog":
      return <VoucherCatalogForm {...props} />;
    case "Campaigns":
      return <CampaignForm {...props} />;
    case "Campaign_active":
    case "Campaign_pending":
    case "Campaign_completed":
    case "Campaign_cancelled":
    case "Campaign_draft":
      return <CampaignForm {...props} />;
    case "Campaign Assignments":
      return <CampaignAssignmentForm {...props} />;
    case "Videographer_admin":
    case "Videographer_pending":
    case "Videographer_approved":
    case "Videographer_rejected":
    case "Videographer_suspended":
      return <VideographerForm {...props} />;
    case "Webinars":
      return <WebinarForm {...props} />;
    case "Courses":
      return <CourseForm {...props} />;
    case "Course Modules":
      return <CourseModuleForm {...props} />;
    case "Review":
      return <ReviewForm {...props} />;
    case "Sub Child Categories":
      return <SubChildCategoryForm {...props} />;
    case "Delete":
      return <ConfirmationModal {...props} />;
    case "Role":
      return <ManageRoleForm {...props} />;
    case "Web CMS Reviews":
      return <WebCMSReviewForm {...props} />;
    case "Web CMS FAQs":
      return <WebCMSFaqForm {...props} />;
    case "Web CMS Blogs":
      return <WebCMSBlogForm {...props} />;
    case "Web CMS About Us":
      return <WebCMSAboutUsForm {...props} />;
    case "Web CMS Founder":
      return <WebCMSFounderForm {...props} />;
    case "Web CMS Features":
      return <WebCMSFeatureForm {...props} />;
    case "Web CMS Hero Section":
      return <WebCMSHeroForm {...props} />;
    case "Web CMS Enquiry":
      return <WebCMSEnquiryForm {...props} />;
    case "Web CMS Contact":
      return <WebCMSContactForm {...props} />;
    case "SubscriptionPlan":
      return <SubscriptionPlanForm {...props} />;
    case "Withdrawal Requests":
      return <WithdrawalRequestForm {...props} />;
    default:
      return <div>No Form Exist</div>;
  }
};

export default FormRenderer;
