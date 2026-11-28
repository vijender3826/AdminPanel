"use client";

import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import DynamicForm from "../common/DynamicForm";
import { Fetch, Put } from "@/hooks/apiUtils";
import { populateFormData, populateFormFields } from "@/hooks/general";
import { withdrawalRequestType } from "../formTypes/accessType";

interface WithdrawalRequestFormProps {
  data?: any;
  onClose?: any;
  formType: string;
  setPaginate?: any;
  setFilteredData?: any;
}

const normalizeWithdrawalData = (data: any) => {
  const user = data?.userId || data?.user || {};
  const bankDetails = user?.bankDetails || data?.meta?.userSnapshot?.bankDetails || {};
  return {
    ...data,
    ...(data?.meta?.userSnapshot || {}),
    userName:
      data?.userName ||
      [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
      data?.meta?.userSnapshot?.name ||
      "-",
    userEmail: data?.userEmail || user?.email || data?.meta?.userSnapshot?.email || "-",
    userMobile: data?.userMobile || user?.mobile || data?.meta?.userSnapshot?.mobile || "-",
    bankName: data?.bankName || bankDetails?.bankName || "-",
    accountHolderName:
      data?.accountHolderName || bankDetails?.accountHolderName || "-",
    accountNumber: data?.accountNumber || bankDetails?.accountNumber || "-",
    ifscCode: data?.ifscCode || bankDetails?.ifscCode || "-",
    branchName: data?.branchName || bankDetails?.branchName || "-",
    branchLocation: data?.branchLocation || bankDetails?.branchLocation || "-",
    upiId: data?.upiId || bankDetails?.upiId || "-",
  };
};

const WithdrawalRequestForm: React.FC<WithdrawalRequestFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);

  const normalizedData = useMemo(() => normalizeWithdrawalData(data), [data]);

  const formField = useMemo(
    () =>
      data?._id
        ? populateFormFields(withdrawalRequestType, normalizedData)
        : withdrawalRequestType,
    [data?._id, normalizedData]
  );

  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(withdrawalRequestType, normalizedData) : {}
  );

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      if (!url) {
        toast.error("Invalid withdrawal endpoint");
        return;
      }

      if (!data?._id) {
        toast.error("Missing withdrawal request id");
        return;
      }

      setSubmitting(true);

      const payload = {
        ...updatedData,
        status:
          typeof updatedData.status === "string"
            ? updatedData.status.toLowerCase()
            : updatedData.status,
      };

      const response: any = await Put(`${url}/${data?._id}`, payload);

      if (response.success) {
        const resp: any = await Fetch(url, {}, 5000, true, false);
        if (resp?.success) props?.setFilteredData?.(resp?.data?.result);
        if (resp?.success && resp?.data?.pagination) {
          props?.setPaginate?.(resp?.data?.pagination);
        }
        props.onClose?.();
      } else {
        toast.error("Something went wrong!");
      }
    } catch (error) {
      console.log("Error: ", error);
      toast.error("Request failed!");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
        <div>
          <p className="text-slate-500">User</p>
          <p className="font-medium">{normalizedData.userName}</p>
        </div>
        <div>
          <p className="text-slate-500">Email</p>
          <p className="font-medium">{normalizedData.userEmail}</p>
        </div>
        <div>
          <p className="text-slate-500">Mobile</p>
          <p className="font-medium">{normalizedData.userMobile}</p>
        </div>
        <div>
          <p className="text-slate-500">Amount</p>
          <p className="font-medium">
            {normalizedData.currency || "INR"} {normalizedData.amount || 0}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Bank</p>
          <p className="font-medium">{normalizedData.bankName}</p>
        </div>
        <div>
          <p className="text-slate-500">UPI</p>
          <p className="font-medium">{normalizedData.upiId}</p>
        </div>
        <div>
          <p className="text-slate-500">Account Holder</p>
          <p className="font-medium">{normalizedData.accountHolderName}</p>
        </div>
        <div>
          <p className="text-slate-500">IFSC</p>
          <p className="font-medium">{normalizedData.ifscCode}</p>
        </div>
        <div>
          <p className="text-slate-500">Branch</p>
          <p className="font-medium">{normalizedData.branchName}</p>
        </div>
        <div>
          <p className="text-slate-500">Location</p>
          <p className="font-medium">{normalizedData.branchLocation}</p>
        </div>
        <div className="col-span-2">
          <p className="text-slate-500">Account Number</p>
          <p className="font-medium">{normalizedData.accountNumber}</p>
        </div>
      </div>

      <DynamicForm
        fields={formField}
        returnAs="formData"
        formData={formData}
        submitting={submitting}
        onClose={props?.onClose}
        setFormData={setFormData}
        makeApiCall={makeApiCall}
      />
    </div>
  );
};

export default WithdrawalRequestForm;
