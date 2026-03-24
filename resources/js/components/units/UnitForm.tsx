import { forwardRef, useImperativeHandle, useState, useEffect } from 'react';
import { FormInput } from '@/components/common';
import { FieldGroup } from '@/components/ui/field';
import unitService, { Unit } from '@/lib/unitService';
import { useTranslation } from '@/hooks/useTranslation';

export interface UnitFormRef {
    submit: () => Promise<boolean>;
    reset: () => void;
}

interface UnitFormProps {
    unit?: Unit | null;
    onSuccess?: () => void;
    onCancel?: () => void;
}

interface FormErrors {
    name?: Array<{ message: string }>;
    short_name?: Array<{ message: string }>;
    general?: Array<{ message: string }>;
}

export const UnitForm = forwardRef<UnitFormRef, UnitFormProps>(
    ({ unit, onSuccess, onCancel }, ref) => {
        const { t } = useTranslation();
        const [formData, setFormData] = useState({
            name: '',
            short_name: '',
        });
        const [errors, setErrors] = useState<FormErrors>({});
        const [isSubmitting, setIsSubmitting] = useState(false);

        useEffect(() => {
            if (unit) {
                setFormData({
                    name: unit.name || '',
                    short_name: unit.short_name || '',
                });
            } else {
                setFormData({
                    name: '',
                    short_name: '',
                });
            }
            setErrors({});
        }, [unit]);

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
            if (!unit) {
                const shortName = value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .substring(0, 10);
                handleInputChange('short_name', shortName);
            }
        };

        const validateForm = (): boolean => {
            const newErrors: FormErrors = {};

            if (!formData.name.trim()) {
                newErrors.name = [{ message: t('validation.required', { field: t('units.name') }) }];
            }

            if (!formData.short_name.trim()) {
                newErrors.short_name = [{ message: t('validation.required', { field: t('units.shortName') }) }];
            }

            if (formData.short_name.length > 10) {
                newErrors.short_name = [{ message: t('units.shortNameMaxLength') }];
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
                    short_name: formData.short_name.trim().toUpperCase(),
                };

                if (unit) {
                    await unitService.update(unit.id, data);
                } else {
                    await unitService.create(data);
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
                        general: [{ message: error.message || 'Failed to save unit' }],
                    });
                }
                return false;
            } finally {
                setIsSubmitting(false);
            }
        };

        const reset = () => {
            setFormData({ name: '', short_name: '' });
            setErrors({});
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
                    label={t('units.name')}
                    placeholder={t('units.namePlaceholder', 'Enter unit name')}
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    error={errors.name}
                    required
                    disabled={isSubmitting}
                />

                <FormInput
                    id="short_name"
                    label={t('units.shortName')}
                    placeholder={t('units.shortNamePlaceholder', 'Enter short name')}
                    value={formData.short_name}
                    onChange={(e) => handleInputChange('short_name', e.target.value.toUpperCase())}
                    error={errors.short_name}
                    required
                    disabled={isSubmitting}
                    helper={t('units.shortNameHelper', 'Short abbreviation (max 10 characters)')}
                    maxLength={10}
                />
            </FieldGroup>
        );
    }
);

UnitForm.displayName = 'UnitForm';

