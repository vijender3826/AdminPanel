"use client";

import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import DynamicForm from "../common/DynamicForm";
import { userFormFields } from "../formTypes/accessType";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { populateFormData, populateFormFields } from "@/hooks/general";

interface UserformProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

// fields we don't want editable when editing (the mobile number is the user's OTP login)
const disabled = ["mobile"];
// fields we don't want to show when editing
const removed = ["password"];
// When editing, only these stay required: older/OTP accounts often have no email, last name, username or
// gender, and a required empty field blocked saving anything else (avatar, hero image, role…).
const requiredWhenEditing = ["firstName", "mobile", "role", "status"];

// Stored mobiles are the 10 digits after +91; strip a +91/0 prefix if an older record has one.
const toLocalMobile = (value: any) => {
  const digits = String(value ?? "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
};

const normalizeUserData = (entry: any) => ({
  ...entry,
  mobile: toLocalMobile(entry?.mobile ?? entry?.phone ?? ""),
  role: entry?.role ?? entry?.roles ?? entry?.roleType ?? "",
  status: entry?.status ?? entry?.userStatus ?? "",
});

const Userform: React.FC<UserformProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);
  const normalizedData = useMemo(() => normalizeUserData(data), [data]);

  const formField = useMemo(() => {
    if (!data?._id) return userFormFields;
    return populateFormFields(userFormFields, normalizedData, disabled, removed).map((field: any) => ({
      ...field,
      required: field.required && requiredWhenEditing.includes(field.name),
    }));
  }, [data?._id, normalizedData]);

  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(userFormFields, normalizedData) : {}
  );

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      if (!url) {
        toast.error("Invalid form type URL");
        return;
      }

      const isEdit = !!data?._id;
      let payload: any = updatedData;
      // When editing, hit the generic user update endpoint so all profile fields persist
      const updateUrl = isEdit ? `api/user/${data?._id}` : url;

      // MAIN PATH: DynamicForm is returning FormData
      if (updatedData instanceof FormData) {
        // ----- Password handling -----
        const pwdRaw = updatedData.get("password");
        const confirmRaw = updatedData.get("password-confirm");
        const pwd = typeof pwdRaw === "string" ? pwdRaw : "";
        const confirm = typeof confirmRaw === "string" ? confirmRaw : "";

        // On create: password is required
        if (!isEdit && (!pwd || pwd.trim() === "")) {
          return toast.warn("Please add password");
        }

        // If password-confirm field exists, validate
        if (updatedData.has("password-confirm")) {
          if (
            (pwd && pwd.trim() !== "") ||
            (confirm && confirm.trim() !== "")
          ) {
            if (pwd !== confirm) {
              return toast.warn("Password is Incorrect");
            }
          }
          updatedData.delete("password-confirm");
        }

        // On update: if password empty, don't send it
        if (isEdit && (!pwd || pwd.trim() === "")) {
          updatedData.delete("password");
        }

        // ----- Force terms / privacy -----
        updatedData.set("agreedToTerms", "true");
        updatedData.set("privacyPolicyAccepted", "true");

        // Switch to JSON payload when no files are present; keep FormData if files exist
        let hasFile = false;
        updatedData.forEach((value) => {
          if (value instanceof File) hasFile = true;
        });

        payload = hasFile ? updatedData : Object.fromEntries(updatedData.entries());
      } else {
        // Fallback: if for any reason DynamicForm returns a plain object
        const isEditObj = !!data?._id;

        if (
          !isEditObj &&
          (!updatedData?.password || updatedData.password === "")
        ) {
          return toast.warn("Please add password");
        }

        if ("password-confirm" in updatedData) {
          const pwd = updatedData.password ?? "";
          const confirm = updatedData["password-confirm"] ?? "";

          if (
            (pwd && pwd.trim() !== "") ||
            (confirm && confirm.trim() !== "")
          ) {
            if (pwd !== confirm) {
              return toast.warn("Password is Incorrect");
            }
          }
          delete updatedData["password-confirm"];
        }

        if (
          isEditObj &&
          (!updatedData.password || updatedData.password === "")
        ) {
          delete updatedData.password;
        }

        // If there are any file fields in object form, convert to FormData
        const hasFile =
          updatedData.heroImage instanceof File ||
          updatedData.avatar instanceof File;

        if (hasFile) {
          const fd = new FormData();
          Object.entries(updatedData).forEach(([key, value]) => {
            if (value === undefined || value === null) return;

            if (value instanceof File) {
              fd.append(key, value);
            } else {
              fd.append(key, String(value));
            }
          });

          fd.set("agreedToTerms", "true");
          fd.set("privacyPolicyAccepted", "true");
          payload = fd;
        } else {
          payload = {
            ...updatedData,
            agreedToTerms: true,
            privacyPolicyAccepted: true,
          };
        }
      }

      setSubmitting(true);

      const response: any = isEdit
        ? await Put(updateUrl, payload)
        : await Post(url, payload);

      if (response.success) {
        const resp: any = await Fetch(url, {}, 5000, true, false);

        if (resp?.success) props?.setFilteredData?.(resp?.data?.result);
        if (resp?.success && resp?.data?.pagination)
          props?.setPaginate?.(resp?.data?.pagination);

        props.onClose?.();
      } else {
        return toast.error("Something went wrong!");
      }
    } catch (error) {
      console.log("Error: ", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <DynamicForm
        returnAs="formData"
        fields={formField}
        formData={formData}
        submitting={submitting}
        onClose={props?.onClose}
        setFormData={setFormData}
        makeApiCall={makeApiCall}
      />
    </div>
  );
};

export default Userform;
