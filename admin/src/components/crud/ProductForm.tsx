"use client";

import { toast } from "react-toastify";
import { useEffect, useState } from "react";
import { endpoints } from "@/data/endpoints";
import DynamicForm from "../common/DynamicForm";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import { productType } from "../formTypes/productType";
import {
  flattenObject,
  deepUnflatten,
  populateFormData,
  populateFormFields,
  getSelectFormattedData,
} from "@/hooks/general";

interface ProductProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const ProductForm: React.FC<ProductProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [loading, setLoading] = useState(true);
  const [, setLoading2] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formField, setFormField] = useState<any>(
    data?._id ? populateFormFields(productType, data) : productType
  );
  const [formData, setFormData] = useState<any>(
    data?._id
      ? populateFormData(productType, flattenObject(data, "", ["keyBenefits"]))
      : {}
  );

  useEffect(() => {
    const updatedFormField = [...formField];
    const flaggedReasonIndex = updatedFormField.findIndex(
      (f) => f.name === "flaggedReason"
    );

    if (formData?.flagged === true) {
      // ensure flaggedReason is present
      if (flaggedReasonIndex === -1) {
        updatedFormField.push({
          type: "textarea",
          name: "flaggedReason",
          label: "Flagged Reason",
          placeholder: "Reason why product was flagged",
          rows: 3,
        });
      }
    } else {
      if (flaggedReasonIndex !== -1) {
        updatedFormField.splice(flaggedReasonIndex, 1);
      }
    }

    setFormField(updatedFormField);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData?.flagged]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const [catRes, userRes, typeRes, brandRes]: any = await Promise.all([
          Fetch(
            "/api/product-category",
            { pagination: false, fields: "id,name" },
            5000,
            true,
            false
          ),
          Fetch(
            "/api/user",
            { pagination: false, fields: "id,firstName,lastName" },
            5000,
            true,
            false
          ),
          Fetch(
            "/api/product-type",
            { pagination: false, fields: "id,name" },
            5000,
            true,
            false
          ),
          Fetch(
            "/api/brand",
            { pagination: false, fields: "id,name" },
            5000,
            true,
            false
          ),
        ]);

        let updatedFormField = formField;
        // Populate users
        if (userRes?.success && userRes?.data?.length > 0) {
          const userOptions = getSelectFormattedData(userRes.data);
          updatedFormField = updatedFormField.map((field: any) =>
            field?.name === "userId"
              ? { ...field, options: userOptions }
              : field
          );
        }

        // Populate product categories
        if (catRes?.success && catRes?.data?.length > 0) {
          const categoryOptions = getSelectFormattedData(catRes.data);
          updatedFormField = updatedFormField.map((field: any) =>
            field?.name === "productCategoryId"
              ? { ...field, options: categoryOptions }
              : field
          );
        }

        // Populate product types
        if (typeRes?.success && typeRes?.data?.length > 0) {
          const typeOptions = getSelectFormattedData(typeRes.data);
          updatedFormField = updatedFormField.map((field: any) =>
            field?.name === "productTypeId"
              ? { ...field, options: typeOptions }
              : field
          );
        }

        // Populate brands
        if (brandRes?.success && brandRes?.data?.length > 0) {
          const brandOptions = getSelectFormattedData(brandRes.data);
          updatedFormField = updatedFormField.map((field: any) =>
            field?.name === "brandId"
              ? { ...field, options: brandOptions }
              : field
          );
        }

        setFormField(updatedFormField);
      } catch (error) {
        console.log("Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [subCategoriesRes]: any = await Promise.all([
          Fetch(
            "/api/product-sub-category",
            {
              pagination: false,
              productCategoryId: formData?.productCategoryId,
              fields: "id,name",
            },
            5000,
            true,
            false
          ),
        ]);
        let updatedFormField = formField;
        if (
          subCategoriesRes?.success &&
          subCategoriesRes?.data?.result?.length > 0
        ) {
          const subCategoryOptions = getSelectFormattedData(
            subCategoriesRes.data.result
          );
          updatedFormField = updatedFormField.map((field: any) =>
            field?.name === "productSubCategoryId"
              ? { ...field, options: subCategoryOptions }
              : field
          );
        }
        setFormField(updatedFormField);
      } catch (error) {
        console.log("Error: ", error);
      } finally {
        setLoading2(false);
      }
    };
    if (formData?.productCategoryId && !loading) fetchData();
    // eslint-disable-next-line
  }, [formData?.productCategoryId, loading]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [subChildCategoriesRes]: any = await Promise.all([
          Fetch(
            "/api/product-sub-child-category",
            {
              pagination: false,
              productSubChildCategoryId: formData?.productSubChildCategoryId,
              fields: "id,name",
            },
            5000,
            true,
            false
          ),
        ]);
        let updatedFormField = formField;
        if (
          subChildCategoriesRes?.success &&
          subChildCategoriesRes?.data?.length > 0
        ) {
          const categoryOptions = getSelectFormattedData(
            subChildCategoriesRes.data
          );
          updatedFormField = updatedFormField.map((field: any) =>
            field?.name === "productSubChildCategoryId"
              ? { ...field, options: categoryOptions }
              : field
          );
        }
        setFormField(updatedFormField);
      } catch (error) {
        console.log("Error: ", error);
      } finally {
        setLoading2(false);
      }
    };
    if (formData?.productSubCategoryId && !loading) fetchData();
    // eslint-disable-next-line
  }, [formData?.productSubCategoryId, loading]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesRes]: any = await Promise.all([
          Fetch(
            "/api/address",
            {
              pagination: false,
              fields: "id,address",
              user: formData?.userId,
            },
            5000,
            true,
            false
          ),
        ]);
        let updatedFormField = formField;
        if (categoriesRes?.success && categoriesRes?.data?.length > 0) {
          const userAddressOptions = getSelectFormattedData(categoriesRes.data);
          updatedFormField = updatedFormField.map((field: any) =>
            field?.name === "userAddressId"
              ? { ...field, options: userAddressOptions }
              : field
          );
        }
        setFormField(updatedFormField);
      } catch (error) {
        console.log("Error: ", error);
      } finally {
        setLoading2(false);
      }
    };
    if (formData?.userId && !loading) fetchData();
    // eslint-disable-next-line
  }, [formData?.userId, loading]);

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      setSubmitting(true);
      const unflatten: any = deepUnflatten(updatedData);
      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, unflatten)
        : await Post(url, unflatten);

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
          returnAs="object"
          fields={formField}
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

export default ProductForm;
