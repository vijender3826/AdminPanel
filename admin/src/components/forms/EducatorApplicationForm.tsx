"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import DynamicForm from "@/components/common/DynamicForm";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { endpoints } from "@/data/endpoints";
import { FormField } from "@/hooks/types";
import {
  getSelectFormattedData,
  populateFormData,
  populateFormFields,
} from "@/hooks/general";

const educatorApplicationFields: FormField[] = [
  {
    type: "select",
    name: "user",
    label: "User",
    required: true,
    placeholder: "Select linked user",
    options: [],
  },
  {
    type: "text",
    name: "fullName",
    label: "Full Name",
    required: true,
    placeholder: "Enter full name",
  },
  {
    type: "text",
    name: "organization",
    label: "Organization",
    placeholder: "Company / School / Platform",
  },
  {
    type: "text",
    name: "specialization",
    label: "Specialization",
    required: true,
    placeholder: "e.g. Data Science, Design",
  },
  {
    type: "textarea",
    name: "bio",
    label: "Bio",
    placeholder: "Short profile summary",
    rows: 3,
  },
  {
    type: "text",
    name: "qualifications",
    label: "Qualifications",
    placeholder: "Comma separated list",
  },
  {
    type: "text",
    name: "experience",
    label: "Experience",
    placeholder: "e.g. 5 years",
  },
  {
    type: "text",
    name: "idProofUrl",
    label: "ID Proof URL",
    placeholder: "https://... (optional)",
  },
  {
    type: "arrayOfString",
    name: "certificates",
    label: "Certificates",
    placeholder: "Add certificate titles / URLs",
  },
  {
    type: "select",
    name: "status",
    label: "Application Status",
    required: true,
    options: [
      { value: "pending", label: "Pending" },
      { value: "approved", label: "Approved" },
      { value: "rejected", label: "Rejected" },
    ],
    placeholder: "Select status",
  },
  {
    type: "choose",
    name: "isCreativeDirector",
    label: "Creative Director?",
  },
  {
    type: "select",
    name: "directorStatus",
    label: "Director Status",
    options: [
      { value: "pending", label: "Pending" },
      { value: "approved", label: "Approved" },
      { value: "rejected", label: "Rejected" },
    ],
    placeholder: "Select director status",
  },
];

interface Props {
  data?: any;
  onClose?: () => void;
  formType: string;
  setPaginate?: (value: any) => void;
  setFilteredData?: (value: any) => void;
}

const EducatorApplicationForm: React.FC<Props> = (props) => {
  const { data, formType } = props;
  const [submitting, setSubmitting] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);

  const normalizedData = useMemo(() => data ?? {}, [data]);

  const [formField, setFormField] = useState<FormField[]>(
    data?._id
      ? populateFormFields(educatorApplicationFields, normalizedData)
      : educatorApplicationFields
  );

  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(educatorApplicationFields, normalizedData) : {}
  );

  useEffect(() => {
    if (data?._id) {
      setFormField(
        populateFormFields(educatorApplicationFields, normalizedData)
      );
      setFormData(populateFormData(educatorApplicationFields, normalizedData));
    } else {
      setFormField(educatorApplicationFields);
      setFormData({});
    }
  }, [data, normalizedData]);

  useEffect(() => {
    const hydrateUsers = async () => {
      try {
        const resp: any = await Fetch(
          "/api/user/admin?limit=200&page=1",
          {},
          5000,
          true,
          false
        );
        const options = resp?.data?.result
          ? getSelectFormattedData(resp.data.result).map((option: any) => ({
              value: option.value,
              label: option.label,
            }))
          : [];
        setFormField((prev) =>
          prev.map((f) => (f.name === "user" ? { ...f, options } : f))
        );
      } catch (err) {
        console.log("Failed to load users for educator form", err);
      } finally {
        setLoadingUsers(false);
      }
    };
    hydrateUsers();
  }, []);

  const makeApiCall = async (payload: any) => {
    const url = endpoints[formType]?.url;
    if (!url) {
      toast.error("Endpoint not configured for this form");
      return;
    }

    const body = {
      ...payload,
      status:
        typeof payload.status === "string"
          ? payload.status.toLowerCase()
          : payload.status,
      directorStatus:
        typeof payload.directorStatus === "string"
          ? payload.directorStatus.toLowerCase()
          : payload.directorStatus,
    };

    try {
      setSubmitting(true);
      const response: any = data?._id
        ? await Put(`${url}/${data._id}`, body)
        : await Post(url, body);

      if (response?.success) {
        const refreshed: any = await Fetch(url, {}, 5000, true, false);
        if (refreshed?.success) {
          props?.setFilteredData?.(refreshed?.data?.result);
          if (refreshed?.data?.pagination)
            props?.setPaginate?.(refreshed?.data?.pagination);
        }
        props.onClose?.();
      } else {
        toast.error(response?.message || "Something went wrong!");
      }
    } catch (error) {
      console.log("Educator application error", error);
      toast.error("Request failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DynamicForm
      fields={formField}
      formData={formData}
      submitting={submitting}
      returnAs="object"
      onClose={props?.onClose}
      setFormData={setFormData}
      makeApiCall={makeApiCall}
      disabled={loadingUsers && !data?._id}
    />
  );
};

export default EducatorApplicationForm;
