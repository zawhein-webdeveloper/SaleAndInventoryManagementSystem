import { FormButton, FormModal, DataTable, createSortableHeader, BarcodeDisplay, QRCodeDisplay, FormSelect, FormInput } from '@/components/common';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import productService, { Product } from '@/lib/productService';
import categoryService from '@/lib/categoryService';
import brandService from '@/lib/brandService';
import warehouseService from '@/lib/warehouseService';
import { Edit, Grid3x3, List, Plus, Trash2, Package, AlertTriangle, Download, Upload, Eye, Percent, Check, X } from 'lucide-react';
import { toast } from '@/lib/toast';
import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { ProductForm, ProductFormRef } from './ProductForm';
import { ProductDetailsDialog } from './ProductDetailsDialog';
import { ProductDiscountDialog } from './ProductDiscountDialog';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn, formatCurrency, formatNumberWithCommas, parseNumberFromCommas } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
type ViewMode = 'card' | 'table';

export function ProductList() {
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const [products, setProducts] = useState<Product[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [pageSize] = useState(10);
    const [searchValue, setSearchValue] = useState('');
    const [viewMode, setViewMode] = useState<ViewMode>('card');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<Product | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [barcodeDialog, setBarcodeDialog] = useState<{ open: boolean; product: Product | null }>({ open: false, product: null });
    const [detailsDialog, setDetailsDialog] = useState<{ open: boolean; product: Product | null }>({ open: false, product: null });
    const [discountDialog, setDiscountDialog] = useState<{ open: boolean; product: Product | null }>({ open: false, product: null });
    const [errorDialog, setErrorDialog] = useState<{ open: boolean; errors: string[]; updated: number; failed: number }>({ open: false, errors: [], updated: 0, failed: 0 });
    const [refreshKey, setRefreshKey] = useState(0);
    const [isExporting, setIsExporting] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [isExportingPriceUpdate, setIsExportingPriceUpdate] = useState(false);
    const [isImportingPriceUpdate, setIsImportingPriceUpdate] = useState(false);
    const [priceUpdateModal, setPriceUpdateModal] = useState<{ open: boolean; mode: 'export' | 'import' }>({ open: false, mode: 'export' });
    const [editingPriceProductId, setEditingPriceProductId] = useState<number | null>(null);
    const [tempPrice, setTempPrice] = useState<string>('');
    const [isUpdatingPrice, setIsUpdatingPrice] = useState(false);
    const [priceUpdateFilters, setPriceUpdateFilters] = useState<{
        category_id: number | null;
        brand_id: number | null;
        warehouse_id: number | null;
        search: string;
    }>({
        category_id: null,
        brand_id: null,
        warehouse_id: null,
        search: '',
    });
    const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
    const [brands, setBrands] = useState<Array<{ id: number; name: string }>>([]);
    const [warehouses, setWarehouses] = useState<Array<{ id: number; name: string }>>([]);
    const [importProgress, setImportProgress] = useState<{
        isOpen: boolean;
        message: string;
        progress?: number;
    }>({
        isOpen: false,
        message: '',
    });
    const fileInputRef = useRef<HTMLInputElement>(null);
    const priceUpdateFileInputRef = useRef<HTMLInputElement>(null);
    const formRef = useRef<ProductFormRef>(null);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const hasMoreRef = useRef(true);
    const canCreate = hasPermission('products.create');
    const canEdit = hasPermission('products.edit');
    const canDelete = hasPermission('products.delete');
    const hasAnyActionPermission = canEdit || canDelete;
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    const [viewModeInitialized, setViewModeInitialized] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            const nowMobile = window.innerWidth < 768;
            setIsMobile(nowMobile);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);
    useEffect(() => {
        if (!viewModeInitialized) {
            // Default to card view, but allow user preference
            const savedViewMode = localStorage.getItem('products_view_mode') as ViewMode | null;
            if (savedViewMode && (savedViewMode === 'card' || savedViewMode === 'table')) {
                setViewMode(savedViewMode);
            } else {
                setViewMode('card'); // Default to card view
            }
            setViewModeInitialized(true);
        }
    }, [viewModeInitialized]);

    useEffect(() => {
        if (viewModeInitialized) {
            localStorage.setItem('products_view_mode', viewMode);
        }
    }, [viewMode, viewModeInitialized]);

    // Load filter data for price update modal
    useEffect(() => {
        if (priceUpdateModal.open) {
            loadFilterData();
        }
    }, [priceUpdateModal.open]);

    const loadFilterData = async () => {
        try {
            const [categoriesRes, brandsRes, warehousesRes] = await Promise.all([
                categoryService.all(),
                brandService.all(),
                warehouseService.all(),
            ]);

            if (categoriesRes.success) {
                setCategories(categoriesRes.data || []);
            }
            if (brandsRes.success) {
                setBrands(brandsRes.data || []);
            }
            if (warehousesRes.success) {
                setWarehouses(warehousesRes.data || []);
            }
        } catch (error: any) {
            console.error('Failed to load filter data:', error);
        }
    };

    const loadProducts = async (page = 1, search = '', perPage = 10, append = false) => {
        if (append) {
            setIsLoadingMore(true);
        } else {
            setIsLoading(true);
        }
        try {
            const response = await productService.list({
                page,
                per_page: perPage,
                search,
                with_warehouses: true,
                sort_by: 'created_at',
                sort_order: 'desc',
            });

            if (response.success && response.data) {
                let dataArray: Product[] = [];
                let lastPage = 1;
                let currentPageNum = 1;
                let totalCount = 0;
                if (response.meta) {
                    dataArray = Array.isArray(response.data) ? response.data : [];
                    lastPage = response.meta.last_page;
                    currentPageNum = response.meta.current_page;
                    totalCount = response.meta.total;
                } else if (typeof response.data === 'object' && 'data' in response.data) {
                    const oldFormat = response.data as { data: Product[]; current_page: number; per_page: number; total: number; last_page: number };
                    dataArray = oldFormat.data;
                    lastPage = oldFormat.last_page;
                    currentPageNum = oldFormat.current_page;
                    totalCount = oldFormat.total;
                } else {
                    dataArray = Array.isArray(response.data) ? response.data : [];
                    totalCount = dataArray.length;
                }

                if (append) {
                    setProducts((prev) => [...prev, ...dataArray]);
                } else {
                    setProducts(dataArray);
                }
                setTotalPages(lastPage);
                setCurrentPage(currentPageNum);
                setTotal(totalCount);
                hasMoreRef.current = currentPageNum < lastPage;
            }
        } catch (error: any) {
            console.error('Failed to load products:', error);
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    };

    useEffect(() => {
        const perPage = viewMode === 'card' ? (isMobile ? 8 : 12) : pageSize;
        setCurrentPage(1);
        setProducts([]);
        hasMoreRef.current = true;
        loadProducts(1, searchValue, perPage, false);
    }, [viewMode, searchValue, isMobile]);

    useEffect(() => {
        if (viewMode !== 'card' || isLoading || isLoadingMore || !hasMoreRef.current) {
            return;
        }

        const handleScroll = () => {
            if (!scrollContainerRef.current) return;

            const container = scrollContainerRef.current;
            const scrollTop = container.scrollTop;
            const scrollHeight = container.scrollHeight;
            const clientHeight = container.clientHeight;
            if (scrollTop + clientHeight >= scrollHeight * 0.8) {
                if (hasMoreRef.current && !isLoadingMore && currentPage < totalPages) {
                    const nextPage = currentPage + 1;
                    setCurrentPage(nextPage);
                    const perPage = isMobile ? 8 : 12;
                    loadProducts(nextPage, searchValue, perPage, true);
                }
            }
        };

        const container = scrollContainerRef.current;
        if (container) {
            container.addEventListener('scroll', handleScroll);
            return () => container.removeEventListener('scroll', handleScroll);
        }
    }, [viewMode, currentPage, totalPages, searchValue, isLoading, isLoadingMore, isMobile]);

    const handleSearch = (value: string) => {
        setSearchValue(value);
        setCurrentPage(1);
        setProducts([]);
        hasMoreRef.current = true;
        const perPage = viewMode === 'card' ? (isMobile ? 8 : 12) : pageSize;
        loadProducts(1, value, perPage, false);
    };

    const handleCreate = () => {
        setEditingProduct(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((product: Product) => {
        setEditingProduct(product);
        setIsModalOpen(true);
    }, []);

    const handleViewDetails = useCallback((product: Product) => {
        setDetailsDialog({ open: true, product });
    }, []);

    const handleDelete = async (product: Product) => {
        setIsDeleting(true);
        try {
            const response = await productService.delete(product.id);
            if (response.success) {
                setDeleteConfirm(null);
                if (viewMode === 'table') {
                    setRefreshKey(prev => prev + 1);
                } else {
                    loadProducts(currentPage, searchValue);
                }
            }
        } catch (error: any) {
            console.error('Failed to delete product:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete product',
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingProduct(null);
        if (viewMode === 'table') {
            setRefreshKey(prev => prev + 1);
        } else {
            loadProducts(currentPage, searchValue);
        }
    };
    const handleExport = async () => {
        setIsExporting(true);
        try {
            const blob = await productService.export();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `products_${new Date().toISOString().split('T')[0]}.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            toast({
                title: 'Success',
                description: 'Products exported successfully',
                variant: 'success',
            });
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to export products',
                variant: 'destructive',
            });
        } finally {
            setIsExporting(false);
        }
    };
    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleExportPriceUpdateClick = () => {
        setPriceUpdateModal({ open: true, mode: 'export' });
    };

    const handleImportPriceUpdateClick = () => {
        setPriceUpdateModal({ open: true, mode: 'import' });
    };

    const handleExportPriceUpdate = async () => {
        setIsExportingPriceUpdate(true);
        try {
            const filters: Record<string, any> = {};
            if (priceUpdateFilters.category_id) filters.category_id = priceUpdateFilters.category_id;
            if (priceUpdateFilters.brand_id) filters.brand_id = priceUpdateFilters.brand_id;
            if (priceUpdateFilters.warehouse_id) filters.warehouse_id = priceUpdateFilters.warehouse_id;
            if (priceUpdateFilters.search) filters.search = priceUpdateFilters.search;

            const blob = await productService.exportPriceUpdate(filters);
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `product_price_update_template_${new Date().toISOString().split('T')[0]}.xlsx`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            toast({
                title: t('common.success', 'Success'),
                description: t('products.priceUpdate.exportSuccess', 'Price update template exported successfully'),
                variant: 'success',
            });
            setPriceUpdateModal({ open: false, mode: 'export' });
            setPriceUpdateFilters({ category_id: null, brand_id: null, warehouse_id: null, search: '' });
        } catch (error: any) {
            toast({
                title: t('common.error', 'Error'),
                description: error.message || t('products.priceUpdate.exportFailed', 'Failed to export price update template'),
                variant: 'destructive',
            });
        } finally {
            setIsExportingPriceUpdate(false);
        }
    };

    const handleImportPriceUpdate = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const validTypes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
            'application/vnd.ms-excel', // .xls
            'text/csv', // .csv
        ];
        if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv)$/i)) {
            toast({
                title: t('common.error', 'Error'),
                description: t('products.priceUpdate.invalidFile', 'Please select a valid Excel file (.xlsx, .xls, or .csv)'),
                variant: 'destructive',
            });
            return;
        }

        setIsImportingPriceUpdate(true);
        setImportProgress({
            isOpen: true,
            message: t('products.priceUpdate.processing', 'Processing price updates...'),
        });

        try {
            const response = await productService.importPriceUpdate(file);
            if (response.success) {
                const updated = response.data?.updated || 0;
                const failed = response.data?.failed || 0;
                const errors = response.data?.errors || [];

                setImportProgress({
                    isOpen: false,
                    message: '',
                });

                if (failed > 0 && errors.length > 0) {
                    toast({
                        title: t('products.priceUpdate.importCompleted', 'Import Completed'),
                        description: `${t('products.priceUpdate.updated', 'Updated')}: ${updated}, ${t('products.priceUpdate.failed', 'Failed')}: ${failed}`,
                        variant: 'destructive',
                    });
                    // Show detailed errors in modal
                    setErrorDialog({
                        open: true,
                        errors,
                        updated,
                        failed,
                    });
                } else {
                    toast({
                        title: t('common.success', 'Success'),
                        description: t('products.priceUpdate.importSuccess', 'Price updates imported successfully').replace('{{count}}', updated.toString()),
                        variant: 'success',
                    });
                }

                // Reset file input
                if (priceUpdateFileInputRef.current) {
                    priceUpdateFileInputRef.current.value = '';
                }

                // Close modal
                setPriceUpdateModal({ open: false, mode: 'import' });

                // Refresh product list
                setRefreshKey((prev) => prev + 1);
                loadProducts(1, searchValue, pageSize);
            }
        } catch (error: any) {
            setImportProgress({
                isOpen: false,
                message: '',
            });
            toast({
                title: t('common.error', 'Error'),
                description: error.message || t('products.priceUpdate.importFailed', 'Failed to import price updates'),
                variant: 'destructive',
            });
            if (priceUpdateFileInputRef.current) {
                priceUpdateFileInputRef.current.value = '';
            }
        } finally {
            setIsImportingPriceUpdate(false);
        }
    };
    const handlePriceEditStart = useCallback((product: Product) => {
        if (!canEdit) return;
        setEditingPriceProductId(product.id);
        setTempPrice(formatNumberWithCommas(product.sale_price));
    }, [canEdit]);

    const handlePriceEditCancel = useCallback(() => {
        setEditingPriceProductId(null);
        setTempPrice('');
    }, []);

    const handlePriceEditSave = useCallback(async (product: Product) => {
        const newPrice = parseNumberFromCommas(tempPrice);
        if (isNaN(newPrice)) {
            toast({
                title: t('common.error', 'Error'),
                description: t('products.invalidPrice', 'Invalid price'),
                variant: 'destructive',
            });
            return;
        }

        if (newPrice === product.sale_price) {
            handlePriceEditCancel();
            return;
        }

        setIsUpdatingPrice(true);
        try {
            const res = await productService.update(product.id, {
                name: product.name,
                code: product.code,
                barcode: product.barcode || undefined,
                category_id: product.category_id,
                brand_id: product.brand_id || undefined,
                unit_id: product.unit_id,
                cost_price: product.cost_price,
                sale_price: newPrice,
                price_change_reason: 'Inline price update from list view',
                alert_quantity: product.alert_quantity,
                image: product.image,
                description: product.description || undefined,
            });

            if (res.success) {
                toast({
                    title: t('common.success', 'Success'),
                    description: t('products.priceUpdated', 'Price updated successfully'),
                    variant: 'success',
                });
                setEditingPriceProductId(null);
                setRefreshKey(prev => prev + 1);
                if (viewMode === 'card') {
                    loadProducts(currentPage, searchValue);
                }
            }
        } catch (error: any) {
            toast({
                title: t('common.error', 'Error'),
                description: error.message || t('products.priceUpdateFailed', 'Failed to update price'),
                variant: 'destructive',
            });
        } finally {
            setIsUpdatingPrice(false);
        }
    }, [tempPrice, t, handlePriceEditCancel, viewMode, currentPage, searchValue]);

    const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const validTypes = [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
            'application/vnd.ms-excel', // .xls
            'text/csv', // .csv
        ];
        if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv)$/i)) {
            toast({
                title: 'Error',
                description: 'Please select a valid Excel file (.xlsx, .xls, or .csv)',
                variant: 'destructive',
            });
            return;
        }
        setIsImporting(true);
        setImportProgress({
            isOpen: true,
            message: 'Preparing import...',
        });

        // Show progress updates with rotating messages
        const progressMessages = [
            'Preparing import...',
            'Reading file...',
            'Processing products...',
            'Creating records...',
            'Finalizing import...',
        ];
        let messageIndex = 0;

        let progressInterval: NodeJS.Timeout | null = null;
        progressInterval = setInterval(() => {
            messageIndex = (messageIndex + 1) % progressMessages.length;
            setImportProgress((prev) => ({
                ...prev,
                message: progressMessages[messageIndex],
            }));
        }, 1500);

        try {
            const response = await productService.import(file);
            if (progressInterval) {
                clearInterval(progressInterval);
                progressInterval = null;
            }
            if (response.success) {
                const imported = response.data?.imported || 0;
                const failed = response.data?.failed || 0;
                const errors = response.data?.errors || [];
                const createdCategories = response.data?.created_categories || [];
                const createdBrands = response.data?.created_brands || [];
                const createdUnits = response.data?.created_units || [];

                if (failed === 0 && errors.length === 0) {
                    // Format success message with details
                    const details: string[] = [];
                    details.push(`Imported: ${imported} product(s)`);

                    if (createdCategories.length > 0) {
                        details.push(`Created ${createdCategories.length} category(ies): ${createdCategories.join(', ')}`);
                    }
                    if (createdBrands.length > 0) {
                        details.push(`Created ${createdBrands.length} brand(s): ${createdBrands.join(', ')}`);
                    }
                    if (createdUnits.length > 0) {
                        details.push(`Created ${createdUnits.length} unit(s): ${createdUnits.join(', ')}`);
                    }

                    toast({
                        title: 'Import completed!',
                        description: details.join('\n'),
                        variant: 'success',
                        duration: 8000,
                    });
                } else {
                    const errorMessage = errors.length > 0
                        ? errors.slice(0, 5).join('\n') + (errors.length > 5 ? `\n... and ${errors.length - 5} more errors` : '')
                        : '';

                    const details: string[] = [];
                    details.push(`Imported: ${imported} product(s)`);

                    if (createdCategories.length > 0) {
                        details.push(`Created ${createdCategories.length} category(ies): ${createdCategories.join(', ')}`);
                    }
                    if (createdBrands.length > 0) {
                        details.push(`Created ${createdBrands.length} brand(s): ${createdBrands.join(', ')}`);
                    }
                    if (createdUnits.length > 0) {
                        details.push(`Created ${createdUnits.length} unit(s): ${createdUnits.join(', ')}`);
                    }
                    details.push(`Failed: ${failed}`);

                    toast({
                        title: 'Import completed with issues',
                        description: `${details.join('\n')}${errorMessage ? `\n\nErrors:\n${errorMessage}` : ''}`,
                        variant: 'destructive',
                        duration: 10000,
                    });
                }
                setImportProgress({
                    isOpen: false,
                    message: '',
                });
                if (viewMode === 'table') {
                    setRefreshKey(prev => prev + 1);
                } else {
                    loadProducts(1, searchValue);
                }
            }
        } catch (error: any) {
            if (progressInterval) {
                clearInterval(progressInterval);
                progressInterval = null;
            }
            console.error('Failed to import products:', error);
            setImportProgress({
                isOpen: false,
                message: '',
            });
            toast({
                title: 'Error',
                description: error.message || 'Failed to import products',
                variant: 'destructive',
            });
        } finally {
            setIsImporting(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleModalSubmit = async () => {
        if (formRef.current) {
            setIsSaving(true);
            try {
                const success = await formRef.current.submit();
                if (success) {
                    handleFormSuccess();
                }
            } finally {
                setIsSaving(false);
            }
        }
    };

    const apiDataSource: ApiDataSource<Product> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const response = await productService.list({
                page,
                per_page: pageSize,
                search: searchTerm,
                with_warehouses: true,
                sort_by: sortBy || 'created_at',
                sort_order: sortOrder || 'desc',
            });

            if (response.success && response.data) {
                if (response.meta) {
                    const dataArray = Array.isArray(response.data) ? response.data : [];
                    return {
                        data: dataArray,
                        totalCount: response.meta.total,
                    };
                }
                if (typeof response.data === 'object' && 'data' in response.data) {
                    const oldFormat = response.data as { data: Product[]; current_page: number; per_page: number; total: number; last_page: number };
                    return {
                        data: oldFormat.data,
                        totalCount: oldFormat.total,
                    };
                }
                return {
                    data: Array.isArray(response.data) ? response.data : [],
                    totalCount: Array.isArray(response.data) ? response.data.length : 0,
                };
            }
            throw new Error('Failed to fetch products');
        },
        pageSize: 10,
        cache: true,
    }), []);

    const tableColumns: ColumnDef<Product>[] = useMemo(() => {
        const cols: ColumnDef<Product>[] = [
            {
                id: "no",
                header: () => <div className="text-center">No.</div>,
                cell: ({ row }) => (
                    <div className="text-sm font-medium text-muted-foreground text-center">
                        {row.index + 1}
                    </div>
                ),
            },
            {
                accessorKey: "image",
                header: () => t('products.image'),
                cell: ({ row }) => {
                    const product = row.original
                    return (
                        product.image ? (
                            <img
                                src={product?.image}
                                alt={product?.name}
                                className="h-10 w-10 rounded-lg border object-cover"
                            />
                        ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                                <Package className="h-5 w-5 text-primary" />
                            </div>
                        )
                    )
                },
                meta: {
                    disableSearch: true,
                },
            },
            {
                accessorKey: 'name',
                header: ({ column }) => createSortableHeader(t('products.name'), column),
                cell: ({ row }) => {
                    const product = row.original;
                    return (
                        <div className="flex items-center gap-3">
                            <div>
                                <div className="font-medium text-foreground">{product.name}</div>
                                {product.code && (
                                    <div className="text-xs text-muted-foreground">{product.code}</div>
                                )}
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'category',
                header: () => t('products.category'),
                cell: ({ row }) => {
                    const category = row.original.category;
                    return (
                        <span className="text-sm text-foreground">
                            {category?.name || <span className="text-muted-foreground">—</span>}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'brand',
                header: () => t('products.brand'),
                cell: ({ row }) => {
                    const brand = row.original.brand;
                    return (
                        <span className="text-sm text-foreground">
                            {brand?.name || <span className="text-muted-foreground">—</span>}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'sale_price',
                header: ({ column }) => createSortableHeader(t('products.salePrice'), column),
                cell: ({ row }) => {
                    const product = row.original;
                    const price = product.sale_price;
                    const isEditing = editingPriceProductId === product.id;

                    return (
                        <Popover 
                            open={isEditing} 
                            onOpenChange={(open) => {
                                if (open) handlePriceEditStart(product);
                                else if (!isUpdatingPrice) handlePriceEditCancel();
                            }}
                        >
                            <PopoverTrigger asChild>
                                <button 
                                    type="button"
                                    className={cn(
                                        "font-medium text-foreground hover:text-primary transition-colors py-1 px-2 -mx-2 rounded hover:bg-muted/50 focus:outline-none focus:ring-1 focus:ring-primary w-full text-left",
                                        !canEdit && "pointer-events-none"
                                    )}
                                    title={canEdit ? t('products.clickToEditPrice', 'Click to edit price') : undefined}
                                >
                                    {formatCurrency(parseFloat((price || 0).toString()))}
                                </button>
                            </PopoverTrigger>
                            <PopoverContent
                                align="start"
                                sideOffset={6}
                                className="w-auto min-w-[220px] p-2"
                                onClick={(e) => e.stopPropagation()}
                                onPointerDownOutside={(e) => isUpdatingPrice && e.preventDefault()}
                            >
                                <div className="flex items-center gap-2">
                                    <div className="flex shrink-0 items-center rounded-md border bg-background overflow-hidden h-9">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive rounded-none"
                                            onClick={() => handlePriceEditCancel()}
                                            disabled={isUpdatingPrice}
                                            aria-label={t('common.cancel', 'Cancel')}
                                        >
                                            <X className="size-4" />
                                        </Button>
                                        <Separator orientation="vertical" className="h-4" />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="size-8 text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600 dark:text-emerald-400 dark:hover:bg-emerald-400/10 rounded-none"
                                            onClick={() => handlePriceEditSave(product)}
                                            disabled={isUpdatingPrice}
                                            aria-label={t('common.save', 'Save')}
                                        >
                                            <Check className="size-4" />
                                        </Button>
                                    </div>
                                    <Input
                                        value={tempPrice}
                                        onChange={(e) => {
                                            const val = e.target.value.replace(/[^0-9.]/g, '');
                                            setTempPrice(formatNumberWithCommas(val));
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") handlePriceEditSave(product);
                                            if (e.key === "Escape") handlePriceEditCancel();
                                        }}
                                        autoFocus
                                        disabled={isUpdatingPrice}
                                        className="h-9"
                                        type="text"
                                    />
                                </div>
                            </PopoverContent>
                        </Popover>
                    );
                },
            },
            {
                accessorKey: 'created_at',
                header: ({ column }) => createSortableHeader(t('products.created'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as string;
                    if (!value) return <span className="text-muted-foreground">—</span>;
                    return (
                        <span className="text-sm text-muted-foreground">
                            {new Date(value).toLocaleDateString()}
                        </span>
                    );
                },
            },
        ];

        cols.push({
            id: "action",
            header: () => <div className="text-center">Action</div>,
            cell: ({ row }) => (
                <div className="flex gap-2 justify-center">
                    <Button
                        size="sm"
                        title={t('products.viewDetails', 'View Details')}
                        aria-label={`View details for product #${row.original.id}`}
                        variant="outline"
                        onClick={() => handleViewDetails(row.original)}
                    >
                        <Eye className="h-4 w-4" />
                    </Button>
                    {canEdit && (
                        <Button
                            size="sm"
                            title={t('products.editProduct')}
                            aria-label={`Edit product #${row.original.id}`}
                            className="bg-blue-600 text-white hover:bg-blue-500"
                            onClick={() => handleEdit(row.original)}
                        >
                            <Edit className="h-4 w-4" />
                        </Button>
                    )}
                    {canEdit && (
                        <Button
                            size="sm"
                            title="Manage Warehouse Discounts"
                            aria-label={`Manage warehouse discounts for product #${row.original.id}`}
                            variant="outline"
                            onClick={() => setDiscountDialog({ open: true, product: row.original })}
                        >
                            <Percent className="h-4 w-4" />
                        </Button>
                    )}
                    {row.original.barcode && (
                        <Button
                            size="sm"
                            title="View Barcode/QR Code"
                            aria-label={`View barcode for product #${row.original.id}`}
                            variant="outline"
                            onClick={() => setBarcodeDialog({ open: true, product: row.original })}
                        >
                            <Grid3x3 className="h-4 w-4" />
                        </Button>
                    )}
                    {canDelete && (
                        <Button
                            size="sm"
                            title={t('products.deleteProduct')}
                            aria-label={`Delete product #${row.original.id}`}
                            variant="destructive"
                            onClick={() => setDeleteConfirm(row.original)}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            ),
        });

        return cols;
    }, [t, canEdit, canDelete, hasAnyActionPermission, handleEdit, editingPriceProductId, tempPrice, isUpdatingPrice, handlePriceEditStart, handlePriceEditCancel, handlePriceEditSave]);

    const renderCardView = () => {
        if (isLoading) {
            return (
                <div className={cn(
                    "grid gap-4",
                    isMobile ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                )}>
                    {Array.from({ length: isMobile ? 4 : 8 }).map((_, i) => (
                        <Card key={i} className="animate-pulse">
                            <CardHeader>
                                <div className="h-32 w-full bg-muted rounded" />
                            </CardHeader>
                            <CardContent>
                                <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                                <div className="h-3 bg-muted rounded w-1/2" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            );
        }

        if (products.length === 0) {
            return (
                <div className="rounded-lg border bg-card p-8 text-center">
                    <Package className="mx-auto size-12 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">{t('products.noProducts')}</p>
                </div>
            );
        }

        return (
            <div className={cn(
                "grid gap-4",
                isMobile ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            )}>
                {products.map((product) => (
                    <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                        <div className="relative">
                            {product.image ? (
                                <img
                                    src={product.image}
                                    alt={product.name}
                                    className="h-48 w-full object-cover"
                                />
                            ) : (
                                <div className="h-48 w-full bg-muted flex items-center justify-center">
                                    <Package className="size-12 text-muted-foreground" />
                                </div>
                            )}
                        </div>
                        <CardHeader>
                            <CardTitle className="text-lg line-clamp-2">{product.name}</CardTitle>
                            <CardDescription>
                                {product.code}
                                {product.barcode && ` • ${product.barcode}`}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">{t('products.category')}:</span>
                                <span>{product.category?.name || '-'}</span>
                            </div>
                            {product.brand && (
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">{t('products.brand')}:</span>
                                    <span>{product.brand.name}</span>
                                </div>
                            )}
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">{t('products.salePrice')}:</span>
                                <span className="font-semibold">{formatCurrency(parseFloat(product.sale_price?.toString() || '0'))}</span>
                            </div>
                            {product.unit && (
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-muted-foreground">{t('products.unit')}:</span>
                                    <span>{product.unit.short_name}</span>
                                </div>
                            )}
                        </CardContent>
                        <CardFooter className="flex gap-2 pt-2">
                            <FormButton
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewDetails(product)}
                                className="flex-1"
                            >
                                <Eye className="size-4" />
                            </FormButton>
                            {hasPermission('products.edit') && (
                                <>
                                    <FormButton
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleEdit(product)}
                                        className="flex-1"
                                    >
                                        <Edit className="size-4" />
                                    </FormButton>
                                    <FormButton
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setDiscountDialog({ open: true, product })}
                                        title="Manage Warehouse Discounts"
                                    >
                                        <Percent className="size-4" />
                                    </FormButton>
                                </>
                            )}
                            {product.barcode && (
                                <FormButton
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setBarcodeDialog({ open: true, product })}
                                    title="View Barcode/QR Code"
                                >
                                    <Grid3x3 className="size-4" />
                                </FormButton>
                            )}
                            {hasPermission('products.delete') && (
                                <FormButton
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => setDeleteConfirm(product)}
                                >
                                    <Trash2 className="size-4" />
                                </FormButton>
                            )}
                        </CardFooter>
                    </Card>
                ))}
            </div>
        );
    };

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl mb-3 font-bold">{t('products.title')}</h1>
                    <p className="text-muted-foreground">{t('products.subtitle')}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {/* View Mode Toggle - Always visible, but table disabled on mobile */}
                    <div className="flex items-center border rounded-md shrink-0">
                        <FormButton
                            variant={viewMode === 'card' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => setViewMode('card')}
                            className="rounded-r-none"
                            title="Card View"
                        >
                            <Grid3x3 className="size-4" />
                        </FormButton>
                        <FormButton
                            variant={viewMode === 'table' ? 'default' : 'ghost'}
                            size="sm"
                            onClick={() => setViewMode('table')}
                            className="rounded-l-none"
                            title="Table View"
                        >
                            <List className="size-4" />
                        </FormButton>
                    </div>
                    {/* Export button */}
                    {hasPermission('products.view') && (
                        <FormButton
                            onClick={handleExport}
                            size="sm"
                            variant="outline"
                            disabled={isExporting}
                            title="Export to Excel"
                            className="shrink-0"
                        >
                            <Download className="size-4" />
                            <span className="hidden sm:inline">{isExporting ? 'Exporting...' : 'Export'}</span>
                        </FormButton>
                    )}
                    {/* Import button */}
                    {canCreate && (
                        <>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xlsx,.xls,.csv"
                                onChange={handleImport}
                                style={{ display: 'none' }}
                            />
                            <FormButton
                                onClick={handleImportClick}
                                size="sm"
                                variant="outline"
                                disabled={isImporting}
                                title="Import from Excel"
                                className="shrink-0"
                            >
                                <Upload className="size-4" />
                                <span className="hidden sm:inline">{isImporting ? 'Importing...' : 'Import'}</span>
                            </FormButton>
                        </>
                    )}
                    {/* Price Update Export button */}
                    {canEdit && (
                        <FormButton
                            onClick={handleExportPriceUpdateClick}
                            size="sm"
                            variant="outline"
                            disabled={isExportingPriceUpdate}
                            title={t('products.priceUpdate.exportTemplate', 'Export Price Update Template')}
                            className="shrink-0"
                        >
                            <Download className="size-4" />
                            <span className="hidden sm:inline">{t('products.priceUpdate.export', 'Export Prices')}</span>
                        </FormButton>
                    )}
                    {/* Price Update Import button */}
                    {canEdit && (
                        <FormButton
                            onClick={handleImportPriceUpdateClick}
                            size="sm"
                            variant="outline"
                            disabled={isImportingPriceUpdate}
                            title={t('products.priceUpdate.importTemplate', 'Import Price Updates')}
                            className="shrink-0"
                        >
                            <Upload className="size-4" />
                            <span className="hidden sm:inline">{t('products.priceUpdate.import', 'Import Prices')}</span>
                        </FormButton>
                    )}
                    {/* Create button only shown in card view - table view has it inside Card */}
                    {canCreate && (
                        <FormButton onClick={handleCreate} size="sm" className="shrink-0">
                            <Plus className="size-4" />
                            <span className="hidden sm:inline">{t('products.addProduct')}</span>
                            <span className="sm:hidden">{t('products.add', 'Add')}</span>
                        </FormButton>
                    )}
                </div>
            </div>

            {/* Content */}
            {viewMode === 'card' ? (
                <div>
                    <div className="mb-4">
                        <input
                            type="text"
                            placeholder={t('products.searchProducts')}
                            value={searchValue}
                            onChange={(e) => handleSearch(e.target.value)}
                            className="w-full sm:w-64 px-4 py-2 border rounded-md"
                        />
                    </div>
                    <div
                        ref={scrollContainerRef}
                        className={cn(
                            "overflow-y-auto",
                            isMobile ? "max-h-[calc(100vh-250px)]" : "max-h-[calc(100vh-250px)]"
                        )}
                        style={{ scrollBehavior: 'smooth' }}
                    >
                        {renderCardView()}
                        {isLoadingMore && (
                            <div className="flex justify-center items-center py-8">
                                <div className="text-muted-foreground">Loading more products...</div>
                            </div>
                        )}
                        {!hasMoreRef.current && products.length > 0 && (
                            <div className="flex justify-center items-center py-8">
                                <div className="text-sm text-muted-foreground">
                                    {t('products.allProductsLoaded', 'All products loaded')} ({total} {t('products.total', 'total')})
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <Card>
                    <CardContent>
                        <DataTable
                            refreshKey={refreshKey}
                            columns={tableColumns}
                            apiDataSource={apiDataSource}
                            searchKey="name"
                            searchPlaceholder={t('products.searchProducts')}
                            enableRowSelection={false}
                            enablePagination
                            enableServerSideSorting
                            enableCustomPagination
                            showPaginationInfo
                            showSelectedCount={false}
                            emptyMessage={t('products.noProducts')}
                        />
                    </CardContent>
                </Card>
            )}

            {/* Create/Edit Modal */}
            <FormModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingProduct ? t('products.editProduct') : t('products.createProduct')}
                width="md:min-w-[800px] lg:min-w-[1000px]"
                loading={isSaving}
                onSubmit={handleModalSubmit}
            >
                <ProductForm
                    ref={formRef}
                    product={editingProduct}
                    onSuccess={handleFormSuccess}
                    onCancel={() => setIsModalOpen(false)}
                />
            </FormModal>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('products.deleteProduct')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('products.deleteConfirm')} <strong>{deleteConfirm?.name}</strong>?{' '}
                    {t('products.deleteWarning')}
                </p>
            </FormModal>

            {/* Barcode/QR Code Dialog */}
            <Dialog open={barcodeDialog.open} onOpenChange={(open) => setBarcodeDialog({ open, product: null })}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{barcodeDialog.product?.name}</DialogTitle>
                    </DialogHeader>
                    {barcodeDialog.product?.barcode && (
                        <div className="space-y-4">
                            <div>
                                <h4 className="text-sm font-medium mb-2">Barcode</h4>
                                <BarcodeDisplay value={barcodeDialog.product.barcode} />
                            </div>
                            <div>
                                <h4 className="text-sm font-medium mb-2">QR Code</h4>
                                <div className="flex justify-center">
                                    <QRCodeDisplay value={barcodeDialog.product.barcode} size={200} />
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Price Update Error Dialog */}
            <Dialog open={errorDialog.open} onOpenChange={(open) => setErrorDialog({ open, errors: [], updated: 0, failed: 0 })}>
                <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-destructive" />
                            {t('products.priceUpdate.importCompleted', 'Import Completed')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('products.priceUpdate.updated', 'Updated')}: <strong className="text-green-600">{errorDialog.updated}</strong> • {t('products.priceUpdate.failed', 'Failed')}: <strong className="text-destructive">{errorDialog.failed}</strong>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex-1 overflow-y-auto -mx-6 px-6">
                        <div className="space-y-2 py-4">
                            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 mb-4">
                                <h4 className="font-semibold text-destructive mb-2 flex items-center gap-2">
                                    <AlertTriangle className="h-4 w-4" />
                                    {t('products.priceUpdate.errors', 'Errors')} ({errorDialog.errors.length})
                                </h4>
                                <p className="text-sm text-muted-foreground">
                                    {t('products.priceUpdate.errorDescription', 'The following errors occurred during import. Please review and fix them before trying again.')}
                                </p>
                            </div>
                            <div className="space-y-1 max-h-[50vh] overflow-y-auto">
                                {errorDialog.errors.map((error, index) => (
                                    <div
                                        key={index}
                                        className="bg-muted/50 border-l-4 border-destructive p-3 rounded-r text-sm"
                                    >
                                        <div className="flex items-start gap-2">
                                            <span className="text-destructive font-medium min-w-[60px]">#{index + 1}</span>
                                            <span className="flex-1">{error}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-4 border-t">
                        <Button
                            variant="outline"
                            onClick={() => setErrorDialog({ open: false, errors: [], updated: 0, failed: 0 })}
                        >
                            {t('common.close', 'Close')}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Import Progress Dialog */}
            <Dialog open={importProgress.isOpen} onOpenChange={(open) => {
                if (!open && !isImporting) {
                    setImportProgress({ isOpen: false, message: '' });
                }
            }}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Importing Products</DialogTitle>
                        <DialogDescription>
                            Please wait while we import your products...
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col items-center justify-center py-6 space-y-4">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground text-center">
                            {importProgress.message || 'Processing...'}
                        </p>
                        {importProgress.progress !== undefined && (
                            <div className="w-full">
                                <div className="h-2 bg-muted rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-primary transition-all duration-300"
                                        style={{ width: `${importProgress.progress}%` }}
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground text-center mt-2">
                                    {importProgress.progress}%
                                </p>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Price Update Modal */}
            <Dialog open={priceUpdateModal.open} onOpenChange={(open) => {
                if (!open) {
                    setPriceUpdateModal({ open: false, mode: 'export' });
                    setPriceUpdateFilters({ category_id: null, brand_id: null, warehouse_id: null, search: '' });
                }
            }}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            {priceUpdateModal.mode === 'export'
                                ? t('products.priceUpdate.exportTemplate', 'Export Price Update Template')
                                : t('products.priceUpdate.importTemplate', 'Import Price Updates')}
                        </DialogTitle>
                        <DialogDescription>
                            {priceUpdateModal.mode === 'export'
                                ? t('products.priceUpdate.exportDescription', 'Filter products and export price update template')
                                : t('products.priceUpdate.importDescription', 'Upload Excel file with updated prices')}
                        </DialogDescription>
                    </DialogHeader>

                    {priceUpdateModal.mode === 'export' ? (
                        <div className="space-y-4 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <FormSelect
                                    label={t('products.category', 'Category')}
                                    value={priceUpdateFilters.category_id?.toString() || 'all'}
                                    onValueChange={(value) => setPriceUpdateFilters({ ...priceUpdateFilters, category_id: value === 'all' ? null : parseInt(value) })}
                                    placeholder={t('products.selectCategory', 'Select category')}
                                    options={[
                                        { value: 'all', label: t('common.all', 'All') },
                                        ...categories.map((c) => ({ value: c.id.toString(), label: c.name })),
                                    ]}
                                />
                                <FormSelect
                                    label={t('products.brand', 'Brand')}
                                    value={priceUpdateFilters.brand_id?.toString() || 'all'}
                                    onValueChange={(value) => setPriceUpdateFilters({ ...priceUpdateFilters, brand_id: value === 'all' ? null : parseInt(value) })}
                                    placeholder={t('products.selectBrand', 'Select brand')}
                                    options={[
                                        { value: 'all', label: t('common.all', 'All') },
                                        ...brands.map((b) => ({ value: b.id.toString(), label: b.name })),
                                    ]}
                                />
                                <FormSelect
                                    label={t('dashboard.warehouse', 'Warehouse')}
                                    value={priceUpdateFilters.warehouse_id?.toString() || 'all'}
                                    onValueChange={(value) => setPriceUpdateFilters({ ...priceUpdateFilters, warehouse_id: value === 'all' ? null : parseInt(value) })}
                                    placeholder={t('dashboard.chooseWarehouse', 'Choose Warehouse')}
                                    options={[
                                        { value: 'all', label: t('common.all', 'All') },
                                        ...warehouses.map((w) => ({ value: w.id.toString(), label: w.name })),
                                    ]}
                                />
                                <FormInput
                                    label={t('common.search', 'Search')}
                                    value={priceUpdateFilters.search}
                                    onChange={(e) => setPriceUpdateFilters({ ...priceUpdateFilters, search: e.target.value })}
                                    placeholder={t('products.searchProducts', 'Search products...')}
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-4 border-t">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setPriceUpdateModal({ open: false, mode: 'export' });
                                        setPriceUpdateFilters({ category_id: null, brand_id: null, warehouse_id: null, search: '' });
                                    }}
                                >
                                    {t('common.cancel', 'Cancel')}
                                </Button>
                                <Button
                                    onClick={handleExportPriceUpdate}
                                    disabled={isExportingPriceUpdate}
                                >
                                    {isExportingPriceUpdate ? t('common.loading', 'Loading...') : t('products.priceUpdate.export', 'Export Prices')}
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4 py-4">
                            <div className="bg-muted/50 border rounded-lg p-4 space-y-2">
                                <h4 className="font-semibold text-sm">{t('products.priceUpdate.instructions', 'Instructions')}:</h4>
                                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                                    <li>{t('products.priceUpdate.instruction1', 'Download the price update template first')}</li>
                                    <li>{t('products.priceUpdate.instruction2', 'Fill in the New Cost Price and/or New Sale Price columns')}</li>
                                    <li>{t('products.priceUpdate.instruction3', 'Do not modify the Old Price columns')}</li>
                                    <li>{t('products.priceUpdate.instruction4', 'Upload the completed file here')}</li>
                                </ul>
                            </div>
                            <div>
                                <input
                                    ref={priceUpdateFileInputRef}
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    onChange={handleImportPriceUpdate}
                                    style={{ display: 'none' }}
                                />
                                <Button
                                    onClick={() => priceUpdateFileInputRef.current?.click()}
                                    disabled={isImportingPriceUpdate}
                                    className="w-full"
                                >
                                    {isImportingPriceUpdate ? t('common.loading', 'Loading...') : t('products.priceUpdate.selectFile', 'Select Excel File')}
                                </Button>
                            </div>
                            <div className="flex justify-end gap-2 pt-4 border-t">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setPriceUpdateModal({ open: false, mode: 'import' });
                                    }}
                                >
                                    {t('common.close', 'Close')}
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Product Details Dialog */}
            <ProductDetailsDialog
                open={detailsDialog.open}
                product={detailsDialog.product}
                onOpenChange={(open) => setDetailsDialog({ open, product: null })}
            />

            {/* Product Discount Dialog */}
            <ProductDiscountDialog
                open={discountDialog.open}
                product={discountDialog.product}
                onOpenChange={(open) => setDiscountDialog({ open, product: null })}
                onSuccess={() => {
                    setRefreshKey(prev => prev + 1);
                }}
            />

        </div>
    );
}

