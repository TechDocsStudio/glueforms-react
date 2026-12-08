# @glueforms/react

Open-source library for building and styling React forms. Compose native inputs, labels, selects, textareas and submit buttons with `form.css`, and use `DateField` when you need a date picker or expanded calendar. Customize colors, fonts, borders and spacing with CSS variables.

Pair it with [GlueForms](https://glueforms.com/form-api), the form backend for collecting submissions by email and in an inbox.

Use it for contact forms, quote requests, feedback and appointment requests in React applications. React 18.3 and 19 are supported. The library keeps ordinary HTML form submission and works with server rendering.

[Form backend](https://glueforms.com) · [Form API](https://glueforms.com/form-api) · [Connection guide](https://glueforms.com/docs/connect) · [React form templates](https://glueforms.com/templates/react)

## Quick start

Install version 0.2.2 in your React app:

```sh
npm install @glueforms/react@0.2.2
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

`form.css` includes calendar styles. Choose `styles.css` instead if you only want the calendar styled. Neither stylesheet resets the page body or changes unrelated forms.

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
