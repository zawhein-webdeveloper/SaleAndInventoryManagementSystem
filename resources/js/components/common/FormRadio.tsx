import { forwardRef } from "react"
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import { Circle } from "lucide-react"
import { Field, FieldLabel, FieldContent, FieldError } from "@/components/ui/field"
import { cn } from "@/lib/utils"

interface RadioOption {
  value: string | number
  label: string
}

interface FormRadioProps extends React.ComponentProps<typeof RadioGroupPrimitive.Root> {
  label?: string
  options: RadioOption[]
  error?: Array<{ message?: string } | undefined>
  helper?: string
  required?: boolean
  containerClassName?: string
}

const RadioGroup = forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  FormRadioProps
>(
  (
    {
      label,
      options,
      error,
      helper,
      required,
      containerClassName,
      ...props
    },
    ref
  ) => {
    return (
      <Field className={containerClassName}>
        {label && (
          <FieldLabel>
            {label}
            {required && <span className="text-destructive">*</span>}
          </FieldLabel>
        )}
        <FieldContent>
          <RadioGroupPrimitive.Root
            ref={ref}
            {...props}
            className={cn("flex flex-col gap-3", props.className)}
          >
            {options.map((option) => (
              <div key={`${option.value}`} className="flex items-center gap-2">
                <RadioGroupPrimitive.Item
                  value={`${option.value}`}
                  id={`radio-${option.value}`}
                  className={cn(
                    "peer border-input data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=checked]:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 rounded-full border shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50"
                  )}
                  aria-invalid={!!error?.length}
                >
                  <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
                    <Circle className="size-2.5 fill-current" />
                  </RadioGroupPrimitive.Indicator>
                </RadioGroupPrimitive.Item>
                <label
                  htmlFor={`radio-${option.value}`}
                  className="text-sm font-medium cursor-pointer peer-disabled:opacity-50 peer-disabled:cursor-not-allowed"
                >
                  {option.label}
                </label>
              </div>
            ))}
          </RadioGroupPrimitive.Root>

          {helper && !error?.length && (
            <p className="text-muted-foreground text-xs">{helper}</p>
          )}
          {error?.length ? <FieldError errors={error} /> : null}
        </FieldContent>
      </Field>
    )
  }
)

RadioGroup.displayName = "FormRadio"

export { RadioGroup as FormRadio }


