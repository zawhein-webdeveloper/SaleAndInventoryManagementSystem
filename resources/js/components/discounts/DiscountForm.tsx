import { useState, useEffect, useImperativeHandle, forwardRef, useCallback } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { FormInput } from '@/components/common';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { DiscountCampaign } from '@/lib/discountCampaignService';
import discountCampaignService from '@/lib/discountCampaignService';
import productService, { Product } from '@/lib/productService';
import { toast } from '@/lib/toast';
import { formatCurrency } from '@/lib/utils';
import { Loader2, Package } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { DatePicker } from '@/components/ui/date-picker';
import { parse } from 'date-fns';

export interface DiscountFormRef {
    submit: () => Promise<boolean>;
}

interface DiscountFormProps {
    campaign?: DiscountCampaign | null;
    onSuccess?: () => void;
    onCancel?: () => void;
}

export const DiscountForm = forwardRef<DiscountFormRef, DiscountFormProps>(
    ({ campaign, onSuccess }, ref) => {
        const { t } = useTranslation();
        const [title, setTitle] = useState('');
        const [discountAmount, setDiscountAmount] = useState(0);
        const [discountPercent, setDiscountPercent] = useState(0);
        const [startTime, setStartTime] = useState('');
        const [endTime, setEndTime] = useState('');
        const [isActive, setIsActive] = useState(true);
        const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
        const [products, setProducts] = useState<Product[]>([]);
        const [loading, setLoading] = useState(false);
        const [searchTerm, setSearchTerm] = useState('');

        const loadProducts = useCallback(async () => {
            try {
                setLoading(true);
                const response = await productService.list({ per_page: 1000 });
                if (response.success && response.data) {
                    setProducts(Array.isArray(response.data) ? response.data : []);
                }
            } catch (error) {
                console.error('Failed to load products:', error);
                toast({
                    title: t('common.error'),
                    description: t('discounts.loadProductsFailed'),
                    variant: 'destructive',
                });
            } finally {
                setLoading(false);
            }
        }, [t]);

        useEffect(() => {
            if (campaign) {
                setTitle(campaign.title);
                setDiscountAmount(campaign.discount_amount);
                setDiscountPercent(campaign.discount_percent);
                setStartTime(new Date(campaign.start_time).toISOString().slice(0, 16));
                setEndTime(new Date(campaign.end_time).toISOString().slice(0, 16));
                setIsActive(campaign.is_active);
                setSelectedProductIds(campaign.products?.map(p => p.id) || []);
            } else {
                const defaultEndTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
                setStartTime(new Date().toISOString().slice(0, 16));
                setEndTime(defaultEndTime.toISOString().slice(0, 16));
            }
            void loadProducts();
        }, [campaign, loadProducts]);

        const parseYmd = (v: string): Date | undefined => {
            if (!v) return undefined;
            const d = parse(v, 'yyyy-MM-dd', new Date());
            return Number.isNaN(d.getTime()) ? undefined : d;
        };

        const toYmd = (d: Date | undefined): string =>
            d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';

        const getDatePart = (dt: string): string => (dt ? dt.slice(0, 10) : '');
        const getTimePart = (dt: string): string => (dt ? dt.slice(11, 16) : '');

        const setDatePart = (prev: string, nextYmd: string): string => {
            const time = getTimePart(prev) || '00:00';
            return nextYmd ? `${nextYmd}T${time}` : '';
        };

        const setTimePart = (prev: string, nextTime: string): string => {
            const date = getDatePart(prev) || toYmd(new Date());
            const time = nextTime || '00:00';
            return date ? `${date}T${time}` : '';
        };

        const handleProductToggle = (productId: number) => {
            setSelectedProductIds(prev => {
                if (prev.includes(productId)) {
                    return prev.filter(id => id !== productId);
                } else {
                    return [...prev, productId];
                }
            });
        };

        const handleDiscountAmountChange = (value: string) => {
            const numValue = parseFloat(value) || 0;
            setDiscountAmount(numValue);
            if (numValue > 0) {
                setDiscountPercent(0);
            }
        };

        const handleDiscountPercentChange = (value: string) => {
            const numValue = parseFloat(value) || 0;
            setDiscountPercent(numValue);
            if (numValue > 0) {
                setDiscountAmount(0);
            }
        };

        const handleSubmit = useCallback(async (): Promise<boolean> => {
                if (!title.trim()) {
                    toast({
                        title: t('discounts.validationTitle'),
                        description: t('discounts.titleRequired'),
                        variant: 'destructive',
                    });
                    return false;
                }

                if (!startTime || !endTime) {
                    toast({
                        title: t('discounts.validationTitle'),
                        description: t('discounts.startEndRequired'),
                        variant: 'destructive',
                    });
                    return false;
                }

                if (new Date(startTime) >= new Date(endTime)) {
                    toast({
                        title: t('discounts.validationTitle'),
                        description: t('discounts.endAfterStart'),
                        variant: 'destructive',
                    });
                    return false;
                }

                if (discountAmount === 0 && discountPercent === 0) {
                    toast({
                        title: t('discounts.validationTitle'),
                        description: t('discounts.discountAmountOrPercent'),
                        variant: 'destructive',
                    });
                    return false;
                }

                if (selectedProductIds.length === 0) {
                    toast({
                        title: t('discounts.validationTitle'),
                        description: t('discounts.selectAtLeastOneProduct'),
                        variant: 'destructive',
                    });
                    return false;
                }

                try {
                    const data = {
                        title: title.trim(),
                        discount_amount: discountAmount,
                        discount_percent: discountPercent,
                        start_time: new Date(startTime).toISOString(),
                        end_time: new Date(endTime).toISOString(),
                        is_active: isActive,
                        product_ids: selectedProductIds,
                    };

                    if (campaign) {
                        await discountCampaignService.update(campaign.id, data);
                        toast({
                            title: t('common.success'),
                            description: t('discounts.updatedSuccess'),
                            variant: 'success',
                        });
                    } else {
                        await discountCampaignService.create(data);
                        toast({
                            title: t('common.success'),
                            description: t('discounts.createdSuccess'),
                            variant: 'success',
                        });
                    }

                    onSuccess?.();
                    return true;
                } catch (error: any) {
                    console.error('Failed to save discount campaign:', error);
                    toast({
                        title: t('common.error'),
                        description:
                            error.response?.data?.message ||
                            t('discounts.saveFailed'),
                        variant: 'destructive',
                    });
                    return false;
                }
        }, [
            title,
            startTime,
            endTime,
            discountAmount,
            discountPercent,
            isActive,
            selectedProductIds,
            campaign,
            onSuccess,
            t,
        ]);

        useImperativeHandle(ref, () => ({
            submit: handleSubmit,
        }), [handleSubmit]);

        const filteredProducts = products.filter(product =>
            product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.code?.toLowerCase().includes(searchTerm.toLowerCase())
        );

        return (
            <div className="space-y-6">
                {/* Basic Information */}
                <div className="space-y-4">
                    <FormInput
                        label={t('discounts.campaignTitle')}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder={t('discounts.campaignTitlePlaceholder')}
                        required
                    />

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-sm font-medium">
                                Start Time <span className="text-destructive">*</span>
                            </Label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <DatePicker
                                    value={parseYmd(getDatePart(startTime))}
                                    onChange={(d) => setStartTime(setDatePart(startTime, toYmd(d)))}
                                    placeholder="Pick date"
                                />
                                <FormInput
                                    type="time"
                                    value={getTimePart(startTime)}
                                    onChange={(e) => setStartTime(setTimePart(startTime, e.target.value))}
                                    required
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-medium">
                                {t('discounts.endTime')}{' '}
                                <span className="text-destructive">*</span>
                            </Label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <DatePicker
                                    value={parseYmd(getDatePart(endTime))}
                                    onChange={(d) => setEndTime(setDatePart(endTime, toYmd(d)))}
                                    placeholder={t('discounts.pickDate')}
                                />
                                <FormInput
                                    type="time"
                                    value={getTimePart(endTime)}
                                    onChange={(e) => setEndTime(setTimePart(endTime, e.target.value))}
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <FormInput
                            label={t('discounts.discountAmount')}
                            type="number"
                            step="0.01"
                            min="0"
                            value={discountAmount.toString()}
                            onChange={(e) => handleDiscountAmountChange(e.target.value)}
                            placeholder="0.00"
                            disabled={discountPercent > 0}
                        />
                        <FormInput
                            label={t('discounts.discountPercent')}
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={discountPercent.toString()}
                            onChange={(e) => handleDiscountPercentChange(e.target.value)}
                            placeholder="0.00"
                            disabled={discountAmount > 0}
                        />
                    </div>

                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="is-active"
                            checked={isActive}
                            onCheckedChange={(checked) => setIsActive(checked === true)}
                        />
                        <Label htmlFor="is-active" className="text-sm font-medium cursor-pointer">
                            Active
                        </Label>
                    </div>
                </div>

                {/* Product Selection */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-semibold">
                                {t('discounts.selectProducts')}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                {t('discounts.selectedCount', {
                                    count: selectedProductIds.length,
                                })}
                            </p>
                        </div>
                        <FormInput
                            type="text"
                            placeholder={t('discounts.searchProducts')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-64"
                        />
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto p-2">
                            {filteredProducts.map((product) => {
                                const isSelected = selectedProductIds.includes(product.id);
                                const discountedPrice = discountPercent > 0
                                    ? parseFloat(product.sale_price?.toString() || '0') * (1 - discountPercent / 100)
                                    : Math.max(0, parseFloat(product.sale_price?.toString() || '0') - discountAmount);

                                return (
                                    <Card
                                        key={product.id}
                                        className={cn(
                                            "cursor-pointer transition-all hover:shadow-md",
                                            isSelected && "ring-2 ring-primary"
                                        )}
                                        onClick={() => handleProductToggle(product.id)}
                                    >
                                        <CardHeader className="pb-3">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <CardTitle className="text-sm line-clamp-2">{product.name}</CardTitle>
                                                    <p className="text-xs text-muted-foreground mt-1">
                                                        {product.code}
                                                    </p>
                                                </div>
                                                <Checkbox
                                                    checked={isSelected}
                                                    onCheckedChange={() => handleProductToggle(product.id)}
                                                    onClick={(e) => e.stopPropagation()}
                                                />
                                            </div>
                                        </CardHeader>
                                        <CardContent className="pt-0">
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between text-sm">
                                                    <span className="text-muted-foreground">
                                                        {t('discounts.price')}:
                                                    </span>
                                                    <span className="font-semibold">
                                                        {formatCurrency(parseFloat(product.sale_price?.toString() || '0'))}
                                                    </span>
                                                </div>
                                                {(discountAmount > 0 || discountPercent > 0) && (
                                                    <div className="space-y-1 pt-2 border-t">
                                                        <div className="flex items-center justify-between text-xs">
                                                            <span className="text-muted-foreground">Discounted:</span>
                                                            <span className="font-semibold text-green-600">
                                                                {formatCurrency(discountedPrice)}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-between text-xs">
                                                            <span className="text-muted-foreground">
                                                                {t('discounts.save')}:
                                                            </span>
                                                            <span>
                                                                {discountPercent > 0
                                                                    ? `${discountPercent}%`
                                                                    : formatCurrency(discountAmount)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                )}
                                                {product.category && (
                                                    <Badge variant="outline" className="text-xs">
                                                        {product.category.name}
                                                    </Badge>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}

                    {filteredProducts.length === 0 && !loading && (
                        <div className="text-center py-8 text-muted-foreground">
                            <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                            <p>{t('discounts.noProductsFound')}</p>
                        </div>
                    )}
                </div>
            </div>
        );
    }
);

DiscountForm.displayName = 'DiscountForm';
