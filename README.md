# @glueforms/react

Version 0.1.0.

A declarative `DateField` for React 18.3 and 19. React is a peer dependency. No provider, submission hook or service connection is required.

```tsx
import { DateField } from '@glueforms/react';
import '@glueforms/react/styles.css';

export function Booking() {
  return (
    <>
      <label htmlFor="visit">Visit date</label>
      <DateField id="visit" name="visit" appearance="calendar" datePolicy="tomorrow" />
    </>
  );
}
```

Use a separate label with htmlFor/id for the calendar appearance. Do not wrap the expanded calendar in a label. `appearance` defaults to `native`. `datePolicy` defaults to `any`. Standard input attributes and the forwarded ref apply to the native date input. Use a normal `<input type="time" step="60">` for time.

Use `defaultValue` for an uncontrolled input or `value` with `onValueChange` for a controlled input. Dates are local `YYYY-MM-DD` strings, never timestamps. Calendar actions propose a new value through `onValueChange(value, reason)`. Reasons are `input`, `selection`, `clear` and `constraint`. A controlled value remains unchanged until its owner updates it.

`onChange` receives native input changes. Calendar actions do not fabricate React events. Native typing calls both callbacks if supplied. Changing bounds can propose clearing an excluded controlled value once per consecutive value/bounds combination. If the owner retains it, the input stays invalid. Uncontrolled reset restores the default, then applies current limits.

Server rendering and initial hydration produce the native input without guessing the visitor's date. The calendar mounts on the client. StrictMode cleanup releases resources. The component owns its scope, so a document-wide core auto entry cannot also own that document.

Styles are explicit and use the same seven `--gf-calendar-*` theme variables as the core package. The library does not inject fonts, submit forms, check subscriptions or collect analytics.

MIT covers this package's original code. Lucide and inherited Feather notices are included. Readable sources and source maps are included. The GlueForms application is not included or relicensed.

## Install version 0.1.0

After version 0.1.0 is published and verified on npm, install the exact version:

```sh
npm install @glueforms/react@0.1.0
```

Until publication is verified, use the local archive produced by `npm pack`.

## Develop locally

Use Node.js 24 and npm for development. This is a build-tool requirement, not a browser or SSR runtime requirement. From this repository's root:

```sh
npm ci
npm test
npm pack
```

The test command builds the package first. The build produces `dist/` and readable `source/` files. They are generated locally and included in the npm archive. No installation or build command publishes a package.

Canonical sources are in `react/src/` and `shared/`. Shared helpers are included in this repository, so building does not require the GlueForms application or another checkout. The build keeps React external and never bundles it.
