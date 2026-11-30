# Web Awesome Extensions

## Field errors

Import Web Awesome styles and the controls you use, then register the extension:

```js
import "@awesome.me/webawesome/dist/styles/webawesome.css";
import "@awesome.me/webawesome/dist/components/input/input.js";
import "@holisticon/wa-extensions/components/field-error.js";
```

```html
<wx-field-error error="This email address is already registered.">
  <wa-input label="Email" type="email" hint="Use your work address"></wa-input>
</wx-field-error>

<wx-field-error>
  <wa-input label="Reference"></wa-input>
  <span slot="error">Unknown reference. <a href="/help">Get help</a>.</span>
</wx-field-error>

<form>
  <wx-field-error constraint-validation>
    <wa-input label="Name" name="name" required></wa-input>
  </wx-field-error>
  <button>Submit</button>
</form>
```

Wrap exactly one directly nested Web Awesome control. A radio or checkbox group counts as one
control.

| Attribute / property                             | Default    | Behavior                                                                             |
| ------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------ |
| `error`                                          | `""`       | Plain text, never interpreted as HTML.                                               |
| `constraint-validation` / `constraintValidation` | `false`    | Read validation messages and follow `:state(user-invalid)` instead of custom errors. |
| `announcement`                                   | `"polite"` | Set to `"off"` to disable error announcements.                                       |

Nonempty `slot="error"` content takes precedence over `error`. Empty or whitespace-only content
falls back to the property. Errors appear immediately; applications/form libraries decide when to
supply them. Existing hints remain above the error. Clearing the error removes its presentation, but
input, reset, disabled, or readonly changes do not clear caller-provided errors.

Constraint mode completely ignores custom errors. Checkbox groups aggregate their checkboxes' and
switches' existing validity: the first eligible user-invalid child's message in DOM order is
displayed, and all options receive error styling. The wrapper does not implement group rules such as
“choose at least one”; `wa-checkbox-group required` alone does not enforce that rule.

Synchronization is event-driven (`invalid`, `wa-invalid`, `input`, `change`, `keyup`, `focusout`),
with observation of error content, relevant attributes, and control membership. Silent programmatic
property changes may remain undisplayed until another relevant event. There is no refresh method,
polling, or method interception.

The component never changes values or actual validity. Constraint mode cancels native validation
popups without preventing application event listeners or submission blocking. **Focus management is
deliberately left to the application**, including when popup suppression removes browser focus
behavior.

### Styling and compatibility

Error styling uses Web Awesome danger tokens and inherited form-control tokens, including all
options of a group. Parts `error`, `error-icon`, and `error-message` are available for
customization. Standard keyboard focus indicators remain unchanged.

Accessible invalid state and descriptions are applied to interactive elements inside open Web
Awesome shadow roots. Hidden text mirrors in each relevant shadow root allow local
`aria-describedby` references while retaining existing hints. This deliberately isolated adapter
depends on Web Awesome's rendered semantics; recheck it when upgrading Web Awesome. It does not copy
rich interactive markup into descriptions or live regions.

Browser tests cover Web Awesome 3.14 input, textarea, select, checkbox, switch, number input, known
date, time input, radio groups, and checkbox groups. Other controls using its form-control tokens
and interactive semantics can share the adapter, but are not guaranteed without testing. Pro
controls (`wa-combobox`) and the catalog's `wa-date-input` are not included in the installed free
package and are unverified. Automated tests do not replace manual screen-reader announcement
testing.
