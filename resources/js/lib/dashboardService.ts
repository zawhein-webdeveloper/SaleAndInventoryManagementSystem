import api from './axios';

export interface SummaryStats {
    sales: number;
    purchases: number;
    sales_return: number;
    purchase_return: number;
}

export interface ChartData {
    date: string;
    sales?: number;
    purchases?: number;
    sent?: number;
    received?: number;
}

export interface TopSellingProduct {
    name: string;
    total_qty?: number;
    total_amount?: number;
    value?: number; // for pie chart
    [key: string]: any; // Index signature for Recharts compatibility
}

export interface TopCustomer {
    name: string;
    value: number;
    [key: string]: any; // Index signature for Recharts compatibility
}

export interface RecentSale {
    reference: string;
    customer: string;
    warehouse: string;
    status: string;
    grand_total: number;
    paid_amount: number;
    due: number;
    payment_status: string;
}

export interface StockAlert {
    code: string;
    product: string;
    warehouse: string;
    quantity: number;
    alert_quantity: number;
}

export interface DashboardStats {
    summary: SummaryStats;
    weekly_data: ChartData[];
    payment_data: ChartData[];
    top_selling_month: TopSellingProduct[];
    top_selling_year: TopSellingProduct[];
    top_customers_month: TopCustomer[];
    recent_sales: RecentSale[];
    stock_alerts: StockAlert[];
}

export interface DashboardResponse {
    success: boolean;
    data?: DashboardStats;
    message?: string;
}

class DashboardService {
    async getStats(period: 'day' | 'week' | 'month' | 'year' = 'day', warehouse: string = 'all'): Promise<DashboardResponse> {
        try {
            const params: any = { period };
            if (warehouse !== 'all') {
                params.warehouse_id = warehouse;
            }
            const response = await api.get<DashboardResponse>('/dashboard/stats', {
                params
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch dashboard statistics',
                }
            );
        }
    }

    async getAccessibleWarehouses(): Promise<{ success: boolean; data: Array<{ id: number; name: string }> }> {
        try {
            const response = await api.get('/dashboard/warehouses');
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch accessible warehouses',
                }
            );
        }
    }
}

const dashboardService = new DashboardService();
export default dashboardService;
