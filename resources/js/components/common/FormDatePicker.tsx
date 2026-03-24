import * as React from "react"
import { parse } from "date-fns"

import { DatePicker } from "@/components/ui/date-picker"
import { Field, FieldContent, FieldError, FieldLabel } from "@/components/ui/field"

type FormDatePickerProps = {
  label?: string
  required?: boolean
  disabled?: boolean
  value: string
  onChange: (next: string) => void
  error?: Array<{ message?: string } | undefined>
  id?: string
  containerClassName?: string
  placeholder?: string
}

const parseYmd = (v: string): Date | undefined => {
  if (!v) return undefined
  const d = parse(v, "yyyy-MM-dd", new Date())
  return Number.isNaN(d.getTime()) ? undefined : d
}

const toYmd = (d: Date | undefined): string =>
  d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : ""

export function FormDatePicker({
  label,
  required,
  disabled,
  value,
  onChange,
  error,
  id,
  containerClassName,
  placeholder,
}: FormDatePickerProps) {
  const inputId = id || `date-${Math.random().toString(36).slice(2, 9)}`

  return (
    <Field className={containerClassName}>
      {label && (
        <FieldLabel htmlFor={inputId}>
          {label}
          {required && <span className="text-destructive">*</span>}
        </FieldLabel>
      )}
      <FieldContent>
        <div id={inputId}>
          <DatePicker
            value={parseYmd(value)}
            onChange={(d) => onChange(toYmd(d))}
            disabled={disabled}
            placeholder={placeholder}
          />
        </div>
        {error?.length ? <FieldError errors={error} /> : null}
      </FieldContent>
    </Field>
  )
}

