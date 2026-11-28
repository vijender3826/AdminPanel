import React from "react";

interface DropdownOption {
  id: string | number;
  value: string | number;
  name: string;
}

interface CustomDropdownProps {
  label?: string;
  placeholder?: string;
  hideDropdown?: boolean;
  options: DropdownOption[];
  selectedValue: string | number | Array<string | number>;
  onChange: (value: string | number | Array<string | number>) => void;
  isMultiple?: boolean;
}

const CustomDropdown: React.FC<CustomDropdownProps> = ({
  options,
  onChange,
  selectedValue,
  label = "Status",
  hideDropdown = false,
  placeholder = "Select an option...",
  isMultiple = false,
}) => {
  if (hideDropdown) return null;

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    if (isMultiple) {
      const selectedValues = Array.from(event.target.selectedOptions).map(
        (option) => option.value
      );
      onChange(selectedValues);
    } else {
      onChange(event.target.value);
    }
  };

  const resolvedValue = Array.isArray(selectedValue)
    ? selectedValue.map(String)
    : selectedValue ?? "";

  return (
    <div className="flex flex-col gap-1">
      {label && <label className="font-medium text-iconBlack">{label}:</label>}
      <select
        multiple={isMultiple}
        value={resolvedValue}
        onChange={handleChange}
        className="border border-primary bg-whiteBg px-4 py-2 text-base outline-none focus:ring-2 focus:ring-primary/50"
      >
        {!isMultiple && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.id} value={option.value}>
            {option.name}
          </option>
        ))}
      </select>
      {isMultiple && (
        <span className="text-[10px] uppercase tracking-wide text-gray-500">
          Hold Ctrl/Command to select multiple.
        </span>
      )}
    </div>
  );
};

export default CustomDropdown;
