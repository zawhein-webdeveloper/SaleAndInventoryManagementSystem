import { forwardRef, useImperativeHandle, useState, useEffect } from 'react';
import { FormInput, FormTextarea } from '@/components/common';
import { FieldGroup } from '@/components/ui/field';
import supplierService, { Supplier } from '@/lib/supplierService';
import { useTranslation } from '@/hooks/useTranslation';

export interface SupplierFormRef {
    submit: () => Promise<boolean>;
    reset: () => void;
}

interface SupplierFormProps {
    supplier?: Supplier | null;
    onSuccess?: () => void;
    onCancel?: () => void;
}

interface FormErrors {
    name?: Array<{ message: string }>;
    phone?: Array<{ message: string }>;
    company_name?: Array<{ message: string }>;
    address?: Array<{ message: string }>;
    payable_balance?: Array<{ message: string }>;
    general?: Array<{ message: string }>;
}

export const SupplierForm = forwardRef<SupplierFormRef, SupplierFormProps>(
    ({ supplier, onSuccess, onCancel }, ref) => {
        const { t } = useTranslation();
        const [formData, setFormData] = useState({
            name: '',
            phone: '',
            company_name: '',
            address: '',
            payable_balance: 0,
        });
        const [errors, setErrors] = useState<FormErrors>({});
        const [isSubmitting, setIsSubmitting] = useState(false);

        useEffect(() => {
            if (supplier) {
                setFormData({
                    name: supplier.name || '',
                    phone: supplier.phone || '',
                    company_name: supplier.company_name || '',
                    address: supplier.address || '',
                    payable_balance: supplier.payable_balance ?? 0,
                });
            } else {
                setFormData({
                    name: '',
                    phone: '',
                    company_name: '',
                    address: '',
                    payable_balance: 0,
                });
            }
            setErrors({});
        }, [supplier]);

        const handleInputChange = (field: string, value: string | number) => {
            setFormData((prev) => ({ ...prev, [field]: value }));
            if (errors[field as keyof FormErrors]) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors[field as keyof FormErrors];
                    return newErrors;
                });
            }
        };

        const validateForm = (): boolean => {
            const newErrors: FormErrors = {};

            if (!formData.name.trim()) {
                newErrors.name = [{ message: t('validation.required', { field: t('suppliers.name') }) }];
            }

            if (!formData.phone.trim()) {
                newErrors.phone = [{ message: t('validation.required', { field: t('suppliers.phone') }) }];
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
                    phone: formData.phone.trim(),
                    company_name: formData.company_name.trim() || undefined,
                    address: formData.address.trim() || undefined,
                    payable_balance: formData.payable_balance || 0,
                };

                if (supplier) {
                    await supplierService.update(supplier.id, data);
                } else {
                    await supplierService.create(data);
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
                        general: [{ message: error.message || 'Failed to save supplier' }],
                    });
                }
                return false;
            } finally {
                setIsSubmitting(false);
            }
        };

        const reset = () => {
            setFormData({ name: '', phone: '', company_name: '', address: '', payable_balance: 0 });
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
                    label={t('suppliers.name')}
                    placeholder={t('suppliers.namePlaceholder', 'Enter supplier name')}
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    error={errors.name}
                    required
                    disabled={isSubmitting}
                />

                <FormInput
                    id="phone"
                    label={t('suppliers.phone')}
                    placeholder={t('suppliers.phonePlaceholder', 'Enter phone number')}
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    error={errors.phone}
                    required
                    disabled={isSubmitting}
                />

                <FormInput
                    id="company_name"
                    label={t('suppliers.companyName')}
                    placeholder={t('suppliers.companyNamePlaceholder', 'Enter company name (optional)')}
                    value={formData.company_name}
                    onChange={(e) => handleInputChange('company_name', e.target.value)}
                    error={errors.company_name}
                    disabled={isSubmitting}
                />

                <FormTextarea
                    id="address"
                    label={t('suppliers.address')}
                    placeholder={t('suppliers.addressPlaceholder', 'Enter address (optional)')}
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    error={errors.address}
                    disabled={isSubmitting}
                    rows={3}
                />

                <FormInput
                    id="payable_balance"
                    type="number"
                    step="0.01"
                    min="0"
                    label={t('suppliers.payableBalance')}
                    placeholder={t('suppliers.payableBalancePlaceholder', 'Enter payable balance (default: 0.00)')}
                    value={formData.payable_balance === 0 ? '' : formData.payable_balance.toString()}
                    onChange={(e) => {
                        const numValue = e.target.value === '' ? 0 : parseFloat(e.target.value) || 0;
                        handleInputChange('payable_balance', numValue);
                    }}
                    error={errors.payable_balance}
                    disabled={isSubmitting}
                    helper={t('suppliers.payableBalanceHelper', 'Amount owed to this supplier')}
                />
            </FieldGroup>
        );
    }
);

SupplierForm.displayName = 'SupplierForm';

