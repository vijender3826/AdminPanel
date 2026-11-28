"use client";

import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { formatDate } from "@/hooks/general";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { useEffect, useMemo, useState } from "react";

type SelectOption = {
  value: string;
  label: string;
};

type SchemeProductEntry = {
  label: string;
  quantity: number | "";
  productId: string;
};

type SchemeFormState = {
  name: string;
  description: string;
  isActive: boolean;
  autoApply: boolean;
  startDate: string;
  endDate: string;
  cityIds: string[];
  applicableProducts: SchemeProductEntry[];
  rewardProducts: SchemeProductEntry[];
};

type OrderSchemeFormProps = {
  data?: any;
  formType: string;
  onClose?: () => void;
  setFilteredData?: (data: any) => void;
  setPaginate?: (pagination: any) => void;
};

const defaultProductEntry = (): SchemeProductEntry => ({
  label: "",
  quantity: 1,
  productId: "",
});

const normalizeId = (input: any): string => {
  if (!input) return "";
  if (typeof input === "string") return input;
  if (typeof input === "object") {
    return input?._id || input?.id || input?.value || "";
  }
  return "";
};

const normalizeProductEntry = (entry?: any): SchemeProductEntry => ({
  label: typeof entry?.label === "string" ? entry.label : "",
  quantity:
    typeof entry?.quantity === "number"
      ? entry.quantity
      : Number(entry?.quantity) || 1,
  productId: normalizeId(entry?.productId),
});

const extractList = (payload: any): any[] => {
  if (!payload) return [];
  if (Array.isArray(payload?.result)) {
    if (Array.isArray(payload?.result?.[0]?.data)) {
      return payload.result[0].data;
    }
    return payload.result;
  }
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload)) return payload;
  return [];
};

const buildInitialState = (payload?: any): SchemeFormState => ({
  name: payload?.name ?? "",
  description: payload?.description ?? "",
  isActive: typeof payload?.isActive === "boolean" ? payload.isActive : true,
  autoApply: typeof payload?.autoApply === "boolean" ? payload.autoApply : true,
  startDate: payload?.startDate ? formatDate(payload.startDate) : "",
  endDate: payload?.endDate ? formatDate(payload.endDate) : "",
  cityIds: Array.isArray(payload?.cityIds)
    ? payload.cityIds.map(normalizeId).filter(Boolean)
    : [],
  applicableProducts: Array.isArray(payload?.applicableProducts)
    ? payload.applicableProducts.map((entry: any) =>
        normalizeProductEntry(entry)
      )
    : [defaultProductEntry()],
  rewardProducts: Array.isArray(payload?.rewardProducts)
    ? payload.rewardProducts.map((entry: any) => normalizeProductEntry(entry))
    : [defaultProductEntry()],
});

const OrderSchemeForm: React.FC<OrderSchemeFormProps> = ({
  data,
  formType,
  onClose,
  setFilteredData,
  setPaginate,
}) => {
  const [products, setProducts] = useState<SelectOption[]>([]);
  const [cities, setCities] = useState<SelectOption[]>([]);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formState, setFormState] = useState<SchemeFormState>(
    buildInitialState(data)
  );

  useEffect(() => {
    setFormState(buildInitialState(data));
  }, [data]);

  const endpoint = endpoints[formType]?.url;

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoadingProducts(true);
        const response: any = await Fetch(
          "/api/product",
          { pagination: false, limit: 500 },
          10000,
          true,
          false
        );
        const productList = extractList(response?.data ?? response);
        const options = productList
          .map((item: any) => ({
            value: item?._id || item?.id || "",
            label: item?.name || item?.title || "Unnamed Product",
          }))
          .filter((option) => option.value);
        setProducts(options);
      } catch (error) {
        console.log("Unable to fetch products for schemes:", error);
        toast.error("Failed to fetch products. Please retry.");
      } finally {
        setLoadingProducts(false);
      }
    };

    const fetchCities = async () => {
      try {
        const response: any = await Fetch(
          "/api/location/city",
          { pagination: false, limit: 500 },
          10000,
          true,
          false
        );
        const cityList = extractList(response?.data ?? response);
        const options = cityList
          .map((item: any) => ({
            value: item?._id || item?.id || "",
            label: item?.name || "City",
          }))
          .filter((option) => option.value);
        setCities(options);
      } catch (error) {
        console.log("Unable to fetch cities:", error);
        toast.error("Failed to fetch cities.");
      }
    };

    fetchProducts();
    fetchCities();
  }, []);

  const ensureArrayHasEntry = (
    list: SchemeProductEntry[]
  ): SchemeProductEntry[] => (list.length ? list : [defaultProductEntry()]);

  const handleTopLevelChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    const { name, value } = target;
    if (target instanceof HTMLInputElement && target.type === "checkbox") {
      setFormState((prev) => ({
        ...prev,
        [name]: target.checked,
      }));
      return;
    }
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleCityChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const values = Array.from(event.target.selectedOptions).map(
      (option) => option.value
    );
    setFormState((prev) => ({ ...prev, cityIds: values }));
  };

  const updateProductEntry = (
    listKey: "applicableProducts" | "rewardProducts",
    index: number,
    field: keyof SchemeProductEntry,
    value: string
  ) => {
    setFormState((prev) => {
      const updatedList = [...prev[listKey]];
      const entry = { ...updatedList[index] };
      if (field === "quantity") {
        entry.quantity = value === "" ? "" : Math.max(1, Number(value) || 1);
      } else {
        entry[field] = value;
      }
      updatedList[index] = entry;
      return { ...prev, [listKey]: updatedList };
    });
  };

  const addProductEntry = (listKey: "applicableProducts" | "rewardProducts") =>
    setFormState((prev) => ({
      ...prev,
      [listKey]: [...prev[listKey], defaultProductEntry()],
    }));

  const removeProductEntry = (
    listKey: "applicableProducts" | "rewardProducts",
    index: number
  ) =>
    setFormState((prev) => {
      if (prev[listKey].length === 1) return prev;
      return {
        ...prev,
        [listKey]: prev[listKey].filter((_, idx) => idx !== index),
      };
    });

  const validateForm = () => {
    if (!formState.name.trim()) {
      toast.error("Scheme name is required.");
      return false;
    }

    if (!formState.applicableProducts.length) {
      toast.error("Add at least one product the scheme applies on.");
      return false;
    }

    if (!formState.rewardProducts.length) {
      toast.error("Add at least one reward product.");
      return false;
    }

    return true;
  };

  const refreshListing = async () => {
    try {
      if (!endpoint) return;
      const response: any = await Fetch(endpoint, {}, 5000, true, false);
      if (response?.success) {
        const payload = response?.data ?? response;
        let list: any[] | undefined;

        if (Array.isArray(payload?.result)) {
          if (Array.isArray(payload.result[0]?.data)) {
            list = payload.result[0].data;
          } else {
            list = payload.result;
          }
        } else if (Array.isArray(payload?.data)) {
          list = payload.data;
        } else if (Array.isArray(payload)) {
          list = payload;
        }

        if (Array.isArray(list)) setFilteredData?.(list);
        if (payload?.pagination) {
          setPaginate?.(payload.pagination);
        } else if (payload?.data?.pagination) {
          setPaginate?.(payload.data.pagination);
        }
      }
    } catch (error) {
      console.log("Failed to refresh order schemes list:", error);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!endpoint) {
      toast.error("Endpoint not configured for this form.");
      return;
    }
    if (!validateForm()) return;

    const normalizePayloadEntry = (entry: SchemeProductEntry) => ({
      label: entry.label.trim() || undefined,
      quantity: Number(entry.quantity) || 1,
      productId: entry.productId || undefined,
    });

    const payload = {
      name: formState.name.trim(),
      description: formState.description.trim(),
      schemeType: "order_based",
      isActive: formState.isActive,
      autoApply: formState.autoApply,
      startDate: formState.startDate || null,
      endDate: formState.endDate || null,
      cityIds: formState.cityIds,
      applicableProducts: ensureArrayHasEntry(formState.applicableProducts).map(
        normalizePayloadEntry
      ),
      rewardProducts: ensureArrayHasEntry(formState.rewardProducts).map(
        normalizePayloadEntry
      ),
    };

    try {
      setSubmitting(true);
      const response: any = data?._id
        ? await Put(`${endpoint}/${data._id}`, payload)
        : await Post(endpoint, payload);

      if (response?.success) {
        await refreshListing();
        toast.success(
          data?._id
            ? "Order scheme updated successfully."
            : "Order scheme created successfully."
        );
        onClose?.();
      }
    } catch (error) {
      console.log("Failed to submit order scheme:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const productOptionsById = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((product) => map.set(product.value, product.label));
    return map;
  }, [products]);

  const renderProductEntries = (
    entries: SchemeProductEntry[],
    listKey: "applicableProducts" | "rewardProducts",
    title: string,
    description: string
  ) => (
    <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div>
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
      <div className="space-y-4">
        {entries.map((entry, index) => (
          <div
            key={`${listKey}-${index}`}
            className="rounded-lg border border-gray-200 p-3"
          >
            <div className="grid gap-3 md:grid-cols-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  Display Label
                </label>
                <input
                  value={entry.label}
                  onChange={(event) =>
                    updateProductEntry(
                      listKey,
                      index,
                      "label",
                      event.target.value
                    )
                  }
                  placeholder="e.g., Cement Bulk Pack"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  Link to Product (optional)
                </label>
                <select
                  value={entry.productId}
                  onChange={(event) =>
                    updateProductEntry(
                      listKey,
                      index,
                      "productId",
                      event.target.value
                    )
                  }
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Not linked</option>
                  {products.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {entry.productId && (
                  <p className="text-xs text-gray-500">
                    Linked to {productOptionsById.get(entry.productId)}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={entry.quantity === "" ? "" : Number(entry.quantity)}
                  onChange={(event) =>
                    updateProductEntry(
                      listKey,
                      index,
                      "quantity",
                      event.target.value
                    )
                  }
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => removeProductEntry(listKey, index)}
                className="rounded-md border border-red-200 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-500 hover:text-white"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => addProductEntry(listKey)}
        className="rounded-md border border-primary px-4 py-2 text-xs font-semibold text-primary hover:bg-primary hover:text-iconBlack"
      >
        Add Product
      </button>
    </div>
  );

  const productCountSummary = useMemo(() => {
    const countQualifier = formState.applicableProducts.length;
    const countRewards = formState.rewardProducts.length;
    return `${countQualifier} applied • ${countRewards} reward`;
  }, [formState.applicableProducts.length, formState.rewardProducts.length]);

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800">
            {data?._id ? "Edit Order Scheme" : "Create Order Scheme"}
          </h2>
          <p className="text-sm text-gray-500">
            Configure a simple promotion scoped by city and associated products.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
        >
          Close
        </button>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">
              Scheme Name
            </label>
            <input
              required
              name="name"
              value={formState.name}
              onChange={handleTopLevelChange}
              placeholder="e.g., City Saver Promotion"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">
              Active Window (optional)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                name="startDate"
                value={formState.startDate}
                onChange={handleTopLevelChange}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <input
                type="date"
                name="endDate"
                value={formState.endDate}
                onChange={handleTopLevelChange}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="md:col-span-2 flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">
              Description
            </label>
            <textarea
              rows={3}
              name="description"
              value={formState.description}
              onChange={handleTopLevelChange}
              placeholder="Add internal notes about eligibility or special rules."
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="md:col-span-2 flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">
              Applicable Cities
            </label>
            <select
              multiple
              value={formState.cityIds}
              onChange={handleCityChange}
              className="min-h-[140px] rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {cities.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500">
              Leave blank to make this scheme available in every city.
            </p>
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                name="autoApply"
                checked={formState.autoApply}
                onChange={handleTopLevelChange}
              />
              Auto-apply during order placement
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                name="isActive"
                checked={formState.isActive}
                onChange={handleTopLevelChange}
              />
              Active
            </label>
          </div>
        </section>

        {renderProductEntries(
          formState.applicableProducts,
          "applicableProducts",
          "Products this scheme applies on",
          "These define the required purchases. Linking a product enables automatic eligibility checks."
        )}

        {renderProductEntries(
          formState.rewardProducts,
          "rewardProducts",
          "Reward products or perks",
          "These will be awarded once the scheme conditions are met."
        )}

        <section className="rounded-lg border border-gray-200 bg-infobg/30 p-4 text-sm text-gray-600">
          <p className="font-semibold text-gray-800">Summary</p>
          <p className="mt-1">Products configured: {productCountSummary}</p>
          <p>
            Cities scoped:{" "}
            {formState.cityIds.length
              ? `${formState.cityIds.length} selected`
              : "All cities"}
          </p>
          {loadingProducts && (
            <p className="text-xs text-gray-500">
              Loading product catalogue...
            </p>
          )}
        </section>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? data?._id
                ? "Updating..."
                : "Creating..."
              : data?._id
              ? "Update Scheme"
              : "Create Scheme"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default OrderSchemeForm;
