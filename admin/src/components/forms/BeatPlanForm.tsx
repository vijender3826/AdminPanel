"use client";

import { toast } from "react-toastify";
import { FaWpforms } from "react-icons/fa";
import { endpoints } from "@/data/endpoints";
import { formatDate } from "@/hooks/general";
import Loader from "@/components/common/Loader";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { useEffect, useMemo, useState } from "react";
import { AiOutlineInfoCircle } from "react-icons/ai";

type OptionItem = {
  value: string;
  label: string;
  email?: string;
  phone?: string;
  address?: {
    line1?: string;
    line2?: string;
  };
  territory?: string;
};

type PlanDealerFormState = {
  dealer: string;
  priority: string;
  visitWindowStart: string;
  visitWindowEnd: string;
  territory: string;
  notes: string;
};

type BeatPlanFormProps = {
  data?: any;
  formType: string;
  onClose?: () => void;
  setFilteredData?: (data: any) => void;
  setPaginate?: (pagination: any) => void;
};

const defaultFormState = (payload?: any) => ({
  name: payload?.name || "",
  territory: payload?.territory || "",
  description: payload?.description || "",
  salesPerson: payload?.salesPersonId || payload?.salesPerson || "",
  status: payload?.status || "draft",
  effectiveFrom: payload?.effectiveFrom
    ? formatDate(payload?.effectiveFrom)
    : "",
  effectiveTo: payload?.effectiveTo ? formatDate(payload?.effectiveTo) : "",
  notificationTime: payload?.notificationTime || "",
});

const BeatPlanForm: React.FC<BeatPlanFormProps> = ({
  data,
  formType,
  onClose,
  setPaginate,
  setFilteredData,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formData, setFormData] = useState(defaultFormState(data));
  const [planDealers, setPlanDealers] = useState<PlanDealerFormState[]>([]);
  const [salesPersons, setSalesPersons] = useState<OptionItem[]>([]);
  const [dealers, setDealers] = useState<OptionItem[]>([]);
  const baseFieldClasses =
    "mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base leading-tight focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
  const selectFieldClasses = `${baseFieldClasses} pr-10`;
  const textAreaClasses = `${baseFieldClasses} resize-y leading-relaxed`;

  const dealerDictionary = useMemo(() => {
    const map: Record<string, OptionItem> = {};
    dealers.forEach((item) => {
      map[item.value] = item;
    });
    return map;
  }, [dealers]);

  useEffect(() => {
    const initialiseForm = async () => {
      try {
        setLoading(true);

        const optionsResponse: any = await Fetch(
          "/api/sales/beat-plans/options",
          { pagination: false },
          10000,
          true,
          false
        );

        const optionsPayload = optionsResponse?.data || {};
        const salesPersonOptions: OptionItem[] = (
          optionsPayload?.salesPersons || []
        ).map((item: any) => ({
          value: item?._id || "",
          label: item?.name || "Unnamed",
          email: item?.email,
          phone: item?.phone,
        }));
        const dealerOptions: OptionItem[] = (optionsPayload?.dealers || []).map(
          (item: any) => ({
            value: item?._id || "",
            label: item?.name || "Dealer",
            email: item?.email,
            phone: item?.phone,
            address: item?.address,
          })
        );

        setSalesPersons(salesPersonOptions);
        setDealers(dealerOptions);
        setPlanDealers([]);

        if (data?._id) {
          const detailResponse: any = await Fetch(
            `${endpoints[formType]?.url}/${data._id}`,
            {},
            10000,
            true,
            false
          );
          const detail = detailResponse?.data;
          if (detail) {
            setFormData(
              defaultFormState({
                ...detail,
                salesPersonId:
                  detail?.salesPerson?._id ||
                  detail?.salesPerson ||
                  data?.salesPersonId,
              })
            );
            setPlanDealers(
              Array.isArray(detail?.planDealers)
                ? detail.planDealers.map((entry: any, index: number) => ({
                    dealer:
                      typeof entry?.dealer === "string"
                        ? entry.dealer
                        : entry?.dealer?._id || "",
                    priority: entry?.priority
                      ? String(entry.priority)
                      : String(index + 1),
                    visitWindowStart: entry?.visitWindowStart || "",
                    visitWindowEnd: entry?.visitWindowEnd || "",
                    territory: entry?.territory || "",
                    notes: entry?.notes || "",
                  }))
                : []
            );
          }
        }
      } catch (error: any) {
        toast.error(
          error?.message ||
            "Unable to load required data for the beat plan form."
        );
      } finally {
        setLoading(false);
      }
    };

    initialiseForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?._id, formType]);

  const handleBasicFieldChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const buildPayload = () => {
    const planDealerPayload = planDealers
      .filter((entry) => entry.dealer)
      .map((entry, index) => {
        const parsedPriority = Number(entry.priority);
        return {
          dealer: entry.dealer,
          priority:
            Number.isFinite(parsedPriority) && parsedPriority > 0
              ? parsedPriority
              : index + 1,
          visitWindowStart: entry.visitWindowStart || undefined,
          visitWindowEnd: entry.visitWindowEnd || undefined,
          territory: entry.territory?.trim() || undefined,
          notes: entry.notes?.trim() || undefined,
        };
      });

    return {
      name: formData.name.trim(),
      territory: formData.territory?.trim() || undefined,
      description: formData.description?.trim() || undefined,
      salesPerson: formData.salesPerson,
      status: formData.status,
      effectiveFrom: formData.effectiveFrom,
      effectiveTo: formData.effectiveTo || undefined,
      notificationTime: formData.notificationTime || undefined,
      weeklySchedule: [],
      planDealers: planDealerPayload,
    };
  };

  const refreshTableData = async () => {
    try {
      const listResponse: any = await Fetch(
        endpoints[formType]?.url,
        {},
        5000,
        true,
        false
      );
      if (listResponse?.data) {
        setFilteredData?.(listResponse.data?.result || []);
        if (listResponse.data?.pagination) {
          setPaginate?.(listResponse.data.pagination);
        }
      }
    } catch (error) {
      console.log("Failed to refresh beat plan list", error);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!formData.name?.trim()) {
      toast.error("Beat plan name is required.");
      return;
    }
    if (!formData.salesPerson) {
      toast.error("Assign the beat plan to a sales person.");
      return;
    }
    if (!formData.effectiveFrom) {
      toast.error("Choose the effective start date for this plan.");
      return;
    }

    try {
      const payload = buildPayload();

      setSubmitting(true);
      const url = `${endpoints[formType]?.url}${
        data?._id ? `/${data._id}` : ""
      }`;
      const response: any = data?._id
        ? await Put(url, payload, undefined, true)
        : await Post(url, payload, undefined, true);

      if (response?.success !== false) {
        await refreshTableData();
        toast.success(
          data?._id
            ? "Beat plan updated successfully."
            : "Beat plan created successfully."
        );
        onClose?.();
      }
    } catch (error: any) {
      toast.error(
        error?.message ||
          "We couldn’t save this beat plan. Please check the inputs."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderDealerSummary = (entry: PlanDealerFormState, index: number) => {
    const dealerInfo = dealerDictionary[entry.dealer];
    const dealerName =
      dealerInfo?.label || entry.dealer || `Dealer #${index + 1}`;
    const contactSegments = [dealerInfo?.phone, dealerInfo?.email].filter(
      Boolean
    );
    const windowLabel =
      entry.visitWindowStart && entry.visitWindowEnd
        ? `${entry.visitWindowStart} - ${entry.visitWindowEnd}`
        : entry.visitWindowStart || entry.visitWindowEnd || null;

    return (
      <div
        key={`dealer-summary-${index}`}
        className="border border-gray-200 rounded-xl p-4 bg-white shadow-sm space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-base font-semibold text-gray-800">
              {dealerName}
            </p>
            {contactSegments.length > 0 && (
              <p className="text-xs text-gray-500">
                {contactSegments.join(" • ")}
              </p>
            )}
          </div>
          {entry.priority && (
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              Priority #{entry.priority}
            </span>
          )}
        </div>

        {windowLabel && (
          <p className="text-sm text-gray-600">
            Preferred window: <span className="font-medium">{windowLabel}</span>
          </p>
        )}

        {entry.territory && (
          <p className="text-sm text-gray-600">
            Territory override: {entry.territory}
          </p>
        )}

        {entry.notes && (
          <p className="text-sm text-gray-600">
            Notes: <span className="text-gray-700">{entry.notes}</span>
          </p>
        )}
      </div>
    );
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="p-4 rounded-full bg-iconBlack text-primary shadow-sm">
            <FaWpforms className="text-3xl" />
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold text-gray-800 dark:text-black flex items-center gap-2">
              {data?._id ? "Update Beat Plan" : "Create Beat Plan"}
            </h1>
            <p className="text-gray-600 text-base flex items-center gap-2 leading-relaxed">
              <AiOutlineInfoCircle className="text-primary text-xl" />
              Define the dealer pool once, automate reminders, and let daily
              visits stay in sync with this master plan.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div>
            <label className="block text-base font-medium text-gray-700">
              Beat plan name<span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleBasicFieldChange}
              placeholder="e.g., West Mumbai Weekly Run"
              className={baseFieldClasses}
              required
            />
          </div>

          <div>
            <label className="block text-base font-medium text-gray-700">
              Assigned sales person<span className="text-red-500">*</span>
            </label>
            <select
              name="salesPerson"
              value={formData.salesPerson}
              onChange={handleBasicFieldChange}
              className={selectFieldClasses}
              required
            >
              <option value="">Select responsible sales person</option>
              {salesPersons.map((person) => (
                <option key={person.value} value={person.value}>
                  {person.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-base font-medium text-gray-700">
              Effective from<span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="effectiveFrom"
              value={formData.effectiveFrom}
              onChange={handleBasicFieldChange}
              className={baseFieldClasses}
              required
            />
          </div>

          <div>
            <label className="block text-base font-medium text-gray-700">
              Effective to
            </label>
            <input
              type="date"
              name="effectiveTo"
              value={formData.effectiveTo}
              onChange={handleBasicFieldChange}
              className={baseFieldClasses}
            />
          </div>

          <div>
            <label className="block text-base font-medium text-gray-700">
              Territory / region
            </label>
            <input
              type="text"
              name="territory"
              value={formData.territory}
              onChange={handleBasicFieldChange}
              placeholder="Geography covered (optional)"
              className={baseFieldClasses}
            />
          </div>

          <div>
            <label className="block text-base font-medium text-gray-700">
              Notification time
            </label>
            <input
              type="time"
              name="notificationTime"
              value={formData.notificationTime}
              onChange={handleBasicFieldChange}
              className={baseFieldClasses}
            />
            <p className="text-sm text-gray-500 mt-1">
              Daily reminders are queued at this time (default 08:00).
            </p>
          </div>

          <div>
            <label className="block text-base font-medium text-gray-700">
              Status
            </label>
            <select
              name="status"
              value={formData.status}
              onChange={handleBasicFieldChange}
              className={selectFieldClasses}
            >
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-base font-medium text-gray-700">
              Description / notes
            </label>
            <textarea
              name="description"
              rows={1}
              value={formData.description}
              onChange={handleBasicFieldChange}
              placeholder="Purpose of the beat, key focus areas, or internal notes."
              className={textAreaClasses}
            />
          </div>
        </div>

        <section className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-gray-800">
              Dealer targets (read-only)
            </h2>
            <p className="text-base text-gray-500">
              Dealer assignments are managed from the field operations workflow.
              They are displayed here for reference only.
            </p>
          </div>

          {planDealers.filter((entry) => entry.dealer).length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-500">
              No dealer information is attached to this beat plan yet.
            </div>
          ) : (
            <div className="space-y-3">
              {planDealers
                .filter((entry) => entry.dealer)
                .map((entry, index) => renderDealerSummary(entry, index))}
            </div>
          )}
        </section>

        <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-gray-300 px-5 py-2.5 text-base font-medium text-gray-700 transition hover:bg-gray-100 sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={`w-full rounded-lg border border-primary px-5 py-2.5 text-base font-semibold transition sm:w-auto ${
              submitting
                ? "opacity-50 cursor-not-allowed"
                : "text-primary hover:bg-primary hover:text-iconBlack"
            }`}
          >
            {submitting
              ? "Saving..."
              : data?._id
              ? "Update Beat Plan"
              : "Create Beat Plan"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default BeatPlanForm;
