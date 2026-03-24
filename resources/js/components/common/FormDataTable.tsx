import { forwardRef, useState, useMemo, useEffect } from "react"
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export interface DataTableColumn<T> {
  key: keyof T
  label: string
  sortable?: boolean
  searchable?: boolean
  render?: (value: any, row: T, index: number) => React.ReactNode
  className?: string
  width?: string
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  data: T[]
  isLoading?: boolean
  pagination?: {
    pageSize?: number
    pageSizeOptions?: number[]
    // Server-side pagination
    serverSide?: boolean
    currentPage?: number
    totalPages?: number
    total?: number
    onPageChange?: (page: number) => void
    onPageSizeChange?: (size: number) => void
  }
  search?: {
    enabled?: boolean
    placeholder?: string
    value?: string
    onSearch?: (value: string) => void
  }
  actions?: (row: T, index: number) => React.ReactNode
  rowClassName?: (row: T, index: number) => string
  containerClassName?: string
  tableClassName?: string
  emptyMessage?: string
}

type SortDirection = "asc" | "desc" | null

const FormDataTable = forwardRef<HTMLDivElement, DataTableProps<any>>(
  (
    {
      columns,
      data,
      isLoading = false,
      pagination = { pageSize: 10, pageSizeOptions: [5, 10, 25, 50] },
      search = { enabled: true, placeholder: "Search..." },
      actions,
      rowClassName,
      containerClassName,
      tableClassName,
      emptyMessage = "No data available",
    },
    ref
  ) => {
    const isServerSide = pagination?.serverSide || false
    const [searchValue, setSearchValue] = useState(search.value || "")
    const [currentPage, setCurrentPage] = useState(pagination?.currentPage || 1)
    const [pageSize, setPageSize] = useState(pagination?.pageSize || 10)
    const [sortConfig, setSortConfig] = useState<{
      key: string
      direction: SortDirection
    }>({ key: "", direction: null })

    // Sync server-side pagination state with props
    useEffect(() => {
      if (isServerSide) {
        if (pagination?.currentPage !== undefined) {
          setCurrentPage(pagination.currentPage)
        }
        if (pagination?.pageSize !== undefined) {
          setPageSize(pagination.pageSize)
        }
      }
    }, [isServerSide, pagination?.currentPage, pagination?.pageSize])

    // Sync search value with prop
    useEffect(() => {
      if (search.value !== undefined) {
        setSearchValue(search.value)
      }
    }, [search.value])

    // For server-side pagination, use data as-is
    // For client-side pagination, filter and sort
    const processedData = useMemo(() => {
      if (isServerSide) {
        return data
      }

      // Client-side filtering
      let filtered = data
      if (searchValue && search.enabled) {
        filtered = data.filter((row) => {
          const searchableColumns = columns.filter((col) => col.searchable)
          if (searchableColumns.length === 0) return true

          return searchableColumns.some((col) => {
            const value = row[col.key]
            if (value === null || value === undefined) return false
            return String(value)
              .toLowerCase()
              .includes(searchValue.toLowerCase())
          })
        })
      }

      // Client-side sorting
      if (sortConfig.key && sortConfig.direction) {
        filtered = [...filtered].sort((a, b) => {
          const aValue = a[sortConfig.key as keyof typeof a]
          const bValue = b[sortConfig.key as keyof typeof b]

          if (aValue === null || aValue === undefined) return 1
          if (bValue === null || bValue === undefined) return -1

          if (typeof aValue === "string" && typeof bValue === "string") {
            return sortConfig.direction === "asc"
              ? aValue.localeCompare(bValue)
              : bValue.localeCompare(aValue)
          }

          if (typeof aValue === "number" && typeof bValue === "number") {
            return sortConfig.direction === "asc"
              ? aValue - bValue
              : bValue - aValue
          }

          return 0
        })
      }

      return filtered
    }, [data, searchValue, columns, search.enabled, sortConfig, isServerSide])

    // Paginate data (only for client-side)
    // For server-side, use data directly as it's already paginated
    const paginatedData = useMemo(() => {
      if (isServerSide) {
        return processedData // Server already paginated
      }
      const startIndex = (currentPage - 1) * pageSize
      const endIndex = startIndex + pageSize
      return processedData.slice(startIndex, endIndex)
    }, [processedData, currentPage, pageSize, isServerSide])

    // For server-side, use props directly; for client-side, calculate
    const displayCurrentPage = isServerSide
      ? (pagination?.currentPage || currentPage)
      : currentPage

    const displayPageSize = isServerSide
      ? (pagination?.pageSize || pageSize)
      : pageSize

    const totalPages = isServerSide
      ? (pagination?.totalPages || 1)
      : Math.ceil(processedData.length / pageSize)

    const total = isServerSide
      ? (pagination?.total || processedData.length)
      : processedData.length

    // Show pagination if we have data or multiple pages
    const shouldShowPagination = (totalPages > 0 && total > 0) || paginatedData.length > 0

    const handleSort = (key: keyof any) => {
      if (isServerSide) {
        // Server-side sorting would need to be handled by parent
        return
      }
      setSortConfig((prev) => {
        if (prev.key === String(key)) {
          const directions: SortDirection[] = [null, "asc", "desc"]
          const currentIndex = directions.indexOf(prev.direction)
          return {
            key: String(key),
            direction: directions[(currentIndex + 1) % directions.length],
          }
        }
        return { key: String(key), direction: "asc" }
      })
      setCurrentPage(1)
    }

    const handlePageChange = (page: number) => {
      if (isServerSide && pagination?.onPageChange) {
        pagination.onPageChange(page)
      } else {
        setCurrentPage(page)
      }
    }

    const handlePageSizeChange = (size: number) => {
      if (isServerSide && pagination?.onPageSizeChange) {
        pagination.onPageSizeChange(size)
      } else {
        setPageSize(size)
        setCurrentPage(1)
      }
    }

    const handleSearchChange = (value: string) => {
      setSearchValue(value)
      if (search.onSearch) {
        search.onSearch(value)
      }
    }

    const getSortIcon = (columnKey: keyof any) => {
      if (sortConfig.key !== String(columnKey)) {
        return <ChevronsUpDown className="size-4 opacity-50" />
      }

      if (sortConfig.direction === "asc") {
        return <ChevronUp className="size-4" />
      }

      return <ChevronDown className="size-4" />
    }

    return (
      <div ref={ref} className={cn("w-full space-y-4", containerClassName)}>
        {/* Search Bar */}
        {search.enabled && (
          <div className="flex gap-2">
            <Input
              placeholder={search.placeholder}
              value={searchValue}
              onChange={(e) => {
                const value = e.target.value
                handleSearchChange(value)
                if (!isServerSide) {
                  setCurrentPage(1)
                }
              }}
              className="max-w-sm"
            />
          </div>
        )}

        {/* Table */}
        <div className="relative w-full overflow-auto rounded-md border bg-card">
          <div className="relative ">
            <Table className={cn("w-full", tableClassName)}>
              <TableHeader className="">
                <TableRow className="hover:bg-muted/50 border-b">
                  {columns.map((column) => (
                    <TableHead
                      key={String(column.key)}
                      className={cn(
                        "font-semibold text-muted-foreground bg-muted/30",
                        column.className
                      )}
                      style={{ width: column.width }}
                    >
                      {column.sortable && !isServerSide ? (
                        <button
                          onClick={() => handleSort(column.key)}
                          className="flex items-center gap-2 hover:text-foreground transition-colors"
                        >
                          {column.label}
                          {getSortIcon(column.key)}
                        </button>
                      ) : (
                        column.label
                      )}
                    </TableHead>
                  ))}
                  {actions && (
                    <TableHead className="text-right bg-muted/30">Actions</TableHead>
                  )}
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  // Skeleton loading rows
                  Array.from({ length: Math.min(pageSize, 5) }).map((_, rowIndex) => (
                    <TableRow key={`skeleton-${rowIndex}`}>
                      {columns.map((column, colIndex) => (
                        <TableCell key={`skeleton-${rowIndex}-${colIndex}`}>
                          <Skeleton className={cn(
                            "h-4 w-full",
                            colIndex === 0 ? "max-w-[100px]" : "max-w-[150px]"
                          )} />
                        </TableCell>
                      ))}
                      {actions && (
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Skeleton className="h-8 w-8 rounded-md" />
                            <Skeleton className="h-8 w-8 rounded-md" />
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                ) : paginatedData.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length + (actions ? 1 : 0)}
                      className="h-24 text-center text-muted-foreground"
                    >
                      {emptyMessage}
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedData.map((row, rowIndex) => (
                    <TableRow
                      key={rowIndex}
                      className={cn(
                        "hover:bg-muted/30 transition-colors border-b",
                        rowClassName?.(row, rowIndex)
                      )}
                    >
                      {columns.map((column) => (
                        <TableCell
                          key={`${rowIndex}-${String(column.key)}`}
                          className={cn("py-3", column.className)}
                        >
                          {column.render ? (
                            column.render(row[column.key], row, rowIndex)
                          ) : (
                            <span className="text-sm">{row[column.key] || '-'}</span>
                          )}
                        </TableCell>
                      ))}
                      {actions && (
                        <TableCell className="text-right py-3">
                          <div className="flex justify-end gap-2">
                            {actions(row, rowIndex)}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Pagination - Always show for server-side, or when we have data */}
        {(isServerSide || paginatedData.length > 0 || total > 0 || totalPages > 0) && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2 py-4 mt-4">
            <div className="text-sm text-muted-foreground">
              {total > 0 ? (
                <>
                  Showing {paginatedData.length === 0 ? 0 : (displayCurrentPage - 1) * displayPageSize + 1} to{" "}
                  {Math.min(displayCurrentPage * displayPageSize, total)} of {total} entries
                </>
              ) : paginatedData.length > 0 ? (
                <>
                  Showing {paginatedData.length} {paginatedData.length === 1 ? 'entry' : 'entries'}
                </>
              ) : (
                <>No entries</>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Page Size Selector */}
              {pagination.pageSizeOptions && pagination.pageSizeOptions.length > 0 && (
                <select
                  value={displayPageSize}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  className="border rounded-md px-3 py-1.5 text-sm bg-background hover:bg-accent transition-colors"
                >
                  {pagination.pageSizeOptions.map((size) => (
                    <option key={size} value={size}>
                      {size} per page
                    </option>
                  ))}
                </select>
              )}

              {/* Pagination Controls - Only show if more than 1 page */}
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => handlePageChange(1)}
                    disabled={displayCurrentPage === 1 || isLoading}
                    title="First page"
                  >
                    <ChevronsLeft className="size-4" />
                  </Button>

                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => handlePageChange(Math.max(1, displayCurrentPage - 1))}
                    disabled={displayCurrentPage === 1 || isLoading}
                    title="Previous page"
                  >
                    <ChevronLeft className="size-4" />
                  </Button>

                  <div className="flex items-center gap-1 px-2">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNumber
                      if (totalPages <= 5) {
                        pageNumber = i + 1
                      } else if (displayCurrentPage <= 3) {
                        pageNumber = i + 1
                      } else if (displayCurrentPage >= totalPages - 2) {
                        pageNumber = totalPages - 4 + i
                      } else {
                        pageNumber = displayCurrentPage - 2 + i
                      }

                      return (
                        <Button
                          key={pageNumber}
                          variant={displayCurrentPage === pageNumber ? "default" : "outline"}
                          size="icon-sm"
                          onClick={() => handlePageChange(pageNumber)}
                          disabled={isLoading}
                          className="min-w-[2.5rem]"
                        >
                          {pageNumber}
                        </Button>
                      )
                    })}
                  </div>

                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => handlePageChange(Math.min(totalPages, displayCurrentPage + 1))}
                    disabled={displayCurrentPage === totalPages || isLoading}
                    title="Next page"
                  >
                    <ChevronRight className="size-4" />
                  </Button>

                  <Button
                    variant="outline"
                    size="icon-sm"
                    onClick={() => handlePageChange(totalPages)}
                    disabled={displayCurrentPage === totalPages || isLoading}
                    title="Last page"
                  >
                    <ChevronsRight className="size-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }
)

FormDataTable.displayName = "FormDataTable"

export { FormDataTable }


