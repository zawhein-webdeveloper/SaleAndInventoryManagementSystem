import { forwardRef } from "react"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel, FieldContent, FieldError } from "@/components/ui/field"
import { cn } from "@/lib/utils"

interface FormInputProps extends React.ComponentProps<"input"> {
  label?: string
  error?: Array<{ message?: string } | undefined>
  helper?: string
  required?: boolean
  containerClassName?: string
  disableDark?: boolean
}

const FormInput = forwardRef<HTMLInputElement, FormInputProps>(
  (
    {
      label,
      error,
      helper,
      required,
      containerClassName,
      className,
      disableDark = false,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || `input-${Math.random().toString(36).slice(2, 9)}`

    return (
      <Field className={containerClassName}>
        {label && (
          <FieldLabel htmlFor={inputId}>
            {label}
            {required && <span className="text-destructive">*</span>}
          </FieldLabel>
        )}
        <FieldContent>
          <Input
            ref={ref}
            id={inputId}
            aria-invalid={!!error?.length}
            className={cn(className, disableDark ? "dark:bg-white dark:text-black dark:aria-invalid:ring-red-200 dark:aria-invalid:border-red-500" : "")}
            {...props}
          />
          {helper && !error?.length && (
            <p className={cn(disableDark ? "dark:text-black" : "text-muted-foreground", "text-sm")}>{helper}</p>
          )}
          {error?.length ? <FieldError className={disableDark ? "dark:text-red-500" : ""} errors={error} /> : null}
        </FieldContent>
      </Field>
    )
  }
)

FormInput.displayName = "FormInput"

export { FormInput }


