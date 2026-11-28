"use client";

import Image from "next/image";
import { toast } from "react-toastify";
import { useState, useRef } from "react";
import { Delete } from "@/hooks/apiUtils";
import { IoCloudUpload } from "react-icons/io5";

interface ImageData {
  url: string;
  file: File | null;
}

const MultipleImageUpload: React.FC<any> = ({
  field,
  setFormData,
  uploadBoxMessage = `Click to upload images (max ${field.maxImages})`,
}) => {
  const fieldname = field.name;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const initialImages: ImageData[] = Array.isArray(field?.value)
    ? field.value.map((url: any) => ({
        url: url?.image,
        file: null,
        id: url?.id,
      }))
    : [];

  const [selectedImages, setSelectedImages] =
    useState<ImageData[]>(initialImages);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const allowedTypes = ["image/jpeg", "image/logo.png", "image/logo.png"];
    const maxSizeMB = 1;
    const remainingSlots = field.maxImages - selectedImages.length;

    const validNewFiles: File[] = [];

    Array.from(files)
      .slice(0, remainingSlots)
      .forEach((file) => {
        if (!allowedTypes.includes(file.type)) {
          toast.warn(`Unsupported file type: ${file.name}`);
          return;
        }
        if (file.size > maxSizeMB * 1024 * 1024) {
          toast.warn(`File too large: ${file.name} (max ${maxSizeMB}MB)`);
          return;
        }
        const alreadySelected = selectedImages.some(
          (img) => img.file?.name === file.name && img.file?.size === file.size
        );
        if (!alreadySelected) validNewFiles.push(file);
      });

    if (validNewFiles.length === 0) return;

    const newImageData: ImageData[] = validNewFiles.map((file) => ({
      url: URL.createObjectURL(file),
      file,
    }));

    const updatedImages = [...selectedImages, ...newImageData];
    setSelectedImages(updatedImages);
    setFormData((prev: any) => ({
      ...prev,
      [fieldname]: updatedImages.map((img) => img.file || img.url),
    }));
  };

  const handleRemoveImage = async (url: any) => {
    try {
      if (url.id) await Delete("/api/admin/product-image/" + url.id);
      const imageUrl = url?.url;
      const updated = selectedImages.filter((img) => img.url !== imageUrl);
      setSelectedImages(updated);
      setFormData((prev: any) => ({
        ...prev,
        [fieldname]: updated.map((img) => img.file || img.url),
      }));
    } catch (error) {
      console.log("Error: ", error);
    }
  };

  return (
    <div className="flex flex-col items-start space-y-4">
      <label htmlFor={fieldname} className="font-medium text-gray-700">
        {field.label}
        {field.required && <span className="text-red-500">*</span>}
      </label>

      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple={field?.multiple}
        onChange={handleImageChange}
        accept="image/jpeg,image/logo.png,image/logo.png"
      />

      {/* Upload Box */}
      <>
        {selectedImages && selectedImages.length !== field.maxImages && (
          <div
            onClick={() =>
              selectedImages.length < field.maxImages &&
              fileInputRef.current?.click()
            }
            className={`relative flex flex-col w-full h-60 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-300 overflow-hidden group
          ${
            selectedImages.length < field.maxImages
              ? "border-gray-300 hover:border-primary"
              : "border-red-500 cursor-not-allowed bg-gray-100 opacity-70"
          }`}
          >
            {/* Subtle background effect */}
            <div className="absolute inset-0 pointer-events-none opacity-5 bg-[url('/grid.svg')] bg-cover" />

            <div className="flex flex-col justify-center items-center h-full text-center px-6">
              <h2 className="text-lg font-semibold text-gray-700 group-hover:text-primary transition-colors">
                Upload Your Images
              </h2>

              <p className="text-sm text-gray-600 mt-1">
                Supported formats: <strong>JPG, JPEG, PNG</strong>
              </p>
              <p className="text-sm text-gray-500 mb-3">
                Max size: <strong>5MB</strong> each | Limit:{" "}
                <strong>{field.maxImages} files</strong>
              </p>

              {/* Upload Icon */}
              <div className="relative">
                <IoCloudUpload
                  size={64}
                  className="text-gray-400 group-hover:text-primary transition-colors duration-300 animate-bounce"
                />
                <span className="absolute -top-2 -right-2 bg-primary text-white text-sm px-2 py-0.5 rounded-full shadow-md">
                  {selectedImages.length}/{field.maxImages}
                </span>
              </div>

              {/* Message */}
              <span className="text-gray-500 mt-3 text-sm font-medium">
                {selectedImages.length < field.maxImages
                  ? uploadBoxMessage
                  : `Upload limit reached (${field.maxImages} files).`}
              </span>

              {/* Hint */}
              <span className="text-sm text-gray-400 mt-1 italic">
                Drag & drop is also supported
              </span>
            </div>
          </div>
        )}
      </>
      <div className="grid grid-cols-5 w-full gap-5">
        {selectedImages.map((image) => (
          <div key={image.url} className="relative h-36">
            <Image
              width={100}
              height={100}
              src={
                image.url?.includes("blob")
                  ? image.url
                  : `/api/image?url=${image.url}`
              }
              alt="Selected"
              className="w-full h-full object-cover rounded-lg border border-primary"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleRemoveImage(image);
              }}
              className="absolute -top-3 -right-3 bg-red-500 text-white w-7 h-7 flex justify-center items-center aspect-square rounded-full p-1 hover:bg-primary/90 transition-all duration-200"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MultipleImageUpload;
