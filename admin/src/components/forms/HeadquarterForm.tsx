"use client";

import { toast } from "react-toastify";
import { FormField } from "@/hooks/types";
import { FaWpforms } from "react-icons/fa";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { AiOutlineInfoCircle } from "react-icons/ai";
import DynamicForm from "@/components/common/DynamicForm";
import { useCallback, useEffect, useMemo, useState } from "react";

type HeadquarterFormProps = {
  data?: any;
  formType: string;
  onClose?: () => void;
  setFilteredData?: (data: any) => void;
  setPaginate?: (pagination: any) => void;
};

type OptionItem = {
  label: string;
  value: string;
  email?: string;
};

const statusOptions: OptionItem[] = [
  { label: "active", value: "Active" },
  { label: "inactive", value: "Inactive" },
];

const baseFields: FormField[] = [
  {
    type: "text",
    name: "name",
    label: "Headquarter Name",
    placeholder: "e.g., Mumbai Corporate Office",
    required: true,
  },
  {
    type: "text",
    name: "slug",
    label: "URL Slug",
    placeholder: "auto-generated if left empty",
  },
  {
    type: "select",
    name: "status",
    label: "Status",
    options: statusOptions,
    placeholder: "Select status",
    required: true,
  },
  {
    rows: 1,
    widthFull: true,
    type: "textarea",
    name: "description",
    label: "Description",
    placeholder: "Short summary or notes",
  },
  {
    type: "text",
    name: "contactPerson",
    label: "Contact Person",
    placeholder: "Point of contact",
  },
  {
    type: "email",
    name: "email",
    label: "Email",
    placeholder: "contact@example.com",
  },
  {
    type: "text",
    name: "phone",
    label: "Phone Number",
    placeholder: "Helpline or reception number",
  },
  {
    type: "text",
    name: "addressLine1",
    label: "Address Line 1",
    placeholder: "Building, street",
    required: true,
    widthFull: true,
  },
  {
    type: "text",
    name: "addressLine2",
    label: "Address Line 2",
    placeholder: "Area, floor, suite",
    widthFull: true,
  },
  {
    type: "text",
    name: "landmark",
    label: "Landmark",
    placeholder: "Nearby landmark",
  },
  {
    type: "select",
    name: "countryId",
    label: "Country",
    placeholder: "Select country",
    options: [],
    required: true,
  },
  {
    type: "select",
    name: "stateId",
    label: "State",
    placeholder: "Select state",
    options: [],
    required: true,
  },
  {
    type: "select",
    name: "cityId",
    label: "City",
    placeholder: "Select city",
    options: [],
    required: true,
  },
  {
    type: "select",
    name: "pincodeId",
    label: "Pincode",
    placeholder: "Select pincode",
    options: [],
  },
  {
    type: "text",
    name: "latitude",
    label: "Latitude",
    placeholder: "Optional GPS latitude",
  },
  {
    type: "text",
    name: "longitude",
    label: "Longitude",
    placeholder: "Optional GPS longitude",
  },
];

const defaultFormState = (data?: any) => ({
  name: data?.name || "",
  slug: data?.slug || "",
  description: data?.description || "",
  status: data?.status || "active",
  contactPerson: data?.contactPerson || "",
  email: data?.email || "",
  phone: data?.phone || "",
  addressLine1: data?.addressLine1 || "",
  addressLine2: data?.addressLine2 || "",
  landmark: data?.landmark || "",
  countryId: data?.countryId || "",
  stateId: data?.stateId || "",
  cityId: data?.cityId || "",
  pincodeId: data?.pincodeId || "",
  latitude:
    data?.latitude !== undefined && data?.latitude !== null
      ? String(data.latitude)
      : "",
  longitude:
    data?.longitude !== undefined && data?.longitude !== null
      ? String(data.longitude)
      : "",
});

const HeadquarterForm: React.FC<HeadquarterFormProps> = ({
  data,
  onClose,
  setPaginate,
  setFilteredData,
  formType,
}) => {
  const [formField, setFormField] = useState<FormField[]>(baseFields);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formData, setFormData] = useState<Record<string, any>>(
    defaultFormState(data)
  );

  const endpointUrl = useMemo(() => endpoints[formType]?.url || "", [formType]);

  const updateFieldOptions = useCallback(
    (name: string, options: OptionItem[]) => {
      setFormField((prev) =>
        prev.map((field) =>
          field.name === name ? { ...field, options } : field
        )
      );
    },
    []
  );

  const clearFields = useCallback((fields: string[]) => {
    setFormData((prev) => {
      const updated = { ...prev };
      fields.forEach((key) => {
        updated[key] = "";
      });
      return updated;
    });
  }, []);

  const fetchCountries = useCallback(async () => {
    try {
      const response: any = await Fetch(
        "/api/location/country",
        { pagination: false },
        5000,
        true,
        false
      );
      const countryData = Array.isArray(response?.data)
        ? response.data
        : response?.data?.result || [];
      const options = countryData.map((item: any) => ({
        label: item._id,
        value: item.name,
      }));
      updateFieldOptions("countryId", options);
    } catch (error) {
      console.log("Failed to load countries", error);
    }
  }, [updateFieldOptions]);

  const fetchStates = useCallback(
    async (countryId: string) => {
      if (!countryId) {
        updateFieldOptions("stateId", []);
        return;
      }
      try {
        const response: any = await Fetch(
          "/api/location/state",
          { pagination: false, countryId },
          5000,
          true,
          false
        );
        const stateData = Array.isArray(response?.data)
          ? response.data
          : response?.data?.result || [];
        const options = stateData.map((item: any) => ({
          label: item._id,
          value: item.name,
        }));
        updateFieldOptions("stateId", options);
      } catch (error) {
        console.log("Failed to load states", error);
        updateFieldOptions("stateId", []);
      }
    },
    [updateFieldOptions]
  );

  const fetchCities = useCallback(
    async (stateId: string) => {
      if (!stateId) {
        updateFieldOptions("cityId", []);
        return;
      }
      try {
        const response: any = await Fetch(
          "/api/location/city",
          { pagination: false, stateId },
          5000,
          true,
          false
        );
        const cityData = Array.isArray(response?.data)
          ? response.data
          : response?.data?.result || [];
        const options = cityData.map((item: any) => ({
          label: item._id,
          value: item.name,
        }));
        updateFieldOptions("cityId", options);
      } catch (error) {
        console.log("Failed to load cities", error);
        updateFieldOptions("cityId", []);
      }
    },
    [updateFieldOptions]
  );

  const fetchPincodes = useCallback(
    async (cityId: string) => {
      if (!cityId) {
        updateFieldOptions("pincodeId", []);
        return;
      }
      try {
        const response: any = await Fetch(
          "/api/location/pincode",
          { pagination: false, cityId },
          5000,
          true,
          false
        );
        const pincodeData = Array.isArray(response?.data?.result)
          ? response.data.result
          : Array.isArray(response?.data)
          ? response.data
          : [];
        const options = pincodeData.map((item: any) => ({
          label: item._id,
          value: `${item.code} - ${item.name}`,
        }));
        updateFieldOptions("pincodeId", options);
      } catch (error) {
        console.log("Failed to load pincodes", error);
        updateFieldOptions("pincodeId", []);
      }
    },
    [updateFieldOptions]
  );

  useEffect(() => {
    const initialise = async () => {
      setLoading(true);
      await fetchCountries();
      if (formData.countryId) {
        await fetchStates(formData.countryId);
      }
      if (formData.stateId) {
        await fetchCities(formData.stateId);
      }
      if (formData.cityId) {
        await fetchPincodes(formData.cityId);
      }
      setLoading(false);
    };

    initialise();
    // We intentionally bootstrap on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loading) {
      if (!formData.countryId) {
        updateFieldOptions("stateId", []);
        clearFields(["stateId", "cityId", "pincodeId"]);
      } else {
        fetchStates(formData.countryId);
      }
    }
  }, [
    formData.countryId,
    fetchStates,
    clearFields,
    loading,
    updateFieldOptions,
  ]);

  useEffect(() => {
    if (!loading) {
      if (!formData.stateId) {
        updateFieldOptions("cityId", []);
        clearFields(["cityId", "pincodeId"]);
      } else {
        fetchCities(formData.stateId);
      }
    }
  }, [formData.stateId, fetchCities, clearFields, loading, updateFieldOptions]);

  useEffect(() => {
    if (!loading) {
      if (!formData.cityId) {
        updateFieldOptions("pincodeId", []);
        clearFields(["pincodeId"]);
      } else {
        fetchPincodes(formData.cityId);
      }
    }
  }, [
    formData.cityId,
    fetchPincodes,
    clearFields,
    loading,
    updateFieldOptions,
  ]);

  const makeApiCall = async (updatedData: Record<string, any>) => {
    try {
      if (!endpointUrl) {
        toast.error("Endpoint configuration missing");
        return;
      }

      const payload = {
        name: updatedData.name?.trim(),
        slug: updatedData.slug?.trim() || undefined,
        description: updatedData.description?.trim() || undefined,
        status: updatedData.status || "active",
        contactPerson: updatedData.contactPerson?.trim() || undefined,
        email: updatedData.email?.trim() || undefined,
        phone: updatedData.phone?.trim() || undefined,
        addressLine1: updatedData.addressLine1?.trim(),
        addressLine2: updatedData.addressLine2?.trim() || undefined,
        landmark: updatedData.landmark?.trim() || undefined,
        countryId: updatedData.countryId,
        stateId: updatedData.stateId,
        cityId: updatedData.cityId,
        pincodeId: updatedData.pincodeId || undefined,
        latitude:
          updatedData.latitude !== ""
            ? Number(updatedData.latitude)
            : undefined,
        longitude:
          updatedData.longitude !== ""
            ? Number(updatedData.longitude)
            : undefined,
      };

      setSubmitting(true);
      const url = `${endpointUrl}${data?._id ? "/" + data._id : ""}`;
      const response: any = data?._id
        ? await Put(url, payload)
        : await Post(url, payload);

      if (response?.success) {
        const refresh: any = await Fetch(endpointUrl, {}, 5000, true, false);
        if (refresh?.success) {
          setFilteredData?.(
            refresh?.data?.result || refresh?.data?.data || refresh?.data
          );
          if (refresh?.data?.pagination) {
            setPaginate?.(refresh.data.pagination);
          }
        }
        toast.success(response?.message || "Headquarter saved successfully");
        onClose?.();
      } else {
        toast.error(response?.message || "Something went wrong!");
      }
    } catch (error: any) {
      console.log("Headquarter save error", error);
      toast.error(error?.message || "Unable to save headquarter");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-full bg-iconBlack text-primary">
            <FaWpforms className="text-2xl" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-black flex items-center gap-2">
              {data?._id ? "Edit Headquarter" : "Add Headquarter"}
            </h1>
            <p className="text-gray-500 text-sm flex items-center gap-1">
              <AiOutlineInfoCircle className="text-primary" />
              Maintain the official Nikit Chem offices with complete address and
              contact details.
            </p>
          </div>
        </div>
      </div>

      {!loading && (
        <DynamicForm
          fields={formField}
          returnAs="object"
          formData={formData}
          submitting={submitting}
          onClose={onClose}
          setFormData={setFormData}
          makeApiCall={makeApiCall}
        />
      )}

      {loading && (
        <div className="text-sm text-gray-500">
          Loading form configuration...
        </div>
      )}
    </div>
  );
};

export default HeadquarterForm;
