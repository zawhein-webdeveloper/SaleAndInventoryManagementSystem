import { useState, useEffect, useMemo, useCallback, useRef, memo } from 'react';
import { FormInput } from '@/components/common';
import { Card, CardContent } from '@/components/ui/card';
import productService from '@/lib/productService';
import saleService from '@/lib/saleService';
import { Product } from '@/lib/productService';
import type { ProductForCart } from '@/types/pos';
import { Search, Package, AlertTriangle, LayoutGrid, Tag, Award, Percent } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';
import {
    loadLayout,
    saveLayout,
    LayoutPage,
    LayoutSlotItem,
    ALL_PRODUCTS_PAGE_ID,
    getCustomPages,
} from '@/lib/posLayoutStorage';
import { POSItemLayoutSetup } from './POSItemLayoutSetup';
import discountCampaignService from '@/lib/discountCampaignService';

const IN_STOCK_PAGE_ID = 'in-stock';
const OUT_OF_STOCK_PAGE_ID = 'out-of-stock';

interface POSProductCardProps {
    product: Product;
    stock: number;
    discount: { discount_amount: number; discount_percent: number };
    onAddToCart: (product: ProductForCart, quantity: number) => void;
    getStockStatus: (productId: number) => { label: string; variant: 'destructive' | 'secondary' | 'default' };
    compact?: boolean;
}

const POSProductCard = memo(function POSProductCard({
    product,
    stock,
    discount,
    onAddToCart,
    getStockStatus,
    compact = false,
}: POSProductCardProps) {
    const { t } = useTranslation();
    const finalPrice =
        discount.discount_percent > 0
            ? product.sale_price * (1 - discount.discount_percent / 100)
            : discount.discount_amount > 0
                ? Math.max(0, product.sale_price - discount.discount_amount)
                : product.sale_price;
    const hasDiscount = discount.discount_percent > 0 || discount.discount_amount > 0;
    const stockStatus = getStockStatus(product.id);
    const isOutOfStock = stock === 0;

    const content = (
        <Card
            className={`cursor-pointer transition-all hover:shadow-md ${isOutOfStock ? 'opacity-50' : 'hover:border-primary'} ${compact ? 'aspect-square min-h-[130px] sm:min-h-[150px] relative overflow-hidden' : 'flex flex-col'}`}
            onClick={() =>
                !isOutOfStock &&
                onAddToCart(
                    {
                        ...product,
                        discount_amount: discount.discount_amount,
                        discount_percent: discount.discount_percent,
                    } as ProductForCart,
                    1
                )
            }
        >
            {compact ? (
                <>
                    <div
                        className="absolute inset-0 bg-muted bg-cover bg-center"
                        style={product.image ? { backgroundImage: `url(${product.image})` } : undefined}
                    >
                        {!product.image && (
                            <div className="absolute inset-0 flex items-center justify-center">
                                <Package className="h-10 w-10 sm:h-12 sm:w-12 text-muted-foreground" />
                            </div>
                        )}
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 to-transparent rounded-b-lg">
                        <h4 className="font-medium text-xs sm:text-sm text-white truncate text-center drop-shadow-md">
                            {product.name}
                        </h4>
                        <div className="flex items-center justify-between gap-1 mt-0.5 flex-wrap">
                            <span className="text-[10px] sm:text-xs font-bold text-white drop-shadow-md">
                                {hasDiscount ? formatCurrency(finalPrice) : formatCurrency(product.sale_price)}
                            </span>
                            <Badge variant={stockStatus.variant} className="text-[10px] sm:text-xs shrink-0 bg-white/90 text-foreground border-0">
                                {stockStatus.label}
                            </Badge>
                        </div>
                    </div>
                </>
            ) : (
                <CardContent className="p-3">
                    <div className="space-y-2">
                        <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                                <h4 className="font-semibold text-sm truncate">{product.name}</h4>
                                <p className="text-xs text-muted-foreground truncate">{product.code}</p>
                            </div>
                            {product.image ? (
                                <div className="ml-2 w-8 h-8 rounded-md overflow-hidden bg-muted flex items-center justify-center shrink-0">
                                    <img src={product.image} alt={product.name} className="object-cover w-full h-full" />
                                </div>
                            ) : (
                                <Package className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                            )}
                        </div>
                        <div className="space-y-1">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                                <div className="flex flex-col">
                                    {hasDiscount ? (
                                        <>
                                            <span className="font-bold text-primary">{formatCurrency(finalPrice)}</span>
                                            <span className="text-xs text-muted-foreground line-through">
                                                {formatCurrency(product.sale_price)}
                                            </span>
                                        </>
                                    ) : (
                                        <span className="font-bold text-primary">{formatCurrency(product.sale_price)}</span>
                                    )}
                                </div>
                                <Badge variant={stockStatus.variant} className="text-xs">
                                    {stockStatus.label}
                                </Badge>
                            </div>
                            {hasDiscount && (
                                <div className="text-xs text-green-600 font-medium">
                                    {discount.discount_percent > 0
                                        ? `${discount.discount_percent}% ${t('pos.off', 'OFF')}`
                                        : `${formatCurrency(discount.discount_amount)} ${t('pos.off', 'OFF')}`}
                                </div>
                            )}
                        </div>
                    </div>
                </CardContent>
            )}
        </Card>
    );
    return content;
});

function ProductCardSkeleton({ compact }: { compact?: boolean }) {
    return (
        <Card className={compact ? 'aspect-square min-h-[130px] sm:min-h-[150px]' : ''}>
            <CardContent className={compact ? 'p-2' : 'p-3'}>
                <div className="space-y-2">
                    <div className="flex justify-between">
                        <div className="h-4 w-16 bg-muted animate-pulse rounded" />
                        {!compact && <div className="h-8 w-8 bg-muted animate-pulse rounded-md" />}
                    </div>
                    <div className="h-3 w-12 bg-muted animate-pulse rounded" />
                    <div className="h-5 w-14 bg-muted animate-pulse rounded" />
                </div>
            </CardContent>
        </Card>
    );
}

interface LayoutSlotTileProps {
    slot: LayoutSlotItem;
    products: Product[];
    stockInfo: Record<number, number>;
    discountInfo: Record<number, { discount_amount: number; discount_percent: number }>;
    onAddToCart: (product: ProductForCart, quantity: number) => void;
    getStockStatus: (productId: number) => { label: string; variant: 'destructive' | 'secondary' | 'default' };
    onSlotClick?: (type: SlotFilterType, id: number, name: string) => void;
}

function LayoutSlotTile({ slot, products, stockInfo, discountInfo, onAddToCart, getStockStatus, onSlotClick }: LayoutSlotTileProps) {
    const { t } = useTranslation();
    if (slot.type === 'product') {
        const product = products.find((p) => p.id === slot.id);
        if (!product) {
            return (
                <div className="aspect-square min-h-[130px] sm:min-h-[150px] rounded-lg border border-muted bg-muted/30 flex items-center justify-center p-2">
                    <span className="text-xs text-muted-foreground truncate text-center">{slot.name}</span>
                </div>
            );
        }
        const stock = stockInfo[product.id] ?? 0;
        const discount = discountInfo[product.id] || { discount_amount: 0, discount_percent: 0 };
        return (
            <POSProductCard
                product={product}
                stock={stock}
                discount={discount}
                onAddToCart={onAddToCart}
                getStockStatus={getStockStatus}
                compact
            />
        );
    }
    const slotButtonClass = 'w-full h-full min-h-[130px] sm:min-h-[150px] aspect-square rounded-lg border-2 flex flex-col items-center justify-center p-2 text-center cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2';

    if (slot.type === 'category') {
        return (
            <button
                type="button"
                className={`${slotButtonClass} border-primary/30 bg-primary/5 hover:bg-primary/10 text-left`}
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSlotClick?.('category', slot.id, slot.name);
                }}
            >
                <Tag className="h-6 w-6 text-primary mb-1 shrink-0" />
                <span className="text-xs font-medium truncate w-full">{slot.name}</span>
                <span className="text-[10px] text-muted-foreground">{t('pos.category', 'Category')}</span>
            </button>
        );
    }
    if (slot.type === 'brand') {
        return (
            <button
                type="button"
                className={`${slotButtonClass} border-primary/30 bg-primary/5 hover:bg-primary/10 text-left`}
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSlotClick?.('brand', slot.id, slot.name);
                }}
            >
                <Award className="h-6 w-6 text-primary mb-1 shrink-0" />
                <span className="text-xs font-medium truncate w-full">{slot.name}</span>
                <span className="text-[10px] text-muted-foreground">{t('pos.brand', 'Brand')}</span>
            </button>
        );
    }
    if (slot.type === 'discount') {
        return (
            <button
                type="button"
                className={`${slotButtonClass} border-green-500/40 bg-green-500/10 hover:bg-green-500/20 text-left`}
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSlotClick?.('discount', slot.id, slot.name);
                }}
            >
                <Percent className="h-6 w-6 text-green-600 mb-1 shrink-0" />
                <span className="text-xs font-medium truncate w-full">{slot.name}</span>
                {slot.meta && <span className="text-[10px] text-green-700 font-medium">{slot.meta}</span>}
            </button>
        );
    }
    return null;
}

export type SlotFilterType = 'category' | 'brand' | 'discount';

interface POSProductGridProps {
    warehouseId: number;
    onAddToCart: (product: ProductForCart, quantity: number) => void;
    barcodeInput: string;
    onBarcodeScanned: () => void;
    refreshStockTrigger?: number;
    soldItems?: Array<{ product_id: number; quantity: number }>;
    onApplyDiscountCampaign?: (campaignId: number) => void;
}

export function POSProductGrid({ warehouseId, onAddToCart, barcodeInput, onBarcodeScanned, refreshStockTrigger, soldItems, onApplyDiscountCampaign }: POSProductGridProps) {
    const { t } = useTranslation();
    const [products, setProducts] = useState<Product[]>([]);
    const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [stockInfo, setStockInfo] = useState<Record<number, number>>({});
    const [discountInfo, setDiscountInfo] = useState<Record<number, { discount_amount: number; discount_percent: number }>>({});
    const [barcodeError, setBarcodeError] = useState<string | null>(null);
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const barcodeScanTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const [layoutPages, setLayoutPages] = useState<LayoutPage[]>(() => loadLayout());
    const [activeLayoutTabId, setActiveLayoutTabId] = useState<string>(ALL_PRODUCTS_PAGE_ID);
    const [layoutSetupOpen, setLayoutSetupOpen] = useState(false);
    const [discountCampaignProductIds, setDiscountCampaignProductIds] = useState<Record<number, number[]>>({});
    const [selectedSlotFilter, setSelectedSlotFilter] = useState<{ type: SlotFilterType; id: number; name: string } | null>(null);

    // Monitor online status
    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);


    const loadProducts = useCallback(async () => {
        if (!isOnline) {
            setLoading(false);
            setProducts([]);
            return;
        }

        try {
            setLoading(true);
            const response = await productService.all();
            if (response.success && response.data) {
                let productData: Product[] = [];
                if (Array.isArray(response.data)) {
                    productData = response.data;
                } else if (response.data && typeof response.data === 'object' && 'data' in response.data) {
                    productData = Array.isArray((response.data as any).data) ? (response.data as any).data : [];
                }

                setProducts(productData.length > 0 ? productData : []);
            } else {
                setProducts([]);
            }
        } catch (error) {
            console.error('Failed to load products:', error);
            setProducts([]);
        } finally {
            setLoading(false);
        }
    }, [isOnline]);

    const loadStockInfo = useCallback(async () => {
        if (!warehouseId || products.length === 0 || !isOnline) {
            return;
        }

        const stockMap: Record<number, number> = {};
        const discountMap: Record<number, { discount_amount: number; discount_percent: number }> = {};
        const productIds = products.map(p => p.id);
        const batchSize = 50;
        for (let i = 0; i < productIds.length; i += batchSize) {
            const batch = productIds.slice(i, i + batchSize);
            try {
                const response = await saleService.getBatchStock(batch, warehouseId);
                if (response.success && response.data) {
                    for (const stockData of response.data) {
                        stockMap[stockData.product_id] = stockData.available_stock;
                        discountMap[stockData.product_id] = {
                            discount_amount: stockData.discount_amount || 0,
                            discount_percent: stockData.discount_percent || 0,
                        };
                    }
                }
            } catch (error) {
                console.error('Failed to load batch stock:', error);
                batch.forEach(productId => {
                    stockMap[productId] = 0;
                    discountMap[productId] = { discount_amount: 0, discount_percent: 0 };
                });
            }
        }

        setStockInfo(stockMap);
        setDiscountInfo(discountMap);
    }, [warehouseId, products.length, isOnline]);
    useEffect(() => {
        loadProducts();
    }, [loadProducts]);

    useEffect(() => {
        if (warehouseId && products.length > 0) {
            setStockInfo({});
            loadStockInfo();
        }
    }, [warehouseId, products.length, loadStockInfo]);

    // Load discount campaign product ids when active tab has discount slots
    const activePage = useMemo(() => layoutPages.find(p => p.id === activeLayoutTabId), [layoutPages, activeLayoutTabId]);
    const discountSlotIds = useMemo(() => {
        if (!activePage || activePage.id === ALL_PRODUCTS_PAGE_ID) return [];
        return (activePage.slots || [])
            .filter((s): s is NonNullable<typeof s> => s !== null && s.type === 'discount')
            .map(s => s.id);
    }, [activePage]);

    useEffect(() => {
        if (discountSlotIds.length === 0 || !isOnline) return;
        const missing = discountSlotIds.filter(id => !(id in discountCampaignProductIds));
        if (missing.length === 0) return;
        let cancelled = false;
        Promise.all(
            missing.map(async (id) => {
                try {
                    const res = await discountCampaignService.show(id);
                    const prods = res.data?.products ?? [];
                    return { id, ids: prods.map((p: { id: number }) => p.id) };
                } catch {
                    return { id, ids: [] };
                }
            })
        ).then((results) => {
            if (cancelled) return;
            setDiscountCampaignProductIds((prev) => {
                const next = { ...prev };
                results.forEach(({ id, ids }) => {
                    next[id] = ids;
                });
                return next;
            });
        });
        return () => { cancelled = true; };
    }, [discountSlotIds.join(','), isOnline]);

    const allowedProductIdsForTab = useMemo(() => {
        if (!activePage || activePage.id === ALL_PRODUCTS_PAGE_ID) return null;
        const productIds = new Set<number>();
        const categoryIds = new Set<number>();
        const brandIds = new Set<number>();
        for (const slot of activePage.slots || []) {
            if (!slot) continue;
            if (slot.type === 'product') productIds.add(slot.id);
            if (slot.type === 'category') categoryIds.add(slot.id);
            if (slot.type === 'brand') brandIds.add(slot.id);
            if (slot.type === 'discount') {
                (discountCampaignProductIds[slot.id] ?? []).forEach((pid) => productIds.add(pid));
            }
        }
        return { productIds, categoryIds, brandIds };
    }, [activePage, discountCampaignProductIds]);

    const lastRefreshTriggerRef = useRef(0);
    useEffect(() => {
        if (refreshStockTrigger && refreshStockTrigger !== lastRefreshTriggerRef.current && warehouseId && products.length > 0) {
            lastRefreshTriggerRef.current = refreshStockTrigger;

            if (soldItems && soldItems.length > 0) {
                setStockInfo(prev => {
                    const updated = { ...prev };
                    soldItems.forEach(item => {
                        const currentStock = updated[item.product_id] || 0;
                        updated[item.product_id] = Math.max(0, currentStock - item.quantity);
                    });
                    return updated;
                });
            }

            setTimeout(() => {
                setStockInfo(prev => {
                    return prev;
                });
                loadStockInfo();
            }, 100);
        }
    }, [refreshStockTrigger, warehouseId, products.length, loadStockInfo, soldItems]);

    useEffect(() => {
        if (barcodeScanTimeoutRef.current) {
            clearTimeout(barcodeScanTimeoutRef.current);
        }

        if (barcodeInput && barcodeInput.length > 3 && isOnline) {
            barcodeScanTimeoutRef.current = setTimeout(() => {
                handleBarcodeScan(barcodeInput);
            }, 300);
        } else if (barcodeInput && barcodeInput.length > 3 && !isOnline) {
            setBarcodeError(t('pos.noInternetBarcode', 'No internet connection. Please connect to scan barcodes.'));
        }

        return () => {
            if (barcodeScanTimeoutRef.current) {
                clearTimeout(barcodeScanTimeoutRef.current);
            }
        };
    }, [barcodeInput, isOnline]);
    /** On custom page with a slot filter (category/brand/discount clicked), filter to that only */
    const slotFilteredProducts = useMemo(() => {
        if (!selectedSlotFilter) return null;
        const { type, id } = selectedSlotFilter;
        if (type === 'category') return products.filter((p) => p.category_id === id);
        if (type === 'brand') return products.filter((p) => p.brand_id === id);
        if (type === 'discount') {
            const ids = discountCampaignProductIds[id] ?? [];
            return products.filter((p) => ids.includes(p.id));
        }
        return null;
    }, [selectedSlotFilter, products, discountCampaignProductIds]);

    const filteredProductsMemo = useMemo(() => {
        let list = products;
        if (selectedSlotFilter) {
            list = slotFilteredProducts ?? [];
        } else if (allowedProductIdsForTab) {
            const { productIds, categoryIds, brandIds } = allowedProductIdsForTab;
            list = products.filter(
                (p) =>
                    productIds.has(p.id) ||
                    (p.category_id != null && categoryIds.has(p.category_id)) ||
                    (p.brand_id != null && brandIds.has(p.brand_id))
            );
        }

        // Stock-based tabs: in-stock / out-of-stock
        if (activeLayoutTabId === IN_STOCK_PAGE_ID) {
            list = list.filter((p) => (stockInfo[p.id] ?? 0) > 0);
        }
        if (activeLayoutTabId === OUT_OF_STOCK_PAGE_ID) {
            list = list.filter((p) => (stockInfo[p.id] ?? 0) === 0);
        }

        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            list = list.filter(
                (p) =>
                    p.name.toLowerCase().includes(query) ||
                    p.code.toLowerCase().includes(query) ||
                    p.barcode?.toLowerCase().includes(query)
            );
        }
        // Order: products with stock first (then by stock desc), then out-of-stock
        return [...list].sort((a, b) => {
            const stockA = stockInfo[a.id] ?? 0;
            const stockB = stockInfo[b.id] ?? 0;
            const hasStockA = stockA > 0;
            const hasStockB = stockB > 0;
            if (hasStockA && !hasStockB) return -1;
            if (!hasStockA && hasStockB) return 1;
            if (hasStockA && hasStockB) return stockB - stockA; // higher stock first
            return 0;
        });
    }, [searchQuery, products, stockInfo, allowedProductIdsForTab, selectedSlotFilter, slotFilteredProducts, activeLayoutTabId]);

    useEffect(() => {
        setFilteredProducts(filteredProductsMemo);
    }, [filteredProductsMemo]);

    useEffect(() => {
        setSelectedSlotFilter(null);
    }, [activeLayoutTabId]);

    const handleBarcodeScan = async (barcode: string) => {
        if (!warehouseId) {
            setBarcodeError(t('pos.selectWarehouseFirst', 'Please select a warehouse first'));
            return;
        }

        try {
            setBarcodeError(null);

            const localProduct = products.find((p) => p.barcode === barcode);
            if (localProduct) {
                const stock = stockInfo[localProduct.id] ?? 0;
                if (stock > 0) {
                    onAddToCart(localProduct, 1);
                    onBarcodeScanned();
                    return;
                } else {
                    setBarcodeError(t('pos.productOutOfStock', { name: localProduct.name, defaultValue: `Product "${localProduct.name}" is out of stock` }));
                    return;
                }
            }
            if (!isOnline) {
                setBarcodeError(t('pos.noInternetBarcode', 'No internet connection. Please connect to scan barcodes.'));
                return;
            }

            const response = await saleService.getProductByBarcode(barcode, warehouseId);
            if (response.success && response.data) {
                const product = products.find((p) => p.id === response.data!.id) || {
                    id: response.data.id,
                    name: response.data.name,
                    code: response.data.code || '',
                    sale_price: response.data.sale_price || 0,
                    barcode: barcode,
                    discount_amount: response.data.discount_amount || 0,
                    discount_percent: response.data.discount_percent || 0,
                } as Product & { discount_amount?: number; discount_percent?: number };

                const availableStock = response.data.available_stock;

                if (availableStock > 0) {
                    onAddToCart({
                        id: product.id,
                        name: product.name,
                        code: product.code,
                        sale_price: product.sale_price,
                        discount_amount: response.data.discount_amount,
                        discount_percent: response.data.discount_percent,
                    } as ProductForCart, 1);
                    onBarcodeScanned();
                } else {
                    setBarcodeError(t('pos.productOutOfStock', { name: response.data.name, defaultValue: `Product "${response.data.name}" is out of stock` }));
                }
            } else {
                setBarcodeError(response.message || t('pos.productNotFound', 'Product not found'));
            }
        } catch (error: any) {
            setBarcodeError(error.message || t('pos.failedToScanBarcode', 'Failed to scan barcode'));
        }
    };

    const getStockStatus = useCallback((productId: number) => {
        const stock = stockInfo[productId] || 0;
        if (stock === 0) return { label: t('pos.outOfStock', 'Out of Stock'), variant: 'destructive' as const };
        if (stock <= 10) return { label: `${t('pos.lowStock', 'Low: ')} ${stock}`, variant: 'secondary' as const };
        return { label: `${t('pos.stock', 'Stock: ')} ${stock}`, variant: 'default' as const };
    }, [stockInfo, t]);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-muted-foreground">{t('pos.loadingProducts', 'Loading products...')}</div>
            </div>
        );
    }

    const customPages = getCustomPages(layoutPages);

    return (
        <div className="space-y-4">
            {/* Layout tabs + Customize button */}
            <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1 flex-wrap">
                    <button
                        type="button"
                        onClick={() => setActiveLayoutTabId(ALL_PRODUCTS_PAGE_ID)}
                        className={`px-3 py-1.5 rounded-md text-sm font-medium border ${activeLayoutTabId === ALL_PRODUCTS_PAGE_ID
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background border-border hover:bg-muted'
                            }`}
                    >
                        {t('pos.allProducts', 'All Products')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveLayoutTabId(IN_STOCK_PAGE_ID)}
                        className={`px-3 py-1.5 rounded-md text-sm font-medium border ${activeLayoutTabId === IN_STOCK_PAGE_ID
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background border-border hover:bg-muted'
                            }`}
                    >
                        {t('pos.inStock', 'In Stock')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveLayoutTabId(OUT_OF_STOCK_PAGE_ID)}
                        className={`px-3 py-1.5 rounded-md text-sm font-medium border ${activeLayoutTabId === OUT_OF_STOCK_PAGE_ID
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-background border-border hover:bg-muted'
                            }`}
                    >
                        {t('pos.outOfStock', 'Out of Stock')}
                    </button>
                    {customPages.map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            onClick={() => setActiveLayoutTabId(p.id)}
                            className={`px-3 py-1.5 rounded-md text-sm font-medium border ${activeLayoutTabId === p.id
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-background border-border hover:bg-muted'
                                }`}
                        >
                            {p.name}
                        </button>
                    ))}
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setLayoutSetupOpen(true)}
                    className="flex items-center gap-1.5"
                >
                    <LayoutGrid className="h-4 w-4" />
                    {t('pos.customizeLayout', 'Customize layout')}
                </Button>
            </div>

            {/* Search Bar */}
            <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <FormInput
                    id="product-search"
                    placeholder={t('pos.searchPlaceholder', 'Search by name, code, or barcode...')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    autoFocus
                />
            </div>

            {/* Barcode Error */}
            {barcodeError && (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{barcodeError}</AlertDescription>
                </Alert>
            )}

            {/* Offline Indicator */}
            {!isOnline && (
                <Alert className="bg-red-50 border-red-200">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                    <AlertDescription className="text-red-800">
                        {t('pos.offlineWarning', 'You are offline. Please check your internet connection to load products and process sales.')}
                    </AlertDescription>
                </Alert>
            )}

            {/* Main content: same area shows either slot grid OR product list (custom page) or product list only (All Products) */}
            {activePage && activePage.id !== ALL_PRODUCTS_PAGE_ID ? (
                /* Custom page: show slot grid OR (when category/brand/discount clicked) product list in same place */
                selectedSlotFilter ? (
                    <>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2 py-2 px-3 rounded-lg bg-primary/10 border border-primary/20">
                            <span className="text-xs sm:text-sm truncate">
                                {selectedSlotFilter.type === 'category' && (
                                    <>{t('pos.productsInCategory', { name: selectedSlotFilter.name, defaultValue: `Products in Category: ${selectedSlotFilter.name}` })}</>
                                )}
                                {selectedSlotFilter.type === 'brand' && (
                                    <>{t('pos.productsInBrand', { name: selectedSlotFilter.name, defaultValue: `Products in Brand: ${selectedSlotFilter.name}` })}</>
                                )}
                                {selectedSlotFilter.type === 'discount' && (
                                    <>{t('pos.productsInDiscount', { name: selectedSlotFilter.name, defaultValue: `Products in Discount: ${selectedSlotFilter.name}` })}</>
                                )}
                                {!loading && (
                                    <span className="text-muted-foreground ml-1">
                                        ({filteredProducts.length} {filteredProducts.length === 1 ? t('pos.productCount', 'product') : t('pos.productsCount', 'products')})
                                    </span>
                                )}
                            </span>
                            <Button type="button" variant="outline" size="sm" onClick={() => setSelectedSlotFilter(null)} className="shrink-0 self-start sm:self-auto">
                                {t('pos.backToLayout', 'Back to layout')}
                            </Button>
                        </div>
                        <div className="flex flex-wrap justify-start -mx-1 sm:-mx-1.5 max-h-[calc(100vh-280px)] sm:max-h-[calc(100vh-300px)] overflow-y-auto overflow-x-hidden">
                            {loading ? (
                                Array.from({ length: 20 }).map((_, i) => (
                                    <div key={`skeleton-${i}`} className="w-1/2 min-[640px]:w-1/2 min-[900px]:w-1/3 min-[1200px]:w-1/4 min-[1500px]:w-1/5 px-1 sm:px-1.5 pb-2 sm:pb-3 shrink-0">
                                        <ProductCardSkeleton compact />
                                    </div>
                                ))
                            ) : (
                                filteredProducts.map((product) => (
                                    <div key={product.id} className="w-1/2 min-[640px]:w-1/2 min-[900px]:w-1/3 min-[1200px]:w-1/4 min-[1500px]:w-1/5 px-1 sm:px-1.5 pb-2 sm:pb-3 shrink-0">
                                        <POSProductCard
                                            product={product}
                                            stock={stockInfo[product.id] || 0}
                                            discount={discountInfo[product.id] || { discount_amount: 0, discount_percent: 0 }}
                                            onAddToCart={onAddToCart}
                                            getStockStatus={getStockStatus}
                                            compact
                                        />
                                    </div>
                                ))
                            )}
                        </div>
                        {!loading && filteredProducts.length === 0 && (
                            <div className="text-center py-8 text-muted-foreground">
                        {selectedSlotFilter.type === 'category' ? (
                                    <>{t('pos.noProductsInCategory', { name: selectedSlotFilter.name, defaultValue: `No products in category "${selectedSlotFilter.name}"` })}</>
                                ) : selectedSlotFilter.type === 'brand' ? (
                                    <>{t('pos.noProductsInBrand', { name: selectedSlotFilter.name, defaultValue: `No products in brand "${selectedSlotFilter.name}"` })}</>
                                ) : (
                                    <>{t('pos.noProductsInDiscount', 'No products in this discount campaign')}</>
                                )}
                            </div>
                        )}
                    </>
                ) : (
                    activePage.slots && activePage.slots.length > 0 ? (
                        <div className="flex flex-wrap justify-start -mx-1 sm:-mx-1.5 max-h-[calc(100vh-280px)] sm:max-h-[calc(100vh-300px)] overflow-y-auto overflow-x-hidden">
                            {activePage.slots.map((slot, index) => {
                                if (!slot) {
                                    return (
                                        <div
                                            key={index}
                                            className="w-1/2 min-[900px]:w-1/3 min-[1200px]:w-1/4 min-[1500px]:w-1/5 px-1 sm:px-1.5 shrink-0 pb-2 sm:pb-3"
                                        >
                                            <div className="w-full aspect-square rounded-lg border border-dashed border-muted bg-muted/20" />
                                        </div>
                                    );
                                }
                                return (
                                    <div
                                        key={`${slot.type}-${slot.id}-${index}`}
                                        className="w-1/2 min-[900px]:w-1/3 min-[1200px]:w-1/4 min-[1500px]:w-1/5 px-1 sm:px-1.5 shrink-0 pb-2 sm:pb-3"
                                    >
                                        <LayoutSlotTile
                                            slot={slot}
                                            products={products}
                                            stockInfo={stockInfo}
                                            discountInfo={discountInfo}
                                            onAddToCart={onAddToCart}
                                            getStockStatus={getStockStatus}
                                            onSlotClick={(type, id, name) => {
                                                setSelectedSlotFilter({ type, id, name });
                                                if (type === 'discount') onApplyDiscountCampaign?.(id);
                                            }}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    ) : null
                )
            ) : (
                /* All Products tab: product list only */
                <>
                    <div className="flex flex-wrap justify-start -mx-1 sm:-mx-1.5 max-h-[calc(100vh-280px)] sm:max-h-[calc(100vh-300px)] overflow-y-auto overflow-x-hidden">
                        {loading ? (
                            Array.from({ length: 20 }).map((_, i) => (
                                <div key={`skeleton-${i}`} className="w-1/2 min-[640px]:w-1/2 min-[900px]:w-1/3 min-[1200px]:w-1/4 min-[1500px]:w-1/5 px-1 sm:px-1.5 pb-2 sm:pb-3 shrink-0">
                                    <ProductCardSkeleton compact />
                                </div>
                            ))
                        ) : (
                            filteredProducts.map((product) => (
                                <div key={product.id} className="w-1/2 min-[640px]:w-1/2 min-[900px]:w-1/3 min-[1200px]:w-1/4 min-[1500px]:w-1/5 px-1 sm:px-1.5 pb-2 sm:pb-3 shrink-0">
                                    <POSProductCard
                                        product={product}
                                        stock={stockInfo[product.id] || 0}
                                        discount={discountInfo[product.id] || { discount_amount: 0, discount_percent: 0 }}
                                        onAddToCart={onAddToCart}
                                        getStockStatus={getStockStatus}
                                        compact
                                    />
                                </div>
                            ))
                        )}
                    </div>
                    {!loading && filteredProducts.length === 0 && (
                        <div className="text-center py-8 text-muted-foreground">
                            {activeLayoutTabId === IN_STOCK_PAGE_ID
                                ? t('pos.noProductsInStock', 'No products in stock')
                                : activeLayoutTabId === OUT_OF_STOCK_PAGE_ID
                                    ? t('pos.noOutOfStockProducts', 'No out-of-stock products')
                                    : t('pos.noProductsFound', 'No products found')}
                        </div>
                    )}
                </>
            )}

            <POSItemLayoutSetup
                open={layoutSetupOpen}
                onClose={() => setLayoutSetupOpen(false)}
                initialLayout={layoutPages}
                onSaved={(pages) => {
                    setLayoutPages(pages);
                    saveLayout(pages);
                }}
            />
        </div>
    );
}

