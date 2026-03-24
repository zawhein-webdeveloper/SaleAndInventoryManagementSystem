import { forwardRef, useState, useCallback } from "react"
import { X, ChevronDown, SearchIcon } from "lucide-react"
import { Field, FieldLabel, FieldContent, FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

interface SelectOption {
  value: string | number
  label: string
}

interface FormMultipleSelectProps {
  label?: string
  options: SelectOption[]
  value?: (string | number)[]
  onChange?: (values: (string | number)[]) => void
  error?: Array<{ message?: string } | undefined>
  helper?: string
  required?: boolean
  containerClassName?: string
  placeholder?: string
  searchable?: boolean
  isLoading?: boolean
  onLoadMore?: () => void
  hasMore?: boolean
}

const FormMultipleSelect = forwardRef<HTMLDivElement, FormMultipleSelectProps>(
  (
    {
      label,
      options,
      value = [],
      onChange,
      error,
      helper,
      required,
      containerClassName,
      placeholder = "Select options",
      searchable = false,
      isLoading = false,
      onLoadMore,
      hasMore = false,
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false)
    const [searchValue, setSearchValue] = useState("")

    const filteredOptions = searchable
      ? options.filter((opt) =>
          opt.label.toLowerCase().includes(searchValue.toLowerCase())
        )
      : options

    const selectedOptions = options.filter((opt) =>
      value.includes(opt.value)
    )

    const handleSelect = (optValue: string | number) => {
      const newValue = value.includes(optValue)
        ? value.filter((v) => v !== optValue)
        : [...value, optValue]
      onChange?.(newValue)
    }

    const handleRemove = (optValue: string | number) => {
      const newValue = value.filter((v) => v !== optValue)
      onChange?.(newValue)
    }

    const handleScroll = useCallback(
      (e: React.UIEvent<HTMLDivElement>) => {
        if (!onLoadMore || !hasMore || isLoading) return

        const element = e.currentTarget
        const isNearBottom =
          element.scrollHeight - element.scrollTop - element.clientHeight < 50

        if (isNearBottom) {
          onLoadMore()
        }
      },
      [onLoadMore, hasMore, isLoading]
    )

    return (
      <Field ref={ref} className={containerClassName}>
        {label && (
          <FieldLabel>
            {label}
            {required && <span className="text-destructive">*</span>}
          </FieldLabel>
        )}
        <FieldContent>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className={cn(
              "border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive flex min-h-9 w-full items-center justify-between rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
              !!error?.length && "border-destructive"
            )}
            aria-invalid={!!error?.length}
          >
            <div className="flex flex-wrap gap-2">
              {selectedOptions.length > 0 ? (
                selectedOptions.map((opt) => (
                  <div
                    key={`${opt.value}`}
                    className="bg-primary text-primary-foreground inline-flex items-center gap-1 rounded px-2 py-1 text-xs"
                  >
                    {opt.label}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRemove(opt.value)
                      }}
                      className="ml-1 hover:opacity-75"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))
              ) : (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
            </div>
            <ChevronDown className="size-4 opacity-50 shrink-0" />
          </button>

          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Select Options</DialogTitle>
              </DialogHeader>

              {searchable && (
                <div className="relative">
                  <SearchIcon className="absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search..."
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    className="pl-8"
                    autoFocus
                  />
                </div>
              )}

              <div
                className="max-h-80 space-y-2 overflow-y-auto"
                onScroll={handleScroll}
              >
                {filteredOptions.length === 0 && !isLoading ? (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    No options found
                  </div>
                ) : (
                  filteredOptions.map((option) => (
                    <label
                      key={`${option.value}`}
                      className="flex items-center gap-2 rounded-md p-2 hover:bg-accent cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={value.includes(option.value)}
                        onChange={() => handleSelect(option.value)}
                        className="size-4 rounded"
                      />
                      <span className="text-sm flex-1">{option.label}</span>
                    </label>
                  ))
                )}
              </div>

              {isLoading && (
                <div className="flex items-center justify-center py-4">
                  <div className="size-4 animate-spin rounded-full border-2 border-primary border-r-transparent" />
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsOpen(false)}
                >
                  Done
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {helper && !error?.length && (
            <p className="text-muted-foreground text-xs">{helper}</p>
          )}
          {error?.length ? <FieldError errors={error} /> : null}
        </FieldContent>
      </Field>
    )
  }
)

FormMultipleSelect.displayName = "FormMultipleSelect"

export { FormMultipleSelect }


