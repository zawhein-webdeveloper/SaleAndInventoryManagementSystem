import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FormInput, FormSelect, FormTextarea } from '@/components/common';
import { formatCurrency } from '@/lib/utils';
import { Switch } from '@/components/ui/switch';
import { useTranslation } from '@/hooks/useTranslation';

const PAYMENT_METHODS = [
  { value: 1, label: 'Cash' },
  { value: 2, label: 'KPay' },
  { value: 3, label: 'Wave' },
  { value: 4, label: 'Bank' },
] as const;

interface POSCompleteSaleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  grandTotal: number;
  onConfirm: (paidAmount: number, paymentMethod: number | null, note?: string | null) => void;
  isSubmitting: boolean;
}

export function POSCompleteSaleModal({
  open,
  onOpenChange,
  grandTotal,
  onConfirm,
  isSubmitting,
}: POSCompleteSaleModalProps) {
  const { t } = useTranslation();
  const [paidAmount, setPaidAmount] = useState(grandTotal);
  const [paymentMethod, setPaymentMethod] = useState<number | null>(1);
  const [isCreditSale, setIsCreditSale] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setPaidAmount(grandTotal);
      setPaymentMethod(1);
      setIsCreditSale(false);
      setNote('');
    }
  }, [open, grandTotal]);

  useEffect(() => {
    if (!open) return;
    if (isCreditSale) {
      setPaidAmount(0);
      setPaymentMethod(null);
    }
  }, [isCreditSale, open]);

  const handleConfirm = () => {
    const amount = Math.max(0, paidAmount);
    onConfirm(amount, paymentMethod, note.trim() ? note.trim() : undefined);
    onOpenChange(false);
  };

  const handlePaidChange = (value: string) => {
    const n = parseFloat(value) || 0;
    setPaidAmount(Math.max(0, n));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{t('pos.completeSaleTitle', 'Complete Sale')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="flex justify-between items-center text-lg font-semibold border-b pb-2">
            <span>{t('pos.grandTotal', 'Grand Total')}</span>
            <span>{formatCurrency(grandTotal)}</span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-medium">{t('pos.creditSale', 'Credit (Due)')}</p>
              <p className="text-xs text-muted-foreground">{t('pos.creditSaleDescription', 'Paid amount will be 0')}</p>
            </div>
            <Switch
              checked={isCreditSale}
              onCheckedChange={(v) => {
                setIsCreditSale(v);
                if (v) {
                  setPaidAmount(0);
                  setPaymentMethod(null);
                } else {
                  setPaidAmount(grandTotal);
                  setPaymentMethod(1);
                }
              }}
            />
          </div>

          {!isCreditSale && (
            <FormSelect
              label={t('pos.paymentMethod', 'Payment Method')}
              value={(paymentMethod ?? 1).toString()}
              onValueChange={(v) => setPaymentMethod(parseInt(v, 10))}
              options={PAYMENT_METHODS.map((m) => ({
                value: m.value.toString(),
                label: t(`pos.paymentMethod_${m.label.toLowerCase()}`, m.label),
              }))}
            />
          )}

          <FormInput
            label={t('pos.paidAmount', 'Paid Amount')}
            type="number"
            step="0.01"
            min="0"
            value={paidAmount.toString()}
            onChange={(e) => handlePaidChange(e.target.value)}
            disabled={isCreditSale}
          />

          {paidAmount < grandTotal && (
            <p className="text-sm text-amber-600 font-medium">
              {t('pos.due', 'Due')}: {formatCurrency(grandTotal - paidAmount)}
            </p>
          )}
          {paidAmount > grandTotal && (
            <p className="text-sm text-muted-foreground">
              {t('pos.change', 'Change')}: {formatCurrency(paidAmount - grandTotal)}
            </p>
          )}

          <FormTextarea
            label={t('pos.saleNote', 'Sale Note (Optional)')}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('pos.saleNotePlaceholder', 'e.g. Customer request / delivery note')}
            rows={3}
          />
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={grandTotal <= 0 || isSubmitting}>
            {isSubmitting ? t('pos.processing', 'Processing...') : t('pos.confirmSale', 'Confirm Sale')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
