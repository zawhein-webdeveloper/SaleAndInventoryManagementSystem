import { useState, useEffect, useCallback } from 'react';
import {
    LayoutPage,
    LayoutSlotItem,
    DEFAULT_GRID_SIZE,
    MAX_PAGES,
    ALL_PRODUCTS_PAGE_ID,
    saveLayout,
    getCustomPages,
} from '@/lib/posLayoutStorage';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/common';
import { GripVertical, Search, X, Package } from 'lucide-react';
import productService, { Product } from '@/lib/productService';
import categoryService, { Category } from '@/lib/categoryService';
import brandService, { Brand } from '@/lib/brandService';
import discountCampaignService, { DiscountCampaign } from '@/lib/discountCampaignService';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/hooks/useTranslation';

const ADD_ITEM_TABS = ['ITEMS', 'CATEGORIES', 'BRANDS', 'DISCOUNTS'] as const;
type AddItemTab = (typeof ADD_ITEM_TABS)[number];

interface POSItemLayoutSetupProps {
    open: boolean;
    onClose: () => void;
    initialLayout: LayoutPage[];
    onSaved: (layout: LayoutPage[]) => void;
}

export function POSItemLayoutSetup({ open, onClose, initialLayout, onSaved }: POSItemLayoutSetupProps) {
    const { t } = useTranslation();
    const [pages, setPages] = useState<LayoutPage[]>(initialLayout);
    const [activePageId, setActivePageId] = useState<string>(ALL_PRODUCTS_PAGE_ID);
    const [addItemOpen, setAddItemOpen] = useState(false);
    const [addItemTab, setAddItemTab] = useState<AddItemTab>('ITEMS');
    const [targetSlotIndex, setTargetSlotIndex] = useState<number | null>(null);
    const [search, setSearch] = useState('');
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [brands, setBrands] = useState<Brand[]>([]);
    const [discounts, setDiscounts] = useState<DiscountCampaign[]>([]);
    const [loading, setLoading] = useState(false);
    const [draggedSlotIndex, setDraggedSlotIndex] = useState<number | null>(null);
    const [dragOverSlotIndex, setDragOverSlotIndex] = useState<number | null>(null);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [pageIdToDelete, setPageIdToDelete] = useState<string | null>(null);

    const customPages = getCustomPages(pages);
    const activePage = pages.find(p => p.id === activePageId);
    const isAllProducts = activePageId === ALL_PRODUCTS_PAGE_ID;
    const canAddPage = pages.length < MAX_PAGES;

    const loadProducts = useCallback(async () => {
        setLoading(true);
        try {
            const res = await productService.all({ per_page: 500 });
            const data = Array.isArray(res.data) ? res.data : (res.data as any)?.data ?? [];
            setProducts(data);
        } catch {
            setProducts([]);
        } finally {
            setLoading(false);
        }
    }, []);
    const loadCategories = useCallback(async () => {
        try {
            const res = await categoryService.all();
            setCategories(res.data ?? []);
        } catch {
            setCategories([]);
        }
    }, []);
    const loadBrands = useCallback(async () => {
        try {
            const res = await brandService.all();
            setBrands(res.data ?? []);
        } catch {
            setBrands([]);
        }
    }, []);
    const loadDiscounts = useCallback(async () => {
        try {
            const res = await discountCampaignService.list({ per_page: 100 });
            setDiscounts(res.data ?? []);
        } catch {
            setDiscounts([]);
        }
    }, []);

    useEffect(() => {
        if (addItemOpen) {
            loadProducts();
            loadCategories();
            loadBrands();
            loadDiscounts();
        }
    }, [addItemOpen, loadProducts, loadCategories, loadBrands, loadDiscounts]);

    // Load products when setup opens so we can show product images in slots
    useEffect(() => {
        if (open) {
            loadProducts();
        }
    }, [open, loadProducts]);

    const openAddItem = (slotIndex: number) => {
        setTargetSlotIndex(slotIndex);
        setAddItemOpen(true);
        setSearch('');
    };

    const addToSlot = useCallback(
        (item: LayoutSlotItem) => {
            if (!activePage || activePage.id === ALL_PRODUCTS_PAGE_ID) return;
            const slotIndex = targetSlotIndex ?? activePage.slots.findIndex(s => !s);
            if (slotIndex < 0 || slotIndex >= activePage.slots.length) return;
            setPages(prev =>
                prev.map(p =>
                    p.id === activePage.id
                        ? {
                              ...p,
                              slots: p.slots.map((s, i) =>
                                  i === slotIndex ? item : s
                              ) as (LayoutSlotItem | null)[],
                          }
                        : p
                )
            );
            setAddItemOpen(false);
            setTargetSlotIndex(null);
        },
        [activePage, targetSlotIndex]
    );

    const removeFromSlot = useCallback(
        (index: number) => {
            if (!activePage || activePage.id === ALL_PRODUCTS_PAGE_ID) return;
            setPages(prev =>
                prev.map(p =>
                    p.id === activePage.id
                        ? {
                              ...p,
                              slots: p.slots.map((s, i) => (i === index ? null : s)),
                          }
                        : p
                )
            );
        },
        [activePage]
    );

    const handlePageNameChange = (pageId: string, name: string) => {
        // Prevent empty names
        if (!name.trim()) return;
        setPages(prev =>
            prev.map(p => (p.id === pageId ? { ...p, name } : p))
        );
    };

    const deletePage = (pageId: string) => {
        if (pageId === ALL_PRODUCTS_PAGE_ID) return;
        setPageIdToDelete(pageId);
        setDeleteConfirmOpen(true);
    };

    const confirmDeletePage = () => {
        if (!pageIdToDelete) return;
        setPages(prev => {
            const newPages = prev.filter(p => p.id !== pageIdToDelete);
            if (activePageId === pageIdToDelete) {
                setActivePageId(ALL_PRODUCTS_PAGE_ID);
            }
            return newPages;
        });
        setDeleteConfirmOpen(false);
        setPageIdToDelete(null);
    };

    const addNewPage = () => {
        if (!canAddPage) return;
        const newPage: LayoutPage = {
            id: `page-${Date.now()}`,
            name: `${t('pos.page', 'Page')} ${customPages.length + 1}`,
            slots: Array.from({ length: DEFAULT_GRID_SIZE }, () => null),
        };
        setPages(prev => [...prev, newPage]);
        setActivePageId(newPage.id);
    };

    const handleDone = () => {
        saveLayout(pages);
        onSaved(pages);
        onClose();
    };

    const handleDragStartSlot = (e: React.DragEvent, index: number) => {
        if (!activePage?.slots[index]) return;
        e.dataTransfer.setData('application/json', JSON.stringify({ type: 'slot', index, item: activePage.slots[index] }));
        e.dataTransfer.effectAllowed = 'move';
        setDraggedSlotIndex(index);
    };
    const handleDragOverSlot = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setDragOverSlotIndex(index);
    };
    const handleDragLeaveSlot = () => setDragOverSlotIndex(null);
    const handleDropSlot = (e: React.DragEvent, toIndex: number) => {
        e.preventDefault();
        setDragOverSlotIndex(null);
        setDraggedSlotIndex(null);
        try {
            const raw = e.dataTransfer.getData('application/json');
            if (!raw) return;
            const data = JSON.parse(raw);
            if (data.type === 'slot' && activePage && typeof data.index === 'number') {
                const fromIndex = data.index;
                const slots = [...activePage.slots];
                const a = slots[fromIndex];
                const b = slots[toIndex];
                slots[fromIndex] = b;
                slots[toIndex] = a;
                setPages(prev =>
                    prev.map(p => (p.id === activePage.id ? { ...p, slots } : p))
                );
                return;
            }
            if (data.type === 'item' && data.item && activePage) {
                const item = data.item as LayoutSlotItem;
                const slots = [...activePage.slots];
                slots[toIndex] = item;
                setPages(prev =>
                    prev.map(p => (p.id === activePage.id ? { ...p, slots } : p))
                );
            }
        } catch (_) {}
    };
    const handleDragEndSlot = () => {
        setDraggedSlotIndex(null);
        setDragOverSlotIndex(null);
    };

    const filteredProducts = search.trim()
        ? products.filter(
              p =>
                  p.name.toLowerCase().includes(search.toLowerCase()) ||
                  p.code?.toLowerCase().includes(search.toLowerCase())
          )
        : products;
    const filteredCategories = search.trim()
        ? categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase()))
        : categories;
    const filteredBrands = search.trim()
        ? brands.filter(b => b.name.toLowerCase().includes(search.toLowerCase()))
        : brands;
    const filteredDiscounts = search.trim()
        ? discounts.filter(d => d.title.toLowerCase().includes(search.toLowerCase()))
        : discounts;

    return (
        <>
            <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
                <DialogContent
                    className="h-[90vh] min-h-[640px] overflow-hidden flex flex-col p-0 gap-0"
                    style={{ width: '98vw', maxWidth: '1920px' }}
                    onPointerDownOutside={(e) => e.preventDefault()}
                >
                    <div className="flex flex-1 min-h-0">
                        {/* Left: Grid + Tabs */}
                        <div className="flex-1 flex flex-col min-w-0 p-6 border-r overflow-auto">
                            {!isAllProducts && activePage && (
                                <div className="grid grid-cols-5 gap-4 mb-6">
                                    {activePage.slots.map((slot, index) => (
                                        <div
                                            key={index}
                                            className={cn(
                                                'aspect-square rounded-xl border-2 border-dashed flex items-center justify-center relative transition-colors min-h-[120px]',
                                                slot
                                                    ? 'border-primary/50 bg-primary/5'
                                                    : 'border-muted-foreground/30 bg-muted/30 hover:bg-muted/50',
                                                dragOverSlotIndex === index && 'ring-2 ring-primary',
                                                draggedSlotIndex === index && 'opacity-50'
                                            )}
                                            onDragOver={(e) => handleDragOverSlot(e, index)}
                                            onDragLeave={handleDragLeaveSlot}
                                            onDrop={(e) => handleDropSlot(e, index)}
                                            onDragEnd={handleDragEndSlot}
                                            onClick={() => !slot && openAddItem(index)}
                                            draggable={!!slot}
                                            onDragStart={(e) => handleDragStartSlot(e, index)}
                                        >
                                            {slot ? (
                                                <>
                                                    {slot.type === 'product' ? (
                                                        (() => {
                                                            const product = products.find(p => p.id === slot.id);
                                                            return product?.image ? (
                                                                <div className="absolute inset-0 flex flex-col">
                                                                    <div className="w-full flex-1 h-100 overflow-hidden bg-muted">
                                                                        <img src={product.image} alt={slot.name} className="object-cover w-full h-full min-w-full min-h-full" />
                                                                    </div>
                                                                    <span className="text-[10px] font-medium truncate w-full text-center py-0.5 px-0.5 bg-background/90 shrink-0 leading-tight">{slot.name}</span>
                                                                </div>
                                                            ) : (
                                                                <div className="absolute inset-0 flex flex-col items-center justify-center p-1">
                                                                    <div className="w-10 h-10 rounded bg-muted flex items-center justify-center shrink-0">
                                                                        <Package className="h-5 w-5 text-muted-foreground" />
                                                                    </div>
                                                                    <span className="text-xs font-medium truncate w-full text-center mt-0.5">{slot.name}</span>
                                                                </div>
                                                            );
                                                        })()
                                                    ) : (
                                                        <span className="text-sm font-medium truncate px-2 text-center">{slot.name}</span>
                                                    )}
                                                    <button
                                                        type="button"
                                                        className="absolute top-1 right-1 p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive z-10"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            removeFromSlot(index);
                                                        }}
                                                        aria-label="Remove"
                                                    >
                                                        <X className="h-4 w-4" />
                                                    </button>
                                                    <GripVertical className="absolute bottom-1 right-1 h-4 w-4 text-muted-foreground pointer-events-none" />
                                                </>
                                            ) : (
                                                <span className="text-3xl text-muted-foreground">+</span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                            {isAllProducts && (
                                <div className="flex-1 flex items-center justify-center text-muted-foreground text-base">
                                    {t('pos.firstTabDescription', 'First tab shows all products. Add custom pages below.')}
                                </div>
                            )}

                            {/* Page tabs */}
                            <div className="flex items-center gap-3 mt-auto pt-6 flex-wrap">
                                {pages.map((p) => (
                                    <div key={p.id} className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            className={cn(
                                                'px-4 py-2 rounded-lg text-base font-medium border',
                                                activePageId === p.id
                                                    ? 'bg-primary text-primary-foreground border-primary'
                                                    : 'bg-background border-border hover:bg-muted'
                                            )}
                                            onClick={() => setActivePageId(p.id)}
                                        >
                                            {p.id === ALL_PRODUCTS_PAGE_ID ? t('pos.allProducts', 'All Products') : p.name}
                                        </button>
                                        {p.id !== ALL_PRODUCTS_PAGE_ID && (
                                            <div className="flex items-center border rounded-md">
                                                <input
                                                    type="text"
                                                    value={p.name}
                                                    onChange={(e) => handlePageNameChange(p.id, e.target.value)}
                                                    onBlur={(e) => {
                                                        if (!e.target.value.trim()) {
                                                            // Revert to a default if blurred with empty
                                                            setPages(prev => prev.map(page => page.id === p.id ? { ...page, name: page.name || 'Page' } : page));
                                                        }
                                                    }}
                                                    className="w-24 text-sm px-2 py-1.5 focus:outline-none"
                                                    onClick={(e) => e.stopPropagation()}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        deletePage(p.id);
                                                    }}
                                                    className="px-2 py-1.5 text-muted-foreground hover:text-destructive border-l transition-colors"
                                                    title={t('common.delete', 'Delete')}
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                                {canAddPage && (
                                    <Button type="button" variant="outline" size="default" onClick={addNewPage} className="px-4 py-2">
                                        + {t('pos.addPage', 'ADD PAGE')}
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Right: Instructions + DONE */}
                        <div className="w-80 flex-shrink-0 flex flex-col items-center justify-center p-8 bg-muted/30">
                            <div className="flex flex-col items-center gap-6 text-center">
                                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                                    <GripVertical className="h-8 w-8 text-muted-foreground" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-semibold">{t('pos.layoutSetupTitle', 'Item layout setup')}</h3>
                                    <p className="text-base text-muted-foreground mt-2">
                                        {t('pos.layoutSetupDescription', 'Add your most used items, categories, brands, and discounts on the pages for fast access.')}
                                    </p>
                                </div>
                                <Button onClick={handleDone} className="w-full text-base py-3">
                                    {t('common.done', 'DONE')}
                                </Button>
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Add item to the page */}
            <Dialog open={addItemOpen} onOpenChange={setAddItemOpen}>
                <DialogContent className="max-w-xl w-[95vw] max-h-[85vh] min-h-[400px] flex flex-col p-6">
                    <DialogHeader>
                        <DialogTitle className="text-lg">{t('pos.addItemToPage', 'Add item to the page')}</DialogTitle>
                    </DialogHeader>
                    <div className="flex border-b gap-2">
                        {ADD_ITEM_TABS.map((tab) => (
                            <button
                                key={tab}
                                type="button"
                                className={cn(
                                    'px-4 py-2.5 text-sm font-medium border-b-2 -mb-px',
                                    addItemTab === tab
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                )}
                                onClick={() => setAddItemTab(tab)}
                            >
                                {t(`pos.tab_${tab.toLowerCase()}`, tab)}
                            </button>
                        ))}
                    </div>
                    <div className="relative py-3">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <FormInput
                            placeholder={t('common.search', 'Search...')}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9 h-10"
                        />
                    </div>
                    <div className="flex-1 overflow-y-auto min-h-[280px]">
                        {loading && <div className="text-sm text-muted-foreground">{t('common.loading', 'Loading...')}</div>}
                        {addItemTab === 'ITEMS' &&
                            !loading &&
                            filteredProducts.slice(0, 100).map((p) => (
                                <div
                                    key={p.id}
                                    draggable
                                    onDragStart={(e) => {
                                        e.dataTransfer.setData(
                                            'application/json',
                                            JSON.stringify({
                                                type: 'item',
                                                item: {
                                                    type: 'product' as const,
                                                    id: p.id,
                                                    name: p.name,
                                                    meta: formatCurrency(p.sale_price),
                                                },
                                            })
                                        );
                                        e.dataTransfer.effectAllowed = 'copy';
                                    }}
                                    className="flex items-center gap-3 py-2.5 px-3 rounded-md hover:bg-muted cursor-grab border border-transparent hover:border-border text-sm"
                                    onClick={() =>
                                        addToSlot({
                                            type: 'product',
                                            id: p.id,
                                            name: p.name,
                                            meta: formatCurrency(p.sale_price),
                                        })
                                    }
                                >
                                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted shrink-0 flex items-center justify-center">
                                        {p.image ? (
                                            <img src={p.image} alt={p.name} className="object-cover w-full h-full" />
                                        ) : (
                                            <Package className="h-6 w-6 text-muted-foreground" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <span className="font-medium truncate block">{p.name}</span>
                                        <span className="text-xs text-muted-foreground">{p.code ?? ''}</span>
                                    </div>
                                    <span className="text-sm font-medium text-muted-foreground shrink-0">{formatCurrency(p.sale_price)}</span>
                                </div>
                            ))}
                        {addItemTab === 'CATEGORIES' &&
                            !loading &&
                            filteredCategories.map((c) => (
                                <div
                                    key={c.id}
                                    draggable
                                    onDragStart={(e) => {
                                        e.dataTransfer.setData(
                                            'application/json',
                                            JSON.stringify({
                                                type: 'item',
                                                item: { type: 'category' as const, id: c.id, name: c.name },
                                            })
                                        );
                                        e.dataTransfer.effectAllowed = 'copy';
                                    }}
                                    className="flex items-center justify-between py-3 px-3 rounded-md hover:bg-muted cursor-grab text-sm"
                                    onClick={() =>
                                        addToSlot({ type: 'category', id: c.id, name: c.name })
                                    }
                                >
                                    <span className="font-medium">{c.name}</span>
                                </div>
                            ))}
                        {addItemTab === 'BRANDS' &&
                            !loading &&
                            filteredBrands.map((b) => (
                                <div
                                    key={b.id}
                                    draggable
                                    onDragStart={(e) => {
                                        e.dataTransfer.setData(
                                            'application/json',
                                            JSON.stringify({
                                                type: 'item',
                                                item: { type: 'brand' as const, id: b.id, name: b.name },
                                            })
                                        );
                                        e.dataTransfer.effectAllowed = 'copy';
                                    }}
                                    className="flex items-center justify-between py-3 px-3 rounded-md hover:bg-muted cursor-grab text-sm"
                                    onClick={() =>
                                        addToSlot({ type: 'brand', id: b.id, name: b.name })
                                    }
                                >
                                    <span className="font-medium">{b.name}</span>
                                </div>
                            ))}
                        {addItemTab === 'DISCOUNTS' &&
                            !loading &&
                            filteredDiscounts.map((d) => (
                                <div
                                    key={d.id}
                                    draggable
                                    onDragStart={(e) => {
                                        e.dataTransfer.setData(
                                            'application/json',
                                            JSON.stringify({
                                                type: 'item',
                                                item: {
                                                    type: 'discount' as const,
                                                    id: d.id,
                                                    name: d.title,
                                                    meta: d.discount_percent ? `${d.discount_percent}%` : formatCurrency(d.discount_amount),
                                                },
                                            })
                                        );
                                        e.dataTransfer.effectAllowed = 'copy';
                                    }}
                                    className="flex items-center justify-between py-3 px-3 rounded-md hover:bg-muted cursor-grab text-sm"
                                    onClick={() =>
                                        addToSlot({
                                            type: 'discount',
                                            id: d.id,
                                            name: d.title,
                                            meta: d.discount_percent ? `${d.discount_percent}%` : formatCurrency(d.discount_amount),
                                        })
                                    }
                                >
                                    <span className="font-medium">{d.title}</span>
                                    <span className="text-sm text-muted-foreground">
                                        {d.discount_percent ? `${d.discount_percent}%` : formatCurrency(d.discount_amount)}
                                    </span>
                                </div>
                            ))}
                        {!loading &&
                            addItemTab === 'ITEMS' &&
                            filteredProducts.length === 0 && (
                                <div className="text-sm text-muted-foreground py-4">{t('pos.noItemsFound', 'No items found')}</div>
                            )}
                        {!loading &&
                            addItemTab === 'CATEGORIES' &&
                            filteredCategories.length === 0 && (
                                <div className="text-sm text-muted-foreground py-4">{t('pos.noCategoriesFound', 'No categories found')}</div>
                            )}
                        {!loading &&
                            addItemTab === 'BRANDS' &&
                            filteredBrands.length === 0 && (
                                <div className="text-sm text-muted-foreground py-4">{t('pos.noBrandsFound', 'No brands found')}</div>
                            )}
                        {!loading &&
                            addItemTab === 'DISCOUNTS' &&
                            filteredDiscounts.length === 0 && (
                                <div className="text-sm text-muted-foreground py-4">{t('pos.noDiscountsFound', 'No discounts found')}</div>
                            )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <DialogContent className="max-w-md p-6">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold">{t('common.deleteConfirm', 'Delete Confirmation')}</DialogTitle>
                    </DialogHeader>
                    <div className="py-4">
                        <p className="text-muted-foreground">{t('common.deleteWarning', 'This action cannot be undone. Are you sure you want to delete this page?')}</p>
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                        <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
                            {t('common.cancel', 'Cancel')}
                        </Button>
                        <Button variant="destructive" onClick={confirmDeletePage}>
                            {t('common.delete', 'Delete')}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
