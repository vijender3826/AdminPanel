"use client";

import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import DynamicForm from "../common/DynamicForm";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { brandType } from "../formTypes/productType";
import { populateFormData, populateFormFields } from "@/hooks/general";
import { useAuth } from "@/context/AuthContext";

interface BrandformProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const Brandform: React.FC<BrandformProps> = (props: any) => {
  const { user } = useAuth();
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);
  const formField = data?._id ? populateFormFields(brandType, data) : brandType;

  let filteredTabs: any;
  // const flattend = flattenTabs(tabs);
  const userPermissions = user?.role?.permissions;
  if (userPermissions && userPermissions.length > 0) {
    filteredTabs = userPermissions.find(
      (permission: any) => permission?.module === "Manage Products"
    );
  }

  console.log(user, filteredTabs, !filteredTabs?.access?.createAll);
  const updatedBrandType = useMemo(() => {
    return brandType.map((field) => {
      if (field.name === "createdBy") {
        return {
          ...field,
          isDisabled: !filteredTabs?.access?.createAll,
        };
      }
      return field;
    });
  }, [filteredTabs]);
  console.log({ ...filteredTabs, isDisabled: true }, updatedBrandType);
  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(updatedBrandType, data) : {}
  );

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;

      setSubmitting(true);
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, updatedData)
        : await Post(url, updatedData);

      if (response.success) {
        const resp: any = await Fetch(url, {}, 5000, true, false);
        if (resp?.success) props?.setFilteredData(resp?.data?.result);
        if (resp?.success && resp?.data?.pagination)
          props?.setPaginate(resp?.data?.pagination);
        props.onClose?.();
      } else return toast.error("Something went wrong!");
    } catch (error) {
      console.log("Error: ", error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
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

export default Brandform;
