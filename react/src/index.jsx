export { BookingField } from "./booking.jsx";
import { mountCaptcha } from "../../shared/captcha.js";
import { nativeSelectable } from "../../shared/native.js";
import * as React from "react";
import { acquire } from "../../shared/ownership.js";
import {
  copy,
  civil,
  iso,
  parse,
  today,
  bounds,
  inBounds,
  bounded,
  monthDate,
  canNavigate,
  monthValues,
  keyDate,
  language,
  formats,
  navigation,
} from "../../shared/dates.js";
const { useRef, useState, useEffect, useId, useImperativeHandle, forwardRef } =
  React;
function Icon({ path }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} />
    </svg>
  );
}
export const DateField = forwardRef(function DateField(props, forwardedRef) {
  const {
    appearance = "native",
    datePolicy = "any",
    value,
    defaultValue,
    onChange,
    onValueChange,
    min,
    max,
    step,
    ...native
  } = props;
  const controlled = value !== undefined;
  const probe = useRef(null),
    inputRef = useRef(null),
    scope = useRef(null),
    latest = useRef(props),
    mounted = useRef(false),
    sync = useRef(() => {}),
    constraint = useRef(""),
    boundsKey = useRef(null),
    previous = useRef(controlled ? value : defaultValue || ""),
    focusTarget = useRef("");
  latest.current = props;

  const [internal, setInternal] = useState(defaultValue || ""),
    [facts, setFacts] = useState(null),
    [display, setDisplay] = useState(null),
    [cursor, setCursor] = useState(""),
    [announcement, setAnnouncement] = useState("");
  const titleId = useId();
  useImperativeHandle(forwardedRef, () => inputRef.current, []);
  const selected = controlled ? value : internal;
  const range = facts?.range || {
    min: parse(min) ? min : "",
    max: parse(max) ? max : "",
  };
  const locale = facts?.locale || "en",
    words = copy[locale],
    format = formats(locale);
  function propose(next, reason) {
    const p = latest.current,
      input = inputRef.current;
    if (!input || input.readOnly || input.matches(":disabled")) return;
    const current = p.value !== undefined ? p.value : input.value;
    if (next === current) return;
    if (p.value === undefined) {
      input.value = next;
      previous.current = next;
      setInternal(next);
    }
    p.onValueChange?.(next, reason);
    setAnnouncement(
      next
        ? copy[
            language(
              input.closest("[lang]")?.getAttribute("lang") ||
                input.ownerDocument.documentElement.lang,
            )
          ][9] + formats(locale).full.format(parse(next))
        : words[8],
    );
  }
  sync.current = (options = {}) => {
    const input = inputRef.current;
    if (!mounted.current || !input) return;
    const p = latest.current,
      doc = input.ownerDocument;
    const day = today(),
      nextRange = bounds(p.min, p.max, p.datePolicy, day);
    const lang = language(
      input.closest("[lang]")?.getAttribute("lang") || doc.documentElement.lang,
    );
    const locked = input.readOnly || input.matches(":disabled");
    const nextFacts = { range: nextRange, day: iso(day), locale: lang, locked };
    // Update native constraints before the browser's synchronous submission validation.
    const effective = nextRange.min || p.min;
    if (effective === undefined) input.removeAttribute("min");
    else if (input.getAttribute("min") !== effective)
      input.setAttribute("min", effective);
    setFacts((old) =>
      JSON.stringify(old) === JSON.stringify(nextFacts) ? old : nextFacts,
    );
    const current = p.value !== undefined ? p.value : input.value;
    if (p.value === undefined) {
      previous.current = current;
      setInternal((old) => (old === current ? old : current));
    }
    const tuple = JSON.stringify([current, nextRange.min, nextRange.max]);
    const signature = JSON.stringify([nextRange.min, nextRange.max]);
    const constraintsChanged = boundsKey.current !== signature || options.reset;
    if (!locked) boundsKey.current = signature;
    if (current && !inBounds(current, nextRange) && !locked) {
      if (
        p.value === undefined
          ? constraintsChanged
          : constraint.current !== tuple
      ) {
        constraint.current = tuple;
        propose("", "constraint");
        setAnnouncement(copy[lang][10]);
      }
    } else constraint.current = "";
    setDisplay((old) => {
      const anchor = bounded(current || iso(day), nextRange);
      if (!old) return parse(anchor) || day;
      const start = iso(civil(old.getFullYear(), old.getMonth(), 1)),
        end = iso(civil(old.getFullYear(), old.getMonth() + 1, 0));
      return anchor &&
        ((nextRange.min && end < nextRange.min) ||
          (nextRange.max && start > nextRange.max))
        ? parse(anchor)
        : old;
    });
  };
  useEffect(() => {
    const input = inputRef.current,
      root = scope.current;
    const owner = acquire(root, "react", (doc, win, release) => {
      const controller = new win.AbortController(),
        pending = new Set();
      const listen = (target, type, handler, capture = false) =>
        win.EventTarget.prototype.addEventListener.call(target, type, handler, {
          signal: controller.signal,
          capture,
        });
      mounted.current = true;
      probe.current = doc.createElement("input");
      const refresh = () => sync.current();
      listen(win, "focus", refresh);
      listen(doc, "visibilitychange", () => {
        if (!doc.hidden) refresh();
      });
      listen(input, "focus", refresh);
      const observer = new win.MutationObserver((records) => {
        if (
          records.some(
            (r) =>
              r.target === input ||
              r.target.matches?.("fieldset") ||
              r.attributeName === "lang",
          )
        )
          refresh();
      });
      observer.observe(doc.documentElement, {
        subtree: true,
        attributes: true,
        attributeFilter: ["disabled", "readonly", "lang"],
      });
      let day = iso(today());
      const timer = win.setInterval(() => {
        const next = iso(today());
        if (next !== day) {
          day = next;
          refresh();
        }
      }, 30000);
      const form = input.form;
      if (form) {
        const validate = (event, submitter) => {
          refresh();
          if (
            !win.Element.prototype.hasAttribute.call(form, "novalidate") &&
            !submitter?.formNoValidate &&
            !win.HTMLFormElement.prototype.checkValidity.call(form)
          ) {
            event.preventDefault();
            event.stopImmediatePropagation();
            win.HTMLFormElement.prototype.reportValidity.call(form);
          }
        };
        listen(
          form,
          "click",
          (event) => {
            const target = event.target.closest?.("button,input");
            if (
              target?.form === form &&
              ["submit", "image"].includes(target.type)
            )
              validate(event, target);
          },
          true,
        );
        listen(
          form,
          "keydown",
          (event) => {
            if (
              event.key === "Enter" &&
              event.target.matches?.(
                "input:not([type=button]):not([type=reset])",
              )
            )
              validate(
                event,
                ["submit", "image"].includes(event.target.type)
                  ? event.target
                  : Array.from(
                      Object.getOwnPropertyDescriptor(
                        win.HTMLFormElement.prototype,
                        "elements",
                      ).get.call(form),
                    ).find(
                      (el) =>
                        ["submit", "image"].includes(el.type) && !el.disabled,
                    ),
              );
          },
          true,
        );
        listen(
          form,
          "submit",
          (event) => validate(event, event.submitter),
          true,
        );
        listen(form, "reset", (event) => {
          const token = win.setTimeout(() => {
            pending.delete(token);
            if (!mounted.current || event.defaultPrevented) return;
            const p = latest.current;
            if (p.value !== undefined) input.value = p.value;
            setAnnouncement("");
            setCursor("");
            sync.current({ reset: true });
          }, 0);
          pending.add(token);
        });
      }
      refresh();
      return {
        dispose() {
          mounted.current = false;
          controller.abort();
          observer.disconnect();
          win.clearInterval(timer);
          for (const token of pending) win.clearTimeout(token);
          pending.clear();
          release();
        },
      };
    });
    return () => owner.dispose();
  }, [native.form]);
  useEffect(() => {
    sync.current();
  }, [
    min,
    max,
    step,
    datePolicy,
    value,
    defaultValue,
    native.disabled,
    native.readOnly,
    native.lang,
    appearance,
  ]);
  useEffect(() => {
    if (focusTarget.current) {
      const target = scope.current?.querySelector(
        '[data-gf-date="' + focusTarget.current + '"]',
      );
      focusTarget.current = "";
      if (target && !target.disabled) target.focus();
    }
  }, [cursor, display, facts, selected]);
  function changed(event) {
    const old = previous.current;
    sync.current();
    const next = event.currentTarget.value;
    previous.current = next;
    if (!controlled) setInternal(next);
    if (parse(next)) {
      setCursor(next);
      setDisplay(parse(next));
    }
    const currentRange = bounds(min, max, datePolicy);
    if (
      JSON.stringify([currentRange.min, currentRange.max]) === boundsKey.current
    ) {
      constraint.current = JSON.stringify([
        next,
        currentRange.min,
        currentRange.max,
      ]);
    }
    onChange?.(event);
    if (next !== old) onValueChange?.(next, "input");
  }
  useEffect(() => {
    previous.current = selected;
  }, [selected]);
  const active = facts ? display || parse(selected) : null,
    values = active ? monthValues(active) : [];
  const allowed = (next) =>
    nativeSelectable(
      probe.current,
      next,
      range,
      step,
      defaultValue ?? (controlled ? value : ""),
    );
  const focusValue =
    values.includes(cursor) && allowed(cursor) ? cursor : values.find(allowed);
  function choose(next) {
    sync.current();
    const p = latest.current;
    const currentRange = bounds(p.min, p.max, p.datePolicy);
    if (
      next &&
      !nativeSelectable(
        probe.current,
        next,
        currentRange,
        p.step,
        p.defaultValue ?? (p.value !== undefined ? p.value : ""),
      )
    )
      return;
    propose(next, next ? "selection" : "clear");
    if (next) {
      setCursor(next);
      setDisplay(parse(next));
      focusTarget.current = next;
    } else inputRef.current.focus();
  }
  function key(event) {
    sync.current();
    const date = keyDate(
      event.currentTarget.getAttribute("data-gf-date"),
      event.key,
      event.shiftKey,
    );
    if (!date) return;
    event.preventDefault();
    let next = bounded(iso(date), range);
    if (!next) return;
    const direction =
      next < event.currentTarget.getAttribute("data-gf-date") ? -1 : 1;
    for (let i = 0; i < 366 && !allowed(next) && inBounds(next, range); i++) {
      const d = parse(next);
      next = iso(civil(d.getFullYear(), d.getMonth(), d.getDate() + direction));
    }
    if (!allowed(next)) return;
    setCursor(next);
    setDisplay(parse(next));
    focusTarget.current = next;
  }
  const label =
    facts &&
    (native["aria-label"] ||
      Array.from(inputRef.current?.labels || [], (label) =>
        label.textContent.trim(),
      ).join(" ") ||
      words[11]);
  return (
    <div ref={scope} data-gf-react-date-field="">
      <input
        {...native}
        type="date"
        ref={inputRef}
        min={facts ? range.min || min : min}
        max={max}
        step={step}
        value={controlled ? value : undefined}
        defaultValue={controlled ? undefined : defaultValue}
        onChange={changed}
      />
      {facts && appearance === "calendar" && active && (
        <div className="gf-calendar" role="group" aria-label={label}>
          <div className="gf-calendar-header">
            <div className="gf-calendar-nav">
              {navigation.slice(0, 2).map(([offset, index, path]) => (
                <button
                  type="button"
                  className="gf-calendar-nav-button"
                  key={offset}
                  aria-label={words[index]}
                  title={words[index]}
                  disabled={facts.locked || !canNavigate(active, offset, range)}
                  onClick={() => {
                    sync.current();
                    const next = monthDate(active, offset);
                    setDisplay(next);
                    setCursor(bounded(iso(next), range));
                  }}
                >
                  <Icon path={path} />
                </button>
              ))}
            </div>
            <span
              className="gf-calendar-month"
              id={titleId}
              aria-live="polite"
              aria-atomic="true"
            >
              {format.month.format(active)}
            </span>
            <div className="gf-calendar-nav">
              {navigation.slice(2).map(([offset, index, path]) => (
                <button
                  type="button"
                  className="gf-calendar-nav-button"
                  key={offset}
                  aria-label={words[index]}
                  title={words[index]}
                  disabled={facts.locked || !canNavigate(active, offset, range)}
                  onClick={() => {
                    sync.current();
                    const next = monthDate(active, offset);
                    setDisplay(next);
                    setCursor(bounded(iso(next), range));
                  }}
                >
                  <Icon path={path} />
                </button>
              ))}
            </div>
          </div>
          <div
            className="gf-calendar-grid"
            role="grid"
            aria-labelledby={titleId}
          >
            <div className="gf-calendar-row" role="row">
              {Array.from({ length: 7 }, (_, i) => (
                <div
                  className="gf-calendar-weekday"
                  role="columnheader"
                  key={i}
                  aria-label={format.fullWeekday.format(civil(2024, 0, i + 1))}
                >
                  {format.shortWeekday.format(civil(2024, 0, i + 1))}
                </div>
              ))}
            </div>
            <div className="gf-calendar-days" role="rowgroup">
              {Array.from({ length: values.length / 7 }, (_, week) => (
                <div className="gf-calendar-row" role="row" key={week}>
                  {values.slice(week * 7, week * 7 + 7).map((day) => {
                    const date = parse(day),
                      disabled = facts.locked || !allowed(day);
                    return (
                      <div
                        className="gf-calendar-cell"
                        role="gridcell"
                        key={day}
                        aria-selected={day === selected}
                        aria-disabled={disabled}
                      >
                        {date && (
                          <button
                            type="button"
                            className="gf-calendar-day"
                            data-gf-date={day}
                            data-outside={date.getMonth() !== active.getMonth()}
                            aria-label={format.full.format(date)}
                            aria-pressed={day === selected}
                            aria-current={
                              day === facts.day ? "date" : undefined
                            }
                            tabIndex={day === focusValue && !disabled ? 0 : -1}
                            disabled={disabled}
                            onClick={() => choose(day)}
                            onKeyDown={key}
                          >
                            {date.getDate()}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="gf-calendar-footer">
            <span className="gf-calendar-policy">
              {datePolicy === "today"
                ? words[6]
                : datePolicy === "tomorrow"
                  ? words[7]
                  : words[5]}
            </span>
            <button
              type="button"
              className="gf-calendar-clear"
              disabled={facts.locked || !selected}
              onClick={() => choose("")}
            >
              {words[4]}
            </button>
          </div>
          <div
            className="gf-calendar-selection"
            data-selected={!!parse(selected)}
          >
            {parse(selected) ? format.date.format(parse(selected)) : words[8]}
          </div>
        </div>
      )}
      {facts && (
        <span
          className="gf-calendar-sr-only"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {announcement}
        </span>
      )}
    </div>
  );
});

/** Declarative ALTCHA widget; SSR remains plain markup and loading starts in the effect. */
export const CaptchaField = forwardRef(
  function CaptchaField(props, forwardedRef) {
    const { challenge, language = "en", name = "altcha", ...native } = props;
    const ref = useRef(null),
      controller = useRef(null),
      synced = useRef(null);
    const latest = useRef({ challenge, language, name });
    latest.current = { challenge, language, name };
    useImperativeHandle(forwardedRef, () => ref.current);
    function syncAttributes() {
      // React 19 assigns custom-element properties after upgrade. Keep the canonical
      // attributes in sync too, so both existing and newly loaded widgets see overrides.
      const widget = ref.current;
      for (const [key, value] of Object.entries(latest.current)) {
        if (synced.current && synced.current[key] === value) continue;
        if (value === undefined) widget.removeAttribute(key);
        else if (widget.getAttribute(key) !== value)
          widget.setAttribute(key, value);
      }
      synced.current = { ...latest.current };
    }
    useEffect(() => {
      synced.current = null;
      syncAttributes();
      controller.current = mountCaptcha(ref.current);
      return () => {
        controller.current.dispose();
        controller.current = null;
        synced.current = null;
      };
    }, []);
    useEffect(() => {
      syncAttributes();
      controller.current?.refresh();
    }, [challenge, language, name]);
    return React.createElement("altcha-widget", {
      ...native,
      ref,
      challenge,
      language,
      name,
    });
  },
);
