import { forwardRef, useEffect, useRef } from "react"
import { Field, FieldLabel, FieldContent, FieldError } from "@/components/ui/field"
import { cn } from "@/lib/utils"

interface FormTextareaProps extends React.ComponentProps<"textarea"> {
  label?: string
  error?: Array<{ message?: string } | undefined>
  helper?: string
  required?: boolean
  containerClassName?: string
  autoResize?: boolean
  maxRows?: number
  minRows?: number
}

const FormTextarea = forwardRef<HTMLTextAreaElement, FormTextareaProps>(
  (
    {
      label,
      error,
      helper,
      required,
      containerClassName,
      className,
      id,
      autoResize = false,
      maxRows = 10,
      minRows = 3,
      ...props
    },
    ref
  ) => {
    const textareaId = id || `textarea-${Math.random().toString(36).slice(2, 9)}`
    const localRef = useRef<HTMLTextAreaElement>(null)

    useEffect(() => {
      if (!autoResize || !localRef.current) return

      const resizeTextarea = () => {
        const textarea = localRef.current!
        textarea.style.height = "auto"
        const scrollHeight = textarea.scrollHeight
        const lineHeight = parseInt(
          window.getComputedStyle(textarea).lineHeight,
          10
        )
        const minHeight = lineHeight * minRows
        const maxHeight = lineHeight * maxRows

        const newHeight = Math.min(Math.max(scrollHeight, minHeight), maxHeight)
        textarea.style.height = `${newHeight}px`
        textarea.style.overflowY = scrollHeight > maxHeight ? "auto" : "hidden"
      }

      const textarea = localRef.current
      textarea.addEventListener("input", resizeTextarea)
      resizeTextarea()

      return () => {
        textarea.removeEventListener("input", resizeTextarea)
      }
    }, [autoResize, maxRows, minRows])

    return (
      <Field className={containerClassName}>
        {label && (
          <FieldLabel htmlFor={textareaId}>
            {label}
            {required && <span className="text-destructive">*</span>}
          </FieldLabel>
        )}
        <FieldContent>
          <textarea
            ref={(node) => {
              localRef.current = node
              if (typeof ref === "function") {
                ref(node)
              } else if (ref) {
                ref.current = node
              }
            }}
            id={textareaId}
            aria-invalid={!!error?.length}
            className={cn(
              "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive flex min-h-[100px] w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 resize-none",
              className
            )}
            {...props}
          />
          {helper && !error?.length && (
            <p className="text-muted-foreground text-xs">{helper}</p>
          )}
          {error?.length ? <FieldError errors={error} /> : null}
        </FieldContent>
      </Field>
    )
  }
)

FormTextarea.displayName = "FormTextarea"

export { FormTextarea }


