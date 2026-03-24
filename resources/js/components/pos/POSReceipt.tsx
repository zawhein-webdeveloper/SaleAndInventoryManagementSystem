import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FormButton } from '@/components/common';
import { Sale } from '@/lib/saleService';
import { Printer, X, Download } from 'lucide-react';
import { useRef, useEffect } from 'react';
import { formatCurrency } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';

interface POSReceiptProps {
    sale: Sale;
    onClose: () => void;
    onPrint?: () => void;
    /** When true, opens print dialog in a new window (single page) after a short delay. */
    autoPrint?: boolean;
    /** Called after auto-print has been triggered. */
    onAutoPrintDone?: () => void;
}

export function POSReceipt({ sale, onClose, onPrint, autoPrint, onAutoPrintDone }: POSReceiptProps) {
    const { t, currentLanguage } = useTranslation();
    const receiptRef = useRef<HTMLDivElement>(null);

    /** Print only the receipt in a new window so the output is a single page. */
    const printReceiptOnly = () => {
        const printWindow = window.open('', '_blank');
        if (printWindow && receiptRef.current) {
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>${t('pos.receiptTitle', 'Receipt')} - ${sale.reference_no}</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; margin: 0; }
                        .receipt { max-width: 400px; margin: 0 auto; }
                        .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
                        .item { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px dotted #ccc; }
                        .total { font-weight: bold; font-size: 1.2em; margin-top: 10px; padding-top: 10px; border-top: 2px solid #000; }
                        .footer { text-align: center; margin-top: 20px; padding-top: 10px; border-top: 1px solid #ccc; font-size: 0.9em; color: #666; }
                        @page { size: auto; margin: 10mm; }
                    </style>
                </head>
                <body>
                    <div class="receipt">${receiptRef.current.innerHTML}</div>
                </body>
                </html>
            `);
            printWindow.document.close();
            printWindow.focus();
            printWindow.print();
            printWindow.onafterprint = () => printWindow.close();
        }
    };

    const handleDownloadPDF = () => {
        const printWindow = window.open('', '_blank');
        if (printWindow && receiptRef.current) {
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>${t('pos.receiptTitle', 'Receipt')} - ${sale.reference_no}</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; }
                        .receipt { max-width: 400px; margin: 0 auto; }
                        .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
                        .item { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px dotted #ccc; }
                        .total { font-weight: bold; font-size: 1.2em; margin-top: 10px; padding-top: 10px; border-top: 2px solid #000; }
                        .footer { text-align: center; margin-top: 20px; padding-top: 10px; border-top: 1px solid #ccc; font-size: 0.9em; color: #666; }
                    </style>
                </head>
                <body>
                    ${receiptRef.current.innerHTML}
                </body>
                </html>
            `);
            printWindow.document.close();
            printWindow.print();
        }
    };

    useEffect(() => {
        if (!autoPrint) return;
        const t = setTimeout(() => {
            if (receiptRef.current) {
                printReceiptOnly();
            }
            onAutoPrintDone?.();
        }, 600);
        return () => clearTimeout(t);
    }, [autoPrint]);

    return (
        <Dialog open={true} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center justify-between">
                        <DialogTitle>{t('pos.receiptTitle', 'Receipt')} - {sale.reference_no}</DialogTitle>
                        <div className="flex gap-2 no-print">
                            <FormButton variant="outline" size="sm" onClick={handleDownloadPDF}>
                                <Download className="h-4 w-4 mr-2" />
                                PDF
                            </FormButton>
                            <FormButton variant="outline" size="sm" onClick={() => printReceiptOnly()}>
                                <Printer className="h-4 w-4 mr-2" />
                                {t('pos.print', 'Print')}
                            </FormButton>
                            <FormButton variant="ghost" size="sm" onClick={onClose}>
                                <X className="h-4 w-4" />
                            </FormButton>
                        </div>
                    </div>
                </DialogHeader>

                <div ref={receiptRef} className="receipt bg-card text-card-foreground border border-border rounded-lg p-6 print:bg-white print:text-black print:border-0 print:p-4 print:max-w-none">
                    <style>{`
                        @media print {
                            @page {
                                size: 80mm auto;
                                margin: 0;
                            }
                            body {
                                margin: 0;
                                padding: 10px;
                            }
                            .receipt {
                                width: 100%;
                                max-width: 100%;
                                padding: 15px;
                                font-size: 12px;
                            }
                            .no-print {
                                display: none !important;
                            }
                        }
                    `}</style>
                    {/* Header */}
                    <div className="header mb-4 text-center border-b-2 border-border pb-3">
                        <h1 className="text-2xl font-bold mb-1 text-foreground uppercase">{t('pos.invoice', 'INVOICE')}</h1>
                        <p className="text-sm text-muted-foreground font-semibold">{t('pos.receiptNo', { no: sale.reference_no, defaultValue: `Receipt #${sale.reference_no}` })}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                            {new Date(sale.date).toLocaleDateString(currentLanguage === 'my' ? 'my-MM' : 'en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                            })}
                        </p>
                    </div>

                    {/* Store Info */}
                    <div className="mb-4 text-center border-b border-dashed border-border pb-3">
                        <p className="font-bold text-lg mb-1 text-foreground">{sale.warehouse?.name || t('pos.store', 'Store')}</p>
                        {sale.customer?.name && (
                            <div className="mt-2 text-sm">
                                <span className="text-muted-foreground">{t('pos.customer', 'Customer')}: </span>
                                <span className="font-semibold">{sale.customer.name}</span>
                            </div>
                        )}
                        {sale.note && (
                            <div className="mt-2 text-xs text-muted-foreground">
                                <span className="font-semibold text-foreground">{t('pos.saleNote', 'Sale Note')}: </span>
                                <span>{sale.note}</span>
                            </div>
                        )}
                        {sale.user?.name && (
                            <div className="mt-2 text-xs text-muted-foreground">
                                <span className="font-semibold text-foreground">{t('pos.saleBy', 'Sale By')}: </span>
                                <span>{sale.user.name}</span>
                            </div>
                        )}
                    </div>

                    {/* Items */}
                    <div className="mb-4">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b-2 border-border">
                                    <th className="text-left py-2 font-bold text-foreground">{t('pos.item', 'Item')}</th>
                                    <th className="text-center py-2 font-bold text-foreground">{t('pos.qty', 'Qty')}</th>
                                    <th className="text-right py-2 font-bold text-foreground">{t('pos.price', 'Price')}</th>
                                    <th className="text-right py-2 font-bold text-foreground">{t('pos.total', 'Total')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sale.items?.map((item, index) => (
                                    <tr key={index} className="border-b border-dotted border-border">
                                        <td className="py-2 pr-2">
                                            <div className="font-semibold text-sm text-foreground">{item.product?.name || t('pos.na', 'N/A')}</div>
                                            {item.product?.code && (
                                                <div className="text-xs text-muted-foreground">{t('pos.code', 'Code')}: {item.product.code}</div>
                                            )}
                                        </td>
                                        <td className="text-center py-2 font-medium text-foreground">{item.quantity}</td>
                                        <td className="text-right py-2 text-foreground">
                                            {formatCurrency(item.unit_price, 'MMK', 2)}
                                        </td>
                                        <td className="text-right py-2 font-bold text-foreground">
                                            {formatCurrency(item.unit_price * item.quantity, 'MMK', 2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Totals */}
                    <div className="border-t-2 border-border pt-4 space-y-1">
                        <div className="flex justify-between text-sm">
                            <span className="font-medium text-foreground">{t('pos.subtotal', 'Subtotal')}:</span>
                            <span className="font-semibold text-foreground">
                                {formatCurrency(sale.total_amount, 'MMK', 2)}
                            </span>
                        </div>
                        {sale.discount > 0 && (
                            <>
                                {sale.voucher_code && sale.voucher_discount && sale.voucher_discount > 0 ? (
                                    <>
                                        <div className="flex justify-between text-sm text-muted-foreground">
                                            <span>{t('pos.discount', 'Discount')}:</span>
                                            <span>
                                                -{formatCurrency(sale.discount - (sale.voucher_discount || 0), 'MMK', 2)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between text-sm text-muted-foreground">
                                            <span>{t('pos.voucherDiscount', 'Voucher')} ({sale.voucher_code}):</span>
                                            <span>
                                                -{formatCurrency(sale.voucher_discount, 'MMK', 2)}
                                            </span>
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex justify-between text-sm text-muted-foreground">
                                        <span>{t('pos.discount', 'Discount')}:</span>
                                        <span>-{formatCurrency(sale.discount, 'MMK', 2)}</span>
                                    </div>
                                )}
                            </>
                        )}
                        <div className="flex justify-between font-bold text-xl border-t-2 border-border pt-3 mt-2">
                            <span className="text-foreground">{t('pos.grandTotal', 'Grand Total')}:</span>
                            <span className="text-foreground">{formatCurrency(sale.grand_total, 'MMK', 2)}</span>
                        </div>
                        <div className="flex justify-between text-sm mt-2">
                            <span className="font-medium text-foreground">{t('pos.paid', 'Paid')}:</span>
                            <span className="font-semibold text-foreground">
                                {formatCurrency(sale.paid_amount, 'MMK', 2)}
                            </span>
                        </div>
                        {sale.grand_total - sale.paid_amount > 0 && (
                            <div className="flex justify-between text-destructive font-bold text-base mt-2 bg-destructive/10 dark:bg-destructive/20 p-2 rounded">
                                <span>{t('pos.due', 'Due')}:</span>
                                <span>{formatCurrency(sale.grand_total - sale.paid_amount, 'MMK', 2)}</span>
                            </div>
                        )}
                    </div>

                    {/* Payment Method */}
                    <div className="mt-4 text-center border-t border-dashed border-border pt-3">
                        <p className="text-sm">
                            <span className="text-muted-foreground">{t('pos.paymentMethod', 'Payment Method')}: </span>
                            <span className="font-bold text-foreground">
                                {sale.payment_method === 1
                                    ? t('pos.paymentMethod_cash', 'Cash')
                                    : sale.payment_method === 2
                                        ? t('pos.paymentMethod_kpay', 'KPay')
                                        : sale.payment_method === 3
                                            ? t('pos.paymentMethod_wave', 'Wave')
                                            : sale.payment_method === 4
                                                ? t('pos.paymentMethod_bank', 'Bank')
                                                : t('pos.na', 'N/A')}
                            </span>
                        </p>
                        {sale.payment_status === 2 && (
                            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-1">✓ {t('pos.paidStatus', 'PAID')}</p>
                        )}
                        {sale.payment_status === 1 && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-1">⚠ {t('pos.partialStatus', 'PARTIAL')}</p>
                        )}
                        {sale.payment_status === 3 && (
                            <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1">● {t('pos.dueStatus', 'DUE')}</p>
                        )}
                    </div>

                    {/* Footer */}
                    <div className="footer mt-6 text-center border-t border-dashed border-border pt-4">
                        <p className="font-semibold text-sm text-foreground">{t('pos.thankYou', 'Thank you for your business!')}</p>
                        <p className="text-xs mt-2 text-muted-foreground">
                            {t('pos.printedOn', 'Printed on')} {new Date().toLocaleString(currentLanguage === 'my' ? 'my-MM' : 'en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                            })}
                        </p>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

