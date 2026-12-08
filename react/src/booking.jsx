import * as React from "react";
import {
  createBookingModel,
  bookingView,
  bookingCopy,
  emptyBooking,
} from "../../shared/booking-model.js";
import { parseRules } from "../../shared/booking-rules.js";
import {
  claimBooking,
  isFirstBookingInvalid,
  focusBookingInvalid,
} from "../../shared/booking-dom.js";
const { useState, useRef, useEffect, useId, useImperativeHandle, forwardRef } =
  React;
export const BookingField = forwardRef(
  function BookingField(props, forwardedRef) {
    const {
      name,
      rules,
      id: providedId,
      label,
      description,
      requestNotice,
      lang,
      required = false,
      disabled = false,
      readOnly = false,
      value,
      defaultValue = null,
      onValueChange,
      ...native
    } = props;
    const generated = useId(),
      id =
        providedId || "gf-booking-" + generated.replace(/[^A-Za-z0-9_-]/g, ""),
      controlled = value !== undefined;
    const initial = useRef(defaultValue || emptyBooking()),
      [draft, setDraft] = useState(initial.current),
      [state, setState] = useState(null);
    const field = useRef(null),
      date = useRef(null),
      time = useRef(null),
      zone = useRef(null),
      model = useRef(null),
      focusTarget = useRef(null),
      scheduleInvalidFocus = useRef(null);
    const previousValue = useRef(value),
      proposal = useRef(null);
    if (controlled && previousValue.current !== value) {
      previousValue.current = value;
      if (value === null) {
        const next =
          proposal.current?.complete === null
            ? proposal.current.next
            : emptyBooking();
        if (draft.date !== next.date || draft.time !== next.time)
          setDraft(next);
      }
      proposal.current = null;
    }
    const selected = controlled ? value || draft : draft;
    const latest = useRef(null);
    latest.current = {
      rules,
      value: selected,
      required,
      disabled,
      readOnly,
      lang,
      onValueChange,
      controlled,
      controlledValue: value,
    };
    useImperativeHandle(forwardedRef, () => field.current);
    let serialized = "",
      parsed = null;
    try {
      parsed = parseRules(rules);
      serialized = JSON.stringify(parsed);
    } catch {}
    const words = bookingCopy(lang || state?.language),
      zoneName = parsed?.timeZone || "",
      duration = parsed?.durationMinutes;
    function commit(next, reason) {
      const current = latest.current;
      proposal.current = {
        complete: next.date && next.time ? next : null,
        next,
      };
      const draftValue =
        current.controlled && current.controlledValue === null
          ? { date: next.date, time: "" }
          : next;
      setDraft(draftValue);
      if (!current.controlled || current.controlledValue === null)
        current.value = draftValue;
      current.onValueChange?.(
        next.date && next.time ? { date: next.date, time: next.time } : null,
        reason,
      );
    }
    function manual(next) {
      if (disabled || readOnly) return;
      commit(next, "input");
      model.current?.refresh("input");
    }
    function focus(kind, target) {
      focusTarget.current = { kind, target };
    }
    useEffect(() => {
      const release = claimBooking(field.current, "react"),
        document = field.current.ownerDocument,
        window = document.defaultView,
        life = new window.AbortController();
      const pending = new Set();
      const instance = createBookingModel({
        read: () => ({
          ...latest.current,
          errorId: id + "-booking-error",
          lang:
            latest.current.lang ||
            field.current.closest("[lang]")?.getAttribute("lang") ||
            "en",
          disabled:
            latest.current.disabled || date.current.matches(":disabled"),
        }),
        commit,
        notify(next) {
          const active = document.activeElement,
            day = active?.getAttribute("data-gf-booking-day"),
            slot = active?.getAttribute("data-gf-booking-slot"),
            action = active?.getAttribute("data-gf-booking-action");
          if (
            !focusTarget.current &&
            field.current.contains(active) &&
            (day || slot || action)
          )
            focusTarget.current = {
              kind: day ? "day" : slot ? "slot" : "action",
              target: day || slot || action,
            };
          setState(next);
        },
      });
      model.current = instance;
      const refresh = () => instance.refresh();
      const listen = (target, type, fn, capture = false) =>
        window.EventTarget.prototype.addEventListener.call(target, type, fn, {
          signal: life.signal,
          capture,
        });
      scheduleInvalidFocus.current = (node, kind) => {
        const token = window.setTimeout(() => {
          pending.delete(token);
          if (
            !life.signal.aborted &&
            node?.isConnected &&
            field.current?.contains(node) &&
            isFirstBookingInvalid(node)
          )
            focusBookingInvalid(field.current, kind);
        }, 0);
        pending.add(token);
      };
      listen(window, "focus", refresh);
      listen(document, "visibilitychange", refresh);
      for (const node of [date.current, time.current])
        listen(
          node,
          "invalid",
          (event) => {
            event.preventDefault();
            const first = isFirstBookingInvalid(node),
              kind = node === time.current ? "time" : "date";
            if (first) focusTarget.current = { kind: "invalid", target: kind };
            const changed = instance.reportInvalid();
            if (first && !changed) {
              focusTarget.current = null;
              scheduleInvalidFocus.current?.(node, kind);
            }
          },
          true,
        );
      const form = field.current.closest("form");
      if (form)
        listen(form, "reset", (event) => {
          const token = window.setTimeout(() => {
            pending.delete(token);
            if (event.defaultPrevented) return;
            if (!latest.current.controlled) {
              latest.current.value = { ...initial.current };
              setDraft({ ...initial.current });
            }
            instance.refresh("reset");
          }, 0);
          pending.add(token);
        });
      const observer = new window.MutationObserver(refresh);
      observer.observe(document.documentElement, {
        subtree: true,
        attributes: true,
        attributeFilter: ["disabled", "lang"],
      });
      const timer = window.setInterval(refresh, 60000);
      instance.refresh();
      return () => {
        life.abort();
        scheduleInvalidFocus.current = null;
        observer.disconnect();
        window.clearInterval(timer);
        for (const token of pending) window.clearTimeout(token);
        instance.dispose();
        model.current = null;
        release();
      };
    }, []);
    useEffect(() => {
      model.current?.refresh("props");
    }, [
      serialized,
      selected?.date,
      selected?.time,
      required,
      disabled,
      readOnly,
      lang,
    ]);
    useEffect(() => {
      if (!state) return;
      date.current.setCustomValidity(state.dateError);
      time.current.setCustomValidity(state.timeError);
      if (focusTarget.current) {
        const { kind, target } = focusTarget.current;
        focusTarget.current = null;
        if (kind === "invalid") {
          const node = target === "time" ? time.current : date.current;
          scheduleInvalidFocus.current?.(node, target);
          return;
        }
        const focused = [
          ...field.current.querySelectorAll("[data-gf-booking-" + kind + "]"),
        ].find(
          (node) => node.getAttribute("data-gf-booking-" + kind) === target,
        );
        (
          (focused && !focused.disabled ? focused : null) ||
          field.current.querySelector('[role="grid"] [tabindex="0"]') ||
          field.current.querySelector('[data-gf-booking-error="true"]')
        )?.focus();
      }
    }, [state]);
    const zoneValue = state?.selectionZone || zoneName;
    return (
      <fieldset
        {...native}
        id={id}
        ref={field}
        lang={lang}
        disabled={disabled}
        data-gf-booking="true"
        data-gf-booking-rules={serialized}
      >
        <legend>{label ?? words[13]}</legend>
        {description && <p className="gf-booking-description">{description}</p>}
        {state && bookingView(state, React.createElement, model.current, focus)}
        <div className="gf-booking-manual" hidden={!!state}>
          <label htmlFor={id + "-date"}>{words[14]}</label>
          <input
            id={id + "-date"}
            ref={date}
            type="date"
            name={name + "_date"}
            data-gf-booking-date="true"
            value={selected?.date || ""}
            required={required}
            readOnly={readOnly}
            min={state?.engine?.min}
            max={state?.engine?.max}
            aria-invalid={
              state && !state.disabled ? !!state.dateError : undefined
            }
            onChange={(event) =>
              manual({
                date: event.target.value,
                time:
                  event.target.value === selected?.date
                    ? selected?.time || ""
                    : "",
              })
            }
          />
          <label htmlFor={id + "-time"}>{words[15]}</label>
          <input
            id={id + "-time"}
            ref={time}
            type="time"
            step="60"
            name={name + "_time"}
            data-gf-booking-time="true"
            value={selected?.time || ""}
            required={required}
            readOnly={readOnly}
            aria-invalid={
              state && !state.disabled ? !!state.timeError : undefined
            }
            onChange={(event) =>
              manual({ date: selected?.date || "", time: event.target.value })
            }
          />
          <input
            id={id + "-timezone"}
            ref={zone}
            type="hidden"
            name={name + "_timezone"}
            data-gf-booking-timezone="true"
            value={zoneValue}
          />
          <p className="gf-booking-summary">
            {zoneName}
            {duration ? " · " + duration + " " + words[11] : ""}
          </p>
        </div>
        <p className="gf-booking-notice">{requestNotice ?? words[12]}</p>
      </fieldset>
    );
  },
);
