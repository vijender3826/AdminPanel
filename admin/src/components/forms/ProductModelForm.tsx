"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import { productModelType } from "@/components/formTypes/productType";
import { populateFormData, populateFormFields } from "@/hooks/general";

interface ProductModelFormProps {
  data?: any;
  onClose?: () => void;
  formType: string;
  setPaginate?: (data: any) => void;
  setFilteredData?: (data: any) => void;
}

const ProductModelForm: React.FC<ProductModelFormProps> = (props) => {
  const { data, formType } = props;
  const [submitting, setSubmitting] = useState(false);

  const defaultValues = data?._id
    ? populateFormData(productModelType, data)
    : { active: true, featured: false };

  const formField = data?._id
    ? populateFormFields(productModelType, data)
    : productModelType;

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
      console.log("Error refreshing product listing:", error);
    }
  };

  const makeApiCall = async (updatedData: any) => {
    const url = endpoints[formType]?.url;
    if (!url) return toast.error("Missing endpoint for this form.");

    try {
      setSubmitting(true);
      const payload = {
        ...updatedData,
        active: updatedData?.active ?? false,
        featured: updatedData?.featured ?? false,
      };

      const response: any = data?._id
        ? await Put(`${url}/${data._id}`, payload)
        : await Post(url, payload);

      if (response?.success) {
        await refreshListing(url);
        props.onClose?.();
      } else toast.error("Something went wrong!");
    } catch (error) {
      console.log("Error submitting product form:", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-black flex items-center gap-2">
            {props?.formType || "Dynamic Form"}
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

export default ProductModelForm;
