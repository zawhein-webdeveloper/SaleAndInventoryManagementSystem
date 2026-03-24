import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SaleReturnSplitView } from '@/components/sale-returns/SaleReturnSplitView';
import AppLayout from '@/layouts/AppLayout';
import { useTranslation } from '@/hooks/useTranslation';
import saleService, { Sale } from '@/lib/saleService';
import { formatCurrency } from '@/lib/utils';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Loader2, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

type PageProps = {
    sale_id: number | null;
};

function SaleSearchPicker() {
    const { t } = useTranslation();
    const [q, setQ] = useState('');
    const [loading, setLoading] = useState(false);
    const [rows, setRows] = useState<Sale[]>([]);

    const runSearch = useCallback(async (term: string) => {
        setLoading(true);
        try {
            const res = await saleService.list({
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
                            'saleReturns.searchSalePlaceholder',
                            'Search by reference, customer…',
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
                        {t('saleReturns.noSalesFound', 'No sales found')}
                    </p>
                ) : (
                    <ul className="max-h-[min(420px,50vh)] divide-y overflow-y-auto rounded-md border">
                        {rows.map((s) => (
                            <li key={s.id}>
                                <Link
                                    href={`/sale-returns/create?sale_id=${s.id}`}
                                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-muted/60"
                                >
                                    <div>
                                        <div className="font-mono font-medium">
                                            {s.reference_no}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {s.customer?.name ??
                                                t(
                                                    'sales.walkIn',
                                                    'Walk-in',
                                                )}
                                            {s.date && (
                                                <>
                                                    {' · '}
                                                    {new Date(
                                                        s.date,
                                                    ).toLocaleDateString()}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                    <div className="font-medium tabular-nums">
                                        {formatCurrency(s.grand_total ?? 0)}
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

export default function SaleReturnCreate({ sale_id }: PageProps) {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.sales') },
        {
            title: t('navigation.saleReturns', 'Sale Returns'),
            href: '/sale-returns',
        },
        { title: t('saleReturns.newReturnBreadcrumb') },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head
                title={t('saleReturns.newReturn')}
            />
            <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-3">
                    <Button variant="outline" size="sm" asChild>
                        <Link href="/sale-returns">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            {t('saleReturns.backToList')}
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                            {t('saleReturns.newReturn', 'New sale return')}
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            {sale_id
                                ? t('saleReturns.splitHint')
                                : t('saleReturns.pickSaleHint')}
                        </p>
                    </div>
                </div>

                {sale_id ? (
                    <SaleReturnSplitView
                        key={sale_id}
                        saleId={sale_id}
                        onDone={() =>
                            router.visit('/sale-returns', {
                                preserveScroll: true,
                            })
                        }
                    />
                ) : (
                    <SaleSearchPicker />
                )}
            </div>
        </AppLayout>
    );
}
