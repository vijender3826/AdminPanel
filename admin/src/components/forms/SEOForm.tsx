"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { seoGlobalType, seoPageType } from "../formTypes/accessType";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import { populateFormData, populateFormFields } from "@/hooks/general";

interface SEOFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const GLOBAL_ONLY_KEYS = [
  "pageSlug",
  "siteTitleTemplate",
  "googleTagManagerId",
  "ogTitle",
  "ogDescription",
  "ogImage",
  "ogUrl",
  "ogType",
  "twitterTitle",
  "twitterDescription",
  "twitterImage",
  "twitterCard",
  "googleTagManagerHeadId",
  "googleTagManagerBodyId",
  "robotsTxt",
  "sitemapXml",
  "favicon",
  "instagramUrl",
  "youtubeUrl",
  "linkedinUrl",
];

const PAGE_ONLY_KEYS = [
  "pageSlug",
  "metaTitle",
  "metaDescription",
  "metaKeywords",
  "canonicalUrl",
  "noIndex",
  "noFollow",
  "ogTitle",
  "ogDescription",
  "ogImage",
  "ogUrl",
  "ogType",
  "twitterTitle",
  "twitterDescription",
  "twitterImage",
  "twitterCard",
];

const seoAllFields = [
  ...seoGlobalType,
  ...seoPageType.filter((field) => field.name !== "pageSlug"),
];

const getVisibleFields = (pageSlug?: string) => {
  if (!pageSlug) return [seoGlobalType[0]];
  if (pageSlug === "global") return seoGlobalType;
  return seoPageType;
};

const filterFormPayload = (payload: any, allowedKeys: string[]) => {
  if (payload instanceof FormData) {
    const filtered = new FormData();
    Array.from(payload.entries()).forEach(([key, value]) => {
      const matchesAllowedKey = allowedKeys.some(
        (allowedKey) =>
          key === allowedKey ||
          key.startsWith(`${allowedKey}[`) ||
          key.startsWith(`${allowedKey}.`),
      );

      if (matchesAllowedKey) {
        filtered.append(key, value);
      }
    });
    return filtered;
  }

  return Object.fromEntries(
    Object.entries(payload || {}).filter(([key]) => allowedKeys.includes(key)),
  );
};

const SEOForm: React.FC<SEOFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);
  const currentPageSlug = props?.data?.pageSlug || "";
  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(seoAllFields, data) : {}
  );

  const visibleFields = getVisibleFields(formData?.pageSlug || currentPageSlug);
  const formField =
    data?._id && visibleFields.length
      ? populateFormFields(visibleFields, data)
      : visibleFields;

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      const selectedPageSlug = formData?.pageSlug || data?.pageSlug;
      const allowedKeys =
        selectedPageSlug === "global" ? GLOBAL_ONLY_KEYS : PAGE_ONLY_KEYS;
      const sanitizedData = filterFormPayload(updatedData, allowedKeys);

      setSubmitting(true);
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, sanitizedData)
        : await Post(url, sanitizedData);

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

export default SEOForm;
