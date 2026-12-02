import { test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { DateField } from "../dist/index.js";
test("package ESM imports without DOM and React SSR emits only stable native control", () => {
  assert.equal(typeof window, "undefined");
  const html = renderToString(
    React.createElement(DateField, {
      name: "day",
      appearance: "calendar",
      datePolicy: "tomorrow",
      defaultValue: "2026-12-02",
      min: "2025-01-01",
    }),
  );
  assert.match(html, /type="date"/);
  assert.match(html, /min="2025-01-01"/);
  assert.match(html, /value="2026-12-02"/);
  assert.doesNotMatch(html, /gf-calendar-grid/);
});
