import { FormModal, DataTable, createSortableHeader } from '@/components/common';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import expenseCategoryService, { ExpenseCategory } from '@/lib/expenseCategoryService';
import { toast } from '@/lib/toast';
import { Edit, Plus, Trash2, FolderTree } from 'lucide-react';
import { useRef, useState, useMemo, useCallback } from 'react';
import { ExpenseCategoryForm, ExpenseCategoryFormRef } from './ExpenseCategoryForm';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function ExpenseCategoryList() {
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<ExpenseCategory | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const formRef = useRef<ExpenseCategoryFormRef>(null);
    const canCreate = hasPermission('expense-categories.create');
    const canEdit = hasPermission('expense-categories.edit');
    const canDelete = hasPermission('expense-categories.delete');
    const hasAnyActionPermission = canEdit || canDelete;

    const apiDataSource: ApiDataSource<ExpenseCategory> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const response = await expenseCategoryService.list({
                page,
                per_page: pageSize,
                search: searchTerm,
                sort_by: sortBy || 'name',
                sort_order: sortOrder || 'asc',
                with_expenses_count: true,
            });

            if (response.success && response.data) {
                if (response.meta) {
                    const dataArray = Array.isArray(response.data) ? response.data : [];
                    return {
                        data: dataArray,
                        totalCount: response.meta.total,
                    };
                }
                return {
                    data: Array.isArray(response.data) ? response.data : [],
                    totalCount: Array.isArray(response.data) ? response.data.length : 0,
                };
            }
            throw new Error('Failed to fetch expense categories');
        },
        pageSize: 10,
        cache: true,
    }), [refreshKey]);

    const handleCreate = () => {
        setEditingCategory(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((category: ExpenseCategory) => {
        setEditingCategory(category);
        setIsModalOpen(true);
    }, []);

    const handleDelete = async (category: ExpenseCategory) => {
        setIsDeleting(true);
        try {
            const response = await expenseCategoryService.delete(category.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey(prev => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to delete expense category:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete expense category',
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingCategory(null);
        setRefreshKey(prev => prev + 1);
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

    const columns: ColumnDef<ExpenseCategory>[] = useMemo(() => {
        const cols: ColumnDef<ExpenseCategory>[] = [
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
                accessorKey: 'name',
                header: ({ column }) => createSortableHeader(t('expenseCategories.name', 'Name'), column),
                cell: ({ row }) => {
                    const category = row.original;
                    return (
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                                <FolderTree className="h-5 w-5 text-primary" />
                            </div>
                            <span className="font-medium text-foreground">{category.name}</span>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'code',
                header: ({ column }) => createSortableHeader(t('expenseCategories.code', 'Code'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as string | null | undefined;
                    if (!value) return <span className="text-muted-foreground">—</span>;
                    return (
                        <span className="rounded bg-muted px-2 py-1 font-mono text-xs">
                            {value}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'expenses_count',
                header: ({ column }) => createSortableHeader(t('expenseCategories.expenses', 'Expenses'), column),
                cell: ({ getValue }) => {
                    const count = getValue() as number | undefined;
                    return (
                        <span className="text-sm text-muted-foreground">
                            {count ?? 0}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'created_at',
                header: ({ column }) => createSortableHeader(t('common.created'), column),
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

        if (hasAnyActionPermission) {
            cols.push({
                id: "action",
                header: () => <div className="text-center">Action</div>,
                cell: ({ row }) => (
                    <div className="flex gap-2 justify-center">
                        {canEdit && (
                            <Button
                                size="sm"
                                title={t('expenseCategories.editCategory', 'Edit Category')}
                                aria-label={`Edit expense category #${row.original.id}`}
                                className="bg-blue-600 text-white hover:bg-blue-500"
                                onClick={() => handleEdit(row.original)}
                            >
                                <Edit className="h-4 w-4" />
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                title={t('expenseCategories.deleteCategoryShort')}
                                aria-label={`Delete expense category #${row.original.id}`}
                                variant="destructive"
                                onClick={() => setDeleteConfirm(row.original)}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                ),
            });
        }

        return cols;
    }, [t, canEdit, canDelete, hasAnyActionPermission, handleEdit]);

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex justify-between items-center flex-wrap gap-2">
                <div>
                    <h1 className="text-3xl mb-3 font-bold">{t('expenseCategories.title', 'Expense Categories')}</h1>
                    <p className="text-muted-foreground">{t('expenseCategories.subtitle', 'Manage expense categories')}</p>
                </div>
                {canCreate && (
                    <Button
                        size="lg"
                        onClick={handleCreate}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        {t('expenseCategories.addCategory', 'Add Category')}
                    </Button>
                )}
            </div>

            {/* Data Table */}
            <Card>
                <CardContent>
                    <div className="mb-4 flex justify-end">

                    </div>
                    <DataTable
                        key={refreshKey}
                        columns={columns}
                        apiDataSource={apiDataSource}
                        searchKey="name"
                        searchPlaceholder={t('expenseCategories.searchCategories', 'Search expense categories...')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('expenseCategories.noCategories', 'No expense categories found')}
                    />
                </CardContent>
            </Card>

            {/* Create/Edit Modal */}
            <FormModal
                open={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingCategory(null);
                }}
                title={editingCategory ? t('expenseCategories.editCategory', 'Edit Category') : t('expenseCategories.addCategory', 'Add Category')}
                loading={isSaving}
                onSubmit={handleModalSubmit}
            >
                <ExpenseCategoryForm
                    ref={formRef}
                    category={editingCategory}
                    onSuccess={handleFormSuccess}
                    onCancel={() => {
                        setIsModalOpen(false);
                        setEditingCategory(null);
                    }}
                />
            </FormModal>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('expenseCategories.deleteCategory', 'Delete Expense Category')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('expenseCategories.deleteConfirm', 'Are you sure you want to delete expense category')} <strong>{deleteConfirm?.name}</strong>?{' '}
                    {t('expenseCategories.deleteWarning', 'This action cannot be undone.')}
                </p>
            </FormModal>
        </div>
    );
}

