import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import loadingStore from '@/store/loadingStore';
import { cn } from '@/lib/utils';

interface LoadingState {
    isLoading: boolean;
    message?: string;
}

export function GlobalLoading({ className }: { className?: string }) {
    const [state, setState] = useState<LoadingState>(() => loadingStore.getState());

    useEffect(() => {
        return loadingStore.subscribe((newState) => {
            setState({
                isLoading: newState.isLoading,
                message: newState.message,
            });
        });
    }, []);

    if (!state.isLoading) {
        return null;
    }

    return createPortal(
        <div className={cn('fixed inset-0 z-[1000] flex items-center justify-center bg-background/60 backdrop-blur-sm', className)}>
            <div className="pointer-events-auto flex items-center gap-3 rounded-xl bg-card px-6 py-4 shadow-2xl">
                <div className="size-5 animate-spin rounded-full border-2 border-primary border-r-transparent" />
                <div className="text-sm font-medium text-foreground">
                    {state.message || 'Loading data...'}
                </div>
            </div>
        </div>,
        document.body,
    );
}

