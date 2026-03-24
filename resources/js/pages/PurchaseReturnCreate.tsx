import { PurchaseReturnSplitView } from '@/components/purchase-returns/PurchaseReturnSplitView';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/AppLayout';
import { useTranslation } from '@/hooks/useTranslation';
import purchaseService, { Purchase } from '@/lib/purchaseService';
import { formatCurrency } from '@/lib/utils';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Loader2, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

type PageProps = {
    purchase_id: number | null;
};

function PurchaseSearchPicker() {
    const { t } = useTranslation();
    const [q, setQ] = useState('');
    const [loading, setLoading] = useState(false);
    const [rows, setRows] = useState<Purchase[]>([]);

    const runSearch = useCallback(async (term: string) => {
        setLoading(true);
        try {
            const res = await purchaseService.list({
                search: term.trim() || undefined,
                per_page: 20,
                sort_by: 'created_at',
                sort_order: 'desc',
            });
            if (!res.success || !res.data) {
                setRows([]);
                return;
            }
            const list = Array.isArray(res.data)
                ? res.data
                : res.data.data ?? [];
            setRows(list);
        } catch {
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void runSearch('');
    }, [runSearch]);

    useEffect(() => {
        const tmr = setTimeout(() => {
            void runSearch(q);
        }, 320);
        return () => clearTimeout(tmr);
    }, [q, runSearch]);

    return (
        <Card className="mx-auto max-w-2xl border shadow-sm">
            <CardContent className="space-y-4 pt-6">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        className="pl-9"
                        placeholder={t(
                            'purchaseReturns.searchPurchasePlaceholder',
                            'Search by reference, supplier…',
                        )}
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                    />
                </div>
                {loading ? (
                    <div className="flex justify-center py-12 text-muted-foreground">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                ) : rows.length === 0 ? (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                        {t(
                            'purchaseReturns.noPurchasesFound',
                            'No purchases found',
                        )}
                    </p>
                ) : (
                    <ul className="max-h-[min(420px,50vh)] divide-y overflow-y-auto rounded-md border">
                        {rows.map((p) => (
                            <li key={p.id}>
                                <Link
                                    href={`/purchase-returns/create?purchase_id=${p.id}`}
                                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-muted/60"
                                >
                                    <div>
                                        <div className="font-mono font-medium">
                                            {p.reference_no}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {p.supplier?.name ?? '—'}
                                            {p.date && (
                                                <>
                                                    {' · '}
                                                    {new Date(
                                                        p.date,
                                                    ).toLocaleDateString()}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                    <div className="font-medium tabular-nums">
                                        {formatCurrency(p.grand_total ?? 0)}
                                    </div>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

export default function PurchaseReturnCreate({ purchase_id }: PageProps) {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.purchases', 'Purchases') },
        {
            title: t('navigation.purchaseReturns', 'Purchase Returns'),
            href: '/purchase-returns',
        },
        { title: t('purchaseReturns.newReturnBreadcrumb') },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head
                title={t('purchaseReturns.newReturn')}
            />
            <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                    <Button variant="outline" size="sm" asChild>
                        <Link href="/purchase-returns">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            {t('purchaseReturns.backToList')}
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                            {t('purchaseReturns.newReturn')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {purchase_id
                                ? t('purchaseReturns.splitHint')
                                : t('purchaseReturns.pickPurchaseHint')}
                        </p>
                    </div>
                </div>

                {purchase_id ? (
                    <PurchaseReturnSplitView
                        key={purchase_id}
                        purchaseId={purchase_id}
                        onDone={() =>
                            router.visit('/purchase-returns', {
                                preserveScroll: true,
                            })
                        }
                    />
                ) : (
                    <PurchaseSearchPicker />
                )}
            </div>
        </AppLayout>
    );
}
