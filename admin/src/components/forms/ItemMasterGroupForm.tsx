"use client";

import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import { useCallback, useEffect, useMemo, useState } from "react";
import { itemMasterGroupType } from "@/components/formTypes/productType";
import {
  getSelectFormattedData,
  populateFormData,
  populateFormFields,
} from "@/hooks/general";
import ItemListTable from "@/app/dashboard/products/bundles/components/ItemMasterGroupUI";

interface ItemMasterGroupFormProps {
  data?: any;
  onClose?: () => void;
  formType: string;
  setPaginate?: (data: any) => void;
  setFilteredData?: (data: any) => void;
}

const extractArray = (payload: any) => {
  if (!payload) return [];
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.result)) return payload.data.result;
  if (Array.isArray(payload)) return payload;
  return [];
};

const parseToNumber = (value: any) => {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const calculateListPrice = (mrpValue: any, discountValue: any) => {
  const mrpNumeric = parseToNumber(mrpValue);
  if (mrpNumeric === null || mrpNumeric < 0) return null;

  const discountNumeric = parseToNumber(discountValue);
  if (discountNumeric === null) return Number(mrpNumeric.toFixed(2));

  const normalizedDiscount = Math.min(Math.max(discountNumeric, 0), 100);
  const computed = mrpNumeric - (mrpNumeric * normalizedDiscount) / 100;
  return Number(computed.toFixed(2));
};

const ItemMasterGroupForm: React.FC<ItemMasterGroupFormProps> = (props) => {
  const { data, formType } = props;
  const recordId = data?._id;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [previousData, setPreviousData] = useState([]);

  const mappedData = useMemo(() => {
    if (!data?._id) return null;
    return {
      ...data,
      group: data.group?._id ?? data.group,
      product: data.product?._id ?? data.product,
      unit: data.unit?._id ?? data.unit,
    };
  }, [data]);

  const initialFields = mappedData
    ? populateFormFields(itemMasterGroupType, mappedData)
    : itemMasterGroupType;

  const [formField, setFormField] = useState<any>(initialFields);

  const defaultValues = mappedData
    ? populateFormData(itemMasterGroupType, mappedData)
    : { status: "Active" };

  const [formData, setFormData] = useState<any>(defaultValues);

  const updateFormData = useCallback(
    (updater: any) => {
      setFormData((prev: any) => {
        const next =
          typeof updater === "function"
            ? updater(prev)
            : { ...prev, ...updater };

        const changedKeys = Object.keys(next).filter(
          (key) => next[key] !== prev[key]
        );
        const shouldRecalculate = changedKeys.some((key) =>
          ["mrp", "mrpDiscount"].includes(key)
        );

        if (!shouldRecalculate) return next;

        const computedListPrice = calculateListPrice(
          next?.mrp,
          next?.mrpDiscount
        );

        if (computedListPrice === null) {
          return next.listPrice === "" ? next : { ...next, listPrice: "" };
        }

        const currentListPrice = parseToNumber(next?.listPrice);

        if (currentListPrice === computedListPrice) return next;

        return { ...next, listPrice: computedListPrice };
      });
    },
    [setFormData]
  );

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoading(true);
        const [groupRes, productRes, unitRes]: any = await Promise.all([
          Fetch("/api/group", { pagination: false }, 5000, true, false),
          Fetch("/api/product", { pagination: false }, 5000, true, false),
          Fetch("/api/unit", { pagination: false }, 5000, true, false),
        ]);

        const groupOptions = getSelectFormattedData(extractArray(groupRes));
        const productOptions = getSelectFormattedData(extractArray(productRes));
        const unitOptions = extractArray(unitRes).map((option: any) => ({
          label: option?._id,
          value: option?.symbol
            ? `${option?.name} (${option?.symbol})`
            : option?.name,
        }));

        setFormField((prev: any) =>
          prev.map((field: any) => {
            if (field.name === "group")
              return { ...field, options: groupOptions };
            if (field.name === "product")
              return { ...field, options: productOptions };
            if (field.name === "unit")
              return { ...field, options: unitOptions };
            return field;
          })
        );
      } catch (error) {
        console.log("Error loading dropdown options:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchOptions();
  }, []);

  const refreshListing = async (url: string) => {
    try {
      const response: any = await Fetch(url, {}, 5000, true, false);
      if (response?.success) {
        const result =
          response?.data?.result ??
          (Array.isArray(response?.data) ? response.data : undefined);
        if (Array.isArray(result)) props?.setFilteredData?.(result);
        if (response?.data?.pagination) {
          props?.setPaginate?.(response?.data?.pagination);
        }
      }
    } catch (error) {
      console.log("Error refreshing listing:", error);
    }
  };

  const makeApiCall = async (updatedData: any) => {
    const url = endpoints[formType]?.url;
    if (!url) return toast.error("Missing endpoint for this form.");

    try {
      setSubmitting(true);
      const payload: Record<string, any> = {
        ...updatedData,
        status: updatedData?.status || "Active",
      };

      ["stdPacking", "mrp", "mrpDiscount", "listPrice", "awp"].forEach(
        (key) => {
          const value = payload[key];
          if (value === "" || value === null || value === undefined) {
            delete payload[key];
          } else payload[key] = Number(value);
        }
      );

      const response: any = recordId
        ? await Put(`${url}/${recordId}`, payload)
        : await Post(url, payload);

      if (response?.success) {
        await refreshListing(url);
        props.onClose?.();
      } else toast.error("Something went wrong!");
    } catch (error) {
      console.log("Error submitting item master group form:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const getData = useCallback(async (formData: any) => {
    const group = formData.group;
    const product = formData.product;
    setPreviousData([]);
    const response: any = await Fetch(
      "/api/master",
      { group, product, pagination: false },
      5000,
      true
    );
    if (response?.success) {
      const refinedData = response?.data?.filter(
        (item: any) => item.group._id === group && item.product._id === product
      );
      setPreviousData(refinedData);
    }
  }, []);

  useEffect(() => {
    if (formData.group && formData.product) getData(formData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.group, formData.product]);

  if (loading) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-black flex items-center gap-2">
            {props?.formType || "Dynamic Form"}
          </h1>
          <p className="text-gray-500 text-sm flex items-center gap-1">
            Please fill out all required fields before submitting.
          </p>
        </div>
      </div>
      <DynamicForm
        id={data._id}
        returnAs="object"
        fields={formField}
        formData={formData}
        submitting={submitting}
        onClose={props?.onClose}
        makeApiCall={makeApiCall}
        setFormData={updateFormData}
      />
      <div className="mt-8">
        <ItemListTable data={previousData} />
      </div>
    </div>
  );
};

export default ItemMasterGroupForm;
