import { RefObject } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScanBarcode, Receipt, CirclePlus, CheckCircle } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

interface POSQuickActionsProps {
    barcodeInputRef: RefObject<HTMLInputElement | null>;
    barcodeInput: string;
    onBarcodeChange: (value: string) => void;
    onBarcodeKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
    onNewSale: () => void;
    onPrintReceipt: () => void;
    onCompleteSaleClick: () => void;
    canCompleteSale: boolean;
    isSubmitting: boolean;
    hasCompletedSale: boolean;
}

export function POSQuickActions({
    barcodeInputRef,
    barcodeInput,
    onBarcodeChange,
    onBarcodeKeyDown,
    onNewSale,
    onPrintReceipt,
    onCompleteSaleClick,
    canCompleteSale,
    isSubmitting,
    hasCompletedSale,
}: POSQuickActionsProps) {
    const { t } = useTranslation();
    return (
        <Card className="py-2 px-3">
            <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 min-w-[140px] flex-1">
                    <ScanBarcode className="h-4 w-4 text-muted-foreground shrink-0" />
                    <input
                        ref={barcodeInputRef}
                        type="text"
                        id="barcode-input"
                        value={barcodeInput}
                        onChange={(e) => onBarcodeChange(e.target.value)}
                        onKeyDown={onBarcodeKeyDown}
                        placeholder={t('pos.scanPlaceholder', 'Scan or type barcode...')}
                        className="flex-1 min-w-0 h-9 px-3 rounded-md border border-input bg-background text-sm"
                        aria-label="Barcode"
                    />
                </div>
                <Button type="button" variant="outline" size="sm" onClick={onNewSale} className="shrink-0">
                    <CirclePlus className="h-4 w-4 mr-1.5" />
                    {t('pos.newSale', 'New sale')}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onPrintReceipt}
                    disabled={!hasCompletedSale}
                    className="shrink-0"
                >
                    <Receipt className="h-4 w-4 mr-1.5" />
                    {t('pos.printReceipt', 'Print receipt')}
                </Button>
                <Button
                    type="button"
                    size="sm"
                    onClick={onCompleteSaleClick}
                    disabled={!canCompleteSale || isSubmitting}
                    className="shrink-0"
                >
                    <CheckCircle className="h-4 w-4 mr-1.5" />
                    {isSubmitting ? t('pos.processing', 'Processing...') : t('pos.completeSale', 'Complete sale')}
                </Button>
            </div>
        </Card>
    );
}
