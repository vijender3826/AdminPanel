"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { usePathname } from "next/navigation";
import { endpoints } from "@/data/endpoints";
import { FormField } from "@/hooks/types";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import {
  brandFormFields,
} from "../formTypes/accessType";
import {
  getSelectFormattedData,
  populateFormData,
  populateFormFields,
} from "@/hooks/general";

interface BrandApprovedFormProps {
  data?: any;
  onClose?: () => void;
  formType: string;
  setPaginate?: (value: any) => void;
  setFilteredData?: (value: any) => void;
}

const normalizeBrandData = (entry: any) => {
  if (!entry) return entry;
  const linkedUser =
    typeof entry.userId === "object"
      ? entry.userId
      : typeof entry.user === "object"
      ? entry.user
      : {};

  return {
    ...entry,
    ...linkedUser,
    userId:
      typeof entry.userId === "object"
        ? entry.userId?._id ?? entry.userId?.id ?? ""
        : entry.userId ?? linkedUser?._id ?? "",
  };
};

const mergeBrandDetails = (entry: any, details: any) => ({
  ...(entry || {}),
  ...(details || {}),
  userId:
    details?.userId?._id ??
    details?.userId ??
    entry?.userId?._id ??
    entry?.userId ??
    "",
});

const formDataToPayload = (updatedData: FormData) => {
  const hasFile = Array.from(updatedData.values()).some(
    (value) => value instanceof File,
  );

  if (!hasFile) {
    return Object.fromEntries(updatedData.entries());
  }

  return updatedData;
};

const Brand_approvedForm: React.FC<BrandApprovedFormProps> = (props) => {
  const { data, formType } = props;
  const pathname = usePathname();

  const [loading, setLoading] = useState(true);
  const [detailsLoaded, setDetailsLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [userOptions, setUserOptions] = useState<any[]>([]);

  const normalizedData = useMemo(() => normalizeBrandData(data), [data]);

  const formField = useMemo(() => {
    const fields = data?._id
      ? populateFormFields(brandFormFields, normalizedData)
      : brandFormFields;

    return fields.map((field: FormField) =>
      field.name === "userId" ? { ...field, options: userOptions } : field,
    );
  }, [data?._id, normalizedData, userOptions]);

  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(brandFormFields, normalizedData) : {},
  );

  useEffect(() => {
    let mounted = true;

    const loadDetails = async () => {
      if (!data?._id) {
        setDetailsLoaded(true);
        setFormData({});
        return;
      }

      try {
        const resp: any = await Fetch(
          `api/brand/admin/${data._id}`,
          {},
          5000,
          true,
          false,
        );
        const detail = resp?.data ?? resp;
        const merged = mergeBrandDetails(normalizedData, detail);
        if (!mounted) return;
        setFormData(populateFormData(brandFormFields, merged));
      } catch {
        if (!mounted) return;
        setFormData(populateFormData(brandFormFields, normalizedData));
      } finally {
        if (mounted) setDetailsLoaded(true);
      }
    };

    loadDetails();

    return () => {
      mounted = false;
    };
  }, [data, normalizedData]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const resp: any = await Fetch(
          "api/user/admin?limit=200",
          {},
          5000,
          true,
          false,
        );
        const users = resp?.data?.result ?? resp?.data ?? [];
        setUserOptions(
          getSelectFormattedData(Array.isArray(users) ? users : []),
        );
      } catch (err) {
        console.error("Failed to fetch users for brand form", err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [pathname]);

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      if (!url) {
        toast.error("Form endpoint not configured!");
        return;
      }

      setSubmitting(true);
      let normalizedPayload: any = updatedData;

      if (updatedData instanceof FormData) {
        const userId = updatedData.get("userId");
        const status = updatedData.get("status");

        if (userId !== null && userId !== undefined) {
          updatedData.set(
            "userId",
            typeof userId === "object" && "value" in (userId as any)
              ? String((userId as any).value ?? "")
              : String(userId),
          );
        }

        if (status !== null && status !== undefined) {
          updatedData.set("status", String(status).toLowerCase());
        }

        normalizedPayload = formDataToPayload(updatedData);
      } else {
        normalizedPayload = {
          ...updatedData,
          userId:
            updatedData.userId && typeof updatedData.userId === "object"
              ? updatedData.userId.value ?? updatedData.userId
              : updatedData.userId,
          status:
            typeof updatedData.status === "string"
              ? updatedData.status.toLowerCase()
              : updatedData.status,
        };
      }

      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, normalizedPayload)
        : await Post(url, normalizedPayload);

      if (!response?.success) {
        toast.error("Something went wrong!");
        return;
      }

      const resp: any = await Fetch(url, {}, 5000, true, false);
      if (resp?.success) props?.setFilteredData?.(resp?.data?.result);
      if (resp?.success && resp?.data?.pagination) {
        props?.setPaginate?.(resp?.data?.pagination);
      }
      props.onClose?.();
    } catch (error) {
      console.log("Error: ", error);
      toast.error("Request failed!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      {!loading && detailsLoaded && (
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

export default Brand_approvedForm;
