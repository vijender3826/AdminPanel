"use client";

import { agentType } from "./formType";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { useEffect, useMemo, useState } from "react";
import DynamicForm from "@/components/common/DynamicForm";
import {
  evaluateBooleanInput,
  getSelectFormattedData,
  populateFormData,
  populateFormFields,
} from "@/hooks/general";

interface AgentFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const disabled = [""];

const normalizeAgentPayload = (agent: any) => {
  if (!agent) return agent;

  const normalizedRole =
    typeof agent.role === "object" && agent.role !== null
      ? agent.role._id || agent.role.id
      : agent.role ?? agent.roleId;

  return {
    ...agent,
    role: normalizedRole ?? "",
    availability: evaluateBooleanInput(agent.availability),
    skills: Array.isArray(agent.skills) ? agent.skills : [],
  };
};

const extractRoleCollection = (payload: any): any[] => {
  const candidates = [
    payload?.data?.result,
    payload?.data?.data,
    payload?.data,
    payload?.result,
    payload,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate) && candidate.length > 0) {
      return candidate;
    }
  }

  return [];
};

const DEFAULT_AGENT_FORM_STATE = {
  availability: true,
  skills: [] as string[],
  role: "",
};

const AgentForm: React.FC<AgentFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const isEditing = Boolean(data?._id);
  const normalizedAgent = isEditing
    ? normalizeAgentPayload(data)
    : { ...DEFAULT_AGENT_FORM_STATE };

  const enhancePasswordField = useMemo(
    () => (fields: any[]) =>
      fields.map((field: any) => {
        if (field.name !== "password") return field;
        return {
          ...field,
          required: !isEditing,
          label: isEditing ? "New Password" : field.label,
          placeholder: isEditing
            ? "Leave blank to keep current password"
            : field.placeholder,
          confirmPlaceholder: isEditing
            ? "Confirm new password"
            : field.confirmPlaceholder,
        };
      }),
    [isEditing]
  );

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formField, setFormFields] = useState(
    enhancePasswordField(
      isEditing
        ? populateFormFields(agentType, normalizedAgent, disabled)
        : agentType
    )
  );

  const [formData, setFormData] = useState<any>(
    isEditing
      ? {
          ...DEFAULT_AGENT_FORM_STATE,
          ...populateFormData(agentType, normalizedAgent),
          password: "",
          "password-confirm": "",
        }
      : { ...DEFAULT_AGENT_FORM_STATE }
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        const url = "/api/role";
        const response: any = await Fetch(
          url,
          { pagination: false, fields: "_id,name" },
          5000,
          true,
          false
        );
        const roles = extractRoleCollection(response);
        if (roles.length) {
          const selectData = getSelectFormattedData(roles);
          setFormFields((prev: any) =>
            enhancePasswordField(
              prev.map((field: any) =>
                field.name === "role"
                  ? { ...field, options: selectData }
                  : field
              )
            )
          );
          if (!isEditing && selectData.length === 1) {
            setFormData((prev: any) => ({
              ...prev,
              role: prev.role || selectData[0].label,
            }));
          }
        }
      } catch (error) {
        console.log("Error: ", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const makeApiCall = async (updatedData: FormData) => {
    try {
      const url = `${endpoints[formType].url}${
        !data._id ? "" : "/" + data._id
      }`;

      if (!(updatedData instanceof FormData)) {
        toast.error("Invalid form submission");
        return;
      }

      const passwordEntry = updatedData.get("password");
      const confirmEntry = updatedData.get("password-confirm");
      const password =
        typeof passwordEntry === "string" ? passwordEntry.trim() : "";
      const confirmPassword =
        typeof confirmEntry === "string" ? confirmEntry.trim() : "";

      const passwordProvided = password.length > 0;
      const confirmProvided = confirmPassword.length > 0;

      if (passwordProvided || confirmProvided) {
        if (password !== confirmPassword) {
          toast.warn("Passwords do not match");
          return;
        }
      }

      if (!passwordProvided) {
        updatedData.delete("password");
      } else {
        updatedData.set("password", password);
      }
      updatedData.delete("password-confirm");

      setSubmitting(true);
      const response: any = data._id
        ? await Put("/api/support/update-agent/" + data._id, updatedData)
        : await Post(url, updatedData);

      if (response.success) {
        const fetchUrl = `${endpoints[formType].url}`;
        const resp: any = await Fetch(fetchUrl, {}, 5000, true, false);
        if (resp?.success) props?.setFilteredData(resp?.data?.result);
        if (resp?.success && resp?.data?.pagination)
          props?.setPaginate(resp?.data?.pagination);
        props.onClose?.();
      } else {
        toast.error("Something went wrong!");
      }
    } catch (error) {
      console.log("Error: ", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl pb-4 font-semibold text-gray-800">
        {data?._id ? "Edit Agent Details" : "Add New Support Agent"}
      </h2>
      {!loading && (
        <DynamicForm
          id={data._id}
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

export default AgentForm;
