# @glueforms/react

Styles and an accessible `DateField` for React forms. Use a native date picker or an expanded calendar, restrict dates and customize your form with CSS variables. React 18.3 and 19 are supported.

## Do I need GlueForms?

No. The component and styles work without an account. Receiving submissions requires a form endpoint: use your own backend or a service such as [GlueForms](https://glueforms.com).

The library provides the interface. It does not send requests, store responses or manage booking availability. A normal form action submits the fields through the browser.

## Get a form URL with GlueForms

1. Create a [GlueForms account](https://glueforms.com) and verify your email.
2. Choose **Connect a form I already have** to set up a form, or select an existing one from **Forms**.
3. Copy its submission URL into `YOUR_FORM_URL` below. Send a test, then check **Messages**.

See the [connection guide](https://glueforms.com/docs/connect) for notifications and other setup options.

## Quick start

Install version 0.2.0 in your React app:

```sh
npm install @glueforms/react@0.2.0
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

MIT. See [LICENSE](LICENSE) and [third-party notices](THIRD-PARTY-NOTICES.txt) for Lucide and Feather icon attribution.
