import api from './axios';

export interface ReportSummary {
    total_sales?: number;
    total_purchases?: number;
    /** Sale returns in range (created_at), same warehouse/customer/staff filters as sales. */
    sale_return_count?: number;
    sale_return_grand_total?: number;
    /** Invoice grand total minus sale return amount. */
    net_sales_grand_total?: number;
    /** Purchase returns in range, same warehouse/supplier filters. */
    purchase_return_count?: number;
    purchase_return_grand_total?: number;
    /** Purchase grand total minus purchase return amount. */
    net_purchase_grand_total?: number;
    total_expenses?: number;
    total_products?: number;
    total_customers?: number;
    total_suppliers?: number;
    total_amount?: number;
    total_discount?: number;
    total_grand_total?: number;
    total_paid?: number;
    total_due?: number;
    total_profit?: number;
    gross_profit?: number;
    operating_expenses?: number;
    net_profit?: number;
    total_quantity?: number;
    total_value?: number;
    total_credit?: number;
    total_payable?: number;
}

export interface ReportListResponse {
    success: boolean;
    data: {
        data: any[];
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
    };
    summary?: ReportSummary;
}

export type ReportType = 'sales' | 'purchases' | 'stock' | 'expenses' | 'credit-customers' | 'supplier-payables';

class ReportService {
    async sales(params?: {
        page?: number;
        per_page?: number;
        date_from?: string;
        date_to?: string;
        warehouse_id?: number;
        user_id?: number;
        payment_status?: number;
        payment_method?: number;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<ReportListResponse> {
        try {
            const response = await api.get<ReportListResponse>('/reports/sales', { params });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch sales report',
                }
            );
        }
    }

    async purchases(params?: {
        page?: number;
        per_page?: number;
        date_from?: string;
        date_to?: string;
        warehouse_id?: number;
        supplier_id?: number;
        payment_status?: number;
        status?: number;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<ReportListResponse> {
        try {
            const response = await api.get<ReportListResponse>('/reports/purchases', { params });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch purchases report',
                }
            );
        }
    }

    async stock(params?: {
        page?: number;
        per_page?: number;
        warehouse_id?: number;
        product_id?: number;
        category_id?: number;
        brand_id?: number;
        low_stock?: boolean;
        low_stock_threshold?: number;
        zero_stock?: boolean;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<ReportListResponse> {
        try {
            const response = await api.get<ReportListResponse>('/reports/stock', { params });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch stock report',
                }
            );
        }
    }

    async expenses(params?: {
        page?: number;
        per_page?: number;
        date_from?: string;
        date_to?: string;
        warehouse_id?: number;
        expense_category_id?: number;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<ReportListResponse> {
        try {
            const response = await api.get<ReportListResponse>('/reports/expenses', { params });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch expenses report',
                }
            );
        }
    }

    async creditCustomers(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        min_balance?: number;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<ReportListResponse> {
        try {
            const response = await api.get<ReportListResponse>('/reports/credit-customers', { params });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch credit customers report',
                }
            );
        }
    }

    async supplierPayables(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        min_payable?: number;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<ReportListResponse> {
        try {
            const response = await api.get<ReportListResponse>('/reports/supplier-payables', { params });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch supplier payables report',
                }
            );
        }
    }

    /**
     * Export report to Excel (.xlsx)
     * Downloads the file directly using Maatwebsite Excel
     */
    async exportReport(type: ReportType, filters?: Record<string, any>): Promise<void> {
        try {
            // Build query string from filters
            const params = new URLSearchParams();
            if (filters) {
                Object.entries(filters).forEach(([key, value]) => {
                    if (value !== null && value !== undefined && value !== '' && value !== 'all') {
                        params.append(key, String(value));
                    }
                });
            }

            const queryString = params.toString();
            const url = `/api/reports/${type}/export${queryString ? `?${queryString}` : ''}`;

            // Get auth token
            const token = localStorage.getItem('auth_token');
            
            // Fetch the file
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                },
            });

            if (!response.ok) {
                throw new Error('Export failed');
            }

            // Get filename from Content-Disposition header or generate one
            const contentDisposition = response.headers.get('Content-Disposition');
            let filename = `${type}_report_${new Date().toISOString().split('T')[0]}.xlsx`;
            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
                if (filenameMatch) {
                    filename = filenameMatch[1];
                }
            }

            // Download the file
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);
        } catch (error: any) {
            console.error('Export failed:', error);
            throw error;
        }
    }

    // Convenience methods for each report type
    async exportSales(filters?: Record<string, any>): Promise<void> {
        return this.exportReport('sales', filters);
    }

    async exportPurchases(filters?: Record<string, any>): Promise<void> {
        return this.exportReport('purchases', filters);
    }

    async exportStock(filters?: Record<string, any>): Promise<void> {
        return this.exportReport('stock', filters);
    }

    async exportExpenses(filters?: Record<string, any>): Promise<void> {
        return this.exportReport('expenses', filters);
    }

    async exportCreditCustomers(filters?: Record<string, any>): Promise<void> {
        return this.exportReport('credit-customers', filters);
    }

    async exportSupplierPayables(filters?: Record<string, any>): Promise<void> {
        return this.exportReport('supplier-payables', filters);
    }

    /**
     * Export report to PDF
     * Downloads the file directly using DomPDF
     */
    async exportPdf(type: ReportType, filters?: Record<string, any>): Promise<void> {
        try {
            // Build query string from filters
            const params = new URLSearchParams();
            if (filters) {
                Object.entries(filters).forEach(([key, value]) => {
                    if (value !== null && value !== undefined && value !== '' && value !== 'all') {
                        params.append(key, String(value));
                    }
                });
            }

            const queryString = params.toString();
            const url = `/api/reports/${type}/pdf${queryString ? `?${queryString}` : ''}`;

            // Get auth token
            const token = localStorage.getItem('auth_token');
            
            // Fetch the file
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/pdf',
                },
            });

            if (!response.ok) {
                throw new Error('PDF Export failed');
            }

            // Get filename from Content-Disposition header or generate one
            const contentDisposition = response.headers.get('Content-Disposition');
            let filename = `${type}_report_${new Date().toISOString().split('T')[0]}.pdf`;
            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
                if (filenameMatch) {
                    filename = filenameMatch[1];
                }
            }

            // Download the file
            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);
        } catch (error: any) {
            console.error('PDF Export failed:', error);
            throw error;
        }
    }

    // PDF convenience methods
    async pdfSales(filters?: Record<string, any>): Promise<void> {
        return this.exportPdf('sales', filters);
    }

    async pdfPurchases(filters?: Record<string, any>): Promise<void> {
        return this.exportPdf('purchases', filters);
    }

    async pdfStock(filters?: Record<string, any>): Promise<void> {
        return this.exportPdf('stock', filters);
    }

    async pdfExpenses(filters?: Record<string, any>): Promise<void> {
        return this.exportPdf('expenses', filters);
    }

    async pdfCreditCustomers(filters?: Record<string, any>): Promise<void> {
        return this.exportPdf('credit-customers', filters);
    }

    async pdfSupplierPayables(filters?: Record<string, any>): Promise<void> {
        return this.exportPdf('supplier-payables', filters);
    }
}

const reportService = new ReportService();
export default reportService;

