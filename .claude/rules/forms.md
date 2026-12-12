---
paths:
  - 'src/**/*Form*.tsx'
  - 'src/pages/**/*.tsx'
---

# Forms (TanStack Form)

- **Every form uses TanStack Form** (reference: `driver/rides/components/RideForm.tsx`, `auth/components/LoginForm.tsx`).
  No `useState` for field values, no hand-made `submitted` flag.
- `useForm({ defaultValues, validationLogic: revalidateLogic(), validators: { onDynamic: xSchema }, onSubmit })`:
  errors show after the first submit, then update as the user fixes them.
- Each field: `<form.Field name="…">` → `LabeledField` (label, hint, first error) → the shadcn control with
  `id={field.name}`, `value`, `onChange → field.handleChange`, `onBlur={field.handleBlur}`, `aria-invalid={!field.state.meta.isValid}`.
  Passwords use `PasswordInput`.
- Validators only check: clean values (trim) in the schema and send `xSchema.parse(value)` from `onSubmit`.
- The form schema lives in the module's `api/<module>Schema.ts`, next to the response schemas.
- Read form state outside a field with `<form.Subscribe selector={…}>` in JSX, or `useSelector(form.store, (state) => …)`
  in the component body (one value per selector). `useStore` is deprecated. Refill a form with `form.reset(values)`.
- `<form noValidate onSubmit={(e) => { e.preventDefault(); void form.handleSubmit() }}>`.
- Submit button while saving: `Loader2` spinner + `disabled`. Server errors: `FormAlert` with `getErrorMessage`.
