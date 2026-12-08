# TanStack Form in every form

Before this change, only **Post / Edit ride** and **Find a ride** used TanStack Form. Six other forms each built
the same machinery by hand with `useState`. Now all eight forms work the same way.

> First time with TanStack Form? Read section 6 of `LEARN-post-a-ride-tanstack-form.md` first ("TanStack Form,
> from zero"). This note builds on it.

---

## 1. What was moved

| Form | File | Special thing it teaches |
| --- | --- | --- |
| Login | `features/auth/components/LoginForm.tsx` | `onSubmitInvalid` (focus the first wrong field), `schema.parse()` |
| Signup | `features/auth/components/SignupForm.tsx` | a field that isn't a text box (the role cards) |
| Verify phone | `pages/VerifyPhonePage.tsx` | changing the typed value (digits only) before storing it |
| My Profile | `pages/ProfilePage.tsx` | `form.Subscribe`, `formApi.reset()` |
| Add / Edit vehicle | `features/driver/vehicles/components/VehicleFormDialog.tsx` | `form.reset(values)` when a dialog opens |
| Approve / Reject vehicle | `features/admin/vehicles/components/ReviewVehicleDialog.tsx` | rules that switch on and off |

---

## 2. The pattern every form now follows

```tsx
const form = useForm({
  defaultValues: { email: '', password: '' },      // 1. the starting values
  validationLogic: revalidateLogic(),              // 2. WHEN to check: first on submit, then on every change
  validators: { onDynamic: loginSchema },          // 3. WHAT to check: the Zod schema
  onSubmit: ({ value }) => send(loginSchema.parse(value)), // 4. only runs if every rule passed
})

<form noValidate onSubmit={(e) => { e.preventDefault(); void form.handleSubmit() }}>
  <form.Field name="email">                        {/* 5. one block per field; the name is type-checked */}
    {(field) => (
      <LabeledField name={field.name} label="Email" errors={field.state.meta.errors}>
        <Input
          id={field.name}                          // the label points here
          value={field.state.value}                // what's typed
          onChange={(e) => field.handleChange(e.target.value)} // store a new value
          onBlur={field.handleBlur}                // "the user left the field"
          aria-invalid={!field.state.meta.isValid} // red border + screen readers
        />
      </LabeledField>
    )}
  </form.Field>
</form>
```

- `noValidate`: switches off the browser's own popups ("Please fill in this field"), so only our messages show.
- `e.preventDefault()`: stops the browser from reloading the page on submit.
- `void form.handleSubmit()`: `handleSubmit` returns a Promise. `void` says "I know, I'm not waiting for it".

---

## 3. Before and after (Login)

| Job | Before | After |
| --- | --- | --- |
| Values | `useState({ email, password })` + an `update()` helper | `defaultValues` |
| "Has the user pressed Submit yet?" | `useState(submitted)` | built into `revalidateLogic()` |
| Rules | `validateLogin()` → `fieldErrors()` on every draw | `validators: { onDynamic: loginSchema }` |
| Trim spaces | a `clean()` function | `.trim()` inside the schema + `loginSchema.parse(value)` |
| Focus the first wrong field | 2 refs + a `FIELD_ORDER` list | `onSubmitInvalid` + one `querySelector` |
| Draw a field | `<TextField error={errors.email} …>` | `<form.Field>` + `LabeledField` + `Input` |

---

## 4. New ideas, one by one

### 4.1 Validators check, they don't change

The schema says `email: z.string().trim()…`. While **checking**, Zod trims first, so `"   "` counts as empty and
"Email is required" shows. But TanStack Form **doesn't** hand the trimmed value to `onSubmit`: `value` is
exactly what was typed. So the form calls the schema once more to get the cleaned version:

```ts
onSubmit: ({ value }) => onSubmit(loginSchema.parse(value)) // "  a@b.com " → "a@b.com"
```

`parse()` can't throw here: `onSubmit` only runs after the same schema already said "valid".
Passwords are **not** trimmed on purpose: a space can be part of a real password.

### 4.2 Focusing the first wrong field (`onSubmitInvalid`)

```ts
onSubmitInvalid: () =>
  requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()),
```

- `onSubmitInvalid` runs when Submit is pressed and a rule failed.
- At that moment TanStack has **stored** the errors, but React hasn't **drawn** them yet, so no input has
  `aria-invalid="true"` in the page.
- `requestAnimationFrame` waits for the next frame (≈16 ms). React has drawn the errors by then, so the first
  red input is found and focused.
- `formRef.current?.querySelector` (not `document.querySelector`) searches only inside this form.

### 4.3 A field that isn't a text box (Signup's role cards)

`form.Field` doesn't care what the control looks like. The role cards are radio buttons:

```tsx
checked={field.state.value === role}
onChange={() => field.handleChange(role)}
```

Same two things as any input: read `field.state.value`, write with `field.handleChange`.

### 4.4 Changing the typed value (Verify phone)

```tsx
onChange={(e) => field.handleChange(e.target.value.replace(/\D/g, ''))}
```

Whatever you pass to `handleChange` is what the form stores. Here every non-digit is removed first.

### 4.5 Reading the form outside a field: `form.Subscribe` (Profile)

The Save button isn't a field, but it needs to know whether the name changed:

```tsx
<form.Subscribe selector={(state) => state.values.name.trim() !== user.name}>
  {(hasChanged) => <Button type="submit" disabled={isSaving || !hasChanged}>Save changes</Button>}
</form.Subscribe>
```

- `selector` picks the one piece of form state you need (here: true or false).
- Only what's inside `Subscribe` redraws, and only when that answer changes. Typing doesn't redraw the page.
- A disabled submit button also blocks "press Enter to submit". That's built into HTML.

### 4.6 Starting over: `reset`

- `form.reset(startValues(vehicle))`: the vehicle dialog runs this on every **open**, so an edit always starts
  from the latest saved vehicle, with no old errors.
- `formApi.reset({ name: updated.name })`: after the profile saves, the saved name becomes the new starting value.
  `formApi` is the same object as `form`, handed to `onSubmit` so you can use it inside `useForm({...})`.
- `form.reset()` (no values): back to `defaultValues`. The review dialog does this on close.

### 4.7 Rules that switch on and off (Approve / Reject)

```ts
validators: { onDynamic: isReject ? rejectFormSchema : undefined },
```

The same dialog handles Approve (no fields) and Reject (a required note). TanStack Form re-reads its options on
every render, so the rule is on only while the dialog is rejecting.

---

## 5. Shared pieces (`components/form.tsx`)

| Piece | Job |
| --- | --- |
| `LabeledField` | label + the control + hint (`description`) + the first error, built on shadcn's `Field` |
| `PasswordInput` | an `Input` with the 👁 show/hide button; goes inside `LabeledField` like any `Input` |
| `FormAlert` | the red box for the **server's** error ("Invalid email or password") |

Removed because nothing uses them anymore: `TextField`, `PasswordField`, `FormField` (they carried their own
label and error, so they couldn't sit inside `LabeledField`), `lib/validation.ts` (`fieldErrors`, `isValid`),
and `features/auth/auth.ts` (`validateLogin`, `validateSignup`).

---

## 6. Small behaviour changes

- **Profile:** an empty name used to disable Save silently. Now Save shows "Name is required".
- **Reject vehicle:** the Reject button used to stay disabled until a note was typed. Now it shows
  "Write why you are rejecting it".
- **Everywhere:** names, emails, phones, vehicle fields and notes made only of spaces now count as empty.

---

## 7. Tests

`features/auth/__tests__/authSchema.test.ts` now tests the **schemas** directly (the forms use them directly).
A small helper turns Zod's answer into "first message per field", which is what the form shows:

```ts
function errorsOf(schema: z.ZodType, values: unknown) {
  const result = schema.safeParse(values)
  if (result.success) return {}
  const fields = z.flattenError(result.error).fieldErrors // { email: ['Email is required', …] }
  return Object.fromEntries(Object.entries(fields).map(([field, messages]) => [field, messages?.[0]]))
}
```

New tests: only-spaces counts as empty, `parse()` trims (but not passwords), and the 6-digit code rule.

---

## 8. Try it yourself

1. **Login:** press Log in with both fields empty. Both errors appear and the cursor jumps to Email. Type a valid
   email: its error disappears while you type (that's `revalidateLogic`).
2. **Profile:** type spaces after your name. Save stays disabled (nothing really changed).
3. **Add vehicle:** submit empty, close, reopen. The dialog is clean again (`form.reset`).
4. **Exercise:** add `onSubmitInvalid` focusing to the vehicle form, copying it from `LoginForm`.
