"use client";

import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { useEffect, useMemo, useState } from "react";

const CATEGORY_OPTIONS = [
  "product",
  "order",
  "payment",
  "logistics",
  "marketing",
  "general",
];

const QUESTION_TYPES = [
  "information",
  "issue",
  "follow_up",
  "feedback",
  "custom",
];

const PRIORITY_OPTIONS = ["low", "medium", "high"];

const STATUS_OPTIONS = [
  "draft",
  "open",
  "pending_response",
  "answered",
  "closed",
];

const initialFormState = {
  title: "",
  text: "",
  category: "general",
  type: "information",
  priority: "medium",
  status: "draft",
  tags: "",
  isPredefined: false,
  predefinedKey: "",
  predefinedOptions: "",
};

interface QuestionFormProps {
  data?: any;
  onClose?: () => void;
  formType: string;
  setPaginate?: (pagination: any) => void;
  setFilteredData?: (data: any) => void;
}

const QuestionForm: React.FC<QuestionFormProps> = (props) => {
  const [formState, setFormState] = useState(() => ({ ...initialFormState }));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fetchUrl = endpoints[props.formType]?.url;

  const formattedTags = useMemo(
    () =>
      formState.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => Boolean(tag)),
    [formState.tags]
  );

  const formattedPredefinedOptions = useMemo(
    () =>
      formState.predefinedOptions
        .split(",")
        .map((item) => item.trim())
        .filter((item) => Boolean(item)),
    [formState.predefinedOptions]
  );

  const resetForm = () => {
    setFormState({ ...initialFormState });
    setEditingId(null);
  };

  const hydrateFormState = (payload: any) => {
    setEditingId(payload._id ?? null);
    setFormState({
      title: payload.title ?? "",
      text: payload.text ?? "",
      category: payload.category ?? "general",
      type: payload.type ?? "information",
      priority: payload.priority ?? "medium",
      status: payload.status ?? "open",
      tags: (payload.tags || []).join(", "),
      isPredefined: Boolean(payload.isPredefined),
      predefinedKey: payload.predefinedKey ?? "",
      predefinedOptions: (payload.predefinedOptions || []).join(", "),
    });
  };

  useEffect(() => {
    const rawData = props.data;
    const questionPayload = rawData?.question ?? rawData;
    if (questionPayload && questionPayload?._id) {
      console.log(questionPayload);
      hydrateFormState(questionPayload);
    } else resetForm();
  }, [props.data]);

  const refreshList = async () => {
    if (!fetchUrl) return;
    try {
      const response: any = await Fetch(fetchUrl, {}, 5000, true, false);
      if (response?.success) {
        props.setFilteredData?.(response?.data?.result ?? []);
        if (response?.data?.pagination) {
          props.setPaginate?.(response.data.pagination);
        }
      }
    } catch (error) {
      console.error("Failed to refresh question list", error);
    }
  };

  const handleFormChange = (
    field: keyof typeof initialFormState,
    value: string | boolean
  ) => {
    setFormState((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formState.text.trim()) {
      toast.error("Question text is required.");
      return;
    }

    if (!fetchUrl) {
      toast.error("Unable to determine question endpoint.");
      return;
    }

    const payload = {
      title: formState.title.trim() || undefined,
      text: formState.text.trim(),
      category: formState.category,
      type: formState.type,
      priority: formState.priority,
      status: formState.status,
      tags: formattedTags,
      isPredefined: formState.isPredefined,
      predefinedKey: formState.predefinedKey?.trim() || undefined,
      predefinedOptions: formattedPredefinedOptions,
    };

    const endpoint = editingId ? `${fetchUrl}/${editingId}` : fetchUrl;
    const method = editingId ? Put : Post;

    setSubmitting(true);
    try {
      await method(endpoint, payload);
      await refreshList();
      props.onClose?.();
      resetForm();
    } catch (error: any) {
      toast.error(error?.message || "Failed to submit question");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4 flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">
          {editingId ? "Edit Question" : "Create Question"}
        </h2>
        <p className="text-sm text-gray-500">
          The form mirrors the question model schema.
        </p>
      </div>

      <form
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
        onSubmit={handleSubmit}
      >
        <label className="flex flex-col gap-2 text-sm">
          Question Title
          <input
            value={formState.title}
            onChange={(event) => handleFormChange("title", event.target.value)}
            className="px-3 py-2 border rounded-lg border-stone-200 text-sm"
            placeholder="Short alerting title (optional)"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm">
          Category
          <select
            value={formState.category}
            onChange={(event) =>
              handleFormChange("category", event.target.value)
            }
            className="px-3 py-2 border rounded-lg border-stone-200 text-sm"
          >
            {CATEGORY_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value.replace("_", " ").toUpperCase()}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2 text-sm md:col-span-2">
          Question Text
          <textarea
            value={formState.text}
            onChange={(event) => handleFormChange("text", event.target.value)}
            rows={4}
            className="px-3 py-2 border rounded-lg border-stone-200 text-sm"
            placeholder="Ask for details, attachments, or clarifications."
            required
          />
        </label>

        <label className="flex flex-col gap-2 text-sm">
          Type
          <select
            value={formState.type}
            onChange={(event) => handleFormChange("type", event.target.value)}
            className="px-3 py-2 border rounded-lg border-stone-200 text-sm"
          >
            {QUESTION_TYPES.map((value) => (
              <option key={value} value={value}>
                {value.replace("_", " ").toUpperCase()}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2 text-sm">
          Priority
          <select
            value={formState.priority}
            onChange={(event) =>
              handleFormChange("priority", event.target.value)
            }
            className="px-3 py-2 border rounded-lg border-stone-200 text-sm"
          >
            {PRIORITY_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value.toUpperCase()}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2 text-sm">
          Status
          <select
            value={formState.status}
            onChange={(event) => handleFormChange("status", event.target.value)}
            className="px-3 py-2 border rounded-lg border-stone-200 text-sm"
          >
            {STATUS_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value.replace("_", " ").toUpperCase()}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2 text-sm">
          Tags (comma separated)
          <input
            value={formState.tags}
            onChange={(event) => handleFormChange("tags", event.target.value)}
            className="px-3 py-2 border rounded-lg border-stone-200 text-sm"
          />
        </label>

        <div className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={formState.isPredefined}
            onChange={(event) =>
              handleFormChange("isPredefined", event.target.checked)
            }
            className="h-4 w-4 rounded border-stone-300 text-primary focus:ring-primary"
          />
          <span>Mark as a predefined (template) question</span>
        </div>

        {formState.isPredefined && (
          <>
            <label className="flex flex-col gap-2 text-sm">
              Predefined Key
              <input
                value={formState.predefinedKey}
                onChange={(event) =>
                  handleFormChange("predefinedKey", event.target.value)
                }
                className="px-3 py-2 border rounded-lg border-stone-200 text-sm"
                placeholder="e.g. dealer-pricing-check"
              />
            </label>
            <label className="flex flex-col gap-2 text-sm">
              Attached options
              <input
                value={formState.predefinedOptions}
                onChange={(event) =>
                  handleFormChange("predefinedOptions", event.target.value)
                }
                className="px-3 py-2 border rounded-lg border-stone-200 text-sm"
                placeholder="Option A, Option B"
              />
            </label>
          </>
        )}

        <div className="md:col-span-2 flex justify-between gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-lg bg-primary text-white text-sm font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {editingId ? "Update question" : "Create question"}
          </button>
          <button
            type="button"
            onClick={() => {
              props.onClose?.();
              resetForm();
            }}
            className="px-5 py-2 rounded-lg border border-stone-200 text-sm font-semibold"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default QuestionForm;
