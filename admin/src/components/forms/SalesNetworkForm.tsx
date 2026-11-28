"use client";

import { toast } from "react-toastify";
import { FormField } from "@/hooks/types";
import { FaWpforms } from "react-icons/fa";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { AiOutlineInfoCircle } from "react-icons/ai";
import DynamicForm from "@/components/common/DynamicForm";
import { useCallback, useEffect, useRef, useState } from "react";

type SalesNetworkRole =
  | "dealers"
  | "consumers"
  | "carpenters"
  | "sales-person"
  | "distributors"
  | "workshop-owners";

const ROLE_LABEL: Record<SalesNetworkRole, string> = {
  dealers: "Dealer",
  consumers: "Consumer",
  carpenters: "Carpenter",
  distributors: "Distributor",
  "sales-person": "Sales Person",
  "workshop-owners": "Workshop Owner",
};

const ROLE_ENDPOINT_KEY: Record<SalesNetworkRole, string> = {
  dealers: "Dealers",
  consumers: "Consumers",
  carpenters: "Carpenters",
  distributors: "Distributors",
  "sales-person": "Sales Persons",
  "workshop-owners": "Workshop Owners",
};

type ParentFieldKey =
  | "parentDealer"
  | "parentSalesPerson"
  | "parentDistributor"
  | "parentCarpenter";

type ParentFieldConfig = {
  label: string;
  required?: boolean;
  readOnly?: boolean;
  placeholder: string;
  helperText?: string;
  name: ParentFieldKey;
  dependsOn?: ParentFieldKey;
  optionsRole: SalesNetworkRole;
};

const ROLE_PARENT_CONFIG: Record<SalesNetworkRole, ParentFieldConfig[]> = {
  "sales-person": [],
  distributors: [
    {
      required: true,
      name: "parentSalesPerson",
      optionsRole: "sales-person",
      label: "Assigned Sales Person",
      placeholder: "Select sales person",
    },
  ],
  dealers: [
    {
      name: "parentDistributor",
      label: "Primary Distributor",
      placeholder: "Select distributor",
      required: false,
      optionsRole: "distributors",
    },
    {
      required: true,
      label: "Sales Person",
      name: "parentSalesPerson",
      optionsRole: "sales-person",
      placeholder: "Select sales person",
      helperText:
        "Auto-selected from distributor, but can be overridden if needed.",
    },
  ],
  consumers: [
    {
      name: "parentDealer",
      label: "Primary Dealer",
      placeholder: "Select dealer",
      required: true,
      optionsRole: "dealers",
    },
  ],
  carpenters: [
    {
      name: "parentDealer",
      label: "Primary Dealer",
      placeholder: "Select dealer",
      required: true,
      optionsRole: "dealers",
    },
  ],
  "workshop-owners": [
    {
      name: "parentCarpenter",
      label: "Linked Carpenter",
      placeholder: "Select carpenter",
      required: true,
      optionsRole: "carpenters",
    },
  ],
};

type SalesNetworkFormProps = {
  data?: any;
  onClose?: () => void;
  networkRole: SalesNetworkRole;
  setPaginate?: (pagination: any) => void;
  setFilteredData?: (data: any) => void;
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

const buildBaseFields = (
  role: SalesNetworkRole,
  parentConfigs: ParentFieldConfig[]
): FormField[] => {
  const roleLabel = ROLE_LABEL[role];
  const fields: FormField[] = [
    {
      type: "text",
      name: "code",
      label: "Reference Code",
      placeholder: "E.g., SP-001",
    },
    {
      type: "text",
      name: "name",
      label: `${roleLabel} Name`,
      placeholder: `Enter ${roleLabel.toLowerCase()} name`,
      required: true,
    },
    {
      type: "text",
      name: "businessName",
      label: "Business / Firm Name",
      placeholder: "Registered business name",
    },
    {
      type: "text",
      name: "contactPerson",
      label: "Contact Person",
      placeholder: "Primary point of contact",
    },
    {
      type: "text",
      name: "phone",
      label: "Primary Phone",
      placeholder: "10-digit contact number",
      required: true,
    },
    {
      type: "text",
      name: "alternatePhone",
      label: "Alternate Phone",
      placeholder: "Backup contact number",
    },
    {
      type: "text",
      name: "whatsappNumber",
      label: "WhatsApp Number",
      placeholder: "WhatsApp-enabled mobile number",
    },
    {
      type: "email",
      name: "email",
      label: "Email Address",
      placeholder: "official@email.com",
    },
    {
      type: "select",
      name: "status",
      label: "Account Status",
      placeholder: "Select status",
      required: true,
      options: statusOptions,
    },
    {
      type: "text",
      name: "gstNumber",
      label: "GST Number",
      placeholder: "GSTIN (optional)",
    },
    {
      type: "text",
      name: "panNumber",
      label: "PAN Number",
      placeholder: "PAN (optional)",
    },
    {
      type: "textarea",
      name: "notes",
      label: "Additional Notes",
      placeholder: "Add internal notes or remarks",
      widthFull: true,
    },
    {
      type: "br",
      widthFull: true,
      name: "address-divider",
      label: "Address & Location",
    },
    {
      type: "text",
      name: "addressLine1",
      label: "Address Line 1",
      placeholder: "Building name, plot no., etc.",
      required: true,
      widthFull: true,
    },
    {
      type: "text",
      name: "addressLine2",
      label: "Address Line 2",
      placeholder: "Floor, street, locality",
      widthFull: true,
    },
    {
      type: "text",
      name: "addressArea",
      label: "Area / Locality",
      placeholder: "Commercial area or neighborhood",
    },
    {
      type: "text",
      name: "addressLandmark",
      label: "Landmark",
      placeholder: "Nearest landmark",
    },
    {
      type: "select",
      name: "countryId",
      label: "Country",
      placeholder: "Select country",
      required: true,
      options: [],
    },
    {
      type: "select",
      name: "stateId",
      label: "State",
      placeholder: "Select state",
      required: true,
      options: [],
    },
    {
      type: "select",
      name: "cityId",
      label: "City / District",
      placeholder: "Select city",
      required: true,
      options: [],
    },
    {
      type: "select",
      name: "pincodeId",
      label: "Pincode",
      placeholder: "Select pincode",
      options: [],
    },
  ];

  if (parentConfigs.length) {
    fields.push({
      type: "br",
      widthFull: true,
      name: "hierarchy-divider",
      label: "Hierarchy Mapping",
    });

    parentConfigs.forEach((config) => {
      fields.push({
        type: "select",
        name: config.name,
        label: config.label,
        placeholder: config.placeholder,
        required: config.required,
        options: [],
        isDisabled: config.readOnly,
      });

      if (config.helperText) {
        fields.push({
          type: "label",
          name: `${config.name}-helper`,
          label: config.helperText,
        } as FormField);
      }
    });
  }

  if (
    role === "consumers" ||
    role === "carpenters" ||
    role === "workshop-owners"
  ) {
    fields.push({
      type: "text",
      name: "hierarchyPreview",
      label: "Linked Hierarchy (auto-filled)",
      placeholder: "Will populate after selecting parent",
      isDisabled: true,
      widthFull: true,
    });
  }

  return fields;
};

const defaultFormState = (
  role: SalesNetworkRole,
  data?: any
): Record<string, any> => {
  const base = {
    code: "",
    name: "",
    businessName: "",
    contactPerson: "",
    phone: "",
    alternatePhone: "",
    whatsappNumber: "",
    email: "",
    status: "active",
    gstNumber: "",
    panNumber: "",
    notes: "",
    tags: "",
    addressLine1: "",
    addressLine2: "",
    addressArea: "",
    addressLandmark: "",
    countryId: "",
    stateId: "",
    cityId: "",
    pincodeId: "",
    parentSalesPerson: "",
    parentDistributor: "",
    parentDealer: "",
    parentCarpenter: "",
    hierarchyPreview: "",
    salesPersonName: "",
    distributorName: "",
    dealerName: "",
    carpenterName: "",
  };

  if (data && data._id) {
    base.code = data.code || "";
    base.name = data.name || "";
    base.businessName = data.businessName || "";
    base.contactPerson = data.contactPerson || "";
    base.phone = data.phone || "";
    base.alternatePhone = data.alternatePhone || "";
    base.whatsappNumber = data.whatsappNumber || "";
    base.email = data.email || "";
    base.status = data.status || "active";
    base.gstNumber = data.gstNumber || "";
    base.panNumber = data.panNumber || "";
    base.notes = data.notes || "";
    base.tags = Array.isArray(data.tags) ? data.tags.join(", ") : "";
    base.addressLine1 = data.address?.line1 || "";
    base.addressLine2 = data.address?.line2 || "";
    base.addressArea = data.address?.area || "";
    base.addressLandmark = data.address?.landmark || "";
    base.countryId = data.address?.countryId || "";
    base.stateId = data.address?.stateId || "";
    base.cityId = data.address?.cityId || "";
    base.pincodeId = data.address?.pincodeId || "";
    base.parentSalesPerson = data.salesPersonId || "";
    base.parentDistributor = data.distributorId || "";
    base.parentDealer = data.dealerId || "";
    base.parentCarpenter = data.carpenterId || "";
    base.salesPersonName = data.salesPersonName || "";
    base.distributorName = data.distributorName || "";
    base.dealerName = data.dealerName || "";
    base.carpenterName = data.carpenterName || "";
    base.hierarchyPreview = [
      base.salesPersonName,
      base.distributorName,
      base.dealerName,
      base.carpenterName,
    ]
      .filter(Boolean)
      .join(" → ");
  } else if (
    role === "consumers" ||
    role === "carpenters" ||
    role === "workshop-owners"
  ) {
    base.hierarchyPreview = "";
  }

  return base;
};

const SalesNetworkForm: React.FC<SalesNetworkFormProps> = ({
  data = {},
  onClose,
  networkRole,
  setPaginate,
  setFilteredData,
}) => {
  const roleLabel = ROLE_LABEL[networkRole];
  const parentConfigs = ROLE_PARENT_CONFIG[networkRole];
  const [formField, setFormField] = useState<FormField[]>(
    buildBaseFields(networkRole, parentConfigs)
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<Record<string, any>>(
    defaultFormState(networkRole, data)
  );

  const parentOptionCache = useRef<Record<string, any>>({});

  const endpointKey = ROLE_ENDPOINT_KEY[networkRole];
  const endpointUrl = endpoints[endpointKey]?.url;

  const updateFieldOptions = useCallback(
    (fieldName: string, options: OptionItem[]) => {
      setFormField((prev) =>
        prev.map((field) =>
          field.name === fieldName ? { ...field, options } : field
        )
      );
    },
    []
  );

  const clearChildFields = useCallback((fields: string[]) => {
    setFormData((prev) => {
      const updated = { ...prev };
      fields.forEach((field) => {
        updated[field] = "";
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
      if (response?.success) {
        const list = Array.isArray(response.data)
          ? response.data
          : response.data?.result || [];
        const options = list.map((item: any) => ({
          label: item._id,
          value: item.name,
        }));
        updateFieldOptions("countryId", options);
      }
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
        const list = Array.isArray(response?.data)
          ? response?.data
          : response?.data?.result || [];
        const options = list.map((item: any) => ({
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
        const list = Array.isArray(response?.data)
          ? response?.data
          : response?.data?.result || [];
        const options = list.map((item: any) => ({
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
        const list = Array.isArray(response?.data?.result)
          ? response?.data?.result
          : Array.isArray(response?.data)
          ? response?.data
          : [];
        const options = list.map((item: any) => ({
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

  const fetchParentOptions = useCallback(
    async (config: ParentFieldConfig, filters: Record<string, any> = {}) => {
      try {
        const response: any = await Fetch(
          `/api/network/member/${config.optionsRole}/options`,
          { ...filters },
          5000,
          true,
          false
        );
        if (response?.success) {
          const list = Array.isArray(response.data)
            ? response.data
            : response.data?.result || [];
          const options = list.map((item: any) => {
            parentOptionCache.current[item._id] = item;
            return {
              label: item._id,
              value: item.name || item.businessName || item.code,
              email: item.email,
            };
          });
          updateFieldOptions(config.name, options);
        }
      } catch (error) {
        console.log(`Failed to load options for ${config.name}`, error);
        updateFieldOptions(config.name, []);
      }
    },
    [updateFieldOptions]
  );

  const buildHierarchyPreview = (payload: Record<string, any>) => {
    const pieces: string[] = [];
    if (payload.salesPersonName) pieces.push(payload.salesPersonName);
    if (payload.distributorName) pieces.push(payload.distributorName);
    if (payload.dealerName) pieces.push(payload.dealerName);
    if (payload.carpenterName) pieces.push(payload.carpenterName);
    return pieces.join(" → ");
  };

  useEffect(() => {
    const bootstrap = async () => {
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

      for (const cfg of parentConfigs) {
        const filters: Record<string, any> = {};
        if (cfg.dependsOn && formData[cfg.dependsOn]) {
          filters[cfg.dependsOn] = formData[cfg.dependsOn];
        }
        await fetchParentOptions(cfg, filters);
      }
      setLoading(false);
    };

    bootstrap();
    // We intentionally rely on the initial formData snapshot for bootstrap
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loading) {
      if (!formData.countryId) {
        updateFieldOptions("stateId", []);
        clearChildFields(["stateId", "cityId", "pincodeId"]);
      } else {
        fetchStates(formData.countryId);
      }
    }
  }, [
    formData.countryId,
    fetchStates,
    clearChildFields,
    loading,
    updateFieldOptions,
  ]);

  useEffect(() => {
    if (!loading) {
      if (!formData.stateId) {
        updateFieldOptions("cityId", []);
        clearChildFields(["cityId", "pincodeId"]);
      } else {
        fetchCities(formData.stateId);
      }
    }
  }, [
    formData.stateId,
    fetchCities,
    clearChildFields,
    loading,
    updateFieldOptions,
  ]);

  useEffect(() => {
    if (!loading) {
      if (!formData.cityId) {
        updateFieldOptions("pincodeId", []);
        clearChildFields(["pincodeId"]);
      } else {
        fetchPincodes(formData.cityId);
      }
    }
  }, [
    formData.cityId,
    fetchPincodes,
    clearChildFields,
    loading,
    updateFieldOptions,
  ]);

  const fetchMemberMeta = async (role: SalesNetworkRole, id: string) => {
    if (!id) return null;
    if (parentOptionCache.current[id]) return parentOptionCache.current[id];
    try {
      const response: any = await Fetch(
        `/api/network/member/${role}/${id}`,
        {},
        5000,
        true,
        false
      );
      if (response?.success && response.data) {
        parentOptionCache.current[id] = response.data;
        return response.data;
      }
    } catch (error) {
      console.log(`Failed to fetch member details for ${role}`, error);
    }
    return null;
  };

  useEffect(() => {
    if (loading) return;
    if (networkRole !== "dealers") return;

    let cancelled = false;
    const syncDistributor = async () => {
      if (!formData.parentDistributor) {
        setFormData((prev) => {
          const next = {
            ...prev,
            distributorName: "",
          };
          (next as any).hierarchyPreview = buildHierarchyPreview(next);
          return next;
        });
        return;
      }

      const distributor = await fetchMemberMeta(
        "distributors",
        formData.parentDistributor
      );
      if (cancelled || !distributor) return;

      const salesPerson = distributor.parentSalesPerson
        ? await fetchMemberMeta("sales-person", distributor.parentSalesPerson)
        : null;

      setFormData((prev) => {
        const next = {
          ...prev,
          parentSalesPerson:
            distributor.parentSalesPerson || prev.parentSalesPerson || "",
          distributorName:
            distributor.name ||
            distributor.businessName ||
            prev.distributorName ||
            "",
          salesPersonName:
            salesPerson?.name ||
            salesPerson?.businessName ||
            prev.salesPersonName ||
            "",
        };
        (next as any).hierarchyPreview = buildHierarchyPreview(next);
        return next;
      });
    };
    syncDistributor();

    return () => {
      cancelled = true;
    };
  }, [formData.parentDistributor, loading, networkRole]);

  useEffect(() => {
    if (loading) return;
    if (networkRole !== "consumers" && networkRole !== "carpenters") return;

    let cancelled = false;
    const syncDealer = async () => {
      if (!formData.parentDealer) {
        setFormData((prev) => {
          const next = {
            ...prev,
            parentSalesPerson: "",
            parentDistributor: "",
            salesPersonName: "",
            distributorName: "",
            dealerName: "",
          };
          (next as any).hierarchyPreview = buildHierarchyPreview(next);
          return next;
        });
        return;
      }

      const dealer = await fetchMemberMeta("dealers", formData.parentDealer);
      if (cancelled || !dealer) return;

      const salesPerson = dealer.parentSalesPerson
        ? await fetchMemberMeta("sales-person", dealer.parentSalesPerson)
        : null;
      const distributor = dealer.parentDistributor
        ? await fetchMemberMeta("distributors", dealer.parentDistributor)
        : null;

      setFormData((prev) => {
        const next = {
          ...prev,
          parentSalesPerson:
            dealer.parentSalesPerson || prev.parentSalesPerson || "",
          parentDistributor:
            dealer.parentDistributor || prev.parentDistributor || "",
          salesPersonName:
            salesPerson?.name ||
            salesPerson?.businessName ||
            prev.salesPersonName ||
            "",
          distributorName:
            distributor?.name ||
            distributor?.businessName ||
            prev.distributorName ||
            "",
          dealerName:
            dealer.name || dealer.businessName || prev.dealerName || "",
        };
        (next as any).hierarchyPreview = buildHierarchyPreview(next);
        return next;
      });
    };
    syncDealer();

    return () => {
      cancelled = true;
    };
  }, [formData.parentDealer, loading, networkRole]);

  useEffect(() => {
    if (loading) return;
    if (networkRole !== "workshop-owners") return;

    let cancelled = false;
    const syncCarpenter = async () => {
      if (!formData.parentCarpenter) {
        setFormData((prev) => {
          const next = {
            ...prev,
            parentDealer: "",
            parentDistributor: "",
            parentSalesPerson: "",
            carpenterName: "",
            dealerName: "",
            distributorName: "",
            salesPersonName: "",
          };
          (next as any).hierarchyPreview = buildHierarchyPreview(next);
          return next;
        });
        return;
      }

      const carpenter = await fetchMemberMeta(
        "carpenters",
        formData.parentCarpenter
      );
      if (cancelled || !carpenter) return;

      const dealer = carpenter.parentDealer
        ? await fetchMemberMeta("dealers", carpenter.parentDealer)
        : null;
      const distributor = carpenter.parentDistributor
        ? await fetchMemberMeta("distributors", carpenter.parentDistributor)
        : null;
      const salesPerson = carpenter.parentSalesPerson
        ? await fetchMemberMeta("sales-person", carpenter.parentSalesPerson)
        : null;

      setFormData((prev) => {
        const next = {
          ...prev,
          parentDealer: carpenter.parentDealer || prev.parentDealer || "",
          parentDistributor:
            carpenter.parentDistributor || prev.parentDistributor || "",
          parentSalesPerson:
            carpenter.parentSalesPerson || prev.parentSalesPerson || "",
          carpenterName:
            carpenter.name ||
            carpenter.businessName ||
            prev.carpenterName ||
            "",
          dealerName:
            dealer?.name || dealer?.businessName || prev.dealerName || "",
          distributorName:
            distributor?.name ||
            distributor?.businessName ||
            prev.distributorName ||
            "",
          salesPersonName:
            salesPerson?.name ||
            salesPerson?.businessName ||
            prev.salesPersonName ||
            "",
        };
        (next as any).hierarchyPreview = buildHierarchyPreview(next);
        return next;
      });
    };
    syncCarpenter();

    return () => {
      cancelled = true;
    };
  }, [formData.parentCarpenter, loading, networkRole]);

  useEffect(() => {
    if (loading) return;
    if (
      networkRole !== "sales-person" &&
      networkRole !== "distributors" &&
      networkRole !== "dealers"
    ) {
      return;
    }

    let cancelled = false;
    const syncSalesPerson = async () => {
      if (!formData.parentSalesPerson) {
        setFormData((prev) => {
          const next = { ...prev, salesPersonName: "" };
          (next as any).hierarchyPreview = buildHierarchyPreview(next);
          return next;
        });
        return;
      }

      const salesPerson = await fetchMemberMeta(
        "sales-person",
        formData.parentSalesPerson
      );
      if (cancelled || !salesPerson) return;

      setFormData((prev) => {
        const next = {
          ...prev,
          salesPersonName:
            salesPerson.name ||
            salesPerson.businessName ||
            prev.salesPersonName,
        };
        (next as any).hierarchyPreview = buildHierarchyPreview(next);
        return next;
      });
    };
    syncSalesPerson();

    return () => {
      cancelled = true;
    };
  }, [formData.parentSalesPerson, loading, networkRole]);

  const makeApiCall = async (updatedData: Record<string, any>) => {
    try {
      if (!endpointUrl) {
        toast.error("Endpoint configuration missing");
        return;
      }

      const payload: Record<string, any> = {
        role: networkRole,
        code: (updatedData.code || "").trim() || undefined,
        name: (updatedData.name || "").trim(),
        businessName: (updatedData.businessName || "").trim() || undefined,
        contactPerson: (updatedData.contactPerson || "").trim() || undefined,
        phone: (updatedData.phone || "").trim(),
        alternatePhone: (updatedData.alternatePhone || "").trim() || undefined,
        whatsappNumber: (updatedData.whatsappNumber || "").trim() || undefined,
        email: (updatedData.email || "").trim() || undefined,
        status: updatedData.status || "active",
        gstNumber: (updatedData.gstNumber || "").trim() || undefined,
        panNumber: (updatedData.panNumber || "").trim() || undefined,
        notes: (updatedData.notes || "").trim() || undefined,
        tags: updatedData.tags
          ? updatedData.tags
              .split(",")
              .map((tag: string) => tag.trim())
              .filter((tag: string) => tag.length > 0)
          : undefined,
        address: {
          line1: (updatedData.addressLine1 || "").trim(),
          line2: (updatedData.addressLine2 || "").trim() || undefined,
          area: (updatedData.addressArea || "").trim() || undefined,
          landmark: (updatedData.addressLandmark || "").trim() || undefined,
          countryId: updatedData.countryId,
          stateId: updatedData.stateId,
          cityId: updatedData.cityId,
          pincodeId: updatedData.pincodeId || undefined,
        },
        parentSalesPerson: updatedData.parentSalesPerson || undefined,
        parentDistributor: updatedData.parentDistributor || undefined,
        parentDealer: updatedData.parentDealer || undefined,
        parentCarpenter: updatedData.parentCarpenter || undefined,
      };

      setSubmitting(true);
      const url = `${endpointUrl}${data._id ? "/" + data._id : ""}`;
      const response: any = data._id
        ? await Put(url, payload)
        : await Post(url, payload);

      if (response.success) {
        const refresh: any = await Fetch(endpointUrl, {}, 5000, true, false);
        if (refresh?.success) {
          setFilteredData?.(
            refresh?.data?.result || refresh?.data?.data || refresh?.data
          );
          if (refresh?.data?.pagination) {
            setPaginate?.(refresh.data.pagination);
          }
        }
        toast.success(response.message || `${roleLabel} saved successfully`);
        onClose?.();
      } else {
        toast.error(response?.message || "Something went wrong. Try again.");
      }
    } catch (error: any) {
      console.log("Error while saving sales network member", error);
      toast.error(
        error?.message || `Unable to save ${roleLabel.toLowerCase()} details`
      );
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
              {formData?._id ? "Edit" : "Create"} {roleLabel}
            </h1>
            <p className="text-gray-500 text-sm flex items-center gap-1">
              <AiOutlineInfoCircle className="text-primary" />
              Maintain hierarchy mapping and address for each{" "}
              {roleLabel.toLowerCase()}.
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

export default SalesNetworkForm;
