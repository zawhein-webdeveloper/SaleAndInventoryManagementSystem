import {
    Field,
    FieldContent,
    FieldError,
    FieldLabel,
} from '@/components/ui/field';
import { cn } from '@/lib/utils';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { forwardRef } from 'react';

interface FormSwitchProps
    extends React.ComponentProps<typeof SwitchPrimitive.Root> {
    label?: string;
    error?: Array<{ message?: string } | undefined>;
    helper?: string;
    containerClassName?: string;
}

const FormSwitch = forwardRef<
    React.ElementRef<typeof SwitchPrimitive.Root>,
    FormSwitchProps
>(({ label, error, helper, containerClassName, ...props }, ref) => {
    return (
        <Field
            className={cn('flex-row items-center gap-3', containerClassName)}
        >
            <SwitchPrimitive.Root
                ref={ref}
                aria-invalid={!!error?.length}
                className={cn(
                    'peer inline-flex h-5 !w-10 shrink-0 items-center rounded-full border border-transparent shadow-xs transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input dark:data-[state=unchecked]:bg-input/80',
                    props.className,
                )}
                {...props}
            >
                <SwitchPrimitive.Thumb className="pointer-events-none block h-4 w-4 rounded-full bg-background ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0.5 dark:data-[state=checked]:bg-primary-foreground dark:data-[state=unchecked]:bg-foreground" />
            </SwitchPrimitive.Root>

            <FieldContent>
                {label && (
                    <FieldLabel className="peer/field-label cursor-pointer">
                        {label}
                    </FieldLabel>
                )}
                {helper && !error?.length && (
                    <p className="text-xs text-muted-foreground">{helper}</p>
                )}
                {error?.length ? <FieldError errors={error} /> : null}
            </FieldContent>
        </Field>
    );
});

FormSwitch.displayName = 'FormSwitch';

export { FormSwitch };
