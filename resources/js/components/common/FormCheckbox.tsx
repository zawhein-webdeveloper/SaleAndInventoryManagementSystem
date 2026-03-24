import { forwardRef } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel, FieldContent, FieldError } from "@/components/ui/field"
import { cn } from "@/lib/utils"

interface FormCheckboxProps extends React.ComponentProps<typeof Checkbox> {
  label?: string
  error?: Array<{ message?: string } | undefined>
  helper?: string
  containerClassName?: string
}

const FormCheckbox = forwardRef<HTMLButtonElement, FormCheckboxProps>(
  (
    { label, error, helper, containerClassName, ...props },
    ref
  ) => {
    return (
      <Field
        className={cn("flex-row items-center gap-2", containerClassName)}
      >
        <Checkbox ref={ref} aria-invalid={!!error?.length} {...props} />
        <FieldContent>
          {label && <FieldLabel className="peer/field-label cursor-pointer">{label}</FieldLabel>}
          {helper && !error?.length && (
            <p className="text-muted-foreground text-xs">{helper}</p>
          )}
          {error?.length ? <FieldError errors={error} /> : null}
        </FieldContent>
      </Field>
    )
  }
)

FormCheckbox.displayName = "FormCheckbox"

export { FormCheckbox }


