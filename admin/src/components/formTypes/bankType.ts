import { FormField } from "@/hooks/types";

export const bankType: FormField[] = [
  {
    type: "text",
    name: "name",
    label: "Bank Name",
    placeholder: "Enter bank name",
    required: true,
  },
  {
    type: "choose",
    name: "isActive",
    label: "Bank is Active",
  },
];
