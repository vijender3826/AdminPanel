"use client";

import { toast } from "react-toastify";
import { useState, useEffect } from "react";
import { webCMSHeroType } from "../formTypes/accessType";
import { Post, Put, Fetch } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import {
  makeFormData,
  populateFormData,
  populateFormFields,
} from "@/hooks/general";

interface WebCMSHeroFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const WebCMSHeroForm: React.FC<WebCMSHeroFormProps> = (props: any) => {
  const data = props.data;
  const [submitting, setSubmitting] = useState(false);
  const [existingHero, setExistingHero] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Check if hero section exists on mount
  useEffect(() => {
    const checkExistingHero = async () => {
      try {
        const response: any = await Fetch("api/admin/web/hero");
        const heroList = response?.data?.result || [];
        if (heroList.length > 0) {
          setExistingHero(heroList[0]);
        }
      } catch {
        console.log("No existing hero section found");
      } finally {
        setLoading(false);
      }
    };

    checkExistingHero();
  }, []);

  // If in create mode but hero exists, use the existing one in edit mode
  const actualData = data || existingHero;

  const formField = actualData?._id
    ? populateFormFields(webCMSHeroType, actualData)
    : webCMSHeroType;

  const [formData, setFormData] = useState<any>(
    actualData?._id ? populateFormData(webCMSHeroType, actualData) : {}
  );

  const makeApiCall = async (updatedData: any) => {
    try {
      const baseUrl = `api/admin/web/hero`;

      setSubmitting(true);

      // Check if there are any File objects in the data
      const hasFiles = Object.values(updatedData).some(
        (val) => val instanceof File
      );
      const dataToSend = hasFiles ? makeFormData(updatedData) : updatedData;

      const response: any = actualData?._id
        ? await Put(`${baseUrl}/${actualData?._id}`, dataToSend)
        : await Post(`${baseUrl}/create`, dataToSend);

      if (response.success) {
        toast.success(
          response?.message || "Hero section saved successfully!"
        );
        await props?.refreshData?.();
        setSubmitting(false);
        props?.onClose?.();
      } else {
        toast.error(response?.message || "Something went wrong");
        setSubmitting(false);
      }
    } catch (error) {
      console.log("Error: ", error);
      setSubmitting(false);
      toast.error("Failed to save hero section");
    }
  };

  if (loading) {
    return <div className="p-6 text-center">Loading...</div>;
  }

  return (
    <DynamicForm
      fields={formField}
      formData={formData}
      returnAs="object"
      submitting={submitting}
      onClose={props?.onClose}
      setFormData={setFormData}
      makeApiCall={makeApiCall}
    />
  );
};

export default WebCMSHeroForm;
