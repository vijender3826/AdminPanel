import Button from "./Button";
import Date from "../input/Date";
import Text from "../input/Text";
import LocationText from "../input/LocationText";
import Email from "../input/Email";
import Radio from "../input/Radio";
import Number from "../input/Number";
import Select from "../input/Select";
import { FiTag } from "react-icons/fi";
import React, { useState } from "react";
import Checkbox from "../input/Checkbox";
import Password from "../input/Password";
import TextArea from "../input/TextArea";
import { FormField } from "@/hooks/types";
import ToggleButton from "../input/Toggle";
import RichTextEditor from "./RichTextEditor";
import DynamicStringInput from "./DynamicStringInput";
import DynamicTimelineInput from "./DynamicTimelineInput";
import NumericStringInput from "../input/NumericString";
import SingleImageUploader from "../input/ImageUploader";
import { HiCheck, HiX, HiRefresh } from "react-icons/hi";
import SingleVideoUploader from "../input/VideoUploader";
import MultipleImageUpload from "../input/MultipleImageUploader";
import MultipleVideoUpload from "../input/MultipleVideoUploader";
import { DynamicallyGeneratedComponent } from "./DynamicallyGeneratedComponent";

interface DynamicFormProps {
  id?: any;
  onClose: any;
  formData?: any;
  makeApiCall?: any;
  setFormData?: any;
  submitting: boolean;
  fields?: FormField[];
  returnAs?: "object" | "formData";
  disabled?: boolean;
}

const DynamicForm: React.FC<DynamicFormProps> = ({
  id,
  fields,
  onClose,
  returnAs,
  formData,
  submitting,
  setFormData,
  makeApiCall,
  disabled,
}) => {
  const [errors, setErrors] = useState<{ [key: string]: string | null }>({});

  const handleInputChange = (e: any) => {
    const { name, type, value, checked, options, multiple, files } = e.target;
    if (multiple) {
      const selectedOptions = Array.from(options)
        .filter((option: any) => option.selected)
        .map((option: any) => option.value);
      setFormData((prev: any) => ({ ...prev, [name]: selectedOptions }));
    } else if (type === "file") {
      if (files) {
        const newFiles = Array.from(files);
        setFormData((prev: any) => ({
          ...prev,
          [name]: prev[name] ? [...prev[name], ...newFiles] : newFiles, // Append new files to existing files
        }));
      }
    } else
      setFormData((prev: any) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      }));
  };

  const isFieldVisible = (field: FormField): boolean => {
    if (!field.conditional) return true;

    const { field: conditionalField, value: conditionalValue } = field.conditional;
    const currentValue = formData[conditionalField];
    return currentValue === conditionalValue;
  };

  const validateForm = () => {
    let valid = true;
    const newErrors: { [key: string]: string | null } = {};

    if (!fields) return;

    fields.forEach((field) => {
      // Skip validation for hidden fields
      if (!isFieldVisible(field)) return;

      const value = formData[field.name];
      if (field.required && !value) {
        newErrors[field.name] = `${field.label} is required`;
        valid = false;
      }

      if (field.validation && value) {
        const error = field.validation(value);
        if (error) {
          newErrors[field.name] = error;
          valid = false;
        }
      }
    });
    setErrors(newErrors);
    return valid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    if (returnAs === "formData") {
      const hasFile = Object.values(formData).some((value) => {
        if (value instanceof File) return true;
        if (Array.isArray(value)) {
          return value.some((item) => item instanceof File);
        }
        return false;
      });

      if (!hasFile) {
        makeApiCall(formData);
        return;
      }

      const data = new FormData();
      const appendFormData = (formKey: string, value: any) => {
        if (value instanceof File) data.append(formKey, value);
        else if (Array.isArray(value))
          value.forEach((item, index) => {
            appendFormData(`${formKey}[${index}]`, item);
          });
        else if (typeof value === "object" && value !== null) {
          Object.entries(value).forEach(([subKey, subValue]) => {
            appendFormData(`${formKey}[${subKey}]`, subValue);
          });
        } else if (value !== undefined && value !== null)
          data.append(formKey, String(value));
      };
      Object.entries(formData).forEach(([key, value]) => {
        appendFormData(key, value);
      });
      makeApiCall(data);
    } else makeApiCall(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-3 gap-4">
      {fields &&
        fields.length > 0 &&
        fields.map((field: FormField) => {
          // Skip rendering hidden fields
          if (!isFieldVisible(field)) return null;

          return (
          <div
            key={field.name}
            className={`flex flex-col ${field?.widthFull && "col-span-3"} ${
              field?.type === "textarea" && "col-span-2"
            } ${field?.type === "password" && "col-span-2"}`}
          >
            {field.type === "br" && (
              <div className="relative flex items-center justify-center my-2">
                {/* Decorative horizontal line */}
                <div className="absolute w-full h-[1px] bg-gray-300"></div>

                {/* Floating label with common icon */}
                <div className="relative z-10 px-6 py-2 bg-primary text-white font-semibold text-center rounded-full shadow-sm flex items-center gap-2">
                  <FiTag className="text-xl" />
                  <span>{field?.label}</span>
                </div>
              </div>
            )}

            {field.type === "select" && (
              <Select
                field={{ ...field, value: formData[field?.name] || "" }}
                handleInputChange={handleInputChange}
              />
            )}

            {field.type === "label" && (
              <div key={field.label}>
                <label
                  className="font-semibold text-gray-700"
                  htmlFor={field?.name}
                >
                  {field?.label}
                </label>
              </div>
            )}

            <div className="flex flex-col">
              {field.type === "label" && (
                <label className="block text-lg font-semibold text-gray-700 underline w-full mt-4">
                  {field.label}
                </label>
              )}
            </div>

            {field.type === "radio" && (
              <Radio field={field} handleInputChange={handleInputChange} />
            )}

            {field.type === "checkbox" && (
              <Checkbox
                field={{ ...field, value: formData[field?.name] || false }}
                handleInputChange={handleInputChange}
              />
            )}

            {field.type === "email" && (
              <Email
                field={{ ...field, value: formData[field?.name] || "" }}
                handleInputChange={handleInputChange}
              />
            )}

            {field.type === "text" && (field.name === "state" || field.name === "city") && (
              <LocationText
                kind={field.name}
                state={String(formData?.state || "")}
                field={{ ...field, value: formData[field?.name] || "" }}
                handleInputChange={handleInputChange}
              />
            )}

            {(field.type === "url" ||
              (field.type === "text" && field.name !== "state" && field.name !== "city")) && (
              <Text
                field={{ ...field, value: formData[field?.name] || "" }}
                handleInputChange={handleInputChange}
              />
            )}

            {field.type === "textarea" && (
              <TextArea
                field={{ ...field, value: formData[field?.name] || "" }}
                handleInputChange={handleInputChange}
              />
            )}

            {field.type === "choose" && (
              <ToggleButton
                field={{ ...field, value: formData[field?.name] || false }}
                setState={setFormData}
              />
            )}

            {field.type === "number" && (
              <Number
                field={{ ...field, value: formData[field?.name] || "" }}
                handleInputChange={handleInputChange}
              />
            )}
            {field.type === "button" && (
              <Button
                text={field.label}
                type="button"
                classes="bg-red-500 w-1/5 text-iconBlack rounded-xl hover:bg-red-700"
              />
            )}

            {field.type === "date" && (
              <Date
                field={{ ...field, value: formData[field?.name] || "" }}
                handleInputChange={handleInputChange}
              />
            )}

            {field.type === "stringNumeric" && (
              <NumericStringInput
                field={{ ...field, value: formData[field?.name] || "" }}
                handleInputChange={handleInputChange}
              />
            )}

            {field?.type === "richTextEditor" && (
              <RichTextEditor
                name={field?.name}
                label={field?.label}
                required={field?.required}
                data={formData[field?.name] || ""}
                setData={setFormData}
              />
            )}
            {field.type === "password" && (
              <Password
                field={{ ...field, value: formData[field?.name] || "" }}
                handleInputChange={handleInputChange}
              />
            )}

            {field.type === "file" && !field.multiple && !field?.isVideo && (
              <SingleImageUploader
                field={{ ...field, value: formData[field?.name] || undefined }}
                setFormData={setFormData}
              />
            )}

            {field.type === "file" && field.multiple && !field?.isVideo && (
              <MultipleImageUpload
                setFormData={setFormData}
                field={{ ...field, value: formData[field?.name] }}
              />
            )}

            {field.type === "file" && !field.multiple && field?.isVideo && (
              <SingleVideoUploader field={field} setFormData={setFormData} />
            )}

            {field.type === "file" && field.multiple && field?.isVideo && (
              <MultipleVideoUpload field={field} setFormData={setFormData} />
            )}

            {errors[field.name] && (
              <span className="text-red-500 text-sm mt-1">
                {errors[field.name]}
              </span>
            )}

            {field.type === "arrayOfString" && (
              <DynamicStringInput
                field={field}
                formData={formData}
                keyname={field?.name}
                setFormData={setFormData}
              />
            )}

            {field.type === "timeline" && (
              <DynamicTimelineInput
                field={field}
                formData={formData}
                keyname={field?.name}
                setFormData={setFormData}
              />
            )}

            {/* {field.type === "businesshours" && (
              <BusinessHours
                field={{ ...field, value: formData[field?.name] || "" }}
                handleInputChange={handleInputChange}
              />
            )} */}

            {field.type === "dynamicObject" && (
              <div className="col-span-3">
                <DynamicallyGeneratedComponent
                  field={field}
                  formData={formData}
                  setFormData={setFormData}
                />
              </div>
            )}
          </div>
        );
        })}

      <div className="col-span-3 flex flex-col sm:flex-row justify-end gap-3 mt-4">
        {/* Submit Button */}
        <button
          type="submit"
          disabled={submitting || disabled}
          className="flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 active:scale-[0.98] transition-all duration-150 w-full sm:w-40 py-3 text-white text-lg font-medium rounded-xl shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400"
        >
          {submitting ? (
            <>
              <HiRefresh className="animate-spin w-5 h-5" />
              Processing...
            </>
          ) : (
            <>
              <HiCheck className="w-5 h-5" />
              {id ? "Submit" : "Update"}
            </>
          )}
        </button>

        {/* Cancel Button */}
        <button
          type="button"
          onClick={onClose}
          className="flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 active:scale-[0.98] transition-all duration-150 w-full sm:w-40 py-3 text-white text-lg font-medium rounded-xl shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-400"
        >
          <HiX className="w-5 h-5" />
          Cancel
        </button>
      </div>
    </form>
  );
};

export default DynamicForm;
