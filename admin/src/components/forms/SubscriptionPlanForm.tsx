"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import { subscriptionPlanType } from "@/components/formTypes/subscriptionType";
import { populateFormData, populateFormFields } from "@/hooks/general";

interface SubscriptionPlanFormProps {
  data?: any;
  onClose?: () => void;
  formType: string;
  setPaginate?: (data: any) => void;
  setFilteredData?: (data: any) => void;
}

const SubscriptionPlanForm: React.FC<SubscriptionPlanFormProps> = (props) => {
  const { data, formType } = props;
  const [submitting, setSubmitting] = useState(false);

  const defaultValues = data?._id
    ? populateFormData(subscriptionPlanType, data)
    : {
        status: "active",
        isVisible: true,
        showOnWebsite: true,
        isDefault: false,
        canApplyToCampaigns: true,
        canEditProfile: true,
        billingCycle: "monthly",
        price: 0,
        durationDays: 30,
      };

  const formField = data?._id
    ? populateFormFields(subscriptionPlanType, data)
    : subscriptionPlanType;

  const [formData, setFormData] = useState<any>(defaultValues);

  const refreshListing = async (url: string) => {
    try {
      const response: any = await Fetch(url, {}, 5000, true, false);
      if (response?.success) {
        const result =
          response?.data?.result ??
          (Array.isArray(response?.data) ? response.data : undefined);
        if (Array.isArray(result)) props?.setFilteredData?.(result);
        if (response?.data?.pagination) {
          props?.setPaginate?.(response?.data?.pagination);
        }
      }
    } catch (error) {
      console.log("Error refreshing subscription plan listing:", error);
    }
  };

  const makeApiCall = async (updatedData: any) => {
    const url = endpoints[formType]?.url;
    if (!url) return toast.error("Missing endpoint for this form.");

    try {
      setSubmitting(true);

      // Ensure boolean values are correctly set
      const payload = {
        ...updatedData,
        status: updatedData?.status || "active",
        isVisible: updatedData?.isVisible ?? true,
        showOnWebsite: updatedData?.showOnWebsite ?? true,
        isDefault: updatedData?.isDefault ?? false,
        canApplyToCampaigns: updatedData?.canApplyToCampaigns ?? true,
        canEditProfile: updatedData?.canEditProfile ?? true,
        canSetCustomRates: updatedData?.canSetCustomRates ?? false,
        canAccessAnalytics: updatedData?.canAccessAnalytics ?? false,
        premiumSupport: updatedData?.premiumSupport ?? false,
      };

      const response: any = data?._id
        ? await Put(`${url}/${data._id}`, payload)
        : await Post(url, payload);

      if (response?.success) {
        toast.success(
          data?._id
            ? "Subscription plan updated successfully!"
            : "Subscription plan created successfully!"
        );
        await refreshListing(url);
        props.onClose?.();
      } else {
        toast.error(response?.message || "Something went wrong!");
      }
    } catch (error) {
      console.log("Error submitting subscription form:", error);
      toast.error("Error submitting form. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-black flex items-center gap-2">
            {data?._id ? "Edit Subscription Plan" : "Create Subscription Plan"}
          </h1>
          <p className="text-gray-500 text-sm flex items-center gap-1">
            Please fill out all required fields before submitting.
          </p>
        </div>
      </div>
      <DynamicForm
        returnAs="object"
        fields={formField}
        formData={formData}
        submitting={submitting}
        onClose={props?.onClose}
        setFormData={setFormData}
        makeApiCall={makeApiCall}
      />
    </div>
  );
};

export default SubscriptionPlanForm;
