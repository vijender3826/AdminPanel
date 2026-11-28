"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { FaWpforms } from "react-icons/fa";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { AiOutlineInfoCircle } from "react-icons/ai";
import DynamicForm from "@/components/common/DynamicForm";
import { countryFormField } from "../formTypes/accessType";
import { populateFormData, populateFormFields } from "@/hooks/general";

interface CountryFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const CountryForm: React.FC<CountryFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);
  const formField = data._id
    ? populateFormFields(countryFormField, data)
    : countryFormField;

  const [formData, setFormData] = useState<any>(
    data._id ? populateFormData(countryFormField, data) : {}
  );

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = `${endpoints[formType].url}${
        !data._id ? "" : "/" + data._id
      }`;

      setSubmitting(true);
      const response: any = data._id
        ? await Put(url, updatedData)
        : await Post(url, updatedData);

      if (response.success) {
        const fetchUrl = `${endpoints[formType].url}`;
        const resp: any = await Fetch(fetchUrl, {}, 5000, true, false);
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
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-full bg-iconBlack text-primary">
            <FaWpforms className="text-2xl" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-black flex items-center gap-2">
              {props?.formType || "Dynamic Form"}
            </h1>
            <p className="text-gray-500 text-sm flex items-center gap-1">
              <AiOutlineInfoCircle className="text-primary" />
              Please fill out all required fields before submitting.
            </p>
          </div>
        </div>
      </div>
      <DynamicForm
        fields={formField}
        returnAs="object"
        formData={formData}
        submitting={submitting}
        onClose={props?.onClose}
        setFormData={setFormData}
        makeApiCall={makeApiCall}
      />
    </div>
  );
};

export default CountryForm;
