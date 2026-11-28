"use client";

import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { reviewType } from "../formTypes/accessType";
import DynamicForm from "@/components/common/DynamicForm";
import {
  populateFormData,
  populateFormFields,
  getSelectFormattedData,
} from "@/hooks/general";

interface ReviewFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const ReviewForm: React.FC<ReviewFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formField, setFormField] = useState<any>(
    data?._id ? populateFormFields(reviewType, data) : reviewType
  );
  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(reviewType, data) : {}
  );

  // 🟢 Fetch Users on Mount
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const resp: any = await Fetch(
          "/api/admin/user",
          { pagination: false, attributes: "id,name" },
          5000,
          true,
          false
        );
        if (resp?.success && resp?.data) {
          const userOptions = getSelectFormattedData(resp.data);
          // inject user options into reviewType field
          const updatedFields = formField.map((field: any) =>
            field.name === "userId" ? { ...field, options: userOptions } : field
          );
          setFormField(updatedFields);
        }
      } catch (error) {
        console.log("Error fetching users: ", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      setSubmitting(true);
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, updatedData)
        : await Post(url, updatedData);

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
      {!loading && (
        <DynamicForm
          fields={formField}
          returnAs="formData"
          formData={formData}
          submitting={submitting}
          onClose={props?.onClose}
          setFormData={setFormData}
          makeApiCall={makeApiCall}
        />
      )}
    </div>
  );
};

export default ReviewForm;
