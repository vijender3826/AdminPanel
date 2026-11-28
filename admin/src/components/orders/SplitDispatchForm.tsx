"use client";

import clsx from "clsx";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { useCallback, useEffect, useMemo, useState } from "react";

type OrderItem = {
  _id?: string;
  quantity: number;
  packing?: string;
  productId?: string;
  unitSymbol?: string;
  _clientKey?: string;
  itemGroupId?: string;
  productName?: string;
  dispatchItemKey?: string;
  availableQuantity?: number;
  remainingQuantity?: number;
  dispatchAllocation?: {
    totalAllocated: number;
    pendingQuantity: number;
    remainingAfterAll: number;
    confirmedQuantity: number;
    remainingAfterConfirmed: number;
  };
};

type OrderPayload = {
  _id: string;
  status?: string;
  items?: OrderItem[];
  finalAmount?: number;
  paymentStatus?: string;
  buyer?: { name?: string; businessName?: string };
  seller?: { name?: string; businessName?: string };
};

type PackageEntry = {
  id: string;
  label: string;
  carrier: string;
  dispatchDate: string;
  trackingId: string;
  notes: string;
  items: Record<string, number>;
};

type DispatchAllocationSummary = {
  confirmedQuantity: number;
  pendingQuantity: number;
  totalQuantity: number;
};

type DispatchSummaryPayload = {
  items: Record<string, DispatchAllocationSummary>;
  totals: {
    confirmedQuantity: number;
    pendingQuantity: number;
  };
};

type ExistingDispatchItem = {
  itemKey: string;
  quantity: number;
};

type ExistingDispatchPackage = {
  _id?: string;
  label: string;
  carrier?: string;
  dispatchDate?: string;
  trackingId?: string;
  notes?: string;
  items: ExistingDispatchItem[];
};

type ExistingDispatchRecord = {
  _id: string;
  status: string;
  orderId: string;
  notes?: string;
  packages: ExistingDispatchPackage[];
  packageCount?: number;
  totalQuantity?: number;
  dispatchDate?: string;
};

const resolveIdentifier = (source: any): string | undefined => {
  if (!source) return undefined;
  if (typeof source === "string") return source;
  if (typeof source === "object") {
    if (typeof source._id === "string") return source._id;
    if (typeof source.id === "string") return source.id;
  }
  return undefined;
};

const createItemKey = (item: OrderItem, index?: number) => {
  const dispatchKey =
    typeof item?.dispatchItemKey === "string" &&
    !item.dispatchItemKey.startsWith("[object")
      ? item.dispatchItemKey
      : undefined;

  return (
    dispatchKey ||
    resolveIdentifier(item?._id) ||
    resolveIdentifier(item?.itemGroupId) ||
    resolveIdentifier(item?.productId) ||
    resolveIdentifier(item?._clientKey) ||
    (index !== undefined ? `idx-${index}` : undefined) ||
    `product-${(item?.productName || "item").toLowerCase()}`
  );
};

const createPackageTemplate = (
  index: number,
  orderItems: OrderItem[],
  allocationMap?: Record<string, number>
): PackageEntry => {
  const entries: Record<string, number> = {};
  orderItems.forEach((item, itemIndex) => {
    const key = createItemKey(item, itemIndex);
    entries[key] = allocationMap?.[key] ?? 0;
  });
  return {
    id: `${Date.now()}-${index}`,
    label: `Package ${index}`,
    carrier: "",
    dispatchDate: "",
    trackingId: "",
    notes: "",
    items: entries,
  };
};

interface SplitDispatchFormProps {
  orderId?: string;
  dispatchId?: string;
  mode?: "create" | "edit";
  data?: {
    orderId?: string;
    dispatchId?: string;
    mode?: "create" | "edit";
    onSuccess?: (record: any) => void;
    afterSubmit?: (record: any) => void;
  };
  onClose?: () => void;
}

const SplitDispatchForm: React.FC<SplitDispatchFormProps> = ({
  orderId,
  dispatchId,
  mode,
  data,
  onClose,
}) => {
  const router = useRouter();
  const resolvedOrderId = data?.orderId ?? orderId ?? "";
  const resolvedDispatchId = data?.dispatchId ?? dispatchId;
  const resolvedMode: "create" | "edit" = resolvedDispatchId
    ? "edit"
    : data?.mode ?? mode ?? "create";
  const isModalContext = Boolean(data);
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderPayload | null>(null);
  const [packages, setPackages] = useState<PackageEntry[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [orderIdInput, setOrderIdInput] = useState<string>(resolvedOrderId);
  const [selectedOrderId, setSelectedOrderId] =
    useState<string>(resolvedOrderId);
  const [dispatchSummary, setDispatchSummary] =
    useState<DispatchSummaryPayload | null>(null);
  const [existingDispatches, setExistingDispatches] = useState<
    ExistingDispatchRecord[]
  >([]);
  const [, setCurrentDispatchRecord] = useState<ExistingDispatchRecord | null>(
    null
  );
  const [globalNotes, setGlobalNotes] = useState<string>("");

  useEffect(() => {
    if (resolvedOrderId) {
      setOrderIdInput(resolvedOrderId);
      setSelectedOrderId(resolvedOrderId);
    }
  }, [resolvedOrderId]);

  const loadOrder = useCallback(
    async (id: string) => {
      if (!id) return;
      try {
        setLoading(true);
        setFetchError(null);
        setOrderIdInput(id);
        setSelectedOrderId(id);

        const [orderResponse, dispatchResponse] = await Promise.all([
          Fetch(`/api/orders/${id}`, {}, 10000, true),
          Fetch(`/api/dispatch/order/${id}`, {}, 10000, true),
        ]);

        const orderPayload =
          (orderResponse as any)?.data ?? (orderResponse as any);
        if (!orderPayload?._id) {
          throw new Error("Order data missing from response.");
        }

        const itemsWithKeys = (orderPayload.items ?? []).map(
          (item: OrderItem, index: number) => {
            const derivedKey = createItemKey(item, index);
            return {
              ...item,
              _clientKey:
                item?._clientKey ??
                item?._id ??
                item?.itemGroupId ??
                `idx-${index}`,
              dispatchItemKey: derivedKey,
            };
          }
        );

        setOrder({ ...orderPayload, items: itemsWithKeys });

        const dispatchPayload =
          (dispatchResponse as any)?.data ?? (dispatchResponse as any);
        const summaryPayload: DispatchSummaryPayload | null =
          dispatchPayload?.summary ?? null;
        setDispatchSummary(summaryPayload);

        const dispatchList: ExistingDispatchRecord[] = Array.isArray(
          dispatchPayload?.result
        )
          ? dispatchPayload.result
          : Array.isArray(dispatchPayload)
          ? dispatchPayload
          : [];

        setExistingDispatches(dispatchList);

        let activeDispatch: ExistingDispatchRecord | null = null;
        if (resolvedDispatchId) {
          activeDispatch =
            dispatchList.find((entry) => entry._id === resolvedDispatchId) ??
            null;
          if (!activeDispatch) {
            const dispatchDetail = await Fetch(
              `/api/dispatch/${resolvedDispatchId}`,
              {},
              10000,
              true
            );
            const detailPayload =
              (dispatchDetail as any)?.data ?? (dispatchDetail as any);
            if (detailPayload?._id) {
              activeDispatch = detailPayload as ExistingDispatchRecord;
            }
          }
        }

        setCurrentDispatchRecord(activeDispatch);
        setGlobalNotes(activeDispatch?.notes ?? "");

        if (activeDispatch) {
          setPackages(
            (activeDispatch.packages ?? []).map((pkg, pkgIndex) => ({
              id: pkg._id ?? `${Date.now()}-${pkgIndex}`,
              label: pkg.label ?? `Package ${pkgIndex + 1}`,
              carrier: pkg.carrier ?? "",
              dispatchDate: pkg.dispatchDate
                ? pkg.dispatchDate.slice(0, 10)
                : "",
              trackingId: pkg.trackingId ?? "",
              notes: pkg.notes ?? "",
              items: (pkg.items ?? []).reduce<Record<string, number>>(
                (acc, item) => {
                  acc[item.itemKey] = Number(item.quantity ?? 0);
                  return acc;
                },
                {}
              ),
            }))
          );
        } else {
          const allocationMap: Record<string, number> = {};
          itemsWithKeys.forEach((item: any, index: any) => {
            const key = createItemKey(item, index);
            const summaryItem = summaryPayload?.items?.[key];
            const totalAllocated = Number(summaryItem?.totalQuantity ?? 0);
            const originalQty = Number(item.quantity ?? 0);
            allocationMap[key] = Math.max(originalQty - totalAllocated, 0);
          });

          setPackages([createPackageTemplate(1, itemsWithKeys, allocationMap)]);
        }
      } catch (error: any) {
        const message = error?.message || "Failed to fetch order.";
        setFetchError(message);
        setOrder(null);
        setDispatchSummary(null);
        setExistingDispatches([]);
        setPackages([]);
        setCurrentDispatchRecord(null);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    },
    [resolvedDispatchId]
  );

  useEffect(() => {
    if (!selectedOrderId) {
      setOrder(null);
      setDispatchSummary(null);
      setExistingDispatches([]);
      setPackages([]);
      setCurrentDispatchRecord(null);
      return;
    }
    loadOrder(selectedOrderId);
  }, [selectedOrderId, loadOrder]);

  const orderItems = useMemo(() => order?.items ?? [], [order?.items]);

  const itemMetaMap = useMemo(() => {
    const map = new Map<string, OrderItem>();
    orderItems.forEach((item, index) => {
      const key = createItemKey(item, index);
      map.set(key, item);
    });
    return map;
  }, [orderItems]);

  const itemMetrics = useMemo(() => {
    const metrics = new Map<string, { original: number; allocated: number }>();

    orderItems.forEach((item, index) => {
      const key = createItemKey(item, index);
      const original = Number(item.quantity ?? 0);
      const allocated = packages.reduce((sum, pkg) => {
        const quantity = Number(pkg.items[key] ?? 0);
        return sum + (Number.isFinite(quantity) ? quantity : 0);
      }, 0);
      metrics.set(key, { original, allocated });
    });

    return metrics;
  }, [orderItems, packages]);

  const totalAllocatedForItem = useCallback(
    (itemKey: string) => itemMetrics.get(itemKey)?.allocated ?? 0,
    [itemMetrics]
  );

  const originalQuantityForItem = useCallback(
    (itemKey: string) => itemMetrics.get(itemKey)?.original ?? 0,
    [itemMetrics]
  );

  const remainingForItem = useCallback(
    (itemKey: string) => {
      const { original = 0, allocated = 0 } = itemMetrics.get(itemKey) ?? {};
      return original - allocated;
    },
    [itemMetrics]
  );

  const totalAllocatedQuantity = useMemo(() => {
    let total = 0;
    itemMetrics.forEach(({ allocated }) => {
      total += allocated;
    });
    return total;
  }, [itemMetrics]);

  const totalOriginalQuantity = useMemo(() => {
    let total = 0;
    itemMetrics.forEach(({ original }) => {
      total += original;
    });
    return total;
  }, [itemMetrics]);

  const itemsWithAllocation = useMemo(() => {
    let count = 0;
    itemMetrics.forEach(({ allocated }) => {
      if (allocated > 0) count += 1;
    });
    return count;
  }, [itemMetrics]);

  const allocationProgress = useMemo(() => {
    if (totalOriginalQuantity <= 0) return 0;
    return Math.min(
      100,
      Math.round((totalAllocatedQuantity / totalOriginalQuantity) * 100)
    );
  }, [totalAllocatedQuantity, totalOriginalQuantity]);

  const renderStatusBadge = useCallback((status: string) => {
    const normalized = (status || "").toLowerCase();
    const tone =
      normalized === "confirmed"
        ? "border-emerald-200 bg-emerald-50 text-emerald-600"
        : normalized === "pending"
        ? "border-amber-200 bg-amber-50 text-amber-600"
        : normalized === "cancelled"
        ? "border-red-200 bg-red-50 text-red-600"
        : "border-gray-200 bg-gray-100 text-gray-600";

    return (
      <span
        className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${tone}`}
      >
        {status || "N/A"}
      </span>
    );
  }, []);

  const getTotalQuantity = (entry: ExistingDispatchRecord) =>
    entry.totalQuantity ??
    entry.packages.reduce((sum, pkg) => {
      const pkgTotal = (pkg.items ?? []).reduce((acc, item) => {
        return acc + Number(item.quantity ?? 0);
      }, 0);
      return sum + pkgTotal;
    }, 0);

  const handleOrderFetch = async () => {
    const trimmedId = orderIdInput.trim();
    if (!trimmedId) {
      toast.error("Enter a valid order ID to load.");
      return;
    }
    if (trimmedId === selectedOrderId) {
      await loadOrder(trimmedId);
    } else {
      setSelectedOrderId(trimmedId);
    }
  };

  const updatePackageItem = (
    packageIndex: number,
    itemKey: string,
    value: string
  ) => {
    const parsed = value === "" ? "" : Math.max(0, Number(value) || 0);
    setPackages((prev) => {
      const next = [...prev];
      const pkg = { ...next[packageIndex] };
      pkg.items = { ...pkg.items, [itemKey]: parsed as number };
      next[packageIndex] = pkg;
      return next;
    });
  };

  const updatePackageField = (
    packageIndex: number,
    field: keyof PackageEntry,
    value: string
  ) => {
    setPackages((prev) => {
      const next = [...prev];
      next[packageIndex] = { ...next[packageIndex], [field]: value };
      return next;
    });
  };

  const addPackage = () => {
    setPackages((prev) => [
      ...prev,
      createPackageTemplate(prev.length + 1, orderItems),
    ]);
  };

  const removePackage = (index: number) => {
    setPackages((prev) => {
      if (prev.length === 1) return prev;
      const next = prev.filter((_, idx) => idx !== index);
      return next.map((pkg, idx) => ({
        ...pkg,
        label: pkg.label.replace(/Package \\d+/, `Package ${idx + 1}`),
      }));
    });
  };

  const resetPackages = () => {
    const allocationMap = orderItems.reduce<Record<string, number>>(
      (acc, item, index) => {
        const key = createItemKey(item, index);
        acc[key] = Number(item.quantity ?? 0);
        return acc;
      },
      {}
    );
    setPackages([createPackageTemplate(1, orderItems, allocationMap)]);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedOrderId) {
      toast.error("Select an order before creating a dispatch.");
      return;
    }
    if (!order) {
      toast.error("Order details unavailable.");
      return;
    }
    if (!packages.length) {
      toast.error("Add at least one dispatch package.");
      return;
    }

    const hasAllocation = packages.some((pkg) =>
      Object.values(pkg.items || {}).some((value) => Number(value) > 0)
    );
    if (!hasAllocation) {
      toast.error("Allocate at least one item to save this dispatch.");
      return;
    }

    const allocationIssues: string[] = [];
    itemMetrics.forEach(({ allocated, original }, key) => {
      if (allocated > original) {
        const meta = itemMetaMap.get(key);
        allocationIssues.push(
          `${
            meta?.productName ?? "Item"
          }: allocated ${allocated} of ${original}`
        );
      }
    });

    if (allocationIssues.length) {
      toast.error(
        `Reduce quantities for these items:\n${allocationIssues.join("\n")}`
      );
      return;
    }

    const preparedPackages = packages
      .map((pkg) => {
        const cleanedItems = Object.entries(pkg.items ?? {})
          .filter(([, quantity]) => Number(quantity) > 0)
          .map(([itemKey, quantity]) => {
            const meta = itemMetaMap.get(itemKey);
            return {
              itemKey,
              quantity: Number(quantity),
              productId: meta?.productId,
              itemGroupId: meta?.itemGroupId,
              productName: meta?.productName,
              unitSymbol: meta?.unitSymbol,
              packing: meta?.packing,
            };
          });

        if (!cleanedItems.length) return null;

        return {
          label: pkg.label?.trim() || undefined,
          carrier: pkg.carrier?.trim() || undefined,
          dispatchDate: pkg.dispatchDate || undefined,
          trackingId: pkg.trackingId?.trim() || undefined,
          notes: pkg.notes?.trim() || undefined,
          items: cleanedItems,
        };
      })
      .filter(Boolean) as Array<{
      label?: string;
      carrier?: string;
      dispatchDate?: string;
      trackingId?: string;
      notes?: string;
      items: Array<{
        itemKey: string;
        quantity: number;
        productId?: string;
        itemGroupId?: string;
        productName?: string;
        unitSymbol?: string;
        packing?: string;
      }>;
    }>;

    if (!preparedPackages.length) {
      toast.error("At least one package must include items.");
      return;
    }

    const payload = {
      orderId: selectedOrderId,
      notes: globalNotes?.trim() || undefined,
      packages: preparedPackages,
    };

    try {
      setSubmitting(true);
      let response: any;
      if (resolvedMode === "edit" && resolvedDispatchId) {
        response = await Put(
          `/api/dispatch/${resolvedDispatchId}`,
          payload,
          10000,
          true
        );
      } else {
        response = await Post(`/api/dispatch`, payload, 10000, true);
      }

      const resultData = (response as any)?.data ?? response;

      toast.success(
        resolvedMode === "edit"
          ? "Dispatch updated successfully."
          : "Dispatch created successfully."
      );

      await loadOrder(selectedOrderId);
      data?.afterSubmit?.(resultData);
      data?.onSuccess?.(resultData);

      if (isModalContext) {
        onClose?.();
      } else {
        router.push(`/dashboard/dispatch?fromOrder=${selectedOrderId}`);
      }
    } catch (error: any) {
      toast.error(
        error?.message ||
          (resolvedMode === "edit"
            ? "Unable to update dispatch."
            : "Unable to create dispatch.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !order) {
    return (
      <div className="mb-6 rounded-xl border border-dashed border-gray-300 bg-white p-6 text-sm text-gray-600">
        Preparing dispatch split form…
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mb-4 space-y-4">
      {fetchError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {fetchError}
        </div>
      )}

      <section className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <label className="block text-xs font-semibold uppercase text-gray-500">
              Order ID
            </label>
            <input
              value={orderIdInput}
              onChange={(event) => setOrderIdInput(event.target.value)}
              placeholder="Enter order ID to load"
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 md:w-72"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleOrderFetch}
              className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90"
            >
              {order ? "Reload Order" : "Load Order"}
            </button>
            {order && (
              <span className="self-center text-xs font-medium uppercase text-emerald-600">
                Order loaded
              </span>
            )}
          </div>
        </div>
        {dispatchSummary && (
          <div className="mt-3 grid gap-3 text-xs text-gray-600 md:grid-cols-3">
            <div>
              <p className="font-semibold text-gray-700">Confirmed Qty</p>
              <p>{dispatchSummary.totals.confirmedQuantity ?? 0}</p>
            </div>
            <div>
              <p className="font-semibold text-gray-700">Pending Qty</p>
              <p>{dispatchSummary.totals.pendingQuantity ?? 0}</p>
            </div>
            <div>
              <p className="font-semibold text-gray-700">
                Confirmed Dispatches
              </p>
              <p>{existingDispatches.length}</p>
            </div>
          </div>
        )}
      </section>

      {!order && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-sm text-gray-600">
          Load an order to configure split dispatch packages. Use the order ID
          from the Orders table or search results.
        </div>
      )}

      {order && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                Split Order #{order._id.slice(-8).toUpperCase()} for Dispatch
              </h2>
              <p className="text-sm text-gray-500">
                Prepare packages for buyer{" "}
                <span className="font-medium text-gray-700">
                  {order.buyer?.name || order.buyer?.businessName || "Buyer"}
                </span>
                . Allocate quantities across packages as needed.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={resetPackages}
                className="rounded-md border border-gray-300 px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100"
              >
                Reset packages
              </button>
              <button
                type="button"
                onClick={addPackage}
                className="rounded-md border border-primary px-3 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-iconBlack"
              >
                Add package
              </button>
            </div>
          </header>

          <section className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-infobg/40 p-4 text-sm text-gray-700">
              <p className="text-xs font-semibold uppercase text-gray-500">
                Parties
              </p>
              <p className="mt-2 text-sm">
                <span className="font-semibold text-gray-800">Buyer:</span>{" "}
                {order.buyer?.name || order.buyer?.businessName || "N/A"}
              </p>
              <p className="mt-1 text-sm">
                <span className="font-semibold text-gray-800">Seller:</span>{" "}
                {order.seller?.name || order.seller?.businessName || "N/A"}
              </p>
              {dispatchSummary && (
                <p className="mt-3 text-xs text-gray-500">
                  Confirmed dispatch total:{" "}
                  <span className="font-semibold text-emerald-600">
                    {dispatchSummary.totals.confirmedQuantity ?? 0}
                  </span>{" "}
                  • Pending:{" "}
                  <span className="font-semibold text-amber-600">
                    {dispatchSummary.totals.pendingQuantity ?? 0}
                  </span>
                </p>
              )}
            </div>
            <div className="rounded-xl border border-gray-200 bg-infobg/40 p-4 text-sm text-gray-700">
              <p className="text-xs font-semibold uppercase text-gray-500">
                Order Snapshot
              </p>
              <p className="mt-2">
                <span className="font-semibold text-gray-800">
                  Order Value:
                </span>{" "}
                ₹{Number(order.finalAmount ?? 0).toLocaleString()}
              </p>
              <p className="mt-1">
                <span className="font-semibold text-gray-800">
                  Order Status:
                </span>{" "}
                {order.status || "N/A"}
              </p>
              <p className="mt-1">
                <span className="font-semibold text-gray-800">
                  Payment Status:
                </span>{" "}
                {order.paymentStatus || "N/A"}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-infobg/40 p-4 text-sm text-gray-700">
              <p className="text-xs font-semibold uppercase text-gray-500">
                Dispatch Builder Progress
              </p>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                <div className="flex items-center justify-between">
                  <span>Packages</span>
                  <span className="font-semibold text-gray-900">
                    {packages.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Items with allocation</span>
                  <span className="font-semibold text-gray-900">
                    {itemsWithAllocation}/{orderItems.length}
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <span>Total allocated</span>
                    <span className="font-semibold text-gray-900">
                      {totalAllocatedQuantity}/{totalOriginalQuantity}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${allocationProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-4">
            <label className="block text-xs font-semibold uppercase text-gray-500">
              Dispatch Notes (optional)
            </label>
            <textarea
              value={globalNotes}
              onChange={(event) => setGlobalNotes(event.target.value)}
              placeholder="Add internal notes for this dispatch record"
              rows={2}
              className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </section>

          {existingDispatches.length > 0 && (
            <section className="space-y-2 rounded-xl border border-gray-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-gray-700">
                Existing Confirmed Dispatches
              </h3>
              <div className="space-y-2">
                {existingDispatches.map((entry) => (
                  <div
                    key={entry._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-xs text-gray-600"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-gray-800">
                          #{entry._id.slice(-8).toUpperCase()}
                        </span>
                        {renderStatusBadge(entry.status)}
                      </div>
                      <span className="text-xs text-gray-500">
                        Packages:{" "}
                        <span className="font-semibold text-gray-700">
                          {entry.packageCount ?? entry.packages?.length ?? 0}
                        </span>{" "}
                        • Qty:{" "}
                        <span className="font-semibold text-gray-700">
                          {getTotalQuantity(entry)}
                        </span>
                      </span>
                      {entry.notes && (
                        <span className="text-xs text-gray-400">
                          Notes: {entry.notes}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {entry.dispatchDate && (
                        <span className="rounded-md border border-gray-200 bg-white px-2 py-1 text-[10px] uppercase tracking-wide text-gray-500">
                          {new Date(entry.dispatchDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-6">
            {packages.map((pkg: any, pkgIndex) => {
              const packageTotals = Object.values(pkg.items ?? {});
              const activeItemCount = packageTotals.filter(
                (value) => Number(value) > 0
              ).length;
              const packageQuantity = packageTotals.reduce(
                (sum, value) => Number(sum) + Number(value ?? 0),
                0
              );

              return (
                <div
                  key={pkg.id}
                  className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                      <span className="rounded-full border border-gray-300 bg-white px-2 py-1 font-semibold text-gray-700">
                        {activeItemCount} item{activeItemCount === 1 ? "" : "s"}
                      </span>
                      <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-1 font-semibold text-primary">
                        Qty {packageQuantity as any}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-gray-600">
                          Package Label
                        </label>
                        <input
                          value={pkg.label}
                          onChange={(event) =>
                            updatePackageField(
                              pkgIndex,
                              "label",
                              event.target.value
                            )
                          }
                          className="rounded-md border border-gray-300 px-3 py-1 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-gray-600">
                          Carrier
                        </label>
                        <input
                          value={pkg.carrier}
                          placeholder="e.g., BlueDart"
                          onChange={(event) =>
                            updatePackageField(
                              pkgIndex,
                              "carrier",
                              event.target.value
                            )
                          }
                          className="rounded-md border border-gray-300 px-3 py-1 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-gray-600">
                          Dispatch Date
                        </label>
                        <input
                          type="date"
                          value={pkg.dispatchDate}
                          onChange={(event) =>
                            updatePackageField(
                              pkgIndex,
                              "dispatchDate",
                              event.target.value
                            )
                          }
                          className="rounded-md border border-gray-300 px-3 py-1 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-gray-600">
                          Tracking ID
                        </label>
                        <input
                          value={pkg.trackingId}
                          placeholder="Optional"
                          onChange={(event) =>
                            updatePackageField(
                              pkgIndex,
                              "trackingId",
                              event.target.value
                            )
                          }
                          className="rounded-md border border-gray-300 px-3 py-1 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>
                    {packages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePackage(pkgIndex)}
                        className="text-xs font-medium text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-semibold text-gray-600">
                        Notes
                      </label>
                      <textarea
                        value={pkg.notes}
                        rows={2}
                        onChange={(event) =>
                          updatePackageField(
                            pkgIndex,
                            "notes",
                            event.target.value
                          )
                        }
                        placeholder="Special handling instructions"
                        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-md border border-gray-200 bg-white">
                    <table className="min-w-full divide-y divide-gray-100 text-sm">
                      <thead className="bg-infobg/60 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                        <tr>
                          <th className="px-3 py-2">Item</th>
                          <th className="px-3 py-2">Original Qty</th>
                          <th className="px-3 py-2 text-center">Allocate</th>
                          <th className="px-3 py-2 text-right">Remaining</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-gray-700">
                        {orderItems.map((item, index) => {
                          const key = createItemKey(item, index);
                          const remaining = remainingForItem(key);
                          const allocated = totalAllocatedForItem(key);
                          const original = originalQuantityForItem(key);
                          const isOverAllocated = remaining < 0;
                          return (
                            <tr key={`${pkg.id}-${key}`}>
                              <td className="px-3 py-2">
                                <p className="font-medium text-gray-800">
                                  {item.productName || "Item"}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {item.packing || "-"}{" "}
                                  {item.unitSymbol
                                    ? `(${item.unitSymbol})`
                                    : ""}
                                </p>
                                <p className="text-xs text-gray-400">
                                  Confirmed:{" "}
                                  {item.dispatchAllocation?.confirmedQuantity ??
                                    0}{" "}
                                  • Pending:{" "}
                                  {item.dispatchAllocation?.pendingQuantity ??
                                    0}
                                </p>
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex flex-col text-xs text-gray-600">
                                  <span>Original: {original}</span>
                                  <span>Allocated: {allocated}</span>
                                </div>
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex flex-col items-center justify-center gap-1">
                                  <input
                                    min={0}
                                    max={original}
                                    type="number"
                                    value={
                                      pkg.items[key] === ""
                                        ? ""
                                        : Number(pkg.items[key] ?? 0)
                                    }
                                    onChange={(event) =>
                                      updatePackageItem(
                                        pkgIndex,
                                        key,
                                        event.target.value
                                      )
                                    }
                                    className={clsx(
                                      "w-24 rounded-md border px-2 py-1 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20",
                                      isOverAllocated
                                        ? "border-red-400 text-red-600"
                                        : "border-gray-300"
                                    )}
                                  />
                                  <span className="text-[10px] uppercase tracking-wide text-gray-400">
                                    Max {original}
                                  </span>
                                </div>
                              </td>
                              <td className="px-3 py-2 text-right">
                                <span
                                  className={clsx(
                                    "text-xs font-semibold",
                                    isOverAllocated
                                      ? "text-red-600"
                                      : remaining === 0
                                      ? "text-emerald-600"
                                      : "text-gray-500"
                                  )}
                                >
                                  {isOverAllocated
                                    ? `Over by ${Math.abs(remaining)}`
                                    : `${remaining} left`}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </section>
        </>
      )}

      <footer className="flex flex-wrap justify-end gap-2 border-t border-gray-200 pt-4">
        <button
          type="button"
          onClick={() => {
            if (isModalContext) {
              onClose?.();
            } else {
              router.replace("/dashboard/orders");
            }
          }}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
        >
          {isModalContext ? "Cancel" : "Back to Orders"}
        </button>
        <button
          type="submit"
          disabled={submitting || !order}
          className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting
            ? resolvedMode === "edit"
              ? "Updating..."
              : "Saving..."
            : resolvedMode === "edit"
            ? "Update Dispatch"
            : "Create Dispatch"}
        </button>
      </footer>
    </form>
  );
};

export default SplitDispatchForm;
