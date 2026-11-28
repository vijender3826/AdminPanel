"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { Fetch, Post } from "@/hooks/apiUtils";
import DynamicForm from "../common/DynamicForm";
import { productImageDetailType } from "../formTypes/productType";
import { populateFormData, populateFormFields } from "@/hooks/general";

interface ProductProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const ProductGalleryForm: React.FC<ProductProps> = (props: any) => {
  const data = props.data;
  const [submitting, setSubmitting] = useState(false);
  const formField = data?._id
    ? populateFormFields(productImageDetailType, data)
    : productImageDetailType;
  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(productImageDetailType, data) : {}
  );

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = "/api/admin/product-image";
      setSubmitting(true);
      updatedData.append("productId", data?.productId);
      const response: any = await Post(url, updatedData);

      if (response.success) {
        const resp: any = await Fetch(
          "/api/admin/product",
          {},
          5000,
          true,
          false
        );
        if (resp?.success) props?.setFilteredData(resp?.data?.result);
        if (resp?.success && resp?.data?.pagination)
          props?.setPaginate(resp?.data?.pagination);
        props.onClose?.();
      } else return toast.error("Something went wrong!");
    } catch (error) {
      console.log("Error: ", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <DynamicForm
        fields={formField}
        returnAs="formData"
        formData={formData}
        submitting={submitting}
        onClose={props?.onClose}
        setFormData={setFormData}
        makeApiCall={makeApiCall}
      />
    </div>
  );
};

export default ProductGalleryForm;
