import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { usePOSWarehouse } from '@/hooks/usePOSWarehouse';
import { usePOSCart } from '@/hooks/usePOSCart';
import { usePOSStock } from '@/hooks/usePOSStock';
import { usePOSPayment } from '@/hooks/usePOSPayment';
import { usePOSOnline } from '@/hooks/usePOSOnline';
import { usePOSCustomers } from '@/hooks/usePOSCustomers';
import { usePOSKeyboardShortcuts } from '@/hooks/usePOSKeyboardShortcuts';
import saleService from '@/lib/saleService';
import discountCampaignService from '@/lib/discountCampaignService';
import { buildCreateSaleData, buildPreviewSale, computeFinalPrice } from '@/lib/posHelpers';
import type { ProductForCart, SoldItem } from '@/types/pos';
import { POSProductGrid } from './POSProductGrid';
import { POSCart } from './POSCart';
import { POSPaymentPanel } from './POSPaymentPanel';
import { POSHeader } from './POSHeader';
import { POSReceipt } from './POSReceipt';
import { POSQuickActions } from './POSQuickActions';
import { POSCompleteSaleModal } from './POSCompleteSaleModal';
import { toast } from '@/lib/toast';
import type { Sale } from '@/lib/saleService';
import { useTranslation } from '@/hooks/useTranslation';

export function POSSaleComponent() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const { hasPermission } = usePermissions();

    const { warehouses, selectedWarehouseId, setSelectedWarehouseId, showSelector, isLoading: warehouseLoading } =
        usePOSWarehouse();

    const { isOnline } = usePOSOnline();
    const { customers, selectedCustomer, setSelectedCustomer, refreshCustomers } = usePOSCustomers({ isOnline });

    const {
        items: cartItems,
        selectedIndex: selectedCartIndex,
        setSelectedIndex: setSelectedCartIndex,
        addToCart,
        updateQuantity: handleUpdateQuantity,
        removeItem: handleRemoveItem,
        clearCart,
    } = usePOSCart();

    const { stockInfo, loadStockForProducts, updateStockAfterSale, clearStock, refreshStock } = usePOSStock({
        warehouseId: selectedWarehouseId || 0,
        debounceMs: 300,
    });

    const payment = usePOSPayment();
    const {
        discountType,
        discountValue,
        voucherCode,
        voucherDiscount,
        paidAmount,
        paymentMethod,
        setDiscountType,
        setDiscountValue,
        setVoucherCode,
        setVoucherDiscount,
        setPaidAmount,
        setPaymentMethod,
        resetPayment,
    } = payment;

    const [discount, setDiscount] = useState(0);
    const [barcodeInput, setBarcodeInput] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [completedSale, setCompletedSale] = useState<Sale | null>(null);
    const [showReceipt, setShowReceipt] = useState(false);
    const [stockRefreshTrigger, setStockRefreshTrigger] = useState(0);
    const [lastSoldItems, setLastSoldItems] = useState<SoldItem[]>([]);
    const [showCompleteConfirmModal, setShowCompleteConfirmModal] = useState(false);
    const [receiptAutoPrint, setReceiptAutoPrint] = useState(false);

    const barcodeInputRef = useRef<HTMLInputElement>(null);
    const canCreateSale = hasPermission('sales.create');

    useEffect(() => {
        if (selectedWarehouseId && cartItems.length > 0) {
            loadStockForProducts(cartItems.map((i) => i.product_id));
        } else if (!selectedWarehouseId) {
            clearStock();
        }
    }, [selectedWarehouseId, cartItems, loadStockForProducts, clearStock]);

    useEffect(() => {
        const subtotal = cartItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
        const calculated =
            discountType === 'percent' && discountValue > 0
                ? (subtotal * discountValue) / 100
                : discountType === 'amount'
                    ? discountValue
                    : 0;
        setDiscount(Math.min(calculated, subtotal));
    }, [cartItems, discountType, discountValue]);

    const grandTotal = useMemo(() => {
        const subtotal = cartItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
        return Math.max(0, subtotal - discount - voucherDiscount);
    }, [cartItems, discount, voucherDiscount]);

    const resetForm = useCallback(() => {
        clearCart();
        resetPayment();
        clearStock();
        setSelectedCustomer(null);
    }, [clearCart, resetPayment, clearStock, setSelectedCustomer]);

    const handleNewSale = useCallback(() => {
        resetForm();
        setCompletedSale(null);
        setShowReceipt(false);
        setLastSoldItems([]);
    }, [resetForm]);

    const handleAddToCart = useCallback(
        (product: ProductForCart, quantity: number) => {
            addToCart(product, quantity, computeFinalPrice(product));
            setBarcodeInput('');
        },
        [addToCart]
    );

    const handleApplyDiscountCampaign = useCallback(
        async (campaignId: number) => {
            try {
                const res = await discountCampaignService.show(campaignId);
                const campaign = res.data;
                if (!campaign) return;
                if (campaign.discount_percent > 0) {
                    setDiscountType('percent');
                    setDiscountValue(Number(campaign.discount_percent));
                } else if (campaign.discount_amount > 0) {
                    setDiscountType('amount');
                    setDiscountValue(Number(campaign.discount_amount));
                }
                toast({
                    title: t('pos.discountApplied', 'Discount applied'),
                    description: campaign.title ? t('pos.appliedToCart', { title: campaign.title, defaultValue: `"${campaign.title}" applied to cart` }) : t('pos.campaignDiscountApplied', 'Campaign discount applied'),
                    variant: 'success',
                });
            } catch {
                toast({ title: t('common.error', 'Error'), description: t('pos.couldNotLoadCampaign', 'Could not load discount campaign'), variant: 'destructive' });
            }
        },
        [setDiscountType, setDiscountValue]
    );

    const handleSubmit = useCallback(
        async (override?: { paidAmount: number; paymentMethod: number | null; note?: string | null }) => {
        if (!selectedWarehouseId) {
            toast({ title: t('pos.warehouseRequired', 'Warehouse Required'), description: t('pos.selectWarehouseFirst', 'Please select a warehouse first'), variant: 'destructive' });
            return;
        }
        if (cartItems.length === 0) {
            toast({ title: t('pos.emptyCartTitle', 'Empty Cart'), description: t('pos.emptyCart', 'Cart is empty'), variant: 'destructive' });
            return;
        }
        for (const item of cartItems) {
            const availableStock = stockInfo[item.product_id] ?? 0;
            if (item.quantity > availableStock) {
                toast({
                    title: t('pos.insufficientStockTitle', 'Insufficient Stock'),
                    description: t('pos.insufficientStockLong', { name: item.product?.name ?? 'product', available: availableStock, requested: item.quantity, defaultValue: `Insufficient stock for ${item.product?.name ?? 'product'}. Available: ${availableStock}, Requested: ${item.quantity}` }),
                    variant: 'destructive',
                });
                return;
            }
        }
        if (!isOnline) {
            toast({
                title: t('pos.noInternetConnection', 'No Internet Connection'),
                description: t('pos.checkInternetConnection', 'Please check your internet connection and try again.'),
                variant: 'destructive',
            });
            return;
        }

        const finalPaidAmount = override?.paidAmount ?? paidAmount;
        const finalPaymentMethod: number | null = override?.paymentMethod ?? paymentMethod;
        const finalNote = override?.note ?? null;

        setIsSubmitting(true);
        const saleData = buildCreateSaleData({
            warehouseId: selectedWarehouseId,
            customerId: selectedCustomer?.id ?? null,
            cartItems,
            discount,
            voucherCode,
            voucherDiscount,
            paidAmount: finalPaidAmount,
            paymentMethod: finalPaymentMethod,
            note: finalNote,
        });

        try {
            const response = await saleService.create(saleData);
            if (response.success && response.data) {
                setCompletedSale(response.data);
                setShowReceipt(true);
                toast({ title: t('pos.saleCompleted', 'Sale Completed'), description: t('pos.saleCompletedSuccess', 'Sale completed successfully!'), variant: 'success' });

                const soldIds = cartItems.map((i) => i.product_id);
                const soldData: SoldItem[] = cartItems.map((i) => ({ product_id: i.product_id, quantity: i.quantity }));

                updateStockAfterSale(soldData);
                setLastSoldItems(soldData);
                setStockRefreshTrigger((p) => p + 1);
                refreshStock(soldIds);
                resetForm();

                setReceiptAutoPrint(true);
            } else {
                toast({ title: t('common.error', 'Error'), description: response.message ?? t('pos.failedToCreateSale', 'Failed to create sale'), variant: 'destructive' });
            }
        } catch (error: unknown) {
            const message =
                error instanceof Error ? error.message : t('pos.failedToCreateSale', 'Failed to create sale. Please check your connection and try again.');
            toast({ title: t('common.error', 'Error'), description: message, variant: 'destructive' });
        } finally {
            setIsSubmitting(false);
        }
    },
        [
            selectedWarehouseId,
            cartItems,
            stockInfo,
            isOnline,
            discount,
            voucherCode,
            voucherDiscount,
            paidAmount,
            paymentMethod,
            selectedCustomer,
            updateStockAfterSale,
            refreshStock,
            resetForm,
        ]
    );

    const handlePrintReceipt = useCallback(() => {
        if (completedSale) {
            setShowReceipt(true);
        } else {
            setCompletedSale(
                buildPreviewSale({
                    cartItems,
                    discount,
                    voucherDiscount,
                    paidAmount,
                    paymentMethod,
                    warehouseId: selectedWarehouseId,
                    customer: selectedCustomer,
                    userId: user?.id ?? 0,
                    warehouses,
                    userName: user?.name,
                })
            );
            setShowReceipt(true);
        }
    }, [completedSale, cartItems, discount, voucherDiscount, paidAmount, paymentMethod, selectedWarehouseId, selectedCustomer, user?.id, user?.name, warehouses]);

    const handleBarcodeScanned = useCallback(() => {
        setBarcodeInput('');
        barcodeInputRef.current?.focus();
    }, []);

    const handleOpenCompleteModal = useCallback(() => {
        if (cartItems.length > 0 && canCreateSale && grandTotal > 0) setShowCompleteConfirmModal(true);
    }, [cartItems.length, canCreateSale, grandTotal]);

    const handleCompleteConfirm = useCallback(
        (paid: number, method: number | null, note?: string | null) => {
            setShowCompleteConfirmModal(false);
            handleSubmit({ paidAmount: paid, paymentMethod: method, note: note ?? null });
        },
        [handleSubmit]
    );

    usePOSKeyboardShortcuts({
        barcodeInputRef,
        setBarcodeInput,
        onNewSale: handleNewSale,
        onPrintReceipt: handlePrintReceipt,
        completedSale,
        selectedCartIndex,
        cartItems,
        stockInfo,
        onRemoveItem: handleRemoveItem,
        setSelectedCartIndex,
        onUpdateQuantity: handleUpdateQuantity,
        canCreateSale,
        onSubmit: handleOpenCompleteModal,
        showReceipt,
        setShowReceipt,
        onEscapeReceipt: handleNewSale,
    });

    return (
        <div className="space-y-4">
            <POSHeader
                isOnline={isOnline}
                warehouses={warehouses}
                selectedWarehouseId={selectedWarehouseId}
                onWarehouseChange={setSelectedWarehouseId}
                showSelector={showSelector}
                isLoading={warehouseLoading}
            />

            <POSQuickActions
                barcodeInputRef={barcodeInputRef}
                barcodeInput={barcodeInput}
                onBarcodeChange={setBarcodeInput}
                onBarcodeKeyDown={(e) => { if (e.key === 'Enter' && barcodeInput.length > 3) e.preventDefault(); }}
                onNewSale={handleNewSale}
                onPrintReceipt={handlePrintReceipt}
                onCompleteSaleClick={handleOpenCompleteModal}
                canCompleteSale={cartItems.length > 0 && canCreateSale && grandTotal > 0}
                isSubmitting={isSubmitting}
                hasCompletedSale={!!completedSale}
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                    <POSProductGrid
                        warehouseId={selectedWarehouseId}
                        onAddToCart={handleAddToCart}
                        barcodeInput={barcodeInput}
                        onBarcodeScanned={handleBarcodeScanned}
                        refreshStockTrigger={stockRefreshTrigger}
                        soldItems={lastSoldItems}
                        onApplyDiscountCampaign={handleApplyDiscountCampaign}
                    />
                </div>

                <div className="space-y-4">
                    <POSCart
                        items={cartItems}
                        stockInfo={stockInfo}
                        onUpdateQuantity={handleUpdateQuantity}
                        onRemoveItem={handleRemoveItem}
                        selectedIndex={selectedCartIndex}
                        onSelectItem={setSelectedCartIndex}
                    />

                    <POSPaymentPanel
                        cartItems={cartItems}
                        customer={selectedCustomer}
                        customers={customers}
                        warehouseId={selectedWarehouseId}
                        discount={discount}
                        discountType={discountType}
                        discountValue={discountValue}
                        voucherCode={voucherCode}
                        voucherDiscount={voucherDiscount}
                        onCustomerChange={setSelectedCustomer}
                        onCustomersRefresh={refreshCustomers}
                        onDiscountTypeChange={setDiscountType}
                        onDiscountValueChange={setDiscountValue}
                        onVoucherCodeChange={setVoucherCode}
                        onVoucherDiscountChange={setVoucherDiscount}
                        onPrintReceipt={handlePrintReceipt}
                    />
                </div>
            </div>

            <POSCompleteSaleModal
                open={showCompleteConfirmModal}
                onOpenChange={setShowCompleteConfirmModal}
                grandTotal={grandTotal}
                onConfirm={handleCompleteConfirm}
                isSubmitting={isSubmitting}
            />

            {showReceipt && completedSale && (
                <POSReceipt
                    sale={completedSale}
                    onClose={() => { setShowReceipt(false); handleNewSale(); }}
                    autoPrint={receiptAutoPrint}
                    onAutoPrintDone={() => setReceiptAutoPrint(false)}
                />
            )}
        </div>
    );
}
