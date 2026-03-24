'use client';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Separator } from '../ui/separator';
import { ButtonLoading } from './ButtonLoading';

interface FormModalProps {
    open: boolean;
    isDelete?: boolean;
    loading?: boolean;
    title?: string;
    description?: React.ReactNode;
    children?: React.ReactNode;
    submitText?: string;
    cancelText?: string;
    width?: string;
    onClose: () => void;
    onSubmit?: () => void;
}

const widthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
};

export function FormModal({
    open,
    isDelete = false,
    loading = false,
    title = 'Dialog',
    description,
    children,
    submitText,
    cancelText,
    width: widthProp,
    onClose,
    onSubmit,
}: FormModalProps) {
    const fallbackDescription =
        'Use this dialog to review and submit the provided content.';
    const { t } = useTranslation();

    // Handle width - support both predefined size strings and custom width classes
    let width = '';
    if (widthProp) {
        // Check if it's a predefined size
        if (widthProp in widthClasses) {
            width = widthClasses[widthProp as keyof typeof widthClasses];
        } else {
            // Custom width class
            width = widthProp;
        }
    }

    // Set default values with translation
    const finalSubmitText = submitText ?? t('common.save');
    const finalCancelText = cancelText ?? t('common.cancel');

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className={cn('sm:max-w-md', width)}>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription
                        className={
                            description
                                ? 'text-sm text-muted-foreground'
                                : 'sr-only'
                        }
                    >
                        {description ?? fallbackDescription}
                    </DialogDescription>
                </DialogHeader>
                <Separator orientation="horizontal" />
                <div className="max-h-[70vh] overflow-y-auto p-2">
                    {children}
                </div>
                <Separator orientation="horizontal" />

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={loading}
                    >
                        {finalCancelText}
                    </Button>

                    {onSubmit && (
                        <ButtonLoading
                            loading={loading}
                            label={
                                isDelete
                                    ? t('common.deleting')
                                    : t('common.saving')
                            }
                            className={
                                isDelete
                                    ? 'bg-red-600 text-white hover:bg-red-500'
                                    : ''
                            }
                            onClick={onSubmit}
                        >
                            {finalSubmitText}
                        </ButtonLoading>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
