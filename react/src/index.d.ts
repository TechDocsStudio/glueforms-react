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

export type CaptchaFieldProps = Omit<
  React.HTMLAttributes<HTMLElement>,
  "children"
> & {
  challenge?: string;
  language?: string;
  name?: string;
};
export declare const CaptchaField: React.ForwardRefExoticComponent<
  CaptchaFieldProps & React.RefAttributes<HTMLElement>
>;

export type BookingInterval = [string, string];
export interface BookingRules {
  version: 1;
  timeZone: string;
  durationMinutes: number;
  stepMinutes: number;
  leadTimeMinutes: number;
  horizonDays: number;
  weekly: Record<"1" | "2" | "3" | "4" | "5" | "6" | "7", BookingInterval[]>;
  exceptions: Record<string, BookingInterval[]>;
  minDate?: string;
  maxDate?: string;
}

export interface BookingValue {
  date: string;
  time: string;
}
export type BookingFieldProps = Omit<
  React.FieldsetHTMLAttributes<HTMLFieldSetElement>,
  "children" | "name" | "defaultValue" | "onChange"
> & {
  name: string;
  rules: BookingRules;
  label?: string;
  description?: string;
  requestNotice?: string;
  required?: boolean;
  readOnly?: boolean;
  value?: BookingValue | null;
  defaultValue?: BookingValue | null;
  onValueChange?: (
    value: BookingValue | null,
    reason: ValueChangeReason,
  ) => void;
};
export declare const BookingField: React.ForwardRefExoticComponent<
  BookingFieldProps & React.RefAttributes<HTMLFieldSetElement>
>;
