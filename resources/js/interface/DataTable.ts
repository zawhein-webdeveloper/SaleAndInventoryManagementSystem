import { ColumnDef } from "@tanstack/react-table"

export interface ApiDataSource<TData> {
    fetchFunction: (
        page: number,
        pageSize: number,
        sortBy?: string,
        sortOrder?: 'asc' | 'desc',
        searchTerm?: string
    ) => Promise<ApiResponse<TData>>
    pageSize?: number
    cache?: boolean
    retryCount?: number
    retryDelay?: number
}

export interface ApiResponse<TData> {
    data: TData[]
    totalCount: number
}

export type ExportFormat = "csv" | "json"

export interface ExportColumn {
    header: string
    accessorKey: string
}

export interface TableAction<TData> {
    label: string
    onClick: (row: TData) => void
    variant?: "default" | "destructive"
}

export interface DataTableProps<TData, TValue> {
    columns: ColumnDef<TData, TValue>[]
    searchKey?: string
    searchPlaceholder?: string
    enableRowSelection?: boolean
    enableColumnVisibility?: boolean
    enablePagination?: boolean
    pageSize?: number
    onRowSelect?: (selectedRows: TData[]) => void
    onExport?: (data: TData[]) => void
    exportFormat?: ExportFormat
    exportFilename?: string
    className?: string
    emptyMessage?: string
    apiDataSource: ApiDataSource<TData>
    enableExport?: boolean
    enableSearch?: boolean
    enableSorting?: boolean
    enableServerSideSorting?: boolean
    enableCustomPagination?: boolean
    showPaginationInfo?: boolean
    showSelectedCount?: boolean
    customPaginationComponent?: React.ReactNode
    highlightSearchResults?: boolean
    highlightClassName?: string
    tableHeight?: string
    refreshKey?: number
}

export interface ApiDataHook<TData> {
    data: TData[]
    loading: boolean
    error: string | null
    currentPage: number
    totalPages: number
    totalCount: number
    pageSize: number
    loadPage: (page: number) => void
    setPageSize: (size: number) => void
    setSearchTerm: (term: string) => void
    setSorting: (sortBy: string, sortOrder: 'asc' | 'desc') => void
}

export type DownloadFunction = (data: any[], columns: ExportColumn[], filename: string) => void
export type ResolvePathFunction = (obj: any, path: string) => any
export type HighlightFunction = (text: string, query: string) => React.ReactNode
