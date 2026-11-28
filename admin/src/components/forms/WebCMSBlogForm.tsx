"use client";

import { toast } from "react-toastify";
import { useState } from "react";
import { webCMSBlogType } from "../formTypes/accessType";
import { Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import {
  makeFormData,
  populateFormData,
  populateFormFields,
} from "@/hooks/general";

interface WebCMSBlogFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const WebCMSBlogForm: React.FC<WebCMSBlogFormProps> = (props: any) => {
  const data = props.data;
  const [submitting, setSubmitting] = useState(false);

  const formField = data?._id
    ? populateFormFields(webCMSBlogType, data)
    : webCMSBlogType;

  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(webCMSBlogType, data) : {}
  );

  const makeApiCall = async (updatedData: any) => {
    try {
      // Auto-generate slug if not provided
      if (!updatedData.slug && updatedData.title) {
        updatedData.slug = updatedData.title
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
      }

      const baseUrl = `api/admin/web/blogs`;

      setSubmitting(true);
      
      // Check if there are any File objects in the data
      const hasFiles = Object.values(updatedData).some(val => val instanceof File);
      const dataToSend = hasFiles ? makeFormData(updatedData) : updatedData;
      
      const response: any = data?._id
        ? await Put(`${baseUrl}/${data?._id}`, dataToSend)
        : await Post(`${baseUrl}/create`, dataToSend);

      if (response.success) {
        toast.success(response?.message || "Blog saved successfully!");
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
      toast.error("Failed to save blog");
    }
  };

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

export default WebCMSBlogForm;
