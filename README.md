# @glueforms/react

Open-source library for building and styling React forms. Compose native inputs, labels, selects, textareas and submit buttons with `form.css`, and use `DateField` when you need a date picker or expanded calendar. Customize colors, fonts, borders and spacing with CSS variables.

Pair it with [GlueForms](https://glueforms.com/form-api), the form backend for collecting submissions by email and in an inbox.

Use it for contact forms, quote requests, feedback and appointment requests in React applications. React 18.3 and 19 are supported. The library keeps ordinary HTML form submission and works with server rendering.

[Form backend](https://glueforms.com) · [Form API](https://glueforms.com/form-api) · [Connection guide](https://glueforms.com/docs/connect) · [React form templates](https://glueforms.com/templates/react)

## Quick start

Install version 0.4.0 in your React app:

```sh
npm install @glueforms/react@0.4.0
```

Replace `YOUR_FORM_URL` with your receiving endpoint:

```tsx
import { DateField } from '@glueforms/react';
import '@glueforms/react/form.css';

export function VisitForm() {
  return (
    <form className="gf-form" action="YOUR_FORM_URL" method="POST">
      <h1>Request a visit</h1>
      <div className="gf-field">
        <label htmlFor="email">Your email</label>
        <input id="email" name="replyto" type="email" required />
      </div>
      <div className="gf-field">
        <label htmlFor="date">Preferred date</label>
        <DateField id="date" name="date" appearance="calendar"
          datePolicy="tomorrow" required />
      </div>
      <div className="gf-field">
        <label htmlFor="time">Preferred time</label>
        <input id="time" name="time" type="time" step="60" />
      </div>
      <button type="submit">Send request</button>
    </form>
  );
}
```

`appearance` defaults to `native`. `datePolicy` accepts `any`, `today` or `tomorrow`. Dates use the visitor's local day and submit as `YYYY-MM-DD`. Standard input attributes and the forwarded ref apply to the native date input. Keep the calendar's label separate with `htmlFor` and `id`.

For scheduled appointment requests, use [BookingField](#appointment-requests). Add [CaptchaField](#spam-verification) when your receiving endpoint supports ALTCHA.

## Customize the form

Add variables to your site's stylesheet. Use `:root` for all forms or `.gf-form` for one form:

```css
.gf-form {
  --gf-font-family: Georgia, serif;
  --gf-font-size: 16px;
  --gf-text: #172033;
  --gf-background: #fff;
  --gf-primary: #1649b8;
  --gf-primary-text: #fff;
  --gf-border: #b7c1d3;
  --gf-radius: 12px;
  --gf-gap: 24px;
  --gf-padding: 24px;
}
```

`form.css` includes calendar, Booking and informational content styles. Choose `styles.css` instead if you only want the calendar styled. Neither stylesheet resets the page body or changes unrelated forms.

## Spam verification

Add optional proof-of-work verification when your receiving endpoint supports ALTCHA. The package loads ALTCHA only for configured verification widgets.

Use `CaptchaField`. It initializes its own widget without calling the Core date initializer:

```jsx
import { CaptchaField } from '@glueforms/react';
import '@glueforms/react/form.css';

export default function ContactForm() {
  return (
    <form action="https://example.com/s/my-form" method="POST">
      <label htmlFor="replyto">Email</label>
      <input id="replyto" name="replyto" type="email" required />
      <CaptchaField language="en" />
      <button type="submit">Send</button>
    </form>
  );
}
```

The server-rendered output is an `altcha-widget`. The client effect derives `https://example.com/s/my-form/challenge` and loads verification when needed. `CaptchaField` supports `challenge`, `language` (English by default), `name` (`altcha` by default), ordinary HTML attributes and an element ref. An explicit `challenge` overrides inference. It can coexist with `DateField` and React StrictMode.

Your receiver must implement the challenge endpoint and verify each proof before accepting a submission. GlueForms provides these endpoints. A widget alone does not provide server-side protection.

### Loading, errors and cleanup

The loader uses the fixed Core 0.4.0 `dist/altcha.js` asset, containing the exact ALTCHA 3.7.0 internationalized bundle. It sets SHA-384 integrity and anonymous CORS. Widgets share one load per document. A previously registered compatible custom element is reused without replacing it or claiming that its bytes were verified.

Missing actions, `YOUR_FORM_URL`, query-only actions and non-HTTP URLs show a configuration error without starting a load. Derived endpoints discard the action’s query and fragment and end in `/challenge`, with no trailing slash. Explicit challenge URLs can contain query parameters. Embedded URL credentials are rejected.

Loading and widget initialization have a ten-second timeout. A failure shows a Retry button. Only an explicit retry starts another load. Ordinary submission is blocked until verification is ready and complete. The runtime never sends a form or retries a submission. Changing the endpoint resets the previous proof. A language change keeps verification state.

Disposal ignores late callbacks and removes owned state. It cannot unregister a custom element already defined in the document. Do not mix the 0.4.0 runtime with older GlueForms runtime ownership on the same document. Dispose the earlier owner first. Do not let `auto.js` or `init(document)` and React `CaptchaField` initialize the same widget. Choose one owner for each widget.

### Content Security Policy

Allow the exact pinned Core script and its `dist/altcha.js` asset in `script-src`, your challenge origin in `connect-src`, `blob:` in `worker-src`, and the inline styles required by ALTCHA. The loader propagates an available script nonce, but this does not remove ALTCHA’s worker and style requirements. No `unsafe-eval` permission is needed. A nonce-only policy has not been verified. Server-side verification remains required regardless of browser policy.

## Informational text

The stylesheet includes wrapping for `data-gf-content="label"` in `form.css`. Long URLs and other unbroken text can wrap within their container. This opt-in rule also works in forms without `gf-form` and leaves unmarked text unchanged.

Use a paragraph or heading for instructions. The block has no input name and adds nothing to the submitted fields:

```jsx
<p data-gf-content="label">We will confirm your request by email.</p>
```

This marker needs no JavaScript and does not change validation or form submission.

## Checkbox and radio groups

Use a fieldset and legend for related choices. `form.css` includes their layout, spacing and label weights:

```tsx
<fieldset className="gf-field gf-choice-group">
  <legend>Topics</legend>
  <div className="gf-choice-field">
    <input id="product" name="topics" type="checkbox" value="product" defaultChecked />
    <label htmlFor="product">Product updates</label>
  </div>
  <div className="gf-choice-field">
    <input id="support" name="topics" type="checkbox" value="support" />
    <label htmlFor="support">Support</label>
  </div>
</fieldset>
```

Place the fieldset inside your `.gf-form`. Use `type="radio"` and the same field name for a single choice. Your own CSS can override the group styles. A `gf-react-choices--list` modifier on `gf-react-choices` gives exported choice cards a single-column layout.

## Native selects

Wrap a single select in `gf-select-wrap`. The stylesheet draws its chevron without an icon component:

```tsx
<div className="gf-field">
  <label htmlFor="topic">Topic</label>
  <div className="gf-select-wrap">
    <select id="topic" name="topic" defaultValue="sales">
      <option value="sales">Sales</option>
      <option value="support">Support</option>
    </select>
  </div>
</div>
```

The select keeps its native menu, keyboard behavior and form submission. The icon follows the wrapper's text color and does not intercept clicks. Existing wrappers with an inline SVG keep that icon without adding another. Multi-selects and list selects do not receive the chevron.

If your website uses a Content Security Policy, allow `data:` in `img-src` for the stylesheet's embedded Lucide icon. The CSS adds no network request for the icon.

## Receive submissions with GlueForms

[GlueForms](https://glueforms.com) is a form backend for HTML forms, React apps and static websites. It receives submissions, sends email notifications and keeps messages in an inbox, so you can collect responses without building your own backend.

Use the [form API](https://glueforms.com/form-api) for contact forms, quote requests, feedback and other website forms. Keep your website and design, and send named fields to your form's submission URL with a normal POST request.

1. Create a [GlueForms account](https://glueforms.com) and verify your email.
2. Choose **Connect a form I already have** to set up a form, or select an existing one from **Forms**.
3. Copy its submission URL into `YOUR_FORM_URL` in the example. Send a test, then check **Messages**.

The [connection guide](https://glueforms.com/docs/connect) covers setup, email notifications and testing. The open-source library handles presentation in the browser. The hosted GlueForms service handles receiving and storing submissions. You can also use the library with your own form endpoint.

### Templates, integrations and AI tools

- Start with [HTML form templates](https://glueforms.com/templates) or [React form templates](https://glueforms.com/templates/react).
- Create [hosted forms](https://glueforms.com/hosted-forms) to collect responses through a shareable link without a website.
- Connect [integrations](https://glueforms.com/docs/integrations) such as Google Sheets, Slack, Notion and webhooks with Pro.
- Use the scoped [private API](https://glueforms.com/docs/private-api) or authorize an AI assistant through [MCP](https://glueforms.com/docs/mcp) with Pro to work with forms and messages.
- Browse the [AI-readable documentation index](https://glueforms.com/llms.txt) for product guides and integration references.

## Control the selected date

Use `defaultValue` for an uncontrolled input. Use `value` and `onValueChange` when React state owns the date:

```tsx
const [date, setDate] = useState('');
<DateField aria-label="Visit date" appearance="calendar"
  value={date} onValueChange={setDate} />
```

Import `useState` from React and place this code inside your component. The second callback argument is `input`, `selection`, `clear` or `constraint`. `onChange` handles native typing only. Calendar actions use `onValueChange`, and a controlled value waits for its owner to update it.

Server rendering produces a native input. Calendar enhancement starts after hydration. The component supports StrictMode cleanup and normal form reset. Do not mix it with the core package's document-wide auto initialization.

## Develop

Use Node.js 24 and npm. Run `npm ci`, `npm test` and `npm pack`. Tests build the package first. Sources are in `react/src/` and `shared/`. React is a peer dependency and is not bundled.

## License

The library is MIT licensed. This license applies to the package, not the hosted GlueForms service. See [LICENSE](LICENSE) and [third-party notices](THIRD-PARTY-NOTICES.txt) for Lucide and Feather icon attribution.


## Appointment requests

Booking collects a request that the business must check and confirm. It does not reserve capacity, synchronize calendars, send submissions or promise availability. Native Date and Time fields and the existing `DateField` API keep their behavior.

Use an explicit business time zone. The example uses `UTC`. It does not infer a zone from the visitor or editor language. Rules contain version, timeZone, durationMinutes, stepMinutes, leadTimeMinutes, horizonDays, all seven weekly day keys and exceptions. Monday is key 1 and Sunday is key 7. A dated exception replaces the weekly intervals, and an empty interval list closes that day. Optional minDate and maxDate further restrict the date range.

```js
const rules = {
  version: 1,
  timeZone: 'UTC',
  durationMinutes: 30,
  stepMinutes: 30,
  leadTimeMinutes: 120,
  horizonDays: 30,
  weekly: {
    1: [['09:00', '17:00']], 2: [['09:00', '17:00']],
    3: [['09:00', '17:00']], 4: [['09:00', '17:00']],
    5: [['09:00', '13:00']], 6: [], 7: []
  },
  exceptions: {}
};
```

Rules reject unknown keys, unsupported zones, malformed dates, overlapping or unsorted intervals, more than eight intervals per day and more than 100 exceptions. Decoded JSON is limited to 16 KiB before parsing. Duration and step accept integers from 1 to 1,440 minutes, lead time from 0 to 525,600 minutes, and horizon from 0 to 365 days. Horizon includes today in the business zone. A slot may finish at closing but must not cross an interval boundary. Missing or ambiguous daylight-saving times and slots with a different elapsed duration are excluded.

With JavaScript, the calendar and time slots are the only booking inputs shown. Native date and time inputs remain available without JavaScript and keep normal form validation and submission semantics. Validation errors focus the visible calendar or time slots. Use separate Date and Time fields when you want manual entry.

The native fallback posts three ordinary values: `appointment_date`, `appointment_time` and `appointment_timezone`. Without JavaScript, the business must check the manually entered time against its schedule. Duration stays in the rules. No hidden UTC value or slot inventory identifier is added. A partial selection is invalid even for an optional field. Leaving both date and time empty is valid when optional.

Required, disabled, readonly, reset, novalidate and formnovalidate retain native meaning. Booking does not intercept submission. Readonly values stay visible, including a stale value with an error. Readonly inputs are excluded from native validation. The receiving backend must validate and confirm the request.

Generated controls default to English. A supported explicit lang selects English, Spanish, German, French, Italian or Portuguese wording. Labels, descriptions and the confirmation notice are editable plain text. Booking and informational Markdown styles use the existing form theme variables. Package code renders already sanitized HTML content. It does not parse Markdown.

`BookingField` is a declarative React component. Import `@glueforms/react/form.css` for the shared presentation.

```jsx
import { BookingField } from '@glueforms/react';

export function AppointmentForm() {
  return (
    <form action="https://example.com/requests" method="post">
      <BookingField
        name="appointment"
        rules={rules}
        label="Request an appointment"
        requestNotice="The business will confirm your request."
        required
      />
      <button type="submit">Send request</button>
    </form>
  );
}
```

Use defaultValue for uncontrolled defaults. A controlled value is `{ date, time }` or null. `onValueChange(value, reason)` proposes input, selection, clear or constraint changes. The parent remains the source of truth: retaining null never commits a complete request. A partial day can remain while the user chooses a time. An invalid retained controlled value stays visible and invalid, with one constraint proposal for an unchanged value/rule combination. SSR renders the same native fallback as the first hydration render, without reading the clock. Enhancement starts in an effect, with StrictMode cleanup. Do not initialize Core or standalone Booking over React-owned Booking markup.
