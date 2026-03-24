import { forwardRef, useImperativeHandle, useState, useEffect, useRef } from 'react';
import { FormInput, ImageCropper, ImageCropperRef } from '@/components/common';
import { FieldGroup } from '@/components/ui/field';
import categoryService, { Category } from '@/lib/categoryService';
import { useTranslation } from '@/hooks/useTranslation';

export interface CategoryFormRef {
    submit: () => Promise<boolean>;
    reset: () => void;
}

interface CategoryFormProps {
    category?: Category | null;
    onSuccess?: () => void;
    onCancel?: () => void;
}

interface FormErrors {
    name?: Array<{ message: string }>;
    code?: Array<{ message: string }>;
    image?: Array<{ message: string }>;
    general?: Array<{ message: string }>;
}

export const CategoryForm = forwardRef<CategoryFormRef, CategoryFormProps>(
    ({ category, onSuccess, onCancel }, ref) => {
        const { t } = useTranslation();
        const imageCropperRef = useRef<ImageCropperRef>(null);
        const [formData, setFormData] = useState({
            name: '',
            code: '',
            image: '' as string | null,
        });
        const [errors, setErrors] = useState<FormErrors>({});
        const [isSubmitting, setIsSubmitting] = useState(false);

        useEffect(() => {
            if (category) {
                setFormData({
                    name: category.name || '',
                    code: category.code || '',
                    image: category.image || null,
                });
            } else {
                setFormData({
                    name: '',
                    code: '',
                    image: null,
                });
                imageCropperRef.current?.reset();
            }
            setErrors({});
        }, [category]);

        const handleInputChange = (field: string, value: string) => {
            setFormData((prev) => ({ ...prev, [field]: value }));
            if (errors[field as keyof FormErrors]) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors[field as keyof FormErrors];
                    return newErrors;
                });
            }
        };

        const handleNameChange = (value: string) => {
            handleInputChange('name', value);
            if (!category) {
                const code = value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .substring(0, 10);
                handleInputChange('code', code);
            }
        };

        const validateForm = (): boolean => {
            const newErrors: FormErrors = {};

            if (!formData.name.trim()) {
                newErrors.name = [{ message: t('validation.required', { field: t('categories.name') }) }];
            }

            if (!formData.code.trim()) {
                newErrors.code = [{ message: t('validation.required', { field: t('categories.code') }) }];
            }

            setErrors(newErrors);
            return Object.keys(newErrors).length === 0;
        };

        const handleSubmit = async (): Promise<boolean> => {
            if (!validateForm()) return false;

            setIsSubmitting(true);
            try {
                const data = {
                    name: formData.name.trim(),
                    code: formData.code.trim(),
                    image: formData.image || undefined,
                };

                if (category) {
                    await categoryService.update(category.id, data);
                } else {
                    await categoryService.create(data);
                }

                onSuccess?.();
                return true;
            } catch (error: any) {
                if (error.errors) {
                    const formattedErrors: FormErrors = {};
                    Object.entries(error.errors).forEach(([key, messages]) => {
                        formattedErrors[key as keyof FormErrors] = (messages as string[]).map(
                            (msg) => ({ message: msg })
                        );
                    });
                    setErrors(formattedErrors);
                } else {
                    setErrors({
                        general: [{ message: error.message || 'Failed to save category' }],
                    });
                }
                return false;
            } finally {
                setIsSubmitting(false);
            }
        };

        const reset = () => {
            setFormData({ name: '', code: '', image: null });
            setErrors({});
            imageCropperRef.current?.reset();
        };

        useImperativeHandle(ref, () => ({
            submit: handleSubmit,
            reset,
        }));

        return (
            <FieldGroup className="space-y-4">
                {errors.general && (
                    <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                        {errors.general[0]?.message}
                    </div>
                )}

                <FormInput
                    id="name"
                    label={t('categories.name')}
                    placeholder={t('categories.namePlaceholder', 'Enter category name')}
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    error={errors.name}
                    required
                    disabled={isSubmitting}
                />

                <FormInput
                    id="code"
                    label={t('categories.code')}
                    placeholder={t('categories.codePlaceholder', 'Enter category code')}
                    value={formData.code}
                    onChange={(e) => handleInputChange('code', e.target.value.toUpperCase())}
                    error={errors.code}
                    required
                    disabled={isSubmitting}
                    helper={t('categories.codeHelper', 'Unique identifier for this category')}
                />

                <ImageCropper
                    ref={imageCropperRef}
                    label={t('categories.image')}
                    value={formData.image}
                    onChange={(base64) => setFormData(prev => ({ ...prev, image: base64 }))}
                    error={errors.image}
                    aspectRatio={1}
                    outputWidth={400}
                    outputHeight={400}
                    maxFileSize={5}
                    helper={t('categories.imageHelper', 'Square image, max 5MB')}
                />
            </FieldGroup>
        );
    }
);

CategoryForm.displayName = 'CategoryForm';

