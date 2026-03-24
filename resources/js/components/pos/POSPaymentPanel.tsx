import { memo, useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormInput, FormSelect, FormButton } from '@/components/common';
import { FormModal } from '@/components/common/FormModal';
import { SaleItem } from '@/lib/saleService';
import { Customer } from '@/lib/customerService';
import customerService from '@/lib/customerService';
import { Wallet, Receipt, UserPlus } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';

interface POSPaymentPanelProps {
    cartItems: SaleItem[];
    customer: Customer | null;
    customers: Customer[];
    warehouseId: number;
    discount: number;
    discountType: 'amount' | 'percent';
    discountValue: number;
    voucherCode: string;
    voucherDiscount: number;
    onCustomerChange: (customer: Customer | null) => void;
    onCustomersRefresh: () => void;
    onDiscountTypeChange: (type: 'amount' | 'percent') => void;
    onDiscountValueChange: (value: number) => void;
    onVoucherCodeChange: (value: string) => void;
    onVoucherDiscountChange: (value: number) => void;
    onPrintReceipt: () => void;
}
 
export const POSPaymentPanel = memo(function POSPaymentPanel({
    cartItems,
    customer,
    customers,
    warehouseId,
    discount,
    discountType,
    discountValue,
    voucherCode,
    voucherDiscount,
    onCustomerChange,
    onCustomersRefresh,
    onDiscountTypeChange,
    onDiscountValueChange,
    onVoucherCodeChange,
    onVoucherDiscountChange,
    onPrintReceipt,
}: POSPaymentPanelProps) {
    const { t } = useTranslation();
    const [showCreateCustomer, setShowCreateCustomer] = useState(false);
    const [newCustomerName, setNewCustomerName] = useState('');
    const [newCustomerPhone, setNewCustomerPhone] = useState('');
    const [newCustomerAddress, setNewCustomerAddress] = useState('');
    const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
    const [customerError, setCustomerError] = useState<string | null>(null);
    const { subtotal, totalDiscount, grandTotal } = useMemo(() => {
        const sub = cartItems.reduce((sum, item) => sum + (item.unit_price || 0) * item.quantity, 0);
        const total = discount + voucherDiscount;
        const grand = Math.max(0, sub - total);
        return { subtotal: sub, totalDiscount: total, grandTotal: grand };
    }, [cartItems, discount, voucherDiscount]);

    const handleCreateCustomer = async () => {
        if (!newCustomerName.trim()) {
            setCustomerError(t('pos.nameRequired', 'Customer name is required'));
            return;
        }

        setIsCreatingCustomer(true);
        setCustomerError(null);

        const customerData = {
            name: newCustomerName.trim(),
            phone: newCustomerPhone.trim() || undefined,
            address: newCustomerAddress.trim() || undefined,
        };

        if (!navigator.onLine) {
            setCustomerError(t('pos.checkInternetConnection', 'No internet connection. Please check your connection and try again.'));
            setIsCreatingCustomer(false);
            return;
        }

        try {
            const response = await customerService.create(customerData);

            if (response.success && response.data) {
                onCustomersRefresh();
                onCustomerChange(response.data);
                setShowCreateCustomer(false);
                setNewCustomerName('');
                setNewCustomerPhone('');
                setNewCustomerAddress('');
            } else {
                setCustomerError(response.message || t('pos.failedToCreateCustomer', 'Failed to create customer'));
            }
        } catch (error: any) {
            setCustomerError(error.message || t('pos.failedToCreateCustomer', 'Failed to create customer. Please check your connection and try again.'));
        } finally {
            setIsCreatingCustomer(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Wallet className="h-5 w-5" />
                    {t('pos.payment', 'Payment')}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Customer Selection */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <label className="text-sm font-medium">{t('pos.customerOptional', 'Customer (Optional)')}</label>
                        <FormButton
                            size="sm"
                            onClick={() => setShowCreateCustomer(true)}
                            className="h-7 px-2 text-xs"
                        >
                            <UserPlus className="h-3 w-3 mr-1" />
                            {t('pos.new', 'New')}
                        </FormButton>
                    </div>
                    <FormSelect
                        value={customer?.id.toString() || 'none'}
                        onValueChange={(value) => {
                            if (value === 'none') {
                                onCustomerChange(null);
                            } else {
                                const selectedCustomer = customers.find((c) => c.id.toString() === value);
                                onCustomerChange(selectedCustomer || null);
                            }
                        }}
                        placeholder={t('pos.walkInCustomer', 'Walk-in Customer')}
                        options={[
                            { value: 'none', label: t('pos.walkInCustomer', 'Walk-in Customer') },
                            ...customers.map((c) => ({ value: c.id.toString(), label: c.name })),
                        ]}
                    />
                </div>

                {/* Create Customer Modal */}
                <FormModal
                    open={showCreateCustomer}
                    onClose={() => {
                        setShowCreateCustomer(false);
                        setNewCustomerName('');
                        setNewCustomerPhone('');
                        setNewCustomerAddress('');
                        setCustomerError(null);
                    }}
                    onSubmit={handleCreateCustomer}
                    title={t('pos.createNewCustomer', 'Create New Customer')}
                    description={t('pos.addCustomerDescription', 'Quickly add a new customer to complete the sale')}
                    loading={isCreatingCustomer}
                    submitText={t('pos.createCustomer', 'Create Customer')}
                    width="md"
                >
                    <div className="space-y-4">
                        {customerError && (
                            <div className="p-3 bg-destructive/10 text-destructive text-sm rounded-md">
                                {customerError}
                            </div>
                        )}
                        <FormInput
                            id="customer_name"
                            label={t('pos.name', 'Name *')}
                            value={newCustomerName}
                            onChange={(e) => setNewCustomerName(e.target.value)}
                            placeholder={t('pos.namePlaceholder', 'Enter customer name')}
                            required
                            autoFocus
                        />
                        <FormInput
                            id="customer_phone"
                            label={t('pos.phone', 'Phone')}
                            value={newCustomerPhone}
                            onChange={(e) => setNewCustomerPhone(e.target.value)}
                            placeholder={t('pos.phonePlaceholder', 'Enter phone number (optional)')}
                        />
                        <FormInput
                            id="customer_address"
                            label={t('pos.address', 'Address')}
                            value={newCustomerAddress}
                            onChange={(e) => setNewCustomerAddress(e.target.value)}
                            placeholder={t('pos.addressPlaceholder', 'Enter address (optional)')}
                        />
                    </div>
                </FormModal>

                {/* Totals Summary */}
                <div className="space-y-2 border-t pt-4">
                    <div className="flex justify-between text-sm">
                        <span>{t('pos.subtotal', 'Subtotal')}:</span>
                        <span className="font-medium">{formatCurrency(subtotal)}</span>
                    </div>
 
                    {discount > 0 && (
                        <div className="flex justify-between text-sm text-muted-foreground">
                            <span>{t('pos.discount', 'Discount')}:</span>
                            <span>-{formatCurrency(discount)}</span>
                        </div>
                    )}
 
                    {voucherDiscount > 0 && (
                        <div className="flex justify-between text-sm text-muted-foreground">
                            <span>{t('pos.voucherDiscount', 'Voucher')} ({voucherCode}):</span>
                            <span>-{formatCurrency(voucherDiscount)}</span>
                        </div>
                    )}
 
                    <div className="flex justify-between font-bold text-lg border-t pt-2">
                        <span>{t('pos.grandTotal', 'Grand Total')}:</span>
                        <span className="font-bold">{formatCurrency(grandTotal)}</span>
                    </div>
                </div>

                {/* Discount */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">{t('pos.discount', 'Discount')}</label>
                    <div className="flex items-end gap-2">
                        <div className="w-32">
                            <FormSelect
                                value={discountType}
                                onValueChange={(value) => onDiscountTypeChange(value as 'amount' | 'percent')}
                                options={[
                                    { value: 'amount', label: t('pos.amount', 'Amount') },
                                    { value: 'percent', label: t('pos.discountPercent', 'Percent (%)') },
                                ]}
                            />
                        </div>
                        <FormInput
                            id="discount"
                            type="number"
                            step={discountType === 'percent' ? '0.01' : '0.01'}
                            label=""
                            placeholder={discountType === 'percent' ? '0.00%' : '0.00'}
                            value={discountValue.toString()}
                            onChange={(e) => {
                                const value = parseFloat(e.target.value) || 0;
                                if (discountType === 'percent') {
                                    onDiscountValueChange(Math.min(value, 100)); // Max 100%
                                } else {
                                    onDiscountValueChange(Math.max(0, value));
                                }
                            }}
                            min="0"
                            max={discountType === 'percent' ? '100' : undefined}
                            className="flex-1"
                        />
                    </div>
                    {discount > 0 && (
                        <p className="text-xs text-muted-foreground">
                            {t('pos.discountAmount', 'Discount Amount')}: {formatCurrency(discount)}
                            {discountType === 'percent' && ` (${t('pos.percentOfSubtotal', { percent: discountValue, defaultValue: `${discountValue}% of subtotal` })})`}
                        </p>
                    )}
                </div>

                {/* Voucher */}
                <div className="grid grid-cols-2 gap-2">
                    <FormInput
                        id="voucher_code"
                        type="text"
                        label={t('pos.voucherCode', 'Voucher Code')}
                        placeholder={t('pos.enterCode', 'Enter code')}
                        value={voucherCode}
                        onChange={(e) => onVoucherCodeChange(e.target.value)}
                    />
                    <FormInput
                        id="voucher_discount"
                        type="number"
                        step="0.01"
                        label={t('pos.voucherDiscount', 'Voucher Discount')}
                        value={voucherDiscount.toString()}
                        onChange={(e) => onVoucherDiscountChange(parseFloat(e.target.value) || 0)}
                        min="0"
                    />
                </div>

                {/* Actions */}
                <div className="space-y-2 pt-4 border-t">
                    <FormButton
                        variant="outline"
                        onClick={onPrintReceipt}
                        disabled={cartItems.length === 0}
                        className="w-full"
                        size="lg"
                    >
                        <Receipt className="h-4 w-4 mr-2" />
                        {t('pos.printReceipt', 'Print Receipt')}
                    </FormButton>
                </div>
            </CardContent>
        </Card>
    );
});

