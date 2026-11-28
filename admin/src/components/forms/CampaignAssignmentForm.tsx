"use client";

import { toast } from "react-toastify";
import { useEffect, useState } from "react";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import { campaignAssignmentType } from "../formTypes/accessType";
import {
  getSelectFormattedData,
  populateFormData,
  populateFormFields,
} from "@/hooks/general";

interface CampaignAssignmentFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const normalizeAssignmentData = (input: any) => ({
  ...input,
  campaign:
    input?.campaign?._id ||
    input?.campaignData?._id ||
    input?.campaign?._id === "" ||
    input?.campaign,
  influencer:
    input?.influencer?._id ||
    input?.acceptorId?._id ||
    input?.acceptorId ||
    input?.influencer,
  status:
    typeof input?.status === "string"
      ? input.status.toLowerCase()
      : input?.status,
  paymentStatus:
    typeof input?.paymentStatus === "string"
      ? input.paymentStatus.toLowerCase()
      : input?.paymentStatus,
  escrowReleased: Boolean(input?.escrowReleased),
});

const CampaignAssignmentForm: React.FC<CampaignAssignmentFormProps> = (
  props: any
) => {
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formField, setFormFields] = useState(
    data?._id
      ? populateFormFields(campaignAssignmentType, data)
      : campaignAssignmentType
  );

  const [formData, setFormData] = useState<any>(
    data?._id
      ? populateFormData(campaignAssignmentType, normalizeAssignmentData(data))
      : {}
  );

  useEffect(() => {
    const hydrateSelects = async () => {
      try {
        const [campaignResp, influencerResp]: any = await Promise.all([
          Fetch("/api/campaigns?limit=100&page=1", {}, 5000, true, false),
          Fetch(
            "/api/influencer/admin/approved?limit=100&page=1",
            {},
            5000,
            true,
            false
          ),
        ]);

        const campaignOptions = campaignResp?.data?.result
          ? getSelectFormattedData(campaignResp.data.result).map((c: any) => ({
              ...c,
              value: c.value || c.label,
              label: c.label || c.value,
            }))
          : [];

        const influencerOptions = influencerResp?.data?.result
          ? getSelectFormattedData(influencerResp.data.result).map(
              (i: any) => ({
                ...i,
                value: i.value || i.label,
                label: i.label || i.value,
              })
            )
          : [];

        const updated = formField.map((field: any) => {
          if (field.name === "campaign")
            return { ...field, options: campaignOptions };
          if (field.name === "influencer")
            return { ...field, options: influencerOptions };
          return field;
        });
        setFormFields(updated);
      } catch (err) {
        console.log("Error hydrating assignment selects", err);
      } finally {
        setLoading(false);
      }
    };
    hydrateSelects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!data?._id) return;
    setFormData(
      populateFormData(campaignAssignmentType, normalizeAssignmentData(data))
    );
  }, [data]);

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      setSubmitting(true);
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, updatedData)
        : await Post("/api/admin/campaigns/assignments", updatedData);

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

export default CampaignAssignmentForm;
