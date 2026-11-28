"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import { campaignTypeForm } from "../formTypes/accessType";
import { populateFormData, populateFormFields } from "@/hooks/general";
import { getSelectFormattedData } from "@/hooks/general";
import { FormField } from "@/hooks/types";

interface CampaignFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const CampaignForm: React.FC<CampaignFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);
  const [formField, setFormField] = useState<FormField[]>(
    data?._id ? populateFormFields(campaignTypeForm, data) : campaignTypeForm
  );

  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(campaignTypeForm, data) : {}
  );

  useEffect(() => {
    if (data?._id) {
      setFormField(populateFormFields(campaignTypeForm, data));
      setFormData(populateFormData(campaignTypeForm, data));
    } else {
      setFormField(campaignTypeForm);
      setFormData({});
    }
  }, [data]);

  useEffect(() => {
    const loadBrands = async () => {
      try {
        const resp: any = await Fetch(
          endpoints["Brand_admin"]?.url ?? endpoints["Brand_approved"]?.url,
          {},
          5000,
          true,
          false
        );
        const options = getSelectFormattedData(resp?.data?.result || []);
        setFormField((prev) =>
          prev.map((field) =>
            field.name === "brand" ? { ...field, options } : field
          )
        );
      } catch (error) {
        console.log("Failed to load brands for campaign form", error);
      }
    };
    loadBrands();
  }, []);

  const makeApiCall = async (updatedData: any) => {
    try {
      const listUrl = endpoints[formType]?.url;
      const baseUrl = formType?.startsWith("Campaign_")
        ? endpoints["Campaigns"]?.url
        : listUrl;
      const url = baseUrl;
      const normalizedData = {
        ...updatedData,
        audienceScope:
          typeof updatedData.audienceScope === "string"
            ? updatedData.audienceScope.toLowerCase()
            : updatedData.audienceScope,
        campaignType:
          typeof updatedData.campaignType === "string"
            ? updatedData.campaignType.toLowerCase()
            : updatedData.campaignType,
      };
      setSubmitting(true);
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, normalizedData)
        : await Post(url, normalizedData);

      if (response.success) {
        const resp: any = await Fetch(listUrl || url, {}, 5000, true, false);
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

export default CampaignForm;
