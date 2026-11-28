"use client";

import { toast } from "react-toastify";
import { useEffect, useState } from "react";
import { endpoints } from "@/data/endpoints";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import { subCategoryType } from "@/components/formTypes/productType";
import {
  populateFormData,
  populateFormFields,
  getSelectFormattedData,
} from "@/hooks/general";
import { makeFormData } from "@/hooks/formData";

interface SubCategoryFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const SubCategoryForm: React.FC<SubCategoryFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formField, setFormFields] = useState<any>(
    data?._id ? populateFormFields(subCategoryType, data) : subCategoryType
  );
  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(subCategoryType, data) : {}
  );

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response: any = await Fetch(
          "/api/product-category",
          { limit: 1000, page: 1, pagination: false },
          5000,
          true,
          false
        );
        if (response.success && response?.data?.length > 0) {
          const selectData = getSelectFormattedData(response?.data);
          const updatedFormField = formField.map((obj: any) => {
            if (obj.name === "productCategoryId")
              return { ...obj, options: selectData };
            return obj;
          });
          setFormFields(updatedFormField);
        }
      } catch (error) {
        console.log("Error: ", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
    // eslint-disable-next-line
  }, []);

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;

      setSubmitting(true);
      updatedData = {
        ...updatedData,
        status: updatedData?.status ? "active" : "inactive",
      };
      const updated = makeFormData(updatedData);
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, updated)
        : await Post(url, updated);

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

export default SubCategoryForm;
