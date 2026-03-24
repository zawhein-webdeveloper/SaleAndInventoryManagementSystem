/**
 * POS Item Layout – types and localStorage persistence.
 * First tab is always "All Products". Up to 5 custom pages (max 6 tabs).
 * Each custom page has a grid of slots (e.g. 4x5) for items, categories, brands, discounts.
 */

export type LayoutSlotType = 'product' | 'category' | 'brand' | 'discount';

export interface LayoutSlotItem {
    type: LayoutSlotType;
    id: number;
    name: string;
    /** For products: sale_price for display */
    meta?: string;
}

export interface LayoutPage {
    id: string;
    name: string;
    /** Fixed length array of slots (e.g. 20). Null = empty slot. */
    slots: (LayoutSlotItem | null)[];
}

export const POS_LAYOUT_KEY = 'POS_ITEM_LAYOUT';
export const DEFAULT_GRID_SIZE = 20; // 4 rows x 5 cols
export const MAX_PAGES = 6; // First = All Products, then up to 5 custom
export const ALL_PRODUCTS_PAGE_ID = 'all-products';

function emptySlots(): (LayoutSlotItem | null)[] {
    return Array.from({ length: DEFAULT_GRID_SIZE }, () => null);
}

export function getDefaultLayout(): LayoutPage[] {
    return [
        { id: ALL_PRODUCTS_PAGE_ID, name: 'All Products', slots: [] },
        { id: 'page-1', name: 'Page 1', slots: emptySlots() },
    ];
}

export function loadLayout(): LayoutPage[] {
    try {
        const raw = localStorage.getItem(POS_LAYOUT_KEY);
        if (!raw) return getDefaultLayout();
        const parsed = JSON.parse(raw) as LayoutPage[];
        if (!Array.isArray(parsed) || parsed.length === 0) return getDefaultLayout();
        // Ensure first page is All Products
        const first = parsed[0];
        if (first?.id !== ALL_PRODUCTS_PAGE_ID) {
            return [{
                id: ALL_PRODUCTS_PAGE_ID,
                name: 'All Products',
                slots: [],
            }, ...parsed.filter(p => p.id !== ALL_PRODUCTS_PAGE_ID)].slice(0, MAX_PAGES);
        }
        return parsed.slice(0, MAX_PAGES);
    } catch {
        return getDefaultLayout();
    }
}

export function saveLayout(pages: LayoutPage[]): void {
    const toSave = pages.slice(0, MAX_PAGES);
    localStorage.setItem(POS_LAYOUT_KEY, JSON.stringify(toSave));
}

export function getCustomPages(layout: LayoutPage[]): LayoutPage[] {
    return layout.filter(p => p.id !== ALL_PRODUCTS_PAGE_ID);
}
