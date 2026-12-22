export interface FilterOption {
  label: string;
  value: string;
}

export interface MultiPurposeActionPayload {
  id: any;
  _id: any;
  text: string;
  row?: any;
  value?: string | string[];
  status?: string | string[];
  /** Column key the value belongs to (e.g. "status" or "role"). */
  field?: string;
  optionLabels?: Record<string, string>;
  confirmNote?: string;
}

export type MultiPurposeProps = {
  options?: string[];
  /** Text to show for an option when it differs from the stored value. */
  optionLabels?: Record<string, string>;
  /** What the change does, shown in the confirmation box. */
  confirmNote?: string;
  type: "label" | "button" | "select";
  onClick?: (payload: MultiPurposeActionPayload) => void;
  onSelectChange?: (payload: MultiPurposeActionPayload) => void;
  isMultiple?: boolean;
  placeholder?: string;
  selectedValues?: string[];
};

export type ColConfig = {
  key: string;
  key2?: string;
  join?: boolean;
  image?: boolean;
  length?: number;
  prefix?: string;
  suffix?: string;
  joiner?: string;
  isAMPm?: boolean;
  isTime?: boolean;
  isDate?: boolean;
  fallback?: string;
  urlLink?: boolean;
  isPercent?: string;
  jsonFormat?: boolean;
  isDateTime?: boolean;
  isCurrency?: string | boolean;
  imageWithKey?: string;
  stripHtml?: boolean;
  isMultiPurpose?: boolean;
  truncateWords?: boolean;
  multiPurposeProps?: MultiPurposeProps;
  transform?: "uppercase" | "lowercase" | "capitalize";
};

export interface FormField {
  name: string;
  label: string;
  instructions?: any;
  customClasses?: any;
  type:
  | "text"
  | "label"
  | "br"
  | "button"
  | "timeline"
  | "dynamicObject"
  | "arrayOfString"
  | "warehouse"
  | "packing"
  | "billing"
  | "purchaseForm"
  | "productBillingForm"
  | "stockTransferForm"
  | "email"
  | "password"
  | "richTextEditor"
  | "file"
  | "date"
  | "multipleFiles"
  | "select"
  | "checkbox"
  | "businesshours"
  | "radio"
  | "url"
  | "number"
  | "textarea"
  | "choose"
  | "stringNumeric"
  | "productForm";
  value?: any;
  rows?: number;
  min?: number;
  max?: number;
  minDate?: any;
  maxDate?: any;
  options?: any;
  accept?: string;
  isVideo?: boolean;
  maxFiles?: number;
  currentDate?: any;
  maxSizeMB?: number;
  maxLength?: number;
  multiple?: boolean;
  maxImages?: number;
  required?: boolean;
  widthFull?: boolean;
  isMultiple?: boolean;
  placeholder?: string;
  /** Fixed text shown inside the input before the value, not part of it (e.g. "+91"). */
  prefix?: string;
  confirmPlaceholder?: string;
  validation?: (value: any) => string | null;
  isDisabled?: boolean;
  conditional?: {
    field: string;
    value: any;
  };
}
