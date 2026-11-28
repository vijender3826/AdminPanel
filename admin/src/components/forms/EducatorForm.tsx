"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import DynamicForm from "../common/DynamicForm";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { populateFormData, populateFormFields } from "@/hooks/general";
import { FormField } from "@/hooks/types";

const mergeUserFields = (entry: any) => {
  if (!entry) return entry;
  const userSource = entry.userId || entry.user || {};
  const { status: userStatus, ...restUserFields } = userSource;
  const merged = { ...entry, ...restUserFields };
  if (userStatus !== undefined && merged.userStatus === undefined) {
    merged.userStatus = userStatus;
  }
  return merged;
};

// Minimal educator fields to enable edit modal support across all educator routes
const educatorFields: FormField[] = [
  {
    type: "text",
    label: "First Name",
    name: "firstName",
    placeholder: "Enter first name",
    required: true,
  },
  {
    type: "text",
    label: "Last Name",
    name: "lastName",
    placeholder: "Enter last name",
    required: true,
  },
  {
    type: "text",
    label: "Username",
    name: "username",
    placeholder: "Enter username",
  },
  {
    name: "email",
    type: "email",
    label: "Email",
    placeholder: "Enter email",
    required: true,
  },
  {
    type: "text",
    label: "Country Code",
    name: "countryCode",
    placeholder: "e.g. +91",
  },
  {
    maxLength: 15,
    label: "Mobile Number",
    name: "mobile",
    type: "stringNumeric",
    placeholder: "Enter mobile number",
    required: true,
  },
  {
    type: "textarea",
    label: "Bio",
    name: "bio",
    rows: 2,
    placeholder: "Short bio",
  },
  {
    type: "text",
    label: "Headline",
    name: "headline",
    placeholder: "Enter headline",
  },
  {
    type: "text",
    label: "Location",
    name: "location",
    placeholder: "City, Country",
  },
  {
    type: "select",
    label: "Gender",
    name: "gender",
    options: [
      { value: "female", label: "Female" },
      { value: "male", label: "Male" },
      { value: "other", label: "Other" },
    ],
    placeholder: "Select gender",
  },
  {
    type: "text",
    label: "Interests",
    name: "interests",
    placeholder: "Comma separated interests",
  },
  {
    type: "select",
    name: "userStatus",
    label: "Account Status",
    required: true,
    options: [
      { value: "active", label: "Active" },
      { value: "inactive", label: "Inactive" },
      { value: "suspended", label: "Suspended" },
      { value: "pending_verification", label: "Pending Verification" },
    ],
    placeholder: "Select user status",
  },
  {
    type: "select",
    name: "status",
    label: "Status",
    required: true,
    options: [
      { value: "approved", label: "Approved" },
      { value: "pending", label: "Pending" },
      { value: "rejected", label: "Rejected" },
      { value: "suspended", label: "Suspended" },
    ],
    placeholder: "Select status",
  },
  {
    type: "text",
    name: "specialization",
    label: "Specialization",
    required: false,
    placeholder: "e.g. Data Science",
  },
  {
    type: "text",
    name: "qualifications",
    label: "Qualifications",
    placeholder: "Comma separated list",
  },
  {
    type: "text",
    name: "certificates",
    label: "Certificates",
    placeholder: "Comma separated list",
  },
  {
    type: "number",
    name: "experienceYears",
    label: "Experience (Years)",
    min: 0,
  },
  {
    type: "number",
    name: "rating",
    label: "Rating",
    min: 0,
    max: 5,
  },
];

interface EducatorFormProps {
  data?: any;
  onClose?: () => void;
  formType: string;
  setPaginate?: (value: any) => void;
  setFilteredData?: (value: any) => void;
}

const EducatorForm: React.FC<EducatorFormProps> = (props) => {
  const { data, formType } = props;
  const [submitting, setSubmitting] = useState(false);

  const mergedData = useMemo(() => mergeUserFields(data), [data]);

  const [formField, setFormField] = useState<FormField[]>(
    data?._id ? populateFormFields(educatorFields, mergedData) : educatorFields
  );

  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(educatorFields, mergedData) : {}
  );

  useEffect(() => {
    if (data?._id) {
      setFormField(populateFormFields(educatorFields, mergedData));
      setFormData(populateFormData(educatorFields, mergedData));
    } else {
      setFormField(educatorFields);
      setFormData({});
    }
  }, [data, mergedData]);

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      if (!url) {
        toast.error("Form endpoint not configured!");
        return;
      }

      setSubmitting(true);
      const normalizedData = {
        ...updatedData,
        status:
          typeof updatedData.status === "string"
            ? updatedData.status.toLowerCase()
            : updatedData.status,
        userStatus:
          typeof updatedData.userStatus === "string"
            ? updatedData.userStatus.toLowerCase()
            : updatedData.userStatus,
      };
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, normalizedData)
        : await Post(url, normalizedData);

      if (response?.success) {
        const resp: any = await Fetch(url, {}, 5000, true, false);

        if (resp?.success) props?.setFilteredData?.(resp?.data?.result);
        if (resp?.success && resp?.data?.pagination)
          props?.setPaginate?.(resp?.data?.pagination);

        props.onClose?.();
      } else {
        toast.error("Something went wrong!");
      }
    } catch (error) {
      console.log("Error: ", error);
      toast.error("Request failed!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <DynamicForm
        fields={formField}
        formData={formData}
        submitting={submitting}
        returnAs="object"
        onClose={props?.onClose}
        setFormData={setFormData}
        makeApiCall={makeApiCall}
      />
    </div>
  );
};

export default EducatorForm;
