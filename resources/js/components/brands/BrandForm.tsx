import { forwardRef, useImperativeHandle, useState, useEffect, useRef } from 'react';
import { FormInput, ImageCropper, ImageCropperRef } from '@/components/common';
import { FieldGroup } from '@/components/ui/field';
import brandService, { Brand } from '@/lib/brandService';
import { useTranslation } from '@/hooks/useTranslation';

export interface BrandFormRef {
    submit: () => Promise<boolean>;
    reset: () => void;
}

interface BrandFormProps {
    brand?: Brand | null;
    onSuccess?: () => void;
    onCancel?: () => void;
}

interface FormErrors {
    name?: Array<{ message: string }>;
    code?: Array<{ message: string }>;
    image?: Array<{ message: string }>;
    general?: Array<{ message: string }>;
}

export const BrandForm = forwardRef<BrandFormRef, BrandFormProps>(
    ({ brand, onSuccess, onCancel }, ref) => {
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
            if (brand) {
                setFormData({
                    name: brand.name || '',
                    code: brand.code || '',
                    image: brand.image || null,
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
        }, [brand]);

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
            if (!brand) {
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
                newErrors.name = [{ message: t('validation.required', { field: t('brands.name') }) }];
            }

            if (!formData.code.trim()) {
                newErrors.code = [{ message: t('validation.required', { field: t('brands.code') }) }];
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

                if (brand) {
                    await brandService.update(brand.id, data);
                } else {
                    await brandService.create(data);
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
                        general: [{ message: error.message || 'Failed to save brand' }],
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
                    label={t('brands.name')}
                    placeholder={t('brands.namePlaceholder', 'Enter brand name')}
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    error={errors.name}
                    required
                    disabled={isSubmitting}
                />

                <FormInput
                    id="code"
                    label={t('brands.code')}
                    placeholder={t('brands.codePlaceholder', 'Enter brand code')}
                    value={formData.code}
                    onChange={(e) => handleInputChange('code', e.target.value.toUpperCase())}
                    error={errors.code}
                    required
                    disabled={isSubmitting}
                    helper={t('brands.codeHelper', 'Unique identifier for this brand')}
                />

                <ImageCropper
                    ref={imageCropperRef}
                    label={t('brands.image')}
                    value={formData.image}
                    onChange={(base64) => setFormData(prev => ({ ...prev, image: base64 }))}
                    error={errors.image}
                    aspectRatio={1}
                    outputWidth={400}
                    outputHeight={400}
                    maxFileSize={5}
                    helper={t('brands.imageHelper', 'Square image, max 5MB')}
                />
            </FieldGroup>
        );
    }
);

BrandForm.displayName = 'BrandForm';

