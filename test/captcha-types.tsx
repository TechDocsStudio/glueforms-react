import * as React from "react";
import {
  CaptchaField,
  DateField,
  type CaptchaFieldProps,
} from "../dist/index.js";
const ref = React.createRef<HTMLElement>();
const props: CaptchaFieldProps = {
  language: "es",
  challenge: "/proof?key=test",
  name: "altcha",
  "aria-label": "Verification",
};
const form = (
  <form action="/s/test">
    <DateField name="date" />
    <CaptchaField {...props} ref={ref} />
  </form>
);
void form;
