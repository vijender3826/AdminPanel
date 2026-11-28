"use client";

import { toast } from "react-toastify";
import { useState } from "react";
import { endpoints } from "@/data/endpoints";
import DynamicForm from "../common/DynamicForm";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import {
  populateFormData,
  populateFormFields,
  // getSelectFormattedData,
} from "@/hooks/general";
import { couponType } from "../formTypes/marketingType";

interface CouponformProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const Couponform: React.FC<CouponformProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);
  const formField = data?._id
    ? populateFormFields(couponType, data)
    : couponType;
  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(couponType, data) : {}
  );

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      setSubmitting(true);
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, {
            ...updatedData,
            status: updatedData?.status ? "active" : "inactive",
          })
        : await Post(url, {
            ...updatedData,
            status: updatedData?.status ? "active" : "inactive",
          });

      console.log(response);
      if (response.success) {
        const resp: any = await Fetch(url, {}, 5000, true, false);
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

export default Couponform;
