import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import * as SelectPrimitive from '@radix-ui/react-select';
import { SearchIcon } from 'lucide-react';
import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';

interface SelectOption {
  value: string | number
  label: string
}

interface FormSelectProps extends React.ComponentProps<typeof SelectPrimitive.Root> {
  label?: string
  options: SelectOption[]
  error?: Array<{ message?: string } | undefined>
  helper?: string
  required?: boolean
  containerClassName?: string
  placeholder?: string
  searchable?: boolean
  isLoading?: boolean
  onLoadMore?: () => void
  hasMore?: boolean
  onSearch?: (searchTerm: string) => void
  serverSideSearch?: boolean
}

const FormSelect = forwardRef<HTMLButtonElement, FormSelectProps>(
  (
    {
      label,
      options,
      error,
      helper,
      required,
      containerClassName,
      placeholder = 'Select an option',
      searchable = true,
      isLoading = false,
      onLoadMore,
      hasMore = false,
      onSearch,
      serverSideSearch = false,
      ...props
    },
    ref
  ) => {
    const [searchValue, setSearchValue] = useState('')
    const [isOpen, setIsOpen] = useState(false)
    const scrollableRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const shouldRestoreFocusRef = useRef(false);

    const handleOpenChange = (open: boolean) => {
      setIsOpen(open);
      // Reset search when closing if not using server-side search
      if (!open && !serverSideSearch) {
        setSearchValue('');
      }
    };

    // Attach scroll handler directly to the scrollable element
    useEffect(() => {
      const scrollableElement = scrollableRef.current;
      if (!scrollableElement || !isOpen) return;

      const handleScrollEvent = (e: Event) => {
        if (!onLoadMore || !hasMore || isLoading) return;

        const element = e.currentTarget as HTMLDivElement;
        const scrollTop = element.scrollTop;
        const scrollHeight = element.scrollHeight;
        const clientHeight = element.clientHeight;

        // Check if scrolled within 100px of bottom
        const isNearBottom = scrollHeight - scrollTop - clientHeight <= 100;

        if (isNearBottom) {
          onLoadMore();
        }
      };

      scrollableElement.addEventListener('scroll', handleScrollEvent);
      return () => {
        scrollableElement.removeEventListener('scroll', handleScrollEvent);
      };
    }, [isOpen, onLoadMore, hasMore, isLoading]);

    const filteredOptions =
      searchable && !serverSideSearch
        ? options.filter((opt) =>
          opt.label.toLowerCase().includes(searchValue.toLowerCase())
        )
        : options

    const handleSearchChange = (value: string) => {
      setSearchValue(value);
      // Mark that we should restore focus after update
      if (searchInputRef.current === document.activeElement) {
        shouldRestoreFocusRef.current = true;
      }
      if (serverSideSearch && onSearch) {
        onSearch(value);
      }
    };

    // Maintain focus on search input when options update
    useEffect(() => {
      if (isOpen && shouldRestoreFocusRef.current && searchInputRef.current) {
        // Use requestAnimationFrame to ensure this runs after React's render cycle
        requestAnimationFrame(() => {
          if (searchInputRef.current) {
            searchInputRef.current.focus();
            // Set cursor position to end of input
            const length = searchInputRef.current.value.length;
            searchInputRef.current.setSelectionRange(length, length);
            shouldRestoreFocusRef.current = false;
          }
        });
      }
    }, [options, isOpen, searchValue]);

    const handleScroll = useCallback(
      (e: React.UIEvent<HTMLDivElement>) => {
        if (!onLoadMore || !hasMore || isLoading) return

        const element = e.currentTarget
        const scrollTop = element.scrollTop
        const scrollHeight = element.scrollHeight
        const clientHeight = element.clientHeight

        // Check if scrolled within 100px of bottom
        const isNearBottom = scrollHeight - scrollTop - clientHeight <= 100

        if (isNearBottom) {
          onLoadMore()
        }
      },
      [onLoadMore, hasMore, isLoading]
    )

    return (
      <Field className={containerClassName}>
        {label && (
          <FieldLabel>
            {label}
            {required && <span className="text-destructive">*</span>}
          </FieldLabel>
        )}
        <FieldContent>
          <Select {...props} open={isOpen} onOpenChange={handleOpenChange}>
            <SelectTrigger
              ref={ref}
              aria-invalid={!!error?.length}
              className="w-full"
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {searchable && (
                <div className="border-b px-2 py-2">
                  <div className="relative">
                    <SearchIcon className="absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      ref={searchInputRef}
                      placeholder="Search..."
                      value={searchValue}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      onFocus={(e) => {
                        e.stopPropagation();
                        shouldRestoreFocusRef.current = true;
                      }}
                      onBlur={(e) => {
                        // Don't stop propagation on blur to allow normal select behavior
                        // Only prevent if clicking inside the select content
                        if (!e.currentTarget.closest('[role="listbox"]')?.contains(e.relatedTarget as Node)) {
                          shouldRestoreFocusRef.current = false;
                        }
                      }}
                      className="pl-8"
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        // Prevent select from closing on Escape when typing
                        if (e.key === 'Escape' && searchValue) {
                          e.preventDefault();
                        }
                      }}
                    />
                  </div>
                </div>
              )}

              <div
                ref={scrollableRef}
                className="max-h-60 overflow-y-auto"
              >
                {filteredOptions.length === 0 && !isLoading ? (
                  <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                    No options found
                  </div>
                ) : (
                  filteredOptions.map((option) => (
                    <SelectItem
                      key={`${option.value}`}
                      value={`${option.value}`}
                    >
                      {option.label}
                    </SelectItem>
                  ))
                )}
                {isLoading && (
                  <div className="flex items-center justify-center px-2 py-4">
                    <div className="size-4 animate-spin rounded-full border-2 border-primary border-r-transparent" />
                  </div>
                )}
              </div>
            </SelectContent>
          </Select>

          {helper && !error?.length && (
            <p className="text-muted-foreground text-xs">{helper}</p>
          )}
          {error?.length ? <FieldError errors={error} /> : null}
        </FieldContent>
      </Field>
    )
  }
)

FormSelect.displayName = "FormSelect"

export { FormSelect };


