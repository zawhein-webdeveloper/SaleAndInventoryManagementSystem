import { FormTextarea } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import purchaseReturnService from '@/lib/purchaseReturnService';
import purchaseService, { Purchase } from '@/lib/purchaseService';
import { toast } from '@/lib/toast';
import { formatCurrency } from '@/lib/utils';
import { ChevronRight, Loader2, Minus, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

export interface PurchaseReceiptLine {
    product_id: number;
    name: string;
    code: string;
    purchased_qty: number;
    returned_qty: number;
    returnable_qty: number;
    unit_value: number;
    line_subtotal: number;
}

interface StagedLine {
    product_id: number;
    name: string;
    code: string;
    quantity: number;
    unit_value: number;
}

function lineValue(it: {
    total?: number;
    allocated_expense?: number;
}): number {
    return Number(it.total ?? 0) + Number(it.allocated_expense ?? 0);
}

function buildPurchaseReceiptLines(
    purchase: Purchase,
    returnedQuantities: Record<string, number>,
): PurchaseReceiptLine[] {
    const aggregates = new Map<number, { qty: number; sub: number }>();
    for (const it of purchase.items ?? []) {
        const pid = it.product_id;
        const cur = aggregates.get(pid) ?? { qty: 0, sub: 0 };
        cur.qty += it.quantity;
        cur.sub += lineValue(it);
        aggregates.set(pid, cur);
    }
    const lines: PurchaseReceiptLine[] = [];
    const seen = new Set<number>();
    for (const it of purchase.items ?? []) {
        const pid = it.product_id;
        if (seen.has(pid)) continue;
        seen.add(pid);
        const agg = aggregates.get(pid);
        if (!agg) continue;
        const purchased = agg.qty;
        const ret = Number(
            returnedQuantities[String(pid)] ?? returnedQuantities[pid] ?? 0,
        );
        const returnable = Math.max(0, purchased - ret);
        const unit = purchased > 0 ? agg.sub / purchased : 0;
        lines.push({
            product_id: pid,
            name: it.product?.name ?? `Product #${pid}`,
            code: it.product?.code ?? '',
            purchased_qty: purchased,
            returned_qty: ret,
            returnable_qty: returnable,
            unit_value: unit,
            line_subtotal: agg.sub,
        });
    }
    return lines;
}

interface PurchaseReturnSplitViewProps {
    purchaseId: number;
    onDone?: () => void;
}

export function PurchaseReturnSplitView({
    purchaseId,
    onDone,
}: PurchaseReturnSplitViewProps) {
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const canCreate = hasPermission('purchase-returns.create');

    const [purchase, setPurchase] = useState<Purchase | null>(null);
    const [returnedQuantities, setReturnedQuantities] = useState<
        Record<string, number>
    >({});
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [staged, setStaged] = useState<Map<number, StagedLine>>(new Map());
    const [note, setNote] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const [qtyDialog, setQtyDialog] = useState<{
        line: PurchaseReceiptLine;
        maxAdd: number;
        draftQty: number;
    } | null>(null);

    const loadPurchase = useCallback(async () => {
        setLoading(true);
        setLoadError(null);
        try {
            const res = await purchaseService.get(purchaseId);
            if (!res.success || !res.data) {
                throw new Error(res.message || t('purchaseReturns.purchaseNotFound'));
            }
            setPurchase(res.data);
            setReturnedQuantities(res.returned_quantities ?? {});
        } catch (e: unknown) {
            setLoadError(
                e instanceof Error ? e.message : t('purchaseReturns.loadFailed'),
            );
            setPurchase(null);
        } finally {
            setLoading(false);
        }
    }, [purchaseId, t]);

    useEffect(() => {
        void loadPurchase();
    }, [loadPurchase]);

    const receiptLines = useMemo(() => {
        if (!purchase) return [];
        return buildPurchaseReceiptLines(purchase, returnedQuantities);
    }, [purchase, returnedQuantities]);

    const stagedList = useMemo(() => Array.from(staged.values()), [staged]);

    const availableToAdd = useCallback(
        (line: PurchaseReceiptLine) => {
            const stagedQty = staged.get(line.product_id)?.quantity ?? 0;
            return Math.max(0, line.returnable_qty - stagedQty);
        },
        [staged],
    );

    const openQtyDialog = (line: PurchaseReceiptLine) => {
        const max = availableToAdd(line);
        if (max <= 0) return;
        setQtyDialog({
            line,
            maxAdd: max,
            draftQty: Math.min(1, max),
        });
    };

    const saveQtyDialog = () => {
        if (!qtyDialog) return;
        const { line, draftQty } = qtyDialog;
        if (draftQty < 1) {
            setQtyDialog(null);
            return;
        }
        setStaged((prev) => {
            const next = new Map(prev);
            const existing = next.get(line.product_id);
            const add = draftQty;
            const newQty = (existing?.quantity ?? 0) + add;
            next.set(line.product_id, {
                product_id: line.product_id,
                name: line.name,
                code: line.code,
                quantity: newQty,
                unit_value: line.unit_value,
            });
            return next;
        });
        setQtyDialog(null);
    };

    const removeStaged = (productId: number) => {
        setStaged((prev) => {
            const next = new Map(prev);
            next.delete(productId);
            return next;
        });
    };

    const returnTotal = useMemo(
        () =>
            stagedList.reduce(
                (s, l) =>
                    s + Math.round(l.quantity * l.unit_value * 100) / 100,
                0,
            ),
        [stagedList],
    );

    const handleSubmitReturn = async () => {
        if (!purchase || stagedList.length === 0) return;
        const warehouseId = purchase.warehouse_id ?? purchase.warehouse?.id;
        const supplierId =
            purchase.supplier_id ?? purchase.supplier?.id ?? null;
        if (!warehouseId) {
            toast({
                title: t('common.error', 'Error'),
                description: t(
                    'purchaseReturns.missingPurchaseWarehouse',
                    'This purchase has no warehouse; stock cannot be returned.',
                ),
                variant: 'destructive',
            });
            return;
        }
        if (supplierId == null) {
            toast({
                title: t('common.error', 'Error'),
                description: t(
                    'purchaseReturns.missingPurchaseSupplier',
                    'This purchase has no supplier; a return cannot be recorded.',
                ),
                variant: 'destructive',
            });
            return;
        }
        setSubmitting(true);
        try {
            const items = stagedList.map((l) => ({
                product_id: l.product_id,
                quantity: l.quantity,
                total: Math.round(l.quantity * l.unit_value * 100) / 100,
            }));
            const res = await purchaseReturnService.create({
                purchase_id: purchase.id,
                warehouse_id: warehouseId,
                supplier_id: supplierId,
                note: note.trim() || undefined,
                items,
            });
            if (res.success) {
                toast({
                    title: t('common.success', 'Success'),
                    description: t(
                        'purchaseReturns.created',
                        'Purchase return created successfully',
                    ),
                    variant: 'success',
                });
                onDone?.();
                return;
            }
            toast({
                title: t('common.error', 'Error'),
                description: res.message ?? t('purchaseReturns.createFailed'),
                variant: 'destructive',
            });
        } catch (e: unknown) {
            let msg = t('purchaseReturns.createFailed');
            if (e && typeof e === 'object') {
                const o = e as {
                    message?: string;
                    errors?: Record<string, string[]>;
                };
                if (typeof o.message === 'string') msg = o.message;
                else if (o.errors) {
                    const first = Object.values(o.errors)[0]?.[0];
                    if (first) msg = first;
                }
            }
            toast({
                title: t('common.error', 'Error'),
                description: msg,
                variant: 'destructive',
            });
        } finally {
            setSubmitting(false);
        }
    };

    if (!canCreate) {
        return (
            <div className="rounded-lg border border-border p-8 text-center text-muted-foreground">
                {t(
                    'purchaseReturns.noCreatePermission',
                    'You do not have permission to create purchase returns.',
                )}
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-muted-foreground">
                <Loader2 className="h-8 w-8 animate-spin" />
                <span>{t('common.loading', 'Loading…')}</span>
            </div>
        );
    }

    if (loadError || !purchase) {
        return (
            <div className="space-y-4 rounded-lg border border-destructive/30 bg-destructive/5 p-6">
                <p className="text-destructive">
                    {loadError || t('purchaseReturns.purchaseNotFound')}
                </p>
                <Button variant="outline" onClick={() => void loadPurchase()}>
                    {t('common.retry')}
                </Button>
            </div>
        );
    }

    const purchaseGrand = Number(purchase.grand_total ?? 0);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch lg:gap-2">
                <Card className="flex-1 border bg-card shadow-sm">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg">
                            {t('purchaseReturns.purchaseTitle', 'Purchase')}{' '}
                            <span className="font-mono text-primary">
                                #{purchase.reference_no}
                            </span>
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                            {t(
                                'purchaseReturns.tapToReturnLine',
                                'Tap an item to add it to the return',
                            )}
                        </p>
                    </CardHeader>
                    <CardContent className="pt-0">
                        <ul className="divide-y divide-border">
                            {receiptLines.map((line) => {
                                const avail = availableToAdd(line);
                                const disabled = avail <= 0;
                                return (
                                    <li key={line.product_id}>
                                        <button
                                            type="button"
                                            disabled={disabled}
                                            onClick={() => openQtyDialog(line)}
                                            className="flex w-full items-start gap-3 py-3 text-left transition-colors hover:bg-muted/60 disabled:cursor-not-allowed disabled:opacity-45"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="font-medium leading-snug">
                                                    {line.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {line.code && (
                                                        <span>{line.code} · </span>
                                                    )}
                                                    × {line.purchased_qty}{' '}
                                                    {t(
                                                        'purchaseReturns.ordered',
                                                        'ordered',
                                                    )}
                                                    {line.returned_qty > 0 && (
                                                        <span>
                                                            {' '}
                                                            ·{' '}
                                                            {
                                                                line.returned_qty
                                                            }{' '}
                                                            {t(
                                                                'purchaseReturns.alreadyReturnedShort',
                                                                'already returned',
                                                            )}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <div className="font-medium tabular-nums">
                                                    {formatCurrency(
                                                        line.line_subtotal,
                                                    )}
                                                </div>
                                                {!disabled && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {avail}{' '}
                                                        {t(
                                                            'purchaseReturns.leftToReturn',
                                                            'left to return',
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                        <div className="mt-4 flex justify-between border-t pt-3 text-base font-semibold">
                            <span>{t('purchases.grandTotal', 'Grand total')}</span>
                            <span className="tabular-nums">
                                {formatCurrency(purchaseGrand)}
                            </span>
                        </div>
                    </CardContent>
                </Card>

                <div className="hidden shrink-0 items-center justify-center px-1 lg:flex">
                    <ChevronRight
                        className="h-10 w-10 text-muted-foreground/50"
                        aria-hidden
                    />
                </div>

                <Card className="flex-1 border bg-card shadow-sm">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-lg">
                            {t(
                                'purchaseReturns.returnReceipt',
                                'Return receipt',
                            )}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                            {t(
                                'purchaseReturns.tapToRemoveLine',
                                'Tap an item to remove it from the return',
                            )}
                        </p>
                    </CardHeader>
                    <CardContent className="flex flex-col pt-0">
                        {stagedList.length === 0 ? (
                            <div className="flex min-h-[200px] items-center justify-center text-sm text-muted-foreground">
                                {t(
                                    'purchaseReturns.noReturnItems',
                                    'No items selected yet',
                                )}
                            </div>
                        ) : (
                            <ul className="divide-y divide-border">
                                {stagedList.map((l) => (
                                    <li key={l.product_id}>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                removeStaged(l.product_id)
                                            }
                                            className="flex w-full items-start gap-3 py-3 text-left transition-colors hover:bg-muted/60"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="font-medium">
                                                    {l.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {t(
                                                        'purchaseReturns.qtyLabel',
                                                        'Qty',
                                                    )}
                                                    : {l.quantity}
                                                </div>
                                            </div>
                                            <div className="shrink-0 font-medium tabular-nums">
                                                {formatCurrency(
                                                    Math.round(
                                                        l.quantity *
                                                            l.unit_value *
                                                            100,
                                                    ) / 100,
                                                )}
                                            </div>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <div className="mt-auto flex justify-between border-t pt-3 text-base font-semibold">
                            <span>{t('purchases.grandTotal', 'Grand total')}</span>
                            <span className="tabular-nums">
                                {formatCurrency(returnTotal)}
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <FormTextarea
                id="purchase-return-note"
                label={t('purchaseReturns.noteOptional', 'Note (optional)')}
                placeholder={t(
                    'purchaseReturns.notePlaceholder',
                    'Reason or memo for this return',
                )}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={submitting}
                rows={2}
            />

            <Button
                type="button"
                size="lg"
                className="h-12 w-full text-base font-semibold tracking-wide text-white"
                disabled={submitting || stagedList.length === 0}
                onClick={() => void handleSubmitReturn()}
            >
                {submitting ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                    <>
                        {t('purchaseReturns.processReturnCta', 'PROCESS RETURN')}{' '}
                        {formatCurrency(returnTotal)}
                    </>
                )}
            </Button>

            <Dialog
                open={!!qtyDialog}
                onOpenChange={(o) => !o && setQtyDialog(null)}
            >
                <DialogContent className="gap-4 sm:max-w-md">
                    {qtyDialog && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="line-clamp-3 text-center text-base leading-snug sm:text-left">
                                    {qtyDialog.line.name}
                                </DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 px-1 pb-2">
                                <p className="text-center text-sm text-muted-foreground">
                                    {t('purchaseReturns.quantity', 'Quantity')}
                                </p>
                                <div className="flex items-center justify-center gap-6">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-12 w-12 rounded-full"
                                        disabled={qtyDialog.draftQty <= 1}
                                        onClick={() =>
                                            setQtyDialog((d) =>
                                                d
                                                    ? {
                                                          ...d,
                                                          draftQty: Math.max(
                                                              1,
                                                              d.draftQty - 1,
                                                          ),
                                                      }
                                                    : null,
                                            )
                                        }
                                    >
                                        <Minus className="h-5 w-5" />
                                    </Button>
                                    <span className="min-w-[3rem] text-center text-2xl font-semibold tabular-nums underline decoration-muted-foreground/40 underline-offset-4">
                                        {qtyDialog.draftQty}
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-12 w-12 rounded-full"
                                        disabled={
                                            qtyDialog.draftQty >=
                                            qtyDialog.maxAdd
                                        }
                                        onClick={() =>
                                            setQtyDialog((d) =>
                                                d
                                                    ? {
                                                          ...d,
                                                          draftQty: Math.min(
                                                              d.maxAdd,
                                                              d.draftQty + 1,
                                                          ),
                                                      }
                                                    : null,
                                            )
                                        }
                                    >
                                        <Plus className="h-5 w-5" />
                                    </Button>
                                </div>
                                <p className="text-center text-xs text-muted-foreground">
                                    {t('purchaseReturns.maxQtyPrefix', 'Maximum')}{' '}
                                    {qtyDialog.maxAdd}{' '}
                                    {t(
                                        'purchaseReturns.maxQtySuffix',
                                        'for this return',
                                    )}
                                </p>
                                <div className="flex justify-end gap-2 pt-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setQtyDialog(null)}
                                    >
                                        {t('common.cancel', 'Cancel')}
                                    </Button>
                                    <Button
                                        type="button"
                                        onClick={saveQtyDialog}
                                    >
                                        {t('common.save', 'Save')}
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
