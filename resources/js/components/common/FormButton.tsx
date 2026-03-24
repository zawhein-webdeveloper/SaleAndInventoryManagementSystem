import { forwardRef } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { VariantProps } from "class-variance-authority"

interface FormButtonProps
  extends React.ComponentProps<typeof Button>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean
  loadingText?: string
}

const FormButton = forwardRef<HTMLButtonElement, FormButtonProps>(
  (
    {
      isLoading = false,
      loadingText,
      children,
      disabled,
      className,
      ...props
    },
    ref
  ) => {
    return (
      <Button
        ref={ref}
        disabled={disabled || isLoading}
        className={className}
        {...props}
      >
        {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
        {isLoading && loadingText ? loadingText : children}
      </Button>
    )
  }
)

FormButton.displayName = "FormButton"

export { FormButton }


