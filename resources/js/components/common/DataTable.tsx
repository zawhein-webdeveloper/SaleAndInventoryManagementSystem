'use client';

import {
    ColumnDef,
    SortingState,
    flexRender,
    getCoreRowModel,
    useReactTable,
} from '@tanstack/react-table';
import { ArrowUpDown, Download, MoreHorizontal } from 'lucide-react';
import * as React from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from '@/components/ui/pagination';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { FcNext, FcPrevious } from 'react-icons/fc';
import { useApiData } from '../../hooks/useApiData';
import {
    DataTableProps,
    DownloadFunction,
    ExportColumn,
    HighlightFunction,
    ResolvePathFunction,
    TableAction,
} from '../../interface/DataTable';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '../ui/select';
const downloadCSV: DownloadFunction = (
    data: any[],
    columns: ExportColumn[],
    filename: string,
) => {
    const headers = columns.map((col) => col.header).join(',');
    const rows = data.map((row) =>
        columns
            .map((col) => {
                const value = resolvePath(row, col.accessorKey);
                return `"${String(value ?? '').replace(/"/g, '""')}"`;
            })
            .join(','),
    );
    const csvContent = [headers, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.csv`;
    link.click();
};

const downloadJSON = (data: any[], filename: string) => {
    const jsonContent = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonContent], {
        type: 'application/json;charset=utf-8;',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.json`;
    link.click();
};

const resolvePath: ResolvePathFunction = (obj: any, path: string) => {
    if (!path) return undefined;
    return path
        .split('.')
        .reduce((acc, key) => (acc == null ? acc : acc[key]), obj);
};

export function DataTable<TData, TValue>({
    columns,
    searchKey,
    searchPlaceholder = 'Search...',
    enableRowSelection = false,
    enablePagination = true,
    pageSize = 10,
    onExport,
    exportFormat = 'csv',
    exportFilename,
    className,
    emptyMessage = 'No results.',
    apiDataSource,
    enableExport = false,
    enableSearch = true,
    enableServerSideSorting = false,
    enableCustomPagination = false,
    showPaginationInfo = true,
    showSelectedCount = true,
    highlightSearchResults = true,
    highlightClassName = 'bg-yellow-200 text-inherit rounded px-0.5 dark:text-black ',
    refreshKey,
}: DataTableProps<TData, TValue>) {
    const [sorting, setSorting] = React.useState<SortingState>([]);
    const [rowSelection, setRowSelection] = React.useState({});
    const [searchTerm, setSearchTerm] = React.useState('');
    const apiData = useApiData(apiDataSource.fetchFunction, {
        pageSize: apiDataSource.pageSize || pageSize,
        cache: apiDataSource.cache ?? true,
        retryCount: apiDataSource.retryCount ?? 3,
        retryDelay: apiDataSource.retryDelay ?? 1000,
    });
    const tableData = apiData.data;
    const tableLoading = apiData.loading;
    const tableError = apiData.error;
    const currentPage = apiData.currentPage;
    const totalPages = apiData.totalPages;
    const totalCount = apiData.totalCount;
    const hasInitiallyLoaded = React.useRef(false);
    const didSkipInitialRefresh = React.useRef(false);
    React.useEffect(() => {
        if (
            apiData.data.length === 0 &&
            !apiData.loading &&
            !apiData.error &&
            !hasInitiallyLoaded.current
        ) {
            hasInitiallyLoaded.current = true;
            apiData.loadPage(1);
        }
    }, [apiData]);

    // Re-fetch current page when parent requests a refresh,
    // without remounting so pagination remains stable.
    React.useEffect(() => {
        if (refreshKey === undefined) return;
        if (!didSkipInitialRefresh.current) {
            didSkipInitialRefresh.current = true;
            return;
        }
        apiData.clearCache?.();
        apiData.loadPage(apiData.currentPage);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refreshKey]);
    const columnsWithSelection = React.useMemo(() => {
        if (!enableRowSelection) return columns;

        const selectionColumn: ColumnDef<TData, TValue> = {
            id: 'select',
            header: ({ table }) => (
                <Checkbox
                    checked={
                        table.getIsAllPageRowsSelected() ||
                        (table.getIsSomePageRowsSelected() && 'indeterminate')
                    }
                    onCheckedChange={(value) =>
                        table.toggleAllPageRowsSelected(!!value)
                    }
                    aria-label="Select all"
                />
            ),
            cell: ({ row }) => (
                <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(!!value)}
                    aria-label="Select row"
                />
            ),
            enableSorting: false,
            enableHiding: false,
        };

        return [selectionColumn, ...columns];
    }, [columns, enableRowSelection]);

    const processedData = React.useMemo(() => {
        return tableData;
    }, [tableData]);

    const table = useReactTable({
        data: processedData,
        columns: columnsWithSelection,
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        onRowSelectionChange: setRowSelection,
        state: {
            sorting,
            rowSelection,
        },
        initialState: {
            pagination: {
                pageSize: apiDataSource.pageSize || pageSize,
            },
        },
        manualPagination: true,
        manualSorting: enableServerSideSorting,
    });

    const prevSortingRef = React.useRef<SortingState>([]);
    React.useEffect(() => {
        if (enableServerSideSorting && sorting.length > 0) {
            const sort = sorting[0];
            if (sort) {
                const newSortBy = sort.id;
                const newSortOrder = sort.desc ? 'desc' : 'asc';
                const prevSort = prevSortingRef.current[0];
                const hasChanged =
                    !prevSort ||
                    prevSort.id !== newSortBy ||
                    prevSort.desc !== sort.desc;

                if (hasChanged) {
                    apiData.setSorting(newSortBy, newSortOrder);
                    prevSortingRef.current = sorting;
                }
            }
        } else if (sorting.length === 0) {
            prevSortingRef.current = [];
        }
    }, [sorting, enableServerSideSorting, apiData.setSorting]);

    const handleSearch = React.useCallback((value: string) => {
        setSearchTerm(value);
    }, []);

    const handleExport = () => {
        const selectedRows = table
            .getFilteredSelectedRowModel()
            .rows.map((row) => row.original);
        const exportData =
            selectedRows.length > 0 ? selectedRows : processedData;
        const baseFilename =
            exportFilename ||
            `export-${new Date().toISOString().split('T')[0]}`;
        const exportColumns = table
            .getAllLeafColumns()
            .filter((c) => c.getIsVisible() && c.id !== 'select')
            .map((c) => ({
                header: (typeof c.columnDef.header === 'string'
                    ? c.columnDef.header
                    : c.id) as string,
                accessorKey:
                    ((c.columnDef as any).accessorKey as string) || c.id,
            }));

        if (onExport) {
            onExport(exportData);
            return;
        }

        if (exportFormat === 'csv') {
            downloadCSV(exportData, exportColumns, baseFilename);
        } else if (exportFormat === 'json') {
            const minimized = exportData.map((row: any) => {
                const obj: any = {};
                exportColumns.forEach((col) => {
                    obj[col.header] = resolvePath(row, col.accessorKey);
                });
                return obj;
            });
            downloadJSON(minimized, baseFilename);
        }
    };
    const highlight: HighlightFunction = React.useCallback(
        (text: string, query: string) => {
            const q = (query || '').trim();
            const value = text ?? '';
            if (!q) return value;
            try {
                const escaped = q
                    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
                    .replace(/\]/g, '\\]')
                    .replace(/\[/g, '\\[');
                const re = new RegExp(`(${escaped})`, 'ig');
                const parts = String(value).split(re);
                return parts.map((part, idx) =>
                    part.toLowerCase() === q.toLowerCase() ? (
                        <mark key={idx} className={highlightClassName}>
                            {part}
                        </mark>
                    ) : (
                        <span key={idx}>{part}</span>
                    ),
                );
            } catch {
                return value;
            }
        },
        [highlightClassName],
    );

    const currentSearch = React.useMemo(() => {
        if (!enableSearch || !searchKey) return '';
        return searchTerm;
    }, [enableSearch, searchKey, searchTerm]);

    const getPageList = () => {
        const pages: (number | 'ellipsis')[] = [];
        if (totalPages <= 7) {
            for (let i = 1; i <= totalPages; i++) pages.push(i);
            return pages;
        }
        pages.push(1);
        if (currentPage > 4) pages.push('ellipsis');
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);
        for (let i = start; i <= end; i++) pages.push(i);
        if (currentPage < totalPages - 3) pages.push('ellipsis');
        pages.push(totalPages);
        return pages;
    };

    const getPageSizeOptions = () => {
        const baseOptions = [10, 20, 50];
        const optionsSet = new Set(baseOptions);
        if (totalCount >= 100) optionsSet.add(100);
        if (totalCount >= 500) optionsSet.add(500);
        if (totalCount >= 1000) optionsSet.add(1000);
        if (totalCount > 0 && totalCount < 5000) {
            optionsSet.add(totalCount);
        }

        return Array.from(optionsSet).sort((a, b) => a - b);
    };

    if (tableError) {
        return (
            <div className="w-full">
                <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center dark:border-red-700/30 dark:bg-red-900/20">
                    <h2 className="mb-2 text-xl font-semibold text-red-800 dark:text-red-200">
                        Error Loading Data
                    </h2>
                    <p className="text-red-600 dark:text-red-300">
                        {tableError}
                    </p>
                </div>
            </div>
        );
    }
    const changeRowCount = (value: string) => {
        const newPageSize = parseInt(value);
        apiData.setPageSize(newPageSize);
    };

    return (
        <div className={`w-full space-y-4 overflow-auto ${className || ''}`}>
            {/* Enhanced Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-1 items-center space-x-2 px-2">
                    {/* Search Input */}
                    {enableSearch && searchKey && (
                        <Input
                            placeholder={searchPlaceholder}
                            value={searchTerm}
                            onChange={(event) => {
                                const value = event.target.value;
                                handleSearch(value);
                                apiData.setSearchTerm(value);
                            }}
                            className="m-1 h-8 w-[150px] lg:w-[250px]"
                        />
                    )}
                </div>

                <div className="flex items-center space-x-2">
                    {/* Page size selector */}
                    {enablePagination && (
                        <div className="flex items-center space-x-2">
                            <Select
                                value={String(apiData.pageSize)}
                                onValueChange={changeRowCount}
                            >
                                <SelectTrigger className="h-8 w-[180px]">
                                    <SelectValue placeholder="Rows per page" />
                                </SelectTrigger>
                                <SelectContent>
                                    {getPageSizeOptions().map((size) => (
                                        <SelectItem
                                            key={size}
                                            value={String(size)}
                                        >
                                            {size === totalCount
                                                ? `Show All (${size})`
                                                : `${size} Rows`}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                    {/* Export Button */}
                    {enableExport && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleExport}
                            className="h-8"
                            disabled={tableLoading}
                        >
                            <Download className="mr-2 h-4 w-4" />
                            Export {exportFormat.toUpperCase()}
                        </Button>
                    )}
                </div>
            </div>

            {/* Table */}
            <div
                data-slot="table-container"
                className="relative overflow-auto rounded-md border"
            >
                <Table className="w-full">
                    <TableHeader className="sticky top-0 bg-background shadow">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead key={header.id}>
                                            {header.isPlaceholder
                                                ? null
                                                : flexRender(
                                                    header.column.columnDef
                                                        .header,
                                                    header.getContext(),
                                                )}
                                        </TableHead>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {tableLoading ? (
                            <>
                                {Array.from({
                                    length: Math.min(apiData.pageSize, 5),
                                }).map((_, index) => (
                                    <TableRow key={`loading-${index}`}>
                                        {columnsWithSelection.map(
                                            (_, colIndex) => (
                                                <TableCell
                                                    key={`loading-cell-${colIndex}`}
                                                >
                                                    <div className="h-4 animate-pulse rounded bg-muted" />
                                                </TableCell>
                                            ),
                                        )}
                                    </TableRow>
                                ))}
                            </>
                        ) : table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={
                                        row.getIsSelected() && 'selected'
                                    }
                                >
                                    {row.getVisibleCells().map((cell) => {
                                        const columnDef: any =
                                            cell.column.columnDef;
                                        const rendered = flexRender(
                                            columnDef.cell,
                                            cell.getContext(),
                                        );
                                        if (columnDef.meta?.disableSearch) {
                                            return (
                                                <TableCell key={cell.id}>
                                                    {rendered}
                                                </TableCell>
                                            );
                                        }
                                        const raw = cell.getValue() as any;
                                        const isISODateString = typeof raw === 'string' &&
                                            /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(raw);
                                        const shouldHighlight =
                                            highlightSearchResults &&
                                            currentSearch &&
                                            typeof raw === 'string' &&
                                            !isISODateString;
                                        const content =
                                            shouldHighlight
                                                ? highlight(
                                                    raw as string,
                                                    currentSearch,
                                                )
                                                : rendered;
                                        return (
                                            <TableCell key={cell.id}>
                                                {content}
                                            </TableCell>
                                        );
                                    })}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={columnsWithSelection.length}
                                    className="h-24 text-center"
                                >
                                    {emptyMessage}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Enhanced Pagination */}
            {enablePagination && totalPages > 1 && (
                <div className="flex h-full flex-wrap items-center justify-between">
                    {/* Pagination Info */}
                    {showPaginationInfo && (
                        <div className="mb-3">
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                                Showing {tableData.length} of {totalCount} items
                                • Page {currentPage} of {totalPages}
                                {showSelectedCount && (
                                    <span className="text-gray-500 dark:text-gray-500">
                                        {' '}
                                        •{' '}
                                        {
                                            table.getFilteredSelectedRowModel()
                                                .rows.length
                                        }{' '}
                                        selected
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    {enableCustomPagination ? (
                        <div className="rounded-lg dark:border-gray-700">
                            <Pagination>
                                <PaginationContent>
                                    <PaginationItem>
                                        <PaginationPrevious
                                            onClick={() =>
                                                !tableLoading &&
                                                apiData.loadPage(
                                                    Math.max(
                                                        1,
                                                        currentPage - 1,
                                                    ),
                                                )
                                            }
                                        />
                                    </PaginationItem>
                                    {getPageList().map((p, idx) => (
                                        <PaginationItem key={idx}>
                                            {p === 'ellipsis' ? (
                                                <PaginationEllipsis />
                                            ) : (
                                                <PaginationLink
                                                    href="#"
                                                    isActive={p === currentPage}
                                                    onClick={() =>
                                                        !tableLoading &&
                                                        apiData.loadPage(
                                                            p as number,
                                                        )
                                                    }
                                                >
                                                    {p}
                                                </PaginationLink>
                                            )}
                                        </PaginationItem>
                                    ))}
                                    <PaginationItem>
                                        <PaginationNext
                                            onClick={() =>
                                                !tableLoading &&
                                                apiData.loadPage(
                                                    Math.min(
                                                        totalPages,
                                                        currentPage + 1,
                                                    ),
                                                )
                                            }
                                        />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        </div>
                    ) : (
                        /* Default Pagination for API Data */
                        <div className="flex items-center justify-between space-x-2 py-4">
                            <div className="flex-1 text-sm text-muted-foreground">
                                {showSelectedCount && (
                                    <>
                                        {
                                            table.getFilteredSelectedRowModel()
                                                .rows.length
                                        }{' '}
                                        of {tableData.length} row(s) selected.
                                    </>
                                )}
                            </div>
                            <div className="flex items-center space-x-2">
                                <p className="text-sm font-medium">
                                    Page {currentPage} of {totalPages}
                                </p>
                                <div className="flex items-center space-x-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            !tableLoading &&
                                            apiData.loadPage(
                                                Math.max(1, currentPage - 1),
                                            )
                                        }
                                        disabled={
                                            currentPage <= 1 || tableLoading
                                        }
                                    >
                                        <FcPrevious />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            !tableLoading &&
                                            apiData.loadPage(
                                                Math.min(
                                                    totalPages,
                                                    currentPage + 1,
                                                ),
                                            )
                                        }
                                        disabled={
                                            currentPage >= totalPages ||
                                            tableLoading
                                        }
                                    >
                                        <FcNext />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export function createSortableHeader(header: string, column: any) {
    return (
        <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="h-8 px-2 lg:px-3"
        >
            {header}
            <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
    );
}

export function createActionColumn<TData>(
    actions: TableAction<TData>[],
): ColumnDef<TData> {
    return {
        id: 'actions',
        enableHiding: false,
        cell: ({ row }) => {
            const data = row.original;

            return (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {actions.map((action, index) => (
                            <DropdownMenuItem
                                key={index}
                                onClick={() => action.onClick(data)}
                                className={
                                    action.variant === 'destructive'
                                        ? 'text-destructive'
                                        : ''
                                }
                            >
                                {action.label}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            );
        },
    };
}

// Export types
export type {
    ApiDataHook,
    ApiDataSource,
    ApiResponse,
    DataTableProps,
    ExportColumn,
    ExportFormat,
    TableAction
} from '../../interface/DataTable';

