import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Toast } from './toast';

export interface ToastData {
    id: string;
    title?: string;
    description?: string;
    variant?: 'default' | 'destructive' | 'success';
    duration?: number;
}

let toastListeners: Array<(toasts: ToastData[]) => void> = [];
let toasts: ToastData[] = [];

function addToast(toast: ToastData) {
    toasts = [...toasts, toast];
    toastListeners.forEach((listener) => listener(toasts));
}

function removeToast(id: string) {
    toasts = toasts.filter((t) => t.id !== id);
    toastListeners.forEach((listener) => listener(toasts));
}

export function toast(data: Omit<ToastData, 'id'>) {
    const id = Math.random().toString(36).substring(2, 9);
    const toastData: ToastData = {
        ...data,
        id,
        duration: data.duration ?? 5000,
    };

    addToast(toastData);

    if (toastData.duration && toastData.duration > 0) {
        setTimeout(() => {
            removeToast(id);
        }, toastData.duration);
    }

    return id;
}

export function Toaster() {
    const [mounted, setMounted] = useState(false);
    const [toastList, setToastList] = useState<ToastData[]>([]);

    useEffect(() => {
        setMounted(true);
        toastListeners.push(setToastList);
        setToastList(toasts);

        return () => {
            toastListeners = toastListeners.filter((l) => l !== setToastList);
        };
    }, []);

    if (!mounted) return null;

    return createPortal(
        <div className="pointer-events-none fixed top-4 right-4 z-[10000] flex max-h-screen w-full flex-col md:max-w-[420px]">
            <div className="flex flex-col gap-2">
                {toastList.map((toast) => (
                    <Toast
                        key={toast.id}
                        id={toast.id}
                        title={toast.title}
                        description={toast.description}
                        variant={toast.variant}
                        onClose={() => removeToast(toast.id)}
                    />
                ))}
            </div>
        </div>,
        document.body
    );
}


