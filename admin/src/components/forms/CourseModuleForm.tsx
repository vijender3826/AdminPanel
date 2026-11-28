"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { endpoints } from "@/data/endpoints";
import { courseModuleType } from "../formTypes/accessType";
import { Fetch, Post, Put } from "@/hooks/apiUtils";
import DynamicForm from "@/components/common/DynamicForm";
import { populateFormData, populateFormFields } from "@/hooks/general";
import { FormField } from "@/hooks/types";

interface CourseModuleFormProps {
  data?: any;
  onClose?: any;
  formType: any;
  setPaginate?: any;
  setFilteredData?: any;
}

const CourseModuleForm: React.FC<CourseModuleFormProps> = (props: any) => {
  const data = props.data;
  const formType = props.formType;
  const [submitting, setSubmitting] = useState(false);
  const [formField, setFormField] = useState<FormField[]>(
    data?._id ? populateFormFields(courseModuleType, data) : courseModuleType
  );

  const [formData, setFormData] = useState<any>(
    data?._id ? populateFormData(courseModuleType, data) : {}
  );

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const resp: any = await Fetch(
          endpoints["Courses"]?.url || "/api/admin/learning/courses",
          {},
          5000,
          true,
          false
        );
        const options =
          resp?.data?.result?.map((entry: any) => ({
            value: entry._id,
            label: entry.title || entry.name || entry._id,
          })) || [];
        setFormField((prev) =>
          prev.map((field) =>
            field.name === "course" ? { ...field, options } : field
          )
        );
      } catch (error) {
        console.log("Failed to load courses for course module form", error);
      }
    };
    loadCourses();
  }, []);

  const makeApiCall = async (updatedData: any) => {
    try {
      const url = endpoints[formType]?.url;
      setSubmitting(true);
      // Normalize lessons into array of objects with required fields
      let lessonsPayload: any = updatedData.lessons;
      if (lessonsPayload && !Array.isArray(lessonsPayload)) {
        lessonsPayload = Object.entries(lessonsPayload).map(
          ([key, val]: any) => ({
            title: String(val || key),
            type: "video",
          })
        );
      } else if (Array.isArray(lessonsPayload)) {
        lessonsPayload = lessonsPayload.map((item: any) =>
          typeof item === "object"
            ? {
                title: item.title || item.name || "Lesson",
                type: item.type || "video",
                url: item.url,
                content: item.content,
                durationMinutes: item.durationMinutes,
              }
            : { title: String(item), type: "video" }
        );
      }

      const payload = {
        ...updatedData,
        order:
          typeof updatedData.order === "string"
            ? Number(updatedData.order)
            : updatedData.order,
        lessons: lessonsPayload,
      };

      const response: any = data?._id
        ? await Put(`${url}/${data?._id}`, payload)
        : await Post(url, payload);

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

export default CourseModuleForm;
