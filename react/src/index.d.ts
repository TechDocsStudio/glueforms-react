import type * as React from "react";
export type DatePolicy = "any" | "today" | "tomorrow";
export type ValueChangeReason = "input" | "selection" | "clear" | "constraint";
export type DateFieldProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type" | "children" | "value" | "defaultValue" | "onChange"
> & {
  appearance?: "native" | "calendar";
  datePolicy?: DatePolicy;
  value?: string;
  defaultValue?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  onValueChange?: (value: string, reason: ValueChangeReason) => void;
};
export declare const DateField: React.ForwardRefExoticComponent<
  DateFieldProps & React.RefAttributes<HTMLInputElement>
>;
