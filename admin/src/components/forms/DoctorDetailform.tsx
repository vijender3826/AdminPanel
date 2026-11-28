"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import DynamicForm from "../common/DynamicForm";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { brandDetailType } from "../formTypes/productType";
import { populateFormData, populateFormFields } from "@/hooks/general";

interface DoctorDetailformProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const DoctorDetailform: React.FC<DoctorDetailformProps> = (props: any) => {
  const data = props.data;
  const [submitting, setSubmitting] = useState(false);
  const formField = data?._id
    ? populateFormFields(brandDetailType, data)
    : brandDetailType;
  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(brandDetailType, data) : {}
  );

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = "/api/admin/doctor-detail";
      if (!data._id) updatedData.append("doctorId", data?.doctorId);
      setSubmitting(true);
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, updatedData)
        : await Post(url, updatedData);

      if (response.success) {
        const resp: any = await Fetch(
          "/api/admin/doctor",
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

export default DoctorDetailform;
