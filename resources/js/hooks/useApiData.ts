import { useState, useCallback, useRef } from 'react'

interface ApiDataState<T> {
    data: T[]
    loading: boolean
    error: string | null
    hasMore: boolean
    totalCount: number
}

interface UseApiDataOptions {
    pageSize?: number
    cache?: boolean
    retryCount?: number
    retryDelay?: number
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
    searchTerm?: string
}

interface UseApiDataReturn<T> extends ApiDataState<T> {
    loadPage: (page: number) => Promise<void>
    loadMore: () => Promise<void>
    clearCache: () => void
    setSorting: (sortBy: string, sortOrder: 'asc' | 'desc') => void
    setSearchTerm: (term: string) => void
    setPageSize: (newPageSize: number) => void
    currentPage: number
    totalPages: number
    pageSize: number
    sortBy: string
    sortOrder: 'asc' | 'desc'
    searchTerm: string
}

export function useApiData<T>(
    fetchFunction: (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => Promise<{ data: T[]; totalCount: number }>,
    options: UseApiDataOptions = {}
): UseApiDataReturn<T> {
    const {
        pageSize = 10,
        cache = true,
        retryCount = 3,
        retryDelay = 1000,
        sortBy: initialSortBy = '',
        sortOrder: initialSortOrder = '',
        searchTerm: initialSearchTerm = ''
    } = options

    const [state, setState] = useState<ApiDataState<T>>({
        data: [],
        loading: false,
        error: null,
        hasMore: true,
        totalCount: 0
    })

    const [currentPage, setCurrentPage] = useState(1)
    const [currentPageSize, setPageSizeState] = useState(pageSize)
    const [sortBy, setSortBy] = useState(initialSortBy)
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | ''>(initialSortOrder)
    const [searchTerm, setSearchTermState] = useState(initialSearchTerm)
    const cacheRef = useRef<Map<string, T[]>>(new Map())
    const retryCountRef = useRef(0)
    const sortingRef = useRef({ sortBy: initialSortBy, sortOrder: initialSortOrder })
    const searchRef = useRef(initialSearchTerm)

    const totalPages = Math.ceil(state.totalCount / currentPageSize)

    const loadPage = useCallback(async (page: number, pageSizeOverride?: number) => {
        const effectivePageSize = pageSizeOverride || currentPageSize
        // Use refs for sorting to get the latest values
        const currentSortBy = sortingRef.current.sortBy
        const currentSortOrder = sortingRef.current.sortOrder
        const cacheKey = `${page}-${currentSortBy}-${currentSortOrder}-${searchRef.current}-${effectivePageSize}`
        if (cache && cacheRef.current.has(cacheKey)) {
            const cachedData = cacheRef.current.get(cacheKey)!
            setState(prev => ({
                ...prev,
                data: cachedData,
                loading: false,
                error: null
            }))
            setCurrentPage(page)
            return
        }

        setState(prev => ({ ...prev, loading: true, error: null }))

        try {
            const result = await fetchFunction(page, effectivePageSize, currentSortBy || undefined, currentSortOrder as 'asc' | 'desc' | undefined, searchRef.current || undefined)
            if (cache) {
                cacheRef.current.set(cacheKey, result.data)
            }

            setState(prev => ({
                ...prev,
                data: result.data,
                loading: false,
                error: null,
                totalCount: result.totalCount,
                hasMore: page < Math.ceil(result.totalCount / effectivePageSize)
            }))

            setCurrentPage(page)
            retryCountRef.current = 0
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'An error occurred'

            if (retryCountRef.current < retryCount) {
                retryCountRef.current++
                setTimeout(() => loadPage(page, pageSizeOverride), retryDelay)
                return
            }

            setState(prev => ({
                ...prev,
                loading: false,
                error: errorMessage
            }))
        }
    }, [fetchFunction, cache, retryCount, retryDelay, currentPageSize])

    const setSorting = useCallback((newSortBy: string, newSortOrder: 'asc' | 'desc') => {
        if (newSortBy === sortingRef.current.sortBy && newSortOrder === sortingRef.current.sortOrder) {
            return
        }
        sortingRef.current = { sortBy: newSortBy, sortOrder: newSortOrder }

        setSortBy(newSortBy)
        setSortOrder(newSortOrder)
        if (cache) {
            cacheRef.current.clear()
        }
        loadPage(1)
    }, [loadPage, cache])

    const setSearchTerm = useCallback((term: string) => {
        if (term === searchRef.current) return
        searchRef.current = term
        setSearchTermState(term)
        if (cache) cacheRef.current.clear()
        loadPage(1)
    }, [loadPage, cache])

    const setPageSize = useCallback((newPageSize: number) => {
        setPageSizeState(newPageSize)
        if (cache) cacheRef.current.clear()
        loadPage(1, newPageSize)
    }, [loadPage, cache])

    const loadMore = useCallback(async () => {
        if (state.hasMore && !state.loading) {
            await loadPage(currentPage + 1)
        }
    }, [loadPage, state.hasMore, state.loading, currentPage])

    const clearCache = useCallback(() => {
        cacheRef.current.clear()
    }, [])

    return {
        ...state,
        loadPage,
        loadMore,
        clearCache,
        setSorting,
        setSearchTerm,
        setPageSize,
        currentPage,
        totalPages,
        pageSize: currentPageSize,
        sortBy,
        sortOrder: sortOrder as 'asc' | 'desc',
        searchTerm
    }
}
