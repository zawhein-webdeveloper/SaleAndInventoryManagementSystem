import { forwardRef, useImperativeHandle, useState, useEffect } from 'react';
import { FormDatePicker, FormInput, FormSelect, FormTextarea } from '@/components/common';
import { FieldGroup } from '@/components/ui/field';
import { FormButton } from '@/components/common';
import purchaseService, { PurchaseItem, CreatePurchaseData, ItemExpense, Purchase } from '@/lib/purchaseService';
import supplierService from '@/lib/supplierService';
import warehouseService from '@/lib/warehouseService';
import productService from '@/lib/productService';
import expenseCategoryService from '@/lib/expenseCategoryService';
import { Plus, Trash2, Percent } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { formatCurrency } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';

export interface PurchaseFormRef {
    submit: () => Promise<boolean>;
    reset: () => void;
}

interface PurchaseFormProps {
    purchase?: Purchase | null;
    onSuccess?: () => void;
    onCancel?: () => void;
}

interface FormItem extends PurchaseItem {
    expenses?: ItemExpense[];
}

interface FormErrors {
    warehouse_id?: Array<{ message: string }>;
    supplier_id?: Array<{ message: string }>;
    date?: Array<{ message: string }>;
    reference_no?: Array<{ message: string }>;
    discount?: Array<{ message: string }>;
    paid_amount?: Array<{ message: string }>;
    note?: Array<{ message: string }>;
    items?: Array<{ message: string }>;
    general?: Array<{ message: string }>;
    [key: string]: Array<{ message: string }> | undefined;
}

const getInitialFormData = (): CreatePurchaseData & { items: FormItem[]; include_expenses_in_product_cost: boolean } => ({
    warehouse_id: 0,
    supplier_id: 0,
    date: new Date().toISOString().split('T')[0],
    reference_no: '',
    discount: 0,
    paid_amount: 0,
    status: 1,
    note: '',
    items: [],
    include_expenses_in_product_cost: true,
});

export const PurchaseForm = forwardRef<PurchaseFormRef, PurchaseFormProps>(
    ({ purchase: initialPurchase, onSuccess, onCancel }, ref) => {
        const { t } = useTranslation();
        const [formData, setFormData] = useState<CreatePurchaseData & { items: FormItem[]; include_expenses_in_product_cost: boolean }>(getInitialFormData);
        const [errors, setErrors] = useState<FormErrors>({});
        const [isSubmitting, setIsSubmitting] = useState(false);
        const [warehouses, setWarehouses] = useState<Array<{ id: number; name: string }>>([]);
        const [suppliers, setSuppliers] = useState<Array<{ id: number; name: string }>>([]);
        const [products, setProducts] = useState<Array<{ id: number; name: string; code: string; cost_price: number; sale_price: number }>>([]);
        const [expenseCategories, setExpenseCategories] = useState<Array<{ id: number; name: string; code?: string | null }>>([]);
        const [loadingData, setLoadingData] = useState(true);

        useEffect(() => {
            loadInitialData();
        }, []);

        useEffect(() => {
            if (initialPurchase) {
                const expensesList = initialPurchase.expenses ?? [];

                const items: FormItem[] = (initialPurchase.items ?? []).map((item) => {
                    const productTotal = (item.quantity ?? 0) * (item.net_unit_cost ?? 0);
                    const qty = item.quantity ?? 0;
                    const itemExpenses: ItemExpense[] = expensesList
                        .filter((e) => e.product_id === item.product_id)
                        .map((e) => {
                            const amt = Number(e.amount ?? 0);
                            return {
                                expense_category_id: e.expense_category_id,
                                amount: qty > 0 ? amt / qty : amt,
                                note: e.note ?? undefined,
                            };
                        });
                    const prod = item.product;
                    return {
                        product_id: item.product_id,
                        quantity: item.quantity ?? 0,
                        net_unit_cost: item.net_unit_cost ?? 0,
                        sale_price: prod?.sale_price != null ? Number(prod.sale_price) : undefined,
                        total: productTotal,
                        allocated_expense: item.allocated_expense ?? 0,
                        expenses: itemExpenses,
                    };
                });

                setFormData({
                    warehouse_id: initialPurchase.warehouse_id,
                    supplier_id: initialPurchase.supplier_id,
                    date: initialPurchase.date?.split('T')[0] ?? new Date().toISOString().split('T')[0],
                    reference_no: initialPurchase.reference_no ?? '',
                    discount: initialPurchase.discount ?? 0,
                    paid_amount: initialPurchase.paid_amount ?? 0,
                    status: initialPurchase.status ?? 1,
                    note: initialPurchase.note ?? '',
                    items,
                    include_expenses_in_product_cost: initialPurchase.include_expenses_in_product_cost ?? true,
                });
            } else {
                setFormData(getInitialFormData());
            }
            setErrors({});
        }, [initialPurchase]);

        const loadInitialData = async () => {
            try {
                const [warehousesRes, suppliersRes, productsRes, categoriesRes] = await Promise.all([
                    warehouseService.all(),
                    supplierService.all(),
                    productService.all(),
                    expenseCategoryService.all(),
                ]);
                if (warehousesRes.success && warehousesRes.data) setWarehouses(warehousesRes.data);
                if (suppliersRes.success && suppliersRes.data) setSuppliers(suppliersRes.data);
                if (productsRes.success && productsRes.data) setProducts(productsRes.data);
                if (categoriesRes.success && categoriesRes.data) setExpenseCategories(categoriesRes.data);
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
                    const next = { ...prev };
                    delete next[field as keyof FormErrors];
                    return next;
                });
            }
        };

        const addItem = () => {
            setFormData((prev) => ({
                ...prev,
                items: [
                    ...prev.items,
                    { product_id: 0, quantity: 1, net_unit_cost: 0, sale_price: undefined, expenses: [] },
                ],
            }));
        };

        const removeItem = (index: number) => {
            setFormData((prev) => ({
                ...prev,
                items: prev.items.filter((_, i) => i !== index),
            }));
        };

        const addItemExpense = (itemIndex: number) => {
            setFormData((prev) => {
                const items = [...prev.items];
                const item = items[itemIndex];
                const expenses = item.expenses ?? [];
                items[itemIndex] = {
                    ...item,
                    expenses: [...expenses, { expense_category_id: 0, amount: 0 }],
                };
                return { ...prev, items };
            });
        };

        const removeItemExpense = (itemIndex: number, expenseIndex: number) => {
            setFormData((prev) => {
                const items = [...prev.items];
                const expenses = (items[itemIndex].expenses ?? []).filter((_, i) => i !== expenseIndex);
                items[itemIndex] = { ...items[itemIndex], expenses };
                return { ...prev, items };
            });
        };

        const updateItemExpense = (itemIndex: number, expenseIndex: number, field: keyof ItemExpense, value: any) => {
            setFormData((prev) => {
                const items = [...prev.items];
                const expenses = [...(items[itemIndex].expenses ?? [])];
                expenses[expenseIndex] = { ...expenses[expenseIndex], [field]: value };
                items[itemIndex] = { ...items[itemIndex], expenses };
                return { ...prev, items };
            });
        };

        const fetchLatestCostPrice = async (productId: number): Promise<number> => {
            try {
                const res = await productService.getPriceHistory(productId, { per_page: 1 });
                const latest = res.data?.[0];
                if (latest?.new_cost_price != null) {
                    return parseFloat(String(latest.new_cost_price));
                }
            } catch {
                // Fall through to product.cost_price
            }
            const product = products.find((p) => p.id === productId);
            return product?.cost_price ?? 0;
        };

        const updateItem = (index: number, field: keyof PurchaseItem, value: any) => {
            setFormData((prev) => {
                const items = [...prev.items];
                items[index] = { ...items[index], [field]: value };

                if (field === 'quantity' || field === 'net_unit_cost') {
                    const qty = Number(field === 'quantity' ? value : (items[index].quantity ?? 0));
                    const cost = Number(field === 'net_unit_cost' ? value : (items[index].net_unit_cost ?? 0));
                    items[index].total = qty * cost;
                }
                if (field === 'product_id' && value) {
                    const product = products.find((p) => p.id === value);
                    const fallbackCost = Number(product?.cost_price ?? 0);
                    items[index].net_unit_cost = fallbackCost;
                    items[index].sale_price = product?.sale_price != null ? Number(product.sale_price) : undefined;
                    items[index].total = Number(items[index].quantity ?? 0) * fallbackCost;
                    fetchLatestCostPrice(value).then((costPrice) => {
                        setFormData((prev) => {
                            const next = { ...prev };
                            const item = next.items[index];
                            if (item && item.product_id === value && item.net_unit_cost === fallbackCost) {
                                next.items = [...next.items];
                                next.items[index] = { ...item, net_unit_cost: costPrice, total: Number(item.quantity ?? 0) * costPrice };
                            }
                            return next;
                        });
                    });
                }
                return { ...prev, items };
            });
        };

        const toNum = (v: unknown): number => (v === '' || v == null) ? 0 : Number(v);

        const getItemProductTotal = (item: FormItem) =>
            toNum(item.quantity) * toNum(item.net_unit_cost);

        const getItemExpenseTotal = (item: FormItem) => {
            const sum = (item.expenses ?? []).reduce((s, e) => s + toNum(e.amount), 0);
            return sum * toNum(item.quantity);
        };

        const getItemTotal = (item: FormItem) => getItemProductTotal(item) + getItemExpenseTotal(item);

        const calculateTotals = () => {
            const itemsSubtotal = formData.items.reduce((sum, item) => sum + getItemTotal(item), 0);
            const subtotal = itemsSubtotal;
            const discount = toNum(formData.discount);
            const grandTotal = subtotal - discount;
            const paidAmount = toNum(formData.paid_amount);
            const dueAmount = grandTotal - paidAmount;
            return { subtotal, discount, grandTotal, paidAmount, dueAmount };
        };

        const fillPaidAmount = () => {
            const { grandTotal } = calculateTotals();
            handleInputChange('paid_amount', grandTotal);
        };

        const validateForm = (): boolean => {
            const newErrors: FormErrors = {};
            if (!formData.warehouse_id) newErrors.warehouse_id = [{ message: t('purchases.validation.warehouseRequired', 'Warehouse is required') }];
            if (!formData.supplier_id) newErrors.supplier_id = [{ message: t('purchases.validation.supplierRequired', 'Supplier is required') }];
            if (!formData.date) newErrors.date = [{ message: t('purchases.validation.dateRequired', 'Date is required') }];
            if (formData.items.length === 0) newErrors.items = [{ message: t('purchases.validation.itemRequired', 'At least one item is required') }];

            formData.items.forEach((item, index) => {
                if (!item.product_id) newErrors[`items.${index}.product_id`] = [{ message: t('purchases.validation.productRequired', 'Product is required') }];
                if (!item.quantity || item.quantity < 1) newErrors[`items.${index}.quantity`] = [{ message: t('purchases.validation.quantityMin', 'Quantity must be at least 1') }];
                if (!item.net_unit_cost || item.net_unit_cost <= 0) newErrors[`items.${index}.net_unit_cost`] = [{ message: t('purchases.validation.costMin', 'Unit cost must be greater than 0') }];
            });
            setErrors(newErrors);
            return Object.keys(newErrors).length === 0;
        };

        const handleSubmit = async (): Promise<boolean> => {
            if (!validateForm()) return false;
            setIsSubmitting(true);
            try {
                const expenses: Array<{ expense_category_id: number; amount: number; note?: string; product_id?: number }> = [];

                formData.items.forEach((item) => {
                    const qty = toNum(item.quantity);
                    (item.expenses ?? [])
                        .filter((e) => e.expense_category_id && (e.amount ?? 0) > 0)
                        .forEach((e) => {
                            expenses.push({
                                expense_category_id: e.expense_category_id,
                                amount: toNum(e.amount) * qty,
                                note: e.note,
                                product_id: item.product_id,
                            });
                        });
                });

                const { include_expenses_in_product_cost, ...rest } = formData;
                const submitData: CreatePurchaseData = {
                    ...rest,
                    items: formData.items.map(({ product_id, quantity, net_unit_cost, sale_price }) => ({
                        product_id,
                        quantity,
                        net_unit_cost,
                        ...(sale_price != null ? { sale_price: toNum(sale_price) } : {}),
                    })),
                    expenses: expenses.length > 0 ? expenses : undefined,
                    include_expenses_in_product_cost,
                };
                if (initialPurchase?.id) {
                    await purchaseService.update(initialPurchase.id, submitData);
                } else {
                    await purchaseService.create(submitData);
                }
                onSuccess?.();
                return true;
            } catch (error: any) {
                if (error.errors) {
                    const formatted: FormErrors = {};
                    Object.entries(error.errors).forEach(([k, v]) => {
                        formatted[k] = (v as string[]).map((msg) => ({ message: msg }));
                    });
                    setErrors(formatted);
                } else {
                    setErrors({ general: [{ message: error.message || t('purchases.validation.failedToCreate', 'Failed to create purchase') }] });
                }
                return false;
            } finally {
                setIsSubmitting(false);
            }
        };

        const reset = () => {
            setFormData(getInitialFormData());
            setErrors({});
        };

        useImperativeHandle(ref, () => ({ submit: handleSubmit, reset }));

        const { subtotal, discount, grandTotal, paidAmount, dueAmount } = calculateTotals();

        if (loadingData) return <div className="text-center py-8">{t('common.loading', 'Loading...')}</div>;

        return (
            <FieldGroup className="space-y-6">
                {errors.general && (
                    <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                        {errors.general[0]?.message}
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormSelect
                        label={t('purchases.warehouse', 'Warehouse')}
                        value={formData.warehouse_id.toString()}
                        onValueChange={(v) => handleInputChange('warehouse_id', parseInt(v))}
                        options={warehouses.map((w) => ({ value: w.id.toString(), label: w.name }))}
                        error={errors.warehouse_id}
                        required
                        disabled={isSubmitting}
                        placeholder={t('purchases.selectWarehouse', 'Select warehouse')}
                    />
                    <FormSelect
                        label={t('purchases.supplier', 'Supplier')}
                        value={formData.supplier_id.toString()}
                        onValueChange={(v) => handleInputChange('supplier_id', parseInt(v))}
                        options={suppliers.map((s) => ({ value: s.id.toString(), label: s.name }))}
                        error={errors.supplier_id}
                        required
                        disabled={isSubmitting}
                        placeholder={t('purchases.selectSupplier', 'Select supplier')}
                    />
                    <FormDatePicker
                        id="date"
                        label={t('purchases.purchaseDate', 'Purchase Date')}
                        value={formData.date}
                        onChange={(v) => handleInputChange('date', v)}
                        error={errors.date}
                        required
                        disabled={isSubmitting}
                    />
                    <FormInput
                        id="reference_no"
                        label={t('purchases.referenceNo', 'Reference No')}
                        placeholder={t('purchases.autoGeneratedPlaceholder', 'Auto-generated if left empty')}
                        value={formData.reference_no}
                        onChange={(e) => handleInputChange('reference_no', e.target.value)}
                        error={errors.reference_no}
                        disabled={isSubmitting}
                    />
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle>{t('purchases.purchaseItems', 'Purchase Items')}</CardTitle>
                            <FormButton type="button" variant="outline" size="sm" onClick={addItem} disabled={isSubmitting}>
                                <Plus className="size-4 mr-2" />
                                {t('purchases.addItem', 'Add Item')}
                            </FormButton>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {formData.items.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                {t('purchases.noItems', 'No items added. Click "Add Item" to start.')}
                            </div>
                        ) : (
                            formData.items.map((item, itemIndex) => (
                                <Card key={itemIndex} className="p-4">
                                    <div className="flex items-start justify-between mb-4">
                                        <h4 className="font-semibold">{t('purchases.item', 'Item')} {itemIndex + 1}</h4>
                                        <div className="flex gap-2">
                                            <FormButton
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => addItemExpense(itemIndex)}
                                                disabled={isSubmitting}
                                                title={t('purchases.productExpenseTip', 'Add expense for this product only (e.g. repair, damage)')}
                                            >
                                                <Percent className="size-4 mr-1" />
                                                {t('purchases.addProductExpense', 'Add Product Expense')}
                                            </FormButton>
                                            <FormButton
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeItem(itemIndex)}
                                                disabled={isSubmitting}
                                            >
                                                <Trash2 className="size-4 text-destructive" />
                                            </FormButton>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                                        <FormSelect
                                            label={t('purchases.product', 'Product')}
                                            value={(item.product_id ?? 0).toString()}
                                            onValueChange={(v) => updateItem(itemIndex, 'product_id', parseInt(v))}
                                            options={products.map((p) => ({ value: p.id.toString(), label: `${p.name} (${p.code})` }))}
                                            error={errors[`items.${itemIndex}.product_id`]}
                                            required
                                            disabled={isSubmitting}
                                            placeholder={t('purchases.selectProduct', 'Select product')}
                                        />
                                        <FormInput
                                            id={`quantity-${itemIndex}`}
                                            type="number"
                                            label={t('purchases.quantity', 'Quantity')}
                                            value={(item.quantity ?? 0).toString()}
                                            onChange={(e) => updateItem(itemIndex, 'quantity', parseInt(e.target.value) || 0)}
                                            error={errors[`items.${itemIndex}.quantity`]}
                                            required
                                            disabled={isSubmitting}
                                            min="1"
                                        />
                                        <FormInput
                                            id={`cost-${itemIndex}`}
                                            type="number"
                                            step="0.01"
                                            label={t('purchases.unitCost', 'Unit Cost')}
                                            value={(item.net_unit_cost ?? 0).toString()}
                                            onChange={(e) => updateItem(itemIndex, 'net_unit_cost', parseFloat(e.target.value) || 0)}
                                            error={errors[`items.${itemIndex}.net_unit_cost`]}
                                            required
                                            disabled={isSubmitting}
                                            min="0"
                                        />
                                        <FormInput
                                            id={`sale-price-${itemIndex}`}
                                            type="number"
                                            step="0.01"
                                            label={t('purchases.salePrice', 'Sale price')}
                                            value={item.sale_price != null ? String(item.sale_price) : ''}
                                            onChange={(e) => {
                                                const v = e.target.value;
                                                updateItem(itemIndex, 'sale_price', v === '' ? undefined : parseFloat(v) || 0);
                                            }}
                                            error={errors[`items.${itemIndex}.sale_price`]}
                                            disabled={isSubmitting || !item.product_id}
                                            min="0"
                                            placeholder={t('purchases.salePricePlaceholder', 'Updates product on save')}
                                        />
                                    </div>
                                    <p className="text-xs text-muted-foreground -mt-2">
                                        {t(
                                            'purchases.salePriceHint',
                                            'Sale price is saved to the product when you submit this purchase (same time as cost update).'
                                        )}
                                    </p>

                                    {(item.expenses ?? []).length > 0 && (
                                        <div className="mt-4 pt-4 border-t space-y-2">
                                            <p className="text-sm font-medium text-muted-foreground">{t('purchases.expenses', 'Expenses')}</p>
                                            {(item.expenses ?? []).map((expense, expenseIndex) => (
                                                <div key={expenseIndex} className="flex flex-wrap items-end gap-2 p-2 rounded bg-muted/50">
                                                    <div className="min-w-[140px]">
                                                        <FormSelect
                                                            label=""
                                                            value={(expense.expense_category_id ?? 0).toString()}
                                                            onValueChange={(v) => updateItemExpense(itemIndex, expenseIndex, 'expense_category_id', parseInt(v))}
                                                            options={expenseCategories.map((c) => ({
                                                                value: c.id.toString(),
                                                                label: c.code ? `${c.name} (${c.code})` : c.name,
                                                            }))}
                                                            disabled={isSubmitting}
                                                            placeholder={t('purchases.category', 'Category')}
                                                        />
                                                    </div>
                                                    <FormInput
                                                        type="number"
                                                        step="0.01"
                                                        placeholder={t('purchases.perUnit', 'Per unit')}
                                                        value={(expense.amount ?? 0).toString()}
                                                        onChange={(e) => updateItemExpense(itemIndex, expenseIndex, 'amount', parseFloat(e.target.value) || 0)}
                                                        disabled={isSubmitting}
                                                        min="0"
                                                        className="w-24"
                                                        title={t('purchases.amountPerUnitTip', 'Amount per unit (× quantity)')}
                                                    />
                                                    <FormInput
                                                        placeholder={t('purchases.note', 'Note')}
                                                        value={expense.note || ''}
                                                        onChange={(e) => updateItemExpense(itemIndex, expenseIndex, 'note', e.target.value)}
                                                        disabled={isSubmitting}
                                                        className="flex-1 min-w-[100px]"
                                                    />
                                                    <FormButton
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => removeItemExpense(itemIndex, expenseIndex)}
                                                        disabled={isSubmitting}
                                                    >
                                                        <Trash2 className="size-4 text-destructive" />
                                                    </FormButton>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="mt-2 text-sm">
                                        <span className="text-muted-foreground">
                                            {t('purchases.subtotal', 'Subtotal')}: {formatCurrency(getItemProductTotal(item))}
                                            {(item.expenses ?? []).length > 0 && (
                                                <> + {t('purchases.expenses', 'Expense')} (×{item.quantity ?? 0}): {formatCurrency(getItemExpenseTotal(item))}</>
                                            )}
                                        </span>
                                        <span className="font-semibold ml-2">
                                            {t('purchases.total', 'Total')}: {formatCurrency(getItemTotal(item))}
                                        </span>
                                    </div>
                                </Card>
                            ))
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>{t('purchases.purchaseSummary', 'Purchase Summary')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <div className="flex items-center gap-3 pb-2">
                            <Switch
                                id="include_expenses_in_product_cost"
                                checked={formData.include_expenses_in_product_cost}
                                onCheckedChange={(checked) => handleInputChange('include_expenses_in_product_cost', checked)}
                                disabled={isSubmitting}
                            />
                            <Label htmlFor="include_expenses_in_product_cost" className="text-sm cursor-pointer">
                                {t('purchases.includeExpensesInCost', 'Include expenses in product cost price')}
                            </Label>
                        </div>
                        <p className="text-xs text-muted-foreground -mt-1 pb-2">
                            {t('purchases.includeExpensesTip', 'When enabled, item expenses will be added to product cost price for profit calculation')}
                        </p>
                        <div className="flex justify-between">
                            <span>{t('purchases.subtotalWithExpenses', 'Subtotal (incl. expenses)')}:</span>
                            <span>{formatCurrency(subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span>{t('purchases.discount', 'Discount')}:</span>
                            <FormInput
                                id="discount"
                                type="number"
                                step="0.01"
                                value={formData.discount?.toString() || '0'}
                                onChange={(e) => handleInputChange('discount', parseFloat(e.target.value) || 0)}
                                error={errors.discount}
                                disabled={isSubmitting}
                                className="w-32"
                                min="0"
                            />
                        </div>
                        <div className="flex justify-between font-semibold text-lg">
                            <span>{t('purchases.grandTotal', 'Grand Total')}:</span>
                            <span>{formatCurrency(grandTotal)}</span>
                        </div>
                        <div className="flex justify-between items-center gap-2">
                            <span>{t('purchases.paidAmount', 'Paid Amount')}:</span>
                            <div className="flex items-center gap-2">
                                <FormButton
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={fillPaidAmount}
                                    disabled={isSubmitting}
                                >
                                    {t('purchases.payFull', 'Pay Full')}
                                </FormButton>
                                <FormInput
                                    id="paid_amount"
                                    type="number"
                                    step="0.01"
                                    value={formData.paid_amount?.toString() || '0'}
                                    onChange={(e) => handleInputChange('paid_amount', parseFloat(e.target.value) || 0)}
                                    error={errors.paid_amount}
                                    disabled={isSubmitting}
                                    className="w-32"
                                    min="0"
                                    max={grandTotal}
                                />
                            </div>
                        </div>
                        {dueAmount > 0 && (
                            <div className="flex justify-between text-destructive font-semibold">
                                <span>{t('purchases.dueAmount', 'Due Amount')}:</span>
                                <span>{formatCurrency(dueAmount)}</span>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <FormTextarea
                    id="note"
                    label={t('purchases.noteOptional', 'Note (Optional)')}
                    placeholder={t('purchases.additionalNotesPlaceholder', 'Additional notes about this purchase')}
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

PurchaseForm.displayName = 'PurchaseForm';
