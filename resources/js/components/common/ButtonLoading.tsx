import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import React from 'react';

interface ButtonLoadingProps extends React.ComponentProps<typeof Button> {
    loading?: boolean;
    label?: string;
}

export function ButtonLoading({
    loading = false,
    label,
    children,
    disabled,
    className,
    ...props
}: ButtonLoadingProps) {
    return (
        <Button disabled={disabled || loading} className={className} {...props}>
            {loading && <Loader2 className="mr-2 size-4 animate-spin" />}
            {loading && label ? label : children}
        </Button>
    );
}
