import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import themeService from '@/lib/themeService';
import { cn } from '@/lib/utils';
import { BrandColor, useTheme } from '@/providers/ThemeProvider';
import { useState } from 'react';

const brandOptions: {
    value: BrandColor;
    label: string;
    bg: string;
    ring: string;
}[] = [
        {
            value: 'blue',
            label: 'Blue',
            bg: 'bg-blue-500',
            ring: 'ring-blue-500/40',
        },
        {
            value: 'green',
            label: 'Green',
            bg: 'bg-green-500',
            ring: 'ring-green-500/40',
        },
        {
            value: 'yellow',
            label: 'Yellow',
            bg: 'bg-yellow-400',
            ring: 'ring-yellow-500/40',
        },
        {
            value: 'orange',
            label: 'Orange',
            bg: 'bg-orange-500',
            ring: 'ring-orange-500/40',
        },
        {
            value: 'violet',
            label: 'Violet',
            bg: 'bg-violet-500',
            ring: 'ring-violet-500/40',
        },
    ];

export function BrandColorPicker({ className }: { className?: string }) {
    const { brand, setBrand } = useTheme();
    const { hasPermission } = usePermissions();
    const { user } = useAuth();
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!hasPermission('ui.customize')) {
        return null;
    }

    const handleChange = async (color: BrandColor) => {
        if (isSaving || brand === color) {
            return;
        }
        setIsSaving(true);
        setError(null);
        try {
            const response = await themeService.updateBrand(color);
            const nextColor = response?.data?.brand_color ?? color;
            setBrand(nextColor as BrandColor);
            location.reload();
        } catch (err: any) {
            setError(err?.message || 'Failed to update theme color');
        } finally {
            setIsSaving(false);
        }
    };

    const handleReset = async () => {
        if (isSaving) return;
        setIsSaving(true);
        setError(null);
        try {
            const response = await themeService.resetBrand();
            const fallback =
                (response?.data?.brand_color as BrandColor) ||
                (user?.brand_color as BrandColor) ||
                'blue';
            setBrand(fallback);
        } catch (err: any) {
            setError(err?.message || 'Failed to reset theme color');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div
            className={cn(
                'space-y-2 rounded-lg border bg-card/50 p-3',
                className,
            )}
        >
            <div className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Accent Color
            </div>
            <div className="flex flex-wrap gap-2">
                {brandOptions.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        onClick={() => handleChange(option.value)}
                        disabled={isSaving}
                        className={cn(
                            'flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                            brand === option.value
                                ? 'border-transparent bg-background shadow-sm'
                                : 'border-border bg-muted hover:bg-muted/70',
                        )}
                    >
                        <span
                            className={cn(
                                'size-4 rounded-full ring-2 ring-offset-1 ring-offset-background',
                                option.bg,
                                option.ring,
                            )}
                        />
                        {option.label}
                    </button>
                ))}
            </div>
            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={handleReset}
                    disabled={isSaving}
                    className="text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
                >
                    Reset to role default
                </button>
                {isSaving && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <div className="size-3 animate-spin rounded-full border border-primary border-r-transparent" />
                        Saving…
                    </div>
                )}
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
