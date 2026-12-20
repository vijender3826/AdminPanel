import React, { FC } from "react";

interface NumericStringInputProps {
  field: {
    name: string;
    label: string;
    value?: string;
    required?: boolean;
    placeholder?: string;
    prefix?: string; // fixed text before the value, e.g. "+91" (not submitted)
    isDisabled?: boolean;
    maxLength?: number; // Maximum length for the input
    defaultValue?: string;
  };
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
}

const NumericStringInput: FC<NumericStringInputProps> = ({
  field,
  handleInputChange,
  className,
}) => {
  return (
    <div className="relative">
      <label
        htmlFor={field.name}
        className="block font-medium text-gray-700 mb-2"
      >
        {field.label}
        {field.required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
      {field.prefix && (
        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500 select-none">
          {field.prefix}
        </span>
      )}
      <input
        type="text"
        id={field.name}
        name={field.name}
        inputMode="numeric"
        value={field?.value}
        required={field.required}
        disabled={field.isDisabled}
        placeholder={field.placeholder}
        defaultValue={field.defaultValue}
        onChange={(e) => {
          const inputValue = e.target.value;
          if (
            /^[0-9]*$/.test(inputValue) &&
            (!field.maxLength || inputValue.length <= field.maxLength)
          ) {
            handleInputChange(e);
          }
        }}
        maxLength={field.maxLength}
        className={`border border-gray-300 rounded-lg p-2 w-full text-black placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent ${field.prefix ? "pl-12" : ""} ${className ?? ""}`}
      />
      </div>
    </div>
  );
};

export default NumericStringInput;
