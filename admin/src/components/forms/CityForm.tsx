"use client";

import { toast } from "react-toastify";
import { FaWpforms } from "react-icons/fa";
import { useEffect, useState } from "react";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { AiOutlineInfoCircle } from "react-icons/ai";
import DynamicForm from "@/components/common/DynamicForm";
import {
  populateFormData,
  populateFormFields,
  getSelectFormattedData,
} from "@/hooks/general";
import { cityFormField } from "../formTypes/accessType";

interface CityFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const disabled = ["countryId", "stateId"];

const CityForm: React.FC<CityFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formField, setFormField] = useState<any[]>(
    data._id ? populateFormFields(cityFormField, data, disabled) : cityFormField
  );

  const [formData, setFormData] = useState<any>(
    data._id ? populateFormData(cityFormField, data) : {}
  );

  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const url = "/api/location/country";
        const params = { pagination: false };
        const response: any = await Fetch(url, params, 5000, true, false);
        if (response.success && response?.data.length > 0) {
          const selectData = getSelectFormattedData(response?.data);
          const updatedFormField = formField.map((obj: any) => {
            if (obj.name === "countryId")
              return { ...obj, options: selectData };
            return obj;
          });
          setFormField(updatedFormField);
        }
      } catch (error) {
        console.log("Error: ", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCountries();
    // eslint-disable-next-line
  }, []);

  // Fetch country and state dropdown options (especially for edit mode)
  useEffect(() => {
    const fetchInitialOptions = async () => {
      try {
        const stateUrl = "/api/location/state";
        const stateRes: any = await Fetch(
          stateUrl,
          { pagination: false, countryId: formData.countryId },
          5000,
          true,
          false
        );
        const stateOptions = getSelectFormattedData(stateRes?.data || []);
        const updatedFields = formField.map((obj: any) =>
          obj.name === "stateId" ? { ...obj, options: stateOptions } : obj
        );
        setFormField(updatedFields);
      } catch (err) {
        console.log("Error initializing form: ", err);
      }
    };
    if (formData.countryId && !loading) fetchInitialOptions();
    // eslint-disable-next-line
  }, [formData.countryId, loading]);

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
        if (resp?.success && resp?.data?.pagination) {
          props?.setPaginate(resp?.data?.pagination);
        }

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
      {!loading && (
        <DynamicForm
          fields={formField}
          returnAs="object"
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

export default CityForm;
