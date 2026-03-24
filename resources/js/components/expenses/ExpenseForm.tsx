import { forwardRef, useImperativeHandle, useState, useEffect } from 'react';
import { FormDatePicker, FormInput, FormSelect, FormTextarea } from '@/components/common';
import { FieldGroup } from '@/components/ui/field';
import expenseService, { Expense, CreateExpenseData } from '@/lib/expenseService';
import expenseCategoryService from '@/lib/expenseCategoryService';
import warehouseService from '@/lib/warehouseService';
import { useTranslation } from '@/hooks/useTranslation';

export interface ExpenseFormRef {
    submit: () => Promise<boolean>;
    reset: () => void;
}

interface ExpenseFormProps {
    expense?: Expense | null;
    onSuccess?: () => void;
    onCancel?: () => void;
}

interface FormErrors {
    warehouse_id?: Array<{ message: string }>;
    expense_category_id?: Array<{ message: string }>;
    amount?: Array<{ message: string }>;
    date?: Array<{ message: string }>;
    note?: Array<{ message: string }>;
    general?: Array<{ message: string }>;
}

export const ExpenseForm = forwardRef<ExpenseFormRef, ExpenseFormProps>(
    ({ expense, onSuccess, onCancel }, ref) => {
        const { t } = useTranslation();
        const [formData, setFormData] = useState<CreateExpenseData>({
            warehouse_id: 0,
            expense_category_id: 0,
            amount: 0,
            date: new Date().toISOString().split('T')[0],
            note: '',
        });
        const [errors, setErrors] = useState<FormErrors>({});
        const [isSubmitting, setIsSubmitting] = useState(false);
        const [warehouses, setWarehouses] = useState<Array<{ id: number; name: string }>>([]);
        const [categories, setCategories] = useState<Array<{ id: number; name: string; code?: string | null }>>([]);
        const [loadingData, setLoadingData] = useState(true);

        useEffect(() => {
            loadInitialData();
        }, []);

        useEffect(() => {
            if (expense) {
                setFormData({
                    warehouse_id: expense.warehouse_id,
                    expense_category_id: expense.expense_category_id,
                    amount: expense.amount,
                    date: expense.date,
                    note: expense.note || '',
                });
            } else {
                setFormData({
                    warehouse_id: 0,
                    expense_category_id: 0,
                    amount: 0,
                    date: new Date().toISOString().split('T')[0],
                    note: '',
                });
            }
            setErrors({});
        }, [expense]);

        const loadInitialData = async () => {
            try {
                const [warehousesRes, categoriesRes] = await Promise.all([
                    warehouseService.all(),
                    expenseCategoryService.all(),
                ]);

                if (warehousesRes.success && warehousesRes.data) {
                    setWarehouses(warehousesRes.data);
                }
                if (categoriesRes.success && categoriesRes.data) {
                    setCategories(categoriesRes.data);
                }
            } catch (error) {
                console.error('Failed to load initial data:', error);
            } finally {
                setLoadingData(false);
            }
        };

        const handleInputChange = (field: string, value: any) => {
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

            if (!formData.warehouse_id) {
                newErrors.warehouse_id = [{ message: t('expenses.validation.warehouseRequired') }];
            }

            if (!formData.expense_category_id) {
                newErrors.expense_category_id = [{ message: t('expenses.validation.categoryRequired') }];
            }

            if (!formData.amount || formData.amount <= 0) {
                newErrors.amount = [{ message: t('expenses.validation.amountPositive') }];
            }

            if (!formData.date) {
                newErrors.date = [{ message: t('expenses.validation.dateRequired') }];
            }

            setErrors(newErrors);
            return Object.keys(newErrors).length === 0;
        };

        const handleSubmit = async (): Promise<boolean> => {
            if (!validateForm()) return false;

            setIsSubmitting(true);
            try {
                const data: CreateExpenseData = {
                    warehouse_id: formData.warehouse_id,
                    expense_category_id: formData.expense_category_id,
                    amount: formData.amount,
                    date: formData.date,
                    note: formData.note || undefined,
                };

                if (expense) {
                    await expenseService.update(expense.id, data);
                } else {
                    await expenseService.create(data);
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
                        general: [{ message: error.message || t('expenses.validation.saveFailed') }],
                    });
                }
                return false;
            } finally {
                setIsSubmitting(false);
            }
        };

        const reset = () => {
            setFormData({
                warehouse_id: 0,
                expense_category_id: 0,
                amount: 0,
                date: new Date().toISOString().split('T')[0],
                note: '',
            });
            setErrors({});
        };

        useImperativeHandle(ref, () => ({
            submit: handleSubmit,
            reset,
        }));

        if (loadingData) {
            return <div className="text-center py-8">{t('expenses.loadingForm')}</div>;
        }

        return (
            <FieldGroup className="space-y-4">
                {errors.general && (
                    <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                        {errors.general[0]?.message}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormSelect
                        label={t('reports.filters.warehouse')}
                        value={formData.warehouse_id.toString()}
                        onValueChange={(value) => handleInputChange('warehouse_id', parseInt(value))}
                        options={warehouses.map((w) => ({ value: w.id.toString(), label: w.name }))}
                        error={errors.warehouse_id}
                        required
                        disabled={isSubmitting}
                        placeholder={t('expenses.selectWarehouse')}
                    />

                    <FormSelect
                        label={t('expenses.expenseCategory')}
                        value={formData.expense_category_id.toString()}
                        onValueChange={(value) => handleInputChange('expense_category_id', parseInt(value))}
                        options={categories.map((c) => ({
                            value: c.id.toString(),
                            label: c.code ? `${c.name} (${c.code})` : c.name,
                        }))}
                        error={errors.expense_category_id}
                        required
                        disabled={isSubmitting}
                        placeholder={t('expenses.selectCategory')}
                    />

                    <FormInput
                        id="amount"
                        type="number"
                        step="0.01"
                        label={t('expenses.amount')}
                        value={formData.amount.toString()}
                        onChange={(e) => handleInputChange('amount', parseFloat(e.target.value) || 0)}
                        error={errors.amount}
                        required
                        disabled={isSubmitting}
                        min="0"
                    />

                    <FormDatePicker
                        id="date"
                        label={t('expenses.date')}
                        value={formData.date}
                        onChange={(v) => handleInputChange('date', v)}
                        error={errors.date}
                        required
                        disabled={isSubmitting}
                    />
                </div>

                <FormTextarea
                    id="note"
                    label={t('expenses.noteOptional')}
                    placeholder={t('expenses.notePlaceholder')}
                    value={formData.note || ''}
                    onChange={(e) => handleInputChange('note', e.target.value)}
                    error={errors.note}
                    disabled={isSubmitting}
                    rows={3}
                />
            </FieldGroup>
        );
    }
);

ExpenseForm.displayName = 'ExpenseForm';

