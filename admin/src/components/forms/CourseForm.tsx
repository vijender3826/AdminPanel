"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { courseType } from "../formTypes/accessType";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import {
  makeFormData,
  populateFormData,
  populateFormFields,
} from "@/hooks/general";
import { FormField } from "@/hooks/types";
import { useEffect } from "react";

interface CourseFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const CourseForm: React.FC<CourseFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);
  const [formField, setFormField] = useState<FormField[]>(
    data?._id ? populateFormFields(courseType, data) : courseType
  );

  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(courseType, data) : {}
  );

  useEffect(() => {
    const loadEducators = async () => {
      try {
        const resp: any = await Fetch(
          "/api/admin/learning/educators?page=1&limit=200",
          {},
          5000,
          true,
          false
        );
        const options =
          resp?.data?.result?.map((entry: any) => ({
            value: entry._id,
            label:
              entry.fullName ||
              entry.specialization ||
              entry.organization ||
              entry._id,
          })) || [];
        setFormField((prev) =>
          prev.map((field) =>
            field.name === "educator" ? { ...field, options } : field
          )
        );
      } catch (error) {
        console.log("Failed to load educators for course form", error);
      }
    };
    loadEducators();
  }, []);

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      setSubmitting(true);
      const payload = makeFormData(updatedData, true);
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, payload)
        : await Post(url, payload);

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
        fields={formField}
        returnAs="object"
        formData={formData}
        submitting={submitting}
        onClose={props?.onClose}
        setFormData={setFormData}
        makeApiCall={makeApiCall}
      />
    </div>
  );
};

export default CourseForm;
