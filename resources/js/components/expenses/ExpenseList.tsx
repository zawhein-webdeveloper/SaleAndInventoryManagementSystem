import { FormModal, DataTable, createSortableHeader } from '@/components/common';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import expenseService, { Expense } from '@/lib/expenseService';
import { toast } from '@/lib/toast';
import { Edit, Plus, Trash2, Receipt } from 'lucide-react';
import { useRef, useState, useMemo, useCallback } from 'react';
import { ExpenseForm, ExpenseFormRef } from './ExpenseForm';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';

export function ExpenseList() {
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<Expense | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const formRef = useRef<ExpenseFormRef>(null);
    const canCreate = hasPermission('expenses.create');
    const canEdit = hasPermission('expenses.edit');
    const canDelete = hasPermission('expenses.delete');
    const hasAnyActionPermission = canEdit || canDelete;

    const apiDataSource: ApiDataSource<Expense> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const response = await expenseService.list({
                page,
                per_page: pageSize,
                search: searchTerm,
                sort_by: sortBy || 'date',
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
                return {
                    data: Array.isArray(response.data) ? response.data : [],
                    totalCount: Array.isArray(response.data) ? response.data.length : 0,
                };
            }
            throw new Error(t('expenses.fetchFailed'));
        },
        pageSize: 10,
        cache: true,
    }), [refreshKey, t]);

    const handleCreate = () => {
        setEditingExpense(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((expense: Expense) => {
        setEditingExpense(expense);
        setIsModalOpen(true);
    }, []);

    const handleDelete = async (expense: Expense) => {
        setIsDeleting(true);
        try {
            const response = await expenseService.delete(expense.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey(prev => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to delete expense:', error);
            toast({
                title: t('common.error'),
                description: error.message || t('expenses.deleteFailed'),
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingExpense(null);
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

    const columns: ColumnDef<Expense>[] = useMemo(() => {
        const cols: ColumnDef<Expense>[] = [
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
                accessorKey: 'date',
                header: ({ column }) => createSortableHeader(t('expenses.date', 'Date'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as string;
                    if (!value) return <span className="text-muted-foreground">—</span>;
                    return (
                        <span className="text-sm text-foreground">
                            {new Date(value).toLocaleDateString()}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'warehouse',
                header: () => t('expenses.warehouse', 'Warehouse'),
                cell: ({ row }) => {
                    const warehouse = row.original.warehouse;
                    return (
                        <span className="text-sm text-foreground">
                            {warehouse?.name || <span className="text-muted-foreground">—</span>}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'expense_category',
                header: () => t('expenses.category', 'Category'),
                cell: ({ row }) => {
                    const category = row.original.expense_category;
                    return (
                        <span className="text-sm text-foreground">
                            {category?.name || <span className="text-muted-foreground">—</span>}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'amount',
                header: ({ column }) => createSortableHeader(t('expenses.amount', 'Amount'), column),
                cell: ({ getValue }) => {
                    const amount = getValue() as number;
                    return (
                        <span className="font-medium text-foreground">
                            {formatCurrency(amount || 0)}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'user',
                header: () => t('expenses.createdBy', 'Created By'),
                cell: ({ row }) => {
                    const user = row.original.user;
                    return (
                        <span className="text-sm text-muted-foreground">
                            {user?.name || '—'}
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
                                title={t('expenses.editExpense', 'Edit Expense')}
                                aria-label={`Edit expense #${row.original.id}`}
                                className="bg-blue-600 text-white hover:bg-blue-500"
                                onClick={() => handleEdit(row.original)}
                            >
                                <Edit className="h-4 w-4" />
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                title={t('expenses.deleteExpense', 'Delete Expense')}
                                aria-label={`Delete expense #${row.original.id}`}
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
            <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                    <h1 className="text-3xl mb-3 font-bold">{t('expenses.title', 'Expenses')}</h1>
                    <p className="text-muted-foreground">{t('expenses.subtitle', 'Manage warehouse expenses')}</p>
                </div>
                {canCreate && (
                    <Button
                        size="lg"
                        onClick={handleCreate}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        {t('expenses.addExpense', 'Add Expense')}
                    </Button>
                )}
            </div>
            {/* Data Table */}
            <Card>
                <CardContent>
                    <DataTable
                        key={refreshKey}
                        columns={columns}
                        apiDataSource={apiDataSource}
                        searchKey="note"
                        searchPlaceholder={t('expenses.searchExpenses', 'Search expenses...')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('expenses.noExpenses', 'No expenses found')}
                    />
                </CardContent>
            </Card>

            {/* Create/Edit Modal */}
            <FormModal
                open={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setEditingExpense(null);
                }}
                title={editingExpense ? t('expenses.editExpense', 'Edit Expense') : t('expenses.addExpense', 'Add Expense')}
                loading={isSaving}
                onSubmit={handleModalSubmit}
            >
                <ExpenseForm
                    ref={formRef}
                    expense={editingExpense}
                    onSuccess={handleFormSuccess}
                    onCancel={() => {
                        setIsModalOpen(false);
                        setEditingExpense(null);
                    }}
                />
            </FormModal>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('expenses.deleteExpense', 'Delete Expense')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('expenses.deleteConfirm', 'Are you sure you want to delete this expense?')} {' '}
                    {t('expenses.deleteWarning', 'This action cannot be undone.')}
                </p>
            </FormModal>
        </div>
    );
}

