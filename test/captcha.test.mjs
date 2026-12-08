import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoot } from "react-dom/client";
import { CaptchaField, DateField } from "../dist/index.js";
const pause = () => new Promise((r) => setTimeout(r, 0));

test("CaptchaField SSR emits a plain widget with English defaults and escaped explicit overrides", () => {
  const html = renderToStaticMarkup(React.createElement(CaptchaField));
  assert.equal(
    html,
    '<altcha-widget language="en" name="altcha"></altcha-widget>',
  );
  const explicit = renderToStaticMarkup(
    React.createElement(CaptchaField, {
      challenge: 'https://verify.example.test/proof?k="x"&v=1',
      language: "es",
      name: "proof",
      id: "check",
    }),
  );
  assert.match(
    explicit,
    /challenge="https:\/\/verify.example.test\/proof\?k=&quot;x&quot;&amp;v=1"/,
  );
  assert.match(explicit, /language="es"/);
  assert.match(explicit, /name="proof"/);
  assert.doesNotMatch(html + explicit, /<script/);
});
test("CaptchaField shares loading through StrictMode, coexists with DateField and releases effects", async () => {
  const dom = new JSDOM('<div id="app"></div>', {
    url: "https://example.test/",
    pretendToBeVisual: true,
  });
  const previous = new Map();
  for (const [key, value] of Object.entries({
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  })) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, {
      value,
      writable: true,
      configurable: true,
    });
  }
  const doc = dom.window.document,
    root = createRoot(doc.getElementById("app"));
  const ref = React.createRef();
  const view = (action = "/s/form", challenge) =>
    React.createElement(
      React.StrictMode,
      null,
      React.createElement(
        "form",
        { action },
        React.createElement(DateField, {
          name: "date",
          appearance: "calendar",
        }),
        React.createElement(CaptchaField, { ref, challenge }),
        React.createElement("button", { type: "submit" }, "Send"),
      ),
    );
  try {
    await React.act(async () => root.render(view()));
    assert.equal(doc.querySelectorAll("script[src]").length, 1);
    assert.equal(doc.querySelectorAll(".gf-captcha-status").length, 1);
    assert.equal(doc.querySelectorAll(".gf-calendar").length, 1);
    const widget = doc.querySelector("altcha-widget");
    assert.equal(ref.current, widget);
    assert.equal(
      widget.getAttribute("challenge"),
      "https://example.test/s/form/challenge",
    );
    let event = new dom.window.Event("submit", {
      bubbles: true,
      cancelable: true,
    });
    await React.act(async () => {
      doc.querySelector("form").dispatchEvent(event);
      await pause();
    });
    assert.equal(event.defaultPrevented, true);
    class Widget extends dom.window.HTMLElement {
      state = "unverified";
      get challenge() {
        return this._challenge;
      }
      set challenge(value) {
        this._challenge = value;
      }
      get language() {
        return this._language;
      }
      set language(value) {
        this._language = value;
      }

      configure(options) {
        this.configuration = options;
      }
      getState() {
        return this.state;
      }
      reset() {
        this.state = "unverified";
      }
    }
    await React.act(async () => {
      dom.window.customElements.define("altcha-widget", Widget);
      doc
        .querySelector("script[src]")
        .dispatchEvent(new dom.window.Event("load"));
      await pause();
    });
    widget.state = "verified";
    await React.act(async () => {
      root.render(view("/s/changed"));
      await pause();
    });
    assert.equal(widget.state, "unverified");
    assert.equal(
      widget.getAttribute("challenge"),
      "https://example.test/s/changed/challenge",
    );
    await React.act(async () => {
      root.render(view("/s/changed", "/custom?token=abc"));
      await pause();
    });
    assert.equal(widget.getAttribute("challenge"), "/custom?token=abc");
    await React.act(async () => root.unmount());
    await pause();
    assert.equal(doc.querySelector(".gf-captcha-status"), null);
    assert.equal(doc.querySelector("script[src]"), null);
    assert.equal(doc.querySelector(".gf-calendar"), null);
  } finally {
    dom.window.close();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
