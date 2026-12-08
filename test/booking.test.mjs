import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import * as React from "react";
import { renderToString, renderToStaticMarkup } from "react-dom/server";
import { createRoot, hydrateRoot } from "react-dom/client";
import { readFile } from "node:fs/promises";
import { BookingField, DateField } from "../dist/index.js";
const rules = {
  version: 1,
  timeZone: "UTC",
  durationMinutes: 30,
  stepMinutes: 30,
  leadTimeMinutes: 0,
  horizonDays: 3,
  weekly: Object.fromEntries(
    [1, 2, 3, 4, 5, 6, 7].map((day) => [day, [["09:00", "11:00"]]]),
  ),
  exceptions: {},
};
const base = { id: "meeting", name: "meeting", rules };
const pause = () => new Promise((r) => setTimeout(r, 5));
function setup(html = '<div id="app"></div>') {
  const dom = new JSDOM(html, {
    url: "https://example.test",
    pretendToBeVisual: true,
    runScripts: "outside-only",
  });
  const old = new Map();
  for (const [key, value] of Object.entries({
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  })) {
    old.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, {
      value,
      writable: true,
      configurable: true,
    });
  }
  return {
    dom,
    restore() {
      dom.window.close();
      for (const [key, descriptor] of old) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else delete globalThis[key];
      }
    },
  };
}
const view = (props) =>
  React.createElement(
    React.StrictMode,
    null,
    React.createElement(
      "form",
      {},
      React.createElement(BookingField, { ...base, ...props }),
    ),
  );
test("BookingField SSR is native fallback with explicit zone, escaped text and three values", () => {
  const html = renderToStaticMarkup(
    view({
      label: "<script>alert(1)</script>",
      description: "A & B",
      defaultValue: { date: "2026-12-10", time: "09:00" },
    }),
  );
  assert.ok(!html.includes("<script>"));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /The business will confirm your request/);
  assert.match(html, /UTC/);
  assert.equal((html.match(/ name=/g) || []).length, 3);
  assert.ok(!html.includes('role="grid"'));
  assert.ok(!html.includes("data-gf-calendar"));
  assert.match(html, /<div class="gf-booking-manual">/);
  assert.ok(!html.includes("<details"));
});
test("declarative hydration and StrictMode preserve fallback and clean ownership/listeners", async (t) => {
  t.mock.timers.enable({
    apis: ["Date"],
    now: Date.parse("2026-12-10T00:00Z"),
  });
  const element = view({ required: true });
  const html = renderToString(element);
  const { dom, restore } = setup('<div id="app">' + html + "</div>");
  let root;
  const errors = [];
  try {
    await React.act(async () => {
      root = hydrateRoot(dom.window.document.querySelector("#app"), element, {
        onRecoverableError: (error) => errors.push(error),
      });
    });
    assert.deepEqual(errors, []);
    await React.act(async () => {
      await pause();
    });
    const manual = dom.window.document.querySelector(".gf-booking-manual");
    assert.equal(manual.hidden, true);
    assert.equal(dom.window.document.querySelector(".gf-booking-error"), null);
    await React.act(async () => {
      assert.equal(
        dom.window.document.querySelector("form").reportValidity(),
        false,
      );
      await pause();
    });
    await React.act(async () => {
      await pause();
    });
    assert.equal(manual.hidden, true);
    assert.ok(
      dom.window.document.activeElement.matches("[data-gf-booking-day]"),
    );
    await React.act(async () => {
      dom.window.dispatchEvent(new dom.window.Event("focus"));
      await pause();
    });
    assert.equal(manual.hidden, true);
    assert.ok(
      dom.window.document.activeElement.matches("[data-gf-booking-day]"),
    );

    assert.equal(
      dom.window.document.querySelectorAll(".gf-booking-ui").length,
      1,
    );
    assert.equal(
      dom.window.document.querySelectorAll("[data-gf-booking-date]").length,
      1,
    );
    await React.act(async () => root.unmount());
    assert.equal(
      dom.window.document[Symbol.for("glueforms.public.booking.ownership")],
      undefined,
    );
  } finally {
    if (root) await React.act(async () => root.unmount());
    restore();
  }
});
test("controlled requests preserve parent values, partial drafts complete, clear follows source of truth", async (t) => {
  t.mock.timers.enable({
    apis: ["Date"],
    now: Date.parse("2026-12-10T00:00Z"),
  });
  const { dom, restore } = setup(),
    doc = dom.window.document,
    root = createRoot(doc.querySelector("#app"));
  let setValue;
  const changes = [];
  function App() {
    const [value, set] = React.useState({ date: "2026-12-10", time: "09:00" });
    setValue = set;
    return view({
      value,
      onValueChange: (next, reason) => changes.push([next, reason]),
    });
  }
  try {
    await React.act(async () => root.render(React.createElement(App)));
    await React.act(async () =>
      doc.querySelector('[data-gf-booking-day="2026-12-11"]').click(),
    );
    assert.equal(doc.querySelector("input[type=date]").value, "2026-12-10");
    assert.equal(doc.querySelector("input[type=time]").value, "09:00");
    assert.deepEqual(changes[0], [null, "selection"]);
    await React.act(async () => setValue(null));
    assert.equal(doc.querySelector("input[type=date]").value, "2026-12-11");
    assert.equal(doc.querySelector("input[type=time]").value, "");
    await React.act(async () =>
      doc.querySelector('[data-gf-booking-slot="09:30"]').click(),
    );
    assert.deepEqual(changes.at(-1), [
      { date: "2026-12-11", time: "09:30" },
      "selection",
    ]);
    await React.act(async () => setValue(changes.at(-1)[0]));
    assert.equal(doc.querySelector("input[type=time]").value, "09:30");
    await React.act(async () => setValue(null));
    assert.equal(doc.querySelector("input[type=date]").value, "");
  } finally {
    await React.act(async () => root.unmount());
    restore();
  }
});
test("controlled null permits a partial day but never commits a rejected complete request", async (t) => {
  t.mock.timers.enable({
    apis: ["Date"],
    now: Date.parse("2026-12-10T00:00Z"),
  });
  const { dom, restore } = setup(),
    doc = dom.window.document,
    root = createRoot(doc.querySelector("#app"));
  const changes = [];
  try {
    await React.act(async () =>
      root.render(
        view({ value: null, onValueChange: (next) => changes.push(next) }),
      ),
    );
    await React.act(async () =>
      doc.querySelector('[data-gf-booking-day="2026-12-10"]').click(),
    );
    await React.act(async () =>
      doc.querySelector('[data-gf-booking-slot="09:30"]').click(),
    );
    assert.equal(doc.querySelector("input[type=date]").value, "2026-12-10");
    assert.equal(doc.querySelector("input[type=time]").value, "");
    await React.act(async () => {
      assert.equal(doc.querySelector("form").checkValidity(), false);
    });
    assert.deepEqual(changes.at(-1), { date: "2026-12-10", time: "09:30" });
    await React.act(async () => root.render(view({ value: changes.at(-1) })));
    assert.equal(doc.querySelector("input[type=time]").value, "09:30");
  } finally {
    await React.act(async () => root.unmount());
    restore();
  }
});
test("uncontrolled reset restores defaults, readonly/disabled keep values and native semantics", async (t) => {
  t.mock.timers.enable({
    apis: ["Date"],
    now: Date.parse("2026-12-10T00:00Z"),
  });
  const { dom, restore } = setup(),
    doc = dom.window.document,
    root = createRoot(doc.querySelector("#app"));
  const initial = { date: "2026-12-10", time: "09:00" };
  try {
    await React.act(async () => root.render(view({ defaultValue: initial })));
    await React.act(async () =>
      doc.querySelector('[data-gf-booking-slot="09:30"]').click(),
    );
    assert.equal(doc.querySelector("input[type=time]").value, "09:30");
    const cancel = (e) => e.preventDefault();
    doc.querySelector("form").addEventListener("reset", cancel);
    await React.act(async () => {
      doc.querySelector("form").reset();
      await pause();
    });
    assert.equal(doc.querySelector("input[type=time]").value, "09:30");
    doc.querySelector("form").removeEventListener("reset", cancel);
    await React.act(async () => {
      doc.querySelector("form").reset();
      await pause();
    });
    assert.equal(doc.querySelector("input[type=time]").value, "09:00");
    await React.act(async () =>
      root.render(
        view({
          defaultValue: initial,
          readOnly: true,
          rules: { ...rules, exceptions: { "2026-12-10": [] } },
        }),
      ),
    );
    assert.equal(doc.querySelector("input[type=time]").value, "09:00");
    assert.equal(doc.querySelector("input[type=time]").willValidate, false);
    assert.equal(
      doc.querySelector("input[type=time]").getAttribute("aria-invalid"),
      "true",
    );
    await React.act(async () =>
      root.render(view({ defaultValue: initial, disabled: true })),
    );
    assert.deepEqual(
      [...new dom.window.FormData(doc.querySelector("form"))],
      [],
    );
  } finally {
    await React.act(async () => root.unmount());
    restore();
  }
});
test("local React IIFE is SSR safe, exposes only BookingField and matches public component fallback", async () => {
  const source = await readFile(
    new URL("../dist/booking-react.js", import.meta.url),
    "utf8",
  );
  const exported = new Function(
    "React",
    source + "\n;return GlueFormsBookingReact;",
  )(React);
  assert.deepEqual(Object.keys(exported), ["BookingField"]);
  const own = renderToStaticMarkup(React.createElement(BookingField, base)),
    inline = renderToStaticMarkup(
      React.createElement(exported.BookingField, base),
    );
  assert.equal(inline, own);
  assert.ok(!source.includes("require("));
  assert.ok(!source.includes("process.env"));
  assert.ok(!source.includes("altcha"));
  assert.ok(!source.includes("data-gf-calendar"));
});

test("declarative validation respects earlier invalid controls and focuses visible configuration errors", async (t) => {
  t.mock.timers.enable({
    apis: ["Date"],
    now: Date.parse("2026-12-10T00:00Z"),
  });
  const { dom, restore } = setup(),
    doc = dom.window.document,
    root = createRoot(doc.querySelector("#app"));
  try {
    await React.act(async () =>
      root.render(
        React.createElement(
          "form",
          null,
          React.createElement("input", { required: true, id: "earlier" }),
          React.createElement(BookingField, { ...base, required: true }),
          React.createElement("button", { type: "button", id: "qa" }, "Check"),
        ),
      ),
    );
    doc.querySelector("#qa").focus();
    await React.act(async () => {
      assert.equal(doc.querySelector("form").reportValidity(), false);
      await pause();
    });
    assert.equal(doc.activeElement.id, "qa");
    doc.querySelector("#earlier").value = "complete";
    await React.act(async () => {
      assert.equal(doc.querySelector("form").reportValidity(), false);
      await pause();
    });
    assert.ok(doc.activeElement.matches("[data-gf-booking-day]"));
    await React.act(async () =>
      root.render(view({ required: true, rules: null })),
    );
    await React.act(async () => {
      assert.equal(doc.querySelector("form").reportValidity(), false);
      await pause();
    });
    assert.ok(doc.activeElement.matches("[data-gf-booking-error]"));
    assert.equal(doc.querySelector(".gf-booking-manual").hidden, true);
  } finally {
    await React.act(async () => root.unmount());
    restore();
  }
});

test("declarative invalid focus waits for native focus and unmount cancels its task", async (t) => {
  t.mock.timers.enable({
    apis: ["Date"],
    now: Date.parse("2026-12-10T00:00Z"),
  });
  const { dom, restore } = setup(),
    doc = dom.window.document,
    root = createRoot(doc.querySelector("#app"));
  // React's legacy input-event shim expects these only because this harness imports react-dom before installing window.
  dom.window.HTMLElement.prototype.attachEvent = () => {};
  dom.window.HTMLElement.prototype.detachEvent = () => {};
  try {
    await React.act(async () =>
      root.render(
        React.createElement(
          "form",
          null,
          React.createElement(BookingField, { ...base, required: true }),
          React.createElement("input", { id: "later", required: true }),
        ),
      ),
    );
    const later = doc.querySelector("#later");
    await React.act(async () => {
      assert.equal(doc.querySelector("form").reportValidity(), false);
    });
    await Promise.resolve();
    later.focus();
    await React.act(async () => {
      await pause();
    });
    assert.ok(doc.activeElement.matches("[data-gf-booking-day]"));
    await React.act(async () => {
      assert.equal(doc.querySelector("form").reportValidity(), false);
      root.unmount();
    });
    const outside = doc.createElement("button");
    doc.body.append(outside);
    outside.focus();
    await pause();
    assert.equal(doc.activeElement, outside);
  } finally {
    await React.act(async () => root.unmount());
    restore();
  }
});
