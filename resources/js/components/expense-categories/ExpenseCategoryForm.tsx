import { forwardRef, useImperativeHandle, useState, useEffect } from 'react';
import { FormInput } from '@/components/common';
import { FieldGroup } from '@/components/ui/field';
import expenseCategoryService, { ExpenseCategory } from '@/lib/expenseCategoryService';
import { useTranslation } from '@/hooks/useTranslation';

export interface ExpenseCategoryFormRef {
    submit: () => Promise<boolean>;
    reset: () => void;
}

interface ExpenseCategoryFormProps {
    category?: ExpenseCategory | null;
    onSuccess?: () => void;
    onCancel?: () => void;
}

interface FormErrors {
    name?: Array<{ message: string }>;
    code?: Array<{ message: string }>;
    general?: Array<{ message: string }>;
}

export const ExpenseCategoryForm = forwardRef<ExpenseCategoryFormRef, ExpenseCategoryFormProps>(
    ({ category, onSuccess, onCancel }, ref) => {
        const { t } = useTranslation();
        const [formData, setFormData] = useState({
            name: '',
            code: '',
        });
        const [errors, setErrors] = useState<FormErrors>({});
        const [isSubmitting, setIsSubmitting] = useState(false);

        useEffect(() => {
            if (category) {
                setFormData({
                    name: category.name || '',
                    code: category.code || '',
                });
            } else {
                setFormData({
                    name: '',
                    code: '',
                });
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
                newErrors.name = [{ message: t('expenseCategories.nameRequired') }];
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
                    code: formData.code.trim() || undefined,
                };

                if (category) {
                    await expenseCategoryService.update(category.id, data);
                } else {
                    await expenseCategoryService.create(data);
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
                        general: [{ message: error.message || t('expenseCategories.saveFailed') }],
                    });
                }
                return false;
            } finally {
                setIsSubmitting(false);
            }
        };

        const reset = () => {
            setFormData({
                name: '',
                code: '',
            });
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
                    label={t('expenseCategories.name')}
                    placeholder={t('expenseCategories.namePlaceholder')}
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    error={errors.name}
                    required
                    disabled={isSubmitting}
                />

                <FormInput
                    id="code"
                    label={t('expenseCategories.code')}
                    placeholder={t('expenseCategories.codePlaceholder')}
                    value={formData.code}
                    onChange={(e) => handleInputChange('code', e.target.value)}
                    error={errors.code}
                    disabled={isSubmitting}
                    helper={t('expenseCategories.codeHelper')}
                />
            </FieldGroup>
        );
    }
);

ExpenseCategoryForm.displayName = 'ExpenseCategoryForm';

