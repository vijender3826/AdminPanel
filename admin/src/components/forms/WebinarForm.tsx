"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { webinarType } from "../formTypes/accessType";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import { makeFormData, populateFormData, populateFormFields } from "@/hooks/general";

interface WebinarFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const WebinarForm: React.FC<WebinarFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formField, setFormField] = useState(
    data?._id ? populateFormFields(webinarType, data) : webinarType
  );

  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(webinarType, data) : {}
  );

  useEffect(() => {
    const loadEducators = async () => {
      try {
        const resp: any = await Fetch(
          "/api/admin/learning/educators?limit=200&page=1",
          {},
          5000,
          true,
          false
        );
        const options =
          resp?.data?.result &&
          resp.data.result.length > 0
            ? resp.data.result.map((entry: any) => ({
                value: entry._id,
                label: entry.fullName || entry.organization || entry.specialization || entry._id,
              }))
            : [];
        setFormField((prev: any) =>
          prev.map((field: any) =>
            field.name === "educator" ? { ...field, options } : field
          )
        );
      } catch (error) {
        console.log("Unable to load educators", error);
      } finally {
        setLoading(false);
      }
    };
    loadEducators();
  }, []);

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      setSubmitting(true);
      const payload = makeFormData(updatedData);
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
      {!loading && (
        <DynamicForm
          fields={formField}
          returnAs="object"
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

export default WebinarForm;
