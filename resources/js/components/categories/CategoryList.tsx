import { FormModal, DataTable, createSortableHeader } from '@/components/common';
import { useTranslation } from '@/hooks/useTranslation';
import categoryService, { Category } from '@/lib/categoryService';
import { toast } from '@/lib/toast';
import { Edit, FolderTree, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, useMemo, useCallback } from 'react';
import { CategoryForm, CategoryFormRef } from './CategoryForm';
import { usePermissions } from '@/hooks/usePermissions';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function CategoryList() {
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const formRef = useRef<CategoryFormRef>(null);
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission("categories.create");
  const canEdit = hasPermission("categories.edit");
  const canDelete = hasPermission("categories.delete");
  const hasAnyActionPermission = canEdit || canDelete;

  const apiDataSource: ApiDataSource<Category> = useMemo(() => ({
    fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
      const response = await categoryService.list({
        page,
        per_page: pageSize,
        search: searchTerm,
        sort_by: sortBy || 'name',
        sort_order: sortOrder || 'asc',
        with_products_count: true,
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
      throw new Error('Failed to fetch categories');
    },
    pageSize: 10,
    cache: true,
  }), [refreshKey]);

  const handleCreate = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };

  const handleEdit = useCallback((category: Category) => {
    setEditingCategory(category);
    setIsModalOpen(true);
  }, []);

  const handleDelete = async (category: Category) => {
    setIsDeleting(true);
    try {
      const response = await categoryService.delete(category.id);
      if (response.success) {
        setDeleteConfirm(null);
        setRefreshKey(prev => prev + 1);
      }
    } catch (error: any) {
      console.error('Failed to delete category:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete category',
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

  const columns: ColumnDef<Category>[] = useMemo(() => {
    const cols: ColumnDef<Category>[] = [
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
        accessorKey: 'image',
        header: ({ column }) => t('categories.image'),
        cell: ({ row }) => {
          const category = row.original;
          return (
            <div className="flex items-center gap-3">
              {category.image ? (
                <img
                  src={category.image}
                  alt={category.name}
                  className="h-10 w-10 rounded-lg border object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <FolderTree className="h-5 w-5 text-primary" />
                </div>
              )}
            </div>
          );
        },
        meta: {
          disableSearch: true,
        },
      },
      {
        accessorKey: 'name',
        header: ({ column }) => createSortableHeader(t('categories.name'), column),
        cell: ({ row }) => {
          const category = row.original;
          return (
            <span className="font-medium text-foreground">{category.name}</span>
          );
        },
      },
      {
        accessorKey: 'code',
        header: ({ column }) => createSortableHeader(t('categories.code'), column),
        cell: ({ getValue }) => (
          <span className="rounded bg-muted px-2 py-1 font-mono text-xs">
            {getValue() as string}
          </span>
        ),
      },
      {
        accessorKey: 'products_count',
        header: ({ column }) => createSortableHeader(t('categories.products'), column),
        cell: ({ getValue }) => {
          const count = getValue() as number | undefined;
          return (
            <span className="text-sm text-muted-foreground">
              {count ?? 0} {t('products.title')}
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
                title={t('common.edit')}
                aria-label={`Edit category #${row.original.id}`}
                className="bg-blue-600 text-white hover:bg-blue-500"
                onClick={() => handleEdit(row.original)}
              >
                <Edit className="h-4 w-4" />
              </Button>
            )}
            {canDelete && (
              <Button
                size="sm"
                title={t('common.delete')}
                aria-label={`Delete category #${row.original.id}`}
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
          <h1 className="text-3xl mb-3 font-bold">{t('categories.title')}</h1>
          <p className="text-muted-foreground">
            {t('categories.subtitle', 'Manage product categories')}
          </p>
        </div>
        {canCreate && (
          <Button
            size="lg"
            onClick={handleCreate}
          >
            <Plus className="h-4 w-4 mr-2" />
            {t('categories.add')}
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
            searchKey="name"
            searchPlaceholder={t('categories.searchCategories', 'Search categories...')}
            enableRowSelection={false}
            enablePagination
            enableServerSideSorting
            enableCustomPagination
            showPaginationInfo
            showSelectedCount={false}
            emptyMessage={t('categories.empty', 'No categories found')}
          />
        </CardContent>
      </Card>

      {/* Create/Edit Modal */}
      <FormModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? t('categories.edit') : t('categories.create')}
        width="md:min-w-lg"
        loading={isSaving}
        onSubmit={async () => {
          if (formRef.current) {
            setIsSaving(true);
            try {
              await formRef.current.submit();
            } finally {
              setIsSaving(false);
            }
          }
        }}
      >
        <CategoryForm
          ref={formRef}
          category={editingCategory}
          onSuccess={handleFormSuccess}
          onCancel={() => setIsModalOpen(false)}
        />
      </FormModal>

      {/* Delete Confirmation Modal */}
      <FormModal
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title={t('categories.delete')}
        isDelete={true}
        loading={isDeleting}
        onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
      >
        <p>
          {t('categories.deleteConfirm', 'Are you sure you want to delete')}{' '}
          <strong>{deleteConfirm?.name}</strong>?
        </p>
        {deleteConfirm?.products_count && deleteConfirm.products_count > 0 && (
          <p className="mt-2 text-sm text-destructive">
            {t('categories.deleteWarning', 'This category has associated products and cannot be deleted.')}
          </p>
        )}
      </FormModal>
    </div>
  );
}

