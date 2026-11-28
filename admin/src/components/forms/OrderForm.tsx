"use client";

import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Patch } from "@/hooks/apiUtils";
import { useCallback, useEffect, useMemo, useState } from "react";

type SelectOption = {
  value: string;
  label: string;
  meta?: Record<string, any>;
};

type OrderItem = {
  itemGroupId: string;
  quantity: number | "";
};

type OrderFormState = {
  notes: string;
  status: string;
  buyerId: string;
  sellerId: string;
  items: OrderItem[];
  paymentStatus: string;
  paymentReference: string;
};

type OrderFormProps = {
  data?: any;
  formType: string;
  onClose?: () => void;
  setPaginate?: (pagination: any) => void;
  setFilteredData?: (data: any[]) => void;
};

const ORDER_STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "returned", label: "Returned" },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
];

const NETWORK_ROLE_GROUPS = {
  buyer: [
    "consumers",
    "dealers",
    "carpenters",
    "workshop-owners",
    "distributors",
  ],
  seller: ["distributors", "sales-persons"],
};

const ORDER_CREATE_ENDPOINT = "/api/order";

const makeDefaultItem = (): OrderItem => ({
  itemGroupId: "",
  quantity: 1,
});

const toStringId = (value: any): string => {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    if (value?._id) return toStringId(value._id);
    if (value?.$oid) return String(value.$oid);
  }
  try {
    return value.toString();
  } catch {
    return "";
  }
};

const getDefaultFormState = (): OrderFormState => ({
  buyerId: "",
  sellerId: "",
  status: "pending",
  paymentStatus: "pending",
  notes: "",
  paymentReference: "",
  items: [makeDefaultItem()],
});

const mapApiList = (payload: any): any[] => {
  if (!payload) return [];
  if (Array.isArray(payload?.result)) {
    if (Array.isArray(payload?.result?.[0]?.data))
      return payload.result[0].data;
    return payload.result;
  }
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload)) return payload;
  return [];
};

const formatRole = (role?: string) =>
  (role || "")
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");

const buildNetworkLabel = (network: any): string => {
  if (!network) return "Sales Network";
  const parts: string[] = [];
  if (network.name) parts.push(network.name);
  if (network.businessName) parts.push(`(${network.businessName})`);
  if (network.role) parts.push(`• ${formatRole(network.role)}`);
  if (network.code) parts.push(`#${network.code}`);
  return parts.filter(Boolean).join(" ");
};

const buildItemGroupLabel = (group: any): string => {
  if (!group) return "Item";
  const productName =
    group?.product?.name ||
    group?.productName ||
    group?.product?.title ||
    "Product";
  const groupName = group?.group?.name || group?.groupName;
  const pack = group?.packing;
  const unitSymbol =
    group?.unit?.symbol || group?.unitSymbol || group?.unit?.name || "";
  const basePrice = Number(group?.listPrice ?? group?.awp ?? group?.mrp ?? 0);
  const priceLabel =
    !Number.isNaN(basePrice) && basePrice > 0
      ? `₹${basePrice.toLocaleString()}`
      : null;

  return [
    groupName,
    productName,
    pack && unitSymbol ? `${pack} ${unitSymbol}` : pack,
    priceLabel,
  ]
    .filter(Boolean)
    .join(" • ");
};

const formatAddressSummary = (address: any): string => {
  if (!address) return "Address not available";
  const parts = [
    address.line1,
    address.line2,
    address.landmark,
    address.area,
  ].filter(Boolean);
  return parts.join(", ") || "Address not available";
};

const dedupeOptions = (options: SelectOption[]): SelectOption[] => {
  const map = new Map<string, SelectOption>();
  options.forEach((option) => {
    if (!map.has(option.value)) {
      map.set(option.value, option);
    }
  });
  return Array.from(map.values());
};

const formatNumber = (value: number, fractionDigits = 2) =>
  value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  });

const extractWeightInKg = (
  packing?: string,
  unitSymbol?: string | null
): number | null => {
  const combined = `${packing ?? ""} ${unitSymbol ?? ""}`.trim().toLowerCase();
  if (!combined) return null;

  const weightMatch = combined.match(/([\d.]+)/);
  if (!weightMatch) return null;

  const value = parseFloat(weightMatch[1]);
  if (Number.isNaN(value) || value <= 0) return null;

  if (combined.includes("kg")) return value;
  if (combined.includes("g")) return value / 1000;
  if (combined.includes("ton") || combined.includes("t")) return value * 1000;
  return null;
};

const OrderForm: React.FC<OrderFormProps> = ({
  data,
  formType,
  onClose,
  setPaginate,
  setFilteredData,
}) => {
  const [formState, setFormState] = useState<OrderFormState>(
    getDefaultFormState()
  );
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [schemePreview, setSchemePreview] = useState<any[]>([]);
  const [buyerOptions, setBuyerOptions] = useState<SelectOption[]>([]);
  const [previewLoading, setPreviewLoading] = useState<boolean>(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [sellerOptions, setSellerOptions] = useState<SelectOption[]>([]);
  const [itemGroupOptions, setItemGroupOptions] = useState<SelectOption[]>([]);
  const isEditMode = Boolean(data?._id);
  const submitLabel = submitting
    ? isEditMode
      ? "Updating..."
      : "Creating..."
    : isEditMode
    ? "Update Order"
    : "Create Order";

  const itemGroupMap = useMemo(() => {
    const map = new Map<string, any>();
    itemGroupOptions.forEach((option) => {
      if (option.value) map.set(option.value, option.meta ?? {});
    });
    return map;
  }, [itemGroupOptions]);

  const productLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    itemGroupOptions.forEach((option) => {
      const meta = option.meta ?? {};
      const productId = toStringId(
        meta?.product?._id ?? meta?.productId ?? meta?.product?._id
      );
      if (!productId) return;
      const label =
        meta?.product?.name ??
        meta?.productName ??
        option.label ??
        `Product ${productId.slice(-6)}`;
      map.set(productId, label);
    });
    return map;
  }, [itemGroupOptions]);

  const getProductLabel = useCallback(
    (productId: any, fallbackLabel?: string) => {
      const id = toStringId(productId);
      if (id) {
        const mapped = productLabelMap.get(id);
        if (mapped) return mapped;
        return `Product ${id.slice(-6)}`;
      }
      if (fallbackLabel && fallbackLabel.trim()) return fallbackLabel;
      return "Product";
    },
    [productLabelMap]
  );

  const deriveItemPricing = useCallback(
    (item: OrderItem) => {
      const meta = item.itemGroupId ? itemGroupMap.get(item.itemGroupId) : null;
      const quantity = Number(item.quantity) || 0;

      if (!meta) {
        return {
          quantity,
          unitPrice: 0,
          unitDiscount: 0,
          gross: 0,
          discount: 0,
          net: 0,
          stdPacking: null,
          stdPackingUnits: 0,
          packLabel: "",
          packDisplay: "",
          unitSymbol: "",
          weightPerUnitKg: null,
          totalWeightKg: null,
          productName: "",
          listPrice: 0,
          mrp: 0,
          awp: 0,
        };
      }

      const unitPrice = Number(meta?.listPrice ?? meta?.awp ?? meta?.mrp ?? 0);
      const unitDiscount = Math.max(Number(meta?.mrpDiscount ?? 0), 0);
      const gross = unitPrice * quantity;
      const discount =
        unitDiscount > 0 ? Math.min(unitDiscount * quantity, gross) : 0;
      const net = Math.max(0, gross - discount);

      const unitSymbol =
        meta?.unit?.symbol ?? meta?.unitSymbol ?? meta?.unit?.name ?? "";
      const packLabel = (meta?.packing ?? "").trim();
      const packDisplay = [packLabel, unitSymbol]
        .filter(Boolean)
        .join(" ")
        .trim();
      const weightPerUnitKg = extractWeightInKg(packLabel, unitSymbol);
      const rawStdPacking = meta?.stdPacking;
      const parsedStdPacking =
        typeof rawStdPacking === "number"
          ? rawStdPacking
          : typeof rawStdPacking === "string"
          ? parseFloat(rawStdPacking)
          : NaN;
      const stdPacking =
        Number.isFinite(parsedStdPacking) && parsedStdPacking > 0
          ? parsedStdPacking
          : null;
      const stdPackingMultiplier = stdPacking ?? 1;
      const stdPackingUnits =
        quantity > 0 ? quantity * stdPackingMultiplier : 0;
      const totalWeightKg =
        weightPerUnitKg !== null ? weightPerUnitKg * stdPackingUnits : null;

      return {
        quantity,
        unitPrice,
        unitDiscount,
        gross,
        discount,
        net,
        stdPacking,
        stdPackingUnits,
        packLabel,
        packDisplay,
        unitSymbol,
        weightPerUnitKg,
        totalWeightKg,
        productName:
          meta?.product?.name ??
          meta?.productName ??
          meta?.product?.title ??
          "Product",
        listPrice: Number(meta?.listPrice ?? 0),
        mrp: Number(meta?.mrp ?? 0),
        awp: Number(meta?.awp ?? 0),
      };
    },
    [itemGroupMap]
  );

  const endpoint = endpoints[formType]?.url;

  const totals = useMemo(() => {
    const aggregate = formState.items.reduce(
      (acc, item) => {
        const pricing = deriveItemPricing(item);
        acc.gross += pricing.gross;
        acc.discount += pricing.discount;
        acc.net += pricing.net;
        acc.totalQuantity += pricing.quantity;
        acc.totalStdPacking += pricing.stdPackingUnits;
        if (typeof pricing.totalWeightKg === "number") {
          acc.totalWeightKg += pricing.totalWeightKg;
        }
        if (pricing.packDisplay) {
          acc.packDisplays.add(pricing.packDisplay);
        }
        if (
          typeof pricing.stdPacking === "number" &&
          pricing.stdPacking > 0
        ) {
          acc.stdPackSizes.add(pricing.stdPacking);
        }
        return acc;
      },
      {
        gross: 0,
        discount: 0,
        net: 0,
        totalQuantity: 0,
        totalStdPacking: 0,
        totalWeightKg: 0,
        packDisplays: new Set<string>(),
        stdPackSizes: new Set<number>(),
      }
    );
    const packDisplays = Array.from(aggregate.packDisplays);
    const primaryPackDisplay =
      packDisplays.length === 1 ? packDisplays[0] : null;
    const stdPackSizes = Array.from(aggregate.stdPackSizes);
    const primaryStdPackingPerCarton =
      stdPackSizes.length === 1 ? stdPackSizes[0] : null;

    return {
      gross: aggregate.gross,
      discount: aggregate.discount,
      net: aggregate.net,
      totalQuantity: aggregate.totalQuantity,
      totalStdPacking: aggregate.totalStdPacking,
      totalWeightKg: aggregate.totalWeightKg,
      primaryPackDisplay,
      primaryStdPackingPerCarton,
    };
  }, [formState.items, deriveItemPricing]);

  const itemBreakdown = useMemo(
    () =>
      formState.items
        .map((item, index) => {
          if (!item.itemGroupId) return null;
          const pricing = deriveItemPricing(item);
          if (!pricing.quantity) return null;
          const pack = pricing.packDisplay;
          const weightPerUnitKg =
            typeof pricing.weightPerUnitKg === "number"
              ? pricing.weightPerUnitKg
              : null;
          const totalWeightKg =
            typeof pricing.totalWeightKg === "number"
              ? pricing.totalWeightKg
              : null;
          const stdPackingUnits =
            typeof pricing.stdPackingUnits === "number"
              ? pricing.stdPackingUnits
              : null;

          return {
            key: `${item.itemGroupId}-${index}`,
            name: pricing.productName,
            pack: pack || "-",
            quantity: pricing.quantity,
            net: pricing.net,
            weightPerUnitKg,
            totalWeightKg,
            stdPackingUnits,
          };
        })
        .filter(Boolean) as Array<{
        key: string;
        name: string;
        pack: string;
        quantity: number;
        net: number;
        weightPerUnitKg: number | null;
        totalWeightKg: number | null;
        stdPackingUnits: number | null;
      }>,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [formState.items, itemGroupMap, deriveItemPricing]
  );

  const refreshListing = async () => {
    try {
      if (!endpoint) return;
      const response: any = await Fetch(endpoint, {}, 5000, true, false);
      if (response?.success) {
        const list = mapApiList(response?.data ?? response);
        if (Array.isArray(list)) {
          setFilteredData?.(list);
        }
        const pagination =
          response?.data?.pagination ?? response?.pagination ?? null;
        if (pagination) setPaginate?.(pagination);
      }
    } catch (error) {
      console.log("Failed to refresh orders:", error);
    }
  };

  const loadSalesNetworks = async () => {
    try {
      const roleSet = Array.from(
        new Set([...NETWORK_ROLE_GROUPS.buyer, ...NETWORK_ROLE_GROUPS.seller])
      );
      const responses = await Promise.all(
        roleSet.map(async (role) => {
          try {
            const res: any = await Fetch(
              `/api/network/member/${role}`,
              { pagination: false, limit: 500 },
              10000,
              true,
              false
            );
            return { role, list: mapApiList(res?.data ?? res) };
          } catch (error) {
            console.log(`Unable to load ${role} members:`, error);
            return { role, list: [] };
          }
        })
      );

      const roleMap = new Map<string, any[]>();
      responses.forEach(({ role, list }) => {
        roleMap.set(role, list);
      });

      const buildOptionsForRoles = (roles: string[]) => {
        const aggregate: SelectOption[] = [];
        roles.forEach((role) => {
          const entries = roleMap.get(role) ?? [];
          entries.forEach((network: any) => {
            if (!network?._id) return;
            aggregate.push({
              value: network._id,
              label: buildNetworkLabel(network),
              meta: network,
            });
          });
        });
        return dedupeOptions(aggregate);
      };

      setBuyerOptions(buildOptionsForRoles(NETWORK_ROLE_GROUPS.buyer));
      setSellerOptions(buildOptionsForRoles(NETWORK_ROLE_GROUPS.seller));
    } catch (error) {
      console.log("Unable to load sales network data:", error);
      toast.error("Failed to load sales network members.");
    }
  };

  const loadItemGroups = async () => {
    try {
      const response: any = await Fetch(
        "/api/master",
        { pagination: false, limit: 500, status: "Active" },
        10000,
        true,
        false
      );
      const payload = response?.data ?? response;
      const list = mapApiList(payload);
      const options = list
        .map((itemGroup: any) => ({
          value: itemGroup?._id || "",
          label: buildItemGroupLabel(itemGroup),
          meta: itemGroup,
        }))
        .filter((option: SelectOption) => option.value)
        .sort((a, b) => a.label.localeCompare(b.label));
      setItemGroupOptions(dedupeOptions(options));
    } catch (error) {
      console.log("Unable to load item master groups:", error);
      toast.error("Failed to load item master groups.");
    }
  };

  useEffect(() => {
    loadSalesNetworks();
    loadItemGroups();
  }, []);

  useEffect(() => {
    if (!isEditMode) return;

    const parsedItems = Array.isArray(data?.items)
      ? (data.items
          .map((item: any) => {
            const groupIdCandidate =
              item?.itemGroupId?._id ??
              item?.itemGroupId ??
              item?.itemGroup?._id ??
              item?.item_group_id;
            const itemGroupId = toStringId(groupIdCandidate);
            if (!itemGroupId) return null;
            const quantity = Number(item?.quantity ?? 0);
            return {
              itemGroupId,
              quantity: Number.isNaN(quantity) || quantity <= 0 ? 1 : quantity,
            };
          })
          .filter(Boolean) as OrderItem[])
      : [];

    setFormState({
      buyerId: toStringId(
        data?.buyer?.networkId ?? data?.buyerId ?? data?.buyer?._id
      ),
      sellerId: toStringId(
        data?.seller?.networkId ?? data?.sellerId ?? data?.seller?._id
      ),
      status: data?.status ?? "pending",
      paymentStatus: data?.paymentStatus ?? "pending",
      notes: data?.orderData?.notes ?? "",
      paymentReference: data?.payment?.reference ?? "",
      items: parsedItems.length ? parsedItems : [makeDefaultItem()],
    });
  }, [data, isEditMode]);

  useEffect(() => {
    setSchemePreview([]);
    setPreviewError(null);
  }, [formState.buyerId, formState.sellerId, formState.items]);

  const updateFormState = (patch: Partial<OrderFormState>) => {
    setFormState((prev) => ({ ...prev, ...patch }));
  };

  const handleItemChange = (
    index: number,
    field: "itemGroupId" | "quantity",
    value: string
  ) => {
    setFormState((prev) => {
      const updated = [...prev.items];
      const current = { ...updated[index] };

      if (field === "quantity") {
        current.quantity = value === "" ? "" : Number(value);
      } else {
        current.itemGroupId = value;
        if (!current.quantity || (current as any).quantity === "") {
          current.quantity = 1;
        }
      }

      updated[index] = current;
      return { ...prev, items: updated };
    });
  };

  const addItemRow = () => {
    setFormState((prev) => ({
      ...prev,
      items: [...prev.items, makeDefaultItem()],
    }));
  };

  const removeItemRow = (index: number) => {
    setFormState((prev) => {
      if (prev.items.length === 1) return prev;
      const updated = prev.items.filter((_, idx) => idx !== index);
      return { ...prev, items: updated };
    });
  };

  const handlePreviewSchemes = async () => {
    if (!formState.buyerId || !formState.sellerId) {
      toast.error("Select both buyer and seller before availing schemes.");
      return;
    }

    const buyerOption = findOption(buyerOptions, formState.buyerId);
    if (!buyerOption?.meta) {
      toast.error("Buyer details are still loading. Please try again.");
      return;
    }

    const builtItems: Array<{ productId: string; quantity: number }> = [];
    for (let index = 0; index < formState.items.length; index += 1) {
      const item = formState.items[index];
      const quantity = Number(item.quantity) || 0;
      if (!item.itemGroupId || quantity <= 0) continue;

      const meta = itemGroupMap.get(item.itemGroupId);
      if (!meta) {
        toast.error(`Select a valid product for line ${index + 1}.`);
        return;
      }

      const productId = toStringId(
        meta?.product?._id ?? meta?.productId ?? meta?.product?._id
      );
      if (!productId) {
        toast.error(`Unable to determine product for line ${index + 1}.`);
        return;
      }

      builtItems.push({ productId, quantity });
    }

    if (!builtItems.length) {
      toast.error("Add at least one product with a valid quantity.");
      return;
    }

    setPreviewLoading(true);
    setPreviewError(null);

    try {
      const location = buyerOption.meta?.address
        ? {
            countryId: buyerOption.meta.address.countryId,
            stateId: buyerOption.meta.address.stateId,
            cityId: buyerOption.meta.address.cityId,
            pincodeId: buyerOption.meta.address.pincodeId,
          }
        : undefined;

      const response: any = await Post(
        "/api/order-schemes/preview",
        {
          items: builtItems,
          location,
        },
        10000,
        true
      );

      const evaluated =
        response?.data?.appliedSchemes ?? response?.appliedSchemes ?? [];

      setSchemePreview(evaluated);
      if (!evaluated.length) {
        toast.info("No schemes available for the selected items and location.");
      }
    } catch (error) {
      console.log("Failed to preview schemes:", error);
      setPreviewError("Unable to evaluate schemes. Try again in a moment.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const baseEndpoint = endpoints[formType]?.url;
    const orderId = toStringId(data?._id);
    const isEditing = isEditMode && Boolean(orderId);

    let submitEndpoint: string | undefined;
    if (isEditing) {
      if (formType === "Order") {
        submitEndpoint =
          baseEndpoint && orderId ? `${baseEndpoint}/${orderId}` : undefined;
      } else {
        submitEndpoint =
          baseEndpoint && orderId ? `${baseEndpoint}/${orderId}` : undefined;
      }
    } else {
      submitEndpoint =
        formType === "Order" ? ORDER_CREATE_ENDPOINT : baseEndpoint;
    }

    if (!submitEndpoint) {
      toast.error("Endpoint not configured for this form.");
      return;
    }

    if (!formState.buyerId || !formState.sellerId) {
      toast.error("Select both buyer and seller to proceed.");
      return;
    }

    const itemsPayload = formState.items
      .map((item) => ({
        itemGroupId: item.itemGroupId,
        quantity: Number(item.quantity) || 0,
      }))
      .filter((item) => item.itemGroupId && item.quantity > 0);

    if (!itemsPayload.length) {
      toast.error("Add at least one product with quantity greater than zero.");
      return;
    }

    try {
      setSubmitting(true);
      const payload: Record<string, any> = {
        buyerId: formState.buyerId,
        sellerId: formState.sellerId,
        status: formState.status,
        paymentStatus: formState.paymentStatus,
        items: itemsPayload,
      };

      if (formState.notes || formState.paymentReference) {
        payload.orderData = {} as Record<string, any>;
        if (formState.notes) payload.orderData.notes = formState.notes;
        if (formState.paymentReference) {
          payload.payment = { reference: formState.paymentReference };
        }
      }

      const submitRequest = isEditing ? Patch : Post;
      const response: any = await submitRequest(submitEndpoint, payload);
      if (response?.success) {
        toast.success(
          isEditing
            ? "Order updated successfully."
            : "Order created successfully."
        );
        await refreshListing();
        setFormState(getDefaultFormState());
        onClose?.();
      }
    } catch (error) {
      console.log("Failed to submit order:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const findOption = (options: SelectOption[], value: string) =>
    options.find((option) => option.value === value);

  const renderNetworkSummary = (
    option?: SelectOption,
    options: { includeAddress?: boolean } = {}
  ) => {
    if (!option?.meta) return null;
    const { includeAddress = true } = options;
    const network = option.meta;
    const addressSummary = includeAddress
      ? formatAddressSummary(network.address)
      : null;
    return (
      <div className="rounded-lg bg-infobg/40 px-3 py-2 text-xs text-gray-600">
        <p className="text-sm font-semibold text-iconBlack">{network.name}</p>
        {network.businessName && (
          <p className="text-xs text-gray-500">{network.businessName}</p>
        )}
        {includeAddress && <p className="mt-1 text-xs">{addressSummary}</p>}
        <div className="mt-1 space-y-0.5">
          {network.role && (
            <p>
              <span className="font-medium text-gray-500">Role:</span>{" "}
              {formatRole(network.role)}
            </p>
          )}
          {network.phone && (
            <p>
              <span className="font-medium text-gray-500">Phone:</span>{" "}
              {network.phone}
            </p>
          )}
          {network.email && (
            <p>
              <span className="font-medium text-gray-500">Email:</span>{" "}
              {network.email}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800">
            {isEditMode ? "Update Pending Order" : "Create New Order"}
          </h2>
          <p className="text-sm text-gray-500">
            {isEditMode
              ? "Modify order details while the request remains pending."
              : "Capture buyer, seller, and item details to generate an order with applicable schemes."}
          </p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">Buyer</label>
            <select
              required
              value={formState.buyerId}
              onChange={(event) =>
                updateFormState({
                  buyerId: event.target.value,
                })
              }
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Select buyer</option>
              {buyerOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {renderNetworkSummary(findOption(buyerOptions, formState.buyerId))}
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">Seller</label>
            <select
              required
              value={formState.sellerId}
              onChange={(event) =>
                updateFormState({
                  sellerId: event.target.value,
                })
              }
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Select seller</option>
              {sellerOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {renderNetworkSummary(
              findOption(sellerOptions, formState.sellerId),
              { includeAddress: false }
            )}
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">Status</label>
            <select
              value={formState.status}
              onChange={(event) =>
                updateFormState({ status: event.target.value })
              }
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {ORDER_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">
              Payment Status
            </label>
            <select
              value={formState.paymentStatus}
              onChange={(event) =>
                updateFormState({ paymentStatus: event.target.value })
              }
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {PAYMENT_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">
              Payment Reference
            </label>
            <input
              value={formState.paymentReference}
              onChange={(event) =>
                updateFormState({ paymentReference: event.target.value })
              }
              placeholder="Transaction reference, invoice no., etc"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <label className="text-sm font-medium text-gray-700">
            Additional Notes
          </label>
          <textarea
            value={formState.notes}
            onChange={(event) => updateFormState({ notes: event.target.value })}
            rows={3}
            placeholder="Enter any special instructions or notes for this order"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-800">Order Items</h3>
            <button
              type="button"
              onClick={addItemRow}
              className="rounded-md border border-primary px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary hover:text-iconBlack"
            >
              Add Item
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 text-left">#</th>
                  <th className="px-4 py-3 text-left">Item Group</th>
                  <th className="px-4 py-3 text-left">Pack Details</th>
                  <th className="px-4 py-3 text-left">Unit Price</th>
                  <th className="px-4 py-3 text-left">Quantity</th>
                  <th className="px-4 py-3 text-left">Discount</th>
                  <th className="px-4 py-3 text-left">Line Total</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {formState.items.map((item, index) => {
                  const meta = item.itemGroupId
                    ? itemGroupMap.get(item.itemGroupId)
                    : null;
                  const pricing = deriveItemPricing(item);
                  const packLabel = pricing.packDisplay;
                  const stdPackValue =
                    typeof pricing.stdPacking === "number" &&
                    pricing.stdPacking > 0
                      ? pricing.stdPacking
                      : typeof meta?.stdPacking === "number" &&
                        meta.stdPacking > 0
                      ? meta.stdPacking
                      : null;
                  const stdPackLabel = stdPackValue
                    ? `${formatNumber(stdPackValue, 0)} units`
                    : "N/A";
                  const weightPerUnitLabel =
                    pricing.weightPerUnitKg && pricing.weightPerUnitKg > 0
                      ? `${formatNumber(pricing.weightPerUnitKg)} kg`
                      : null;
                  const totalWeightLabel =
                    pricing.totalWeightKg && pricing.totalWeightKg > 0
                      ? `${formatNumber(pricing.totalWeightKg)} kg`
                      : null;
                  return (
                    <tr key={index} className="bg-white">
                      <td className="px-4 py-3 text-gray-500">{index + 1}</td>
                      <td className="px-4 py-3">
                        <select
                          required
                          value={item.itemGroupId}
                          onChange={(event) =>
                            handleItemChange(
                              index,
                              "itemGroupId",
                              event.target.value
                            )
                          }
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        >
                          <option value="">Select item</option>
                          {itemGroupOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        {meta && (
                          <div className="mt-2 space-y-0.5 text-xs text-gray-500">
                            <p className="font-medium text-iconBlack">
                              {pricing.productName}
                            </p>
                            {meta?.group?.name || meta?.groupName ? (
                              <p>{meta?.group?.name || meta?.groupName}</p>
                            ) : null}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {meta ? (
                          <div className="space-y-1 text-sm text-gray-700">
                            <p className="font-medium">{packLabel || "-"}</p>
                            <p className="text-xs text-gray-500">
                              Std Pack: {stdPackLabel}
                            </p>
                            {weightPerUnitLabel ? (
                              <p className="text-xs text-gray-500">
                                Per Unit Weight: {weightPerUnitLabel}
                              </p>
                            ) : null}
                            {totalWeightLabel ? (
                              <p className="text-xs text-gray-500">
                                Total Weight: {totalWeightLabel}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">
                            Select item to view pack
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        <div className="font-semibold">
                          ₹{pricing.unitPrice.toLocaleString()}
                        </div>
                        {pricing.unitDiscount > 0 && (
                          <p className="text-xs text-gray-500">
                            Less ₹{pricing.unitDiscount.toLocaleString()} / unit
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          disabled={!item.itemGroupId}
                          value={
                            item.quantity === "" ? "" : Number(item.quantity)
                          }
                          onChange={(event) =>
                            handleItemChange(
                              index,
                              "quantity",
                              event.target.value
                            )
                          }
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        <div className="font-semibold">
                          ₹{pricing.discount.toLocaleString()}
                        </div>
                        {pricing.unitDiscount > 0 && (
                          <p className="text-xs text-gray-500">
                            ₹{pricing.unitDiscount.toLocaleString()} / unit
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-900 font-semibold">
                        ₹{pricing.net.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeItemRow(index)}
                          className="rounded-md border border-red-200 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-500 hover:text-white"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2 rounded-lg bg-infobg/40 p-4 text-sm text-gray-700 md:grid md:grid-cols-2">
            <div className="space-y-1">
              <p>
                <span className="font-semibold">Gross Total:</span> ₹
                {totals.gross.toLocaleString()}
              </p>
              <p>
                <span className="font-semibold">Discount:</span> ₹
                {totals.discount.toLocaleString()}
              </p>
              <p>
                <span className="font-semibold">Total Cartons:</span>{" "}
                {formatNumber(totals.totalQuantity, 0)}
              </p>
            </div>
            <div className="space-y-1 md:text-right">
              <p>
                <span className="font-semibold">Units Included:</span>{" "}
                {formatNumber(totals.totalStdPacking, 0)}
                {totals.primaryPackDisplay
                  ? ` × ${totals.primaryPackDisplay}`
                  : " units"}
                {totals.primaryStdPackingPerCarton
                  ? ` (${formatNumber(
                      totals.primaryStdPackingPerCarton,
                      0
                    )} per carton)`
                  : ""}
              </p>
              <p>
                <span className="font-semibold">Total Weight:</span>{" "}
                {totals.totalWeightKg > 0
                  ? `${formatNumber(totals.totalWeightKg)} kg`
                  : "-"}
              </p>
              <p className="text-lg font-semibold text-primary md:text-right">
                Net Payable: ₹{totals.net.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-primary/30 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold text-gray-800">
                  Avail Order Schemes
                </h4>
                <p className="text-xs text-gray-500">
                  Preview eligible promotions before saving this order. Schemes
                  will still be applied automatically on submission.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePreviewSchemes}
                disabled={previewLoading}
                className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {previewLoading ? "Checking..." : "Avail Schemes"}
              </button>
            </div>
            {previewError && (
              <p className="mt-3 text-sm text-red-600">{previewError}</p>
            )}
            {!previewLoading && !previewError && schemePreview.length === 0 && (
              <p className="mt-3 text-xs text-gray-500">
                No schemes evaluated yet. Click “Avail Schemes” to calculate
                rewards for the current selection.
              </p>
            )}
            {schemePreview.length > 0 && (
              <div className="mt-4 space-y-4">
                {schemePreview.map((scheme: any, index: number) => {
                  const contributions =
                    scheme?.calculation?.contributions ?? [];
                  const rewardProducts = scheme?.rewardProducts ?? [];
                  const totalRatio = scheme?.calculation?.totalRatio;
                  return (
                    <div
                      key={`${scheme.schemeId ?? index}-${index}`}
                      className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-gray-800">
                            {scheme?.schemeName || `Scheme ${index + 1}`}
                          </p>
                          {typeof totalRatio === "number" && (
                            <p className="text-xs text-gray-500">
                              Ratio Total: {totalRatio.toFixed(2)}
                            </p>
                          )}
                        </div>
                        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                          Multiplier ×{scheme?.multiplier ?? 0}
                        </span>
                      </div>

                      {contributions.length > 0 && (
                        <div className="overflow-x-auto rounded-md border border-primary/10 bg-white">
                          <table className="min-w-full divide-y divide-gray-100 text-xs">
                            <thead className="bg-primary/10 text-left text-gray-600">
                              <tr>
                                <th className="px-3 py-2 font-semibold">
                                  Product
                                </th>
                                <th className="px-3 py-2 font-semibold">
                                  Required
                                </th>
                                <th className="px-3 py-2 font-semibold">
                                  Available
                                </th>
                                <th className="px-3 py-2 font-semibold">
                                  Used
                                </th>
                                <th className="px-3 py-2 font-semibold">
                                  Ratio
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {contributions.map((entry: any, idx: number) => {
                                const entryId = toStringId(entry?.productId);
                                return (
                                  <tr
                                    key={`${entryId ?? "contribution"}-${idx}`}
                                    className="text-gray-700"
                                  >
                                    <td className="px-3 py-2">
                                      {getProductLabel(entryId, entry?.label)}
                                    </td>
                                    <td className="px-3 py-2">
                                      {entry?.required ?? 0}
                                    </td>
                                    <td className="px-3 py-2">
                                      {entry?.available ?? 0}
                                    </td>
                                    <td className="px-3 py-2">
                                      {entry?.used ?? 0}
                                    </td>
                                    <td className="px-3 py-2">
                                      {typeof entry?.ratio === "number"
                                        ? entry.ratio.toFixed(2)
                                        : "-"}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {rewardProducts.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold text-gray-700">
                            Reward Products
                          </p>
                          <ul className="mt-1 space-y-1 text-xs text-gray-600">
                            {rewardProducts.map((reward: any, idx: number) => {
                              const rewardId = toStringId(reward?.productId);
                              return (
                                <li key={`${rewardId}-${idx}`}>
                                  {getProductLabel(rewardId, reward?.label)} —
                                  <span className="font-semibold">
                                    {" "}
                                    x{reward?.quantity ?? 0}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {itemBreakdown.length > 0 && (
            <div className="rounded-lg border border-gray-200 p-4 text-sm text-gray-700">
              <h4 className="mb-3 text-sm font-semibold text-gray-800">
                Item Overview
              </h4>
              <div className="space-y-3">
                {itemBreakdown.map((entry) => (
                  <div
                    key={entry.key}
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <p className="font-medium text-iconBlack">{entry.name}</p>
                      {entry.pack ? (
                        <p className="text-xs text-gray-500">
                          Pack: {entry.pack}
                        </p>
                      ) : null}
                    </div>
                    <div className="text-right text-xs text-gray-500">
                      <p>
                        Cartons:{" "}
                        <span className="font-semibold text-gray-700">
                          {entry.quantity}
                        </span>
                      </p>
                      {entry.stdPackingUnits ? (
                        <p>
                          Units:{" "}
                          <span className="font-semibold text-gray-700">
                            {formatNumber(entry.stdPackingUnits, 0)}
                          </span>
                          {entry.pack && entry.pack !== "-"
                            ? ` × ${entry.pack}`
                            : ""}
                        </p>
                      ) : null}
                      {entry.weightPerUnitKg && entry.totalWeightKg ? (
                        <p>
                          Weight:{" "}
                          <span className="font-semibold text-gray-700">
                            {formatNumber(entry.weightPerUnitKg)} kg
                          </span>
                          {" -> "}
                          <span className="font-semibold text-gray-700">
                            {formatNumber(entry.totalWeightKg)} kg
                          </span>
                        </p>
                      ) : null}
                      <p>
                        Net:{" "}
                        <span className="font-semibold text-gray-700">
                          ₹{entry.net.toLocaleString()}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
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
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
};

export default OrderForm;
