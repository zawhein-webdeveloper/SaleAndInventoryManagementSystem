import { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, TrendingUp, TrendingDown } from 'lucide-react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
} from 'recharts';
import productService, { Product, ProductPriceHistory } from '@/lib/productService';
import { toast } from '@/lib/toast';
import { useTranslation } from '@/hooks/useTranslation';
import { formatCurrency } from '@/lib/utils';

interface ProductDetailsDialogProps {
    open: boolean;
    product: Product | null;
    onOpenChange: (open: boolean) => void;
}

export function ProductDetailsDialog({ open, product, onOpenChange }: ProductDetailsDialogProps) {
    const { t } = useTranslation();
    const [priceHistory, setPriceHistory] = useState<ProductPriceHistory[]>([]);
    const [isLoadingPriceHistory, setIsLoadingPriceHistory] = useState(false);

    const loadPriceHistory = useCallback(async () => {
        if (!product) return;

        setIsLoadingPriceHistory(true);
        try {
            const response = await productService.getPriceHistory(product.id, { per_page: 100 });
            if (response.success && response.data) {
                setPriceHistory(response.data);
            }
        } catch (error: any) {
            toast({
                title: t('common.error', 'Error'),
                description: error.message || t('products.details.failedToLoadPriceHistory', 'Failed to load price history'),
                variant: 'destructive',
            });
        } finally {
            setIsLoadingPriceHistory(false);
        }
    }, [product]);

    useEffect(() => {
        if (open && product) {
            loadPriceHistory();
        } else {
            setPriceHistory([]);
        }
    }, [open, product, loadPriceHistory]);

    if (!product) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-[95vw] sm:max-w-lg md:max-w-2xl lg:max-w-4xl xl:max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
                <DialogHeader>
                    <DialogTitle>{product.name}</DialogTitle>
                    <DialogDescription>
                        {product.code} {product.barcode && `• ${product.barcode}`}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto -mx-6 px-6">
                    <Tabs defaultValue="details" className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="details">{t('products.details.productDetails', 'Product Details')}</TabsTrigger>
                            <TabsTrigger value="price-history">{t('products.details.priceHistory', 'Price History')}</TabsTrigger>
                        </TabsList>

                        <TabsContent value="details" className="space-y-4 mt-4 pb-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {product.image && (
                                    <div className="col-span-2 md:col-span-1">
                                        <img
                                            src={product.image}
                                            alt={product.name}
                                            className="w-full h-64 object-cover rounded-lg border"
                                        />
                                    </div>
                                )}
                                <div className="space-y-3">
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">{t('products.category', 'Category')}</label>
                                        <p className="text-sm">{product.category?.name || '-'}</p>
                                    </div>
                                    {product.brand && (
                                        <div>
                                            <label className="text-sm font-medium text-muted-foreground">{t('products.brand', 'Brand')}</label>
                                            <p className="text-sm">{product.brand.name}</p>
                                        </div>
                                    )}
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">{t('products.unit', 'Unit')}</label>
                                        <p className="text-sm">{product.unit?.name || '-'} ({product.unit?.short_name || '-'})</p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">{t('products.costPrice', 'Cost Price')}</label>
                                        <p className="text-sm font-semibold">
                                            {formatCurrency(product.cost_price || 0)}
                                        </p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">{t('products.salePrice', 'Sale Price')}</label>
                                        <p className="text-sm font-semibold">
                                            {formatCurrency(product.sale_price || 0)}
                                        </p>
                                    </div>
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">{t('products.alertQuantity', 'Alert Quantity')}</label>
                                        <p className="text-sm">{product.alert_quantity || 0}</p>
                                    </div>
                                    {product.description && (
                                        <div>
                                            <label className="text-sm font-medium text-muted-foreground">{t('products.description', 'Description')}</label>
                                            <p className="text-sm">{product.description}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                            {product.warehouses && product.warehouses.length > 0 && (
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground mb-2 block">{t('products.details.warehouseStock', 'Warehouse Stock')}</label>
                                    <div className="space-y-2">
                                        {product.warehouses.map((wh) => (
                                            <div key={wh.id} className="flex justify-between items-center p-2 bg-muted rounded">
                                                <span className="text-sm">{wh.name}</span>
                                                <Badge variant={wh.quantity < (product.alert_quantity || 0) ? 'destructive' : 'default'}>
                                                    {wh.quantity || 0} {product.unit?.short_name || ''}
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="price-history" className="space-y-4 mt-4 pb-4">
                            {isLoadingPriceHistory ? (
                                <div className="flex items-center justify-center py-8">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                </div>
                            ) : priceHistory.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground">
                                    <TrendingUp className="mx-auto h-12 w-12 mb-4 opacity-50" />
                                    <p>{t('products.details.noPriceHistory', 'No price history available')}</p>
                                </div>
                            ) : (
                                <>
                                    {/* Price History Chart */}
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-lg">{t('products.details.priceTrend', 'Price Trend')}</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <ResponsiveContainer width="100%" height={300}>
                                                <LineChart data={[...priceHistory].reverse().map((item) => ({
                                                    date: new Date(item.created_at).toLocaleDateString(),
                                                    costPrice: parseFloat(item.new_cost_price?.toString() || '0'),
                                                    salePrice: parseFloat(item.new_sale_price?.toString() || '0'),
                                                }))}>
                                                    <CartesianGrid strokeDasharray="3 3" />
                                                    <XAxis dataKey="date" />
                                                    <YAxis />
                                                    <Tooltip
                                                        formatter={(value: number | undefined) => {
                                                            if (value === undefined) return '-';
                                                            return formatCurrency(value);
                                                        }}
                                                    />
                                                    <Legend />
                                                    <Line
                                                        type="monotone"
                                                        dataKey="costPrice"
                                                        stroke="#ef4444"
                                                        strokeWidth={2}
                                                        name={t('products.costPrice', 'Cost Price')}
                                                        dot={{ r: 4 }}
                                                    />
                                                    <Line
                                                        type="monotone"
                                                        dataKey="salePrice"
                                                        stroke="#22c55e"
                                                        strokeWidth={2}
                                                        name={t('products.salePrice', 'Sale Price')}
                                                        dot={{ r: 4 }}
                                                    />
                                                </LineChart>
                                            </ResponsiveContainer>
                                        </CardContent>
                                    </Card>

                                    {/* Price History Table */}
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-lg">{t('products.details.priceChangeHistory', 'Price Change History')}</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-sm">
                                                    <thead>
                                                        <tr className="border-b">
                                                            <th className="text-left p-2">{t('products.details.date', 'Date')}</th>
                                                            <th className="text-right p-2">{t('products.details.oldCost', 'Old Cost')}</th>
                                                            <th className="text-right p-2">{t('products.details.newCost', 'New Cost')}</th>
                                                            <th className="text-right p-2">{t('products.details.oldSale', 'Old Sale')}</th>
                                                            <th className="text-right p-2">{t('products.details.newSale', 'New Sale')}</th>
                                                            <th className="text-left p-2">{t('products.details.changedBy', 'Changed By')}</th>
                                                            <th className="text-left p-2">{t('products.details.reason', 'Reason')}</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {priceHistory.map((item) => {
                                                            const costChanged = item.old_cost_price !== item.new_cost_price;
                                                            const saleChanged = item.old_sale_price !== item.new_sale_price;
                                                            return (
                                                                <tr key={item.id} className="border-b hover:bg-muted/50">
                                                                    <td className="p-2">
                                                                        {new Date(item.created_at).toLocaleString()}
                                                                    </td>
                                                                    <td className="text-right p-2">
                                                                        {item.old_cost_price !== null ? (
                                                                            formatCurrency(parseFloat(item.old_cost_price.toString()))
                                                                        ) : '-'}
                                                                    </td>
                                                                    <td className="text-right p-2">
                                                                        {item.new_cost_price !== null ? (
                                                                            <span className={costChanged ? 'font-semibold' : ''}>
                                                                                {formatCurrency(parseFloat(item.new_cost_price.toString()))}
                                                                                {costChanged && (
                                                                                    item.new_cost_price > (item.old_cost_price || 0) ? (
                                                                                        <TrendingUp className="inline-block ml-1 h-3 w-3 text-red-600" />
                                                                                    ) : (
                                                                                        <TrendingDown className="inline-block ml-1 h-3 w-3 text-green-600" />
                                                                                    )
                                                                                )}
                                                                            </span>
                                                                        ) : '-'}
                                                                    </td>
                                                                    <td className="text-right p-2">
                                                                        {item.old_sale_price !== null ? (
                                                                            formatCurrency(parseFloat(item.old_sale_price.toString()))
                                                                        ) : '-'}
                                                                    </td>
                                                                    <td className="text-right p-2">
                                                                        {item.new_sale_price !== null ? (
                                                                            <span className={saleChanged ? 'font-semibold' : ''}>
                                                                                {formatCurrency(parseFloat(item.new_sale_price.toString()))}
                                                                                {saleChanged && (
                                                                                    item.new_sale_price > (item.old_sale_price || 0) ? (
                                                                                        <TrendingUp className="inline-block ml-1 h-3 w-3 text-red-600" />
                                                                                    ) : (
                                                                                        <TrendingDown className="inline-block ml-1 h-3 w-3 text-green-600" />
                                                                                    )
                                                                                )}
                                                                            </span>
                                                                        ) : '-'}
                                                                    </td>
                                                                    <td className="p-2">
                                                                        {item.changed_by_user?.name || '-'}
                                                                    </td>
                                                                    <td className="p-2 text-muted-foreground">
                                                                        {item.change_reason || '-'}
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </>
                            )}
                        </TabsContent>
                    </Tabs>
                </div>
            </DialogContent>
        </Dialog>
    );
}
