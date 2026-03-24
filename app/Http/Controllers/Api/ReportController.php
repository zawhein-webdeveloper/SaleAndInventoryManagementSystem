<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Sale;
use App\Models\Purchase;
use App\Models\ReturnTransaction;
use App\Models\Expense;
use App\Models\Customer;
use App\Models\Supplier;
use App\Models\ProductWarehouse;
use App\Exports\SalesReportExport;
use App\Exports\PurchasesReportExport;
use App\Exports\StockReportExport;
use App\Exports\ExpensesReportExport;
use App\Exports\CreditCustomersReportExport;
use App\Exports\SupplierPayablesReportExport;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;
use Barryvdh\DomPDF\Facade\Pdf;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ReportController extends Controller
{
    /**
     * Sales Report
     */
    public function sales(Request $request): JsonResponse
    {
        if (!$request->user()->can('reports.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view reports.',
            ], 403);
        }

        $query = Sale::with(['warehouse', 'customer', 'user', 'items.product']);

        // Date range filter
        if ($request->has('date_from')) {
            $query->whereDate('date', '>=', $request->get('date_from'));
        }

        if ($request->has('date_to')) {
            $query->whereDate('date', '<=', $request->get('date_to'));
        }

        // Warehouse filter
        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }

        // Customer filter
        if ($request->has('customer_id')) {
            $query->where('customer_id', $request->get('customer_id'));
        }

        // Filter by staff (user)
        if ($request->has('user_id')) {
            $query->where('user_id', $request->get('user_id'));
        }

        // Payment status filter
        if ($request->has('payment_status')) {
            $query->where('payment_status', $request->get('payment_status'));
        }

        // Payment method filter
        if ($request->has('payment_method')) {
            $query->where('payment_method', $request->get('payment_method'));
        }

        // Sort
        $sortBy = $request->get('sort_by', 'date');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Calculate summary before pagination
        $summaryQuery = clone $query;
        $summary = [
            'total_sales' => $summaryQuery->count(),
            'total_amount' => $summaryQuery->sum('total_amount'),
            'total_discount' => $summaryQuery->sum('discount'),
            'total_grand_total' => $summaryQuery->sum('grand_total'),
            'total_paid' => $summaryQuery->sum('paid_amount'),
        ];
        $summary['total_due'] = $summary['total_grand_total'] - $summary['total_paid'];

        // Calculate total profit (historical cost: sale_items.cost_price, fallback to product.cost_price)
        $totalProfit = 0;
        $salesForProfit = $summaryQuery->with('items.product')->get();
        foreach ($salesForProfit as $sale) {
            foreach ($sale->items as $item) {
                $cost = $item->cost_price !== null ? (float) $item->cost_price : (float) ($item->product->cost_price ?? 0);
                $profit = ((float) $item->unit_price - $cost) * (int) $item->quantity;
                $totalProfit += $profit;
            }
        }
        $summary['total_profit'] = round($totalProfit, 2);
        $summary['gross_profit'] = $summary['total_profit'];

        // Operating expenses (exclude capitalized: linked to purchase with include_expenses_in_product_cost = true)
        $expenseQuery = Expense::query()
            ->where(function ($q) {
                $q->whereNull('purchase_id')
                    ->orWhereHas('purchase', function ($p) {
                        $p->where('include_expenses_in_product_cost', false);
                    });
            });
        if ($request->has('date_from')) {
            $expenseQuery->whereDate('date', '>=', $request->get('date_from'));
        }
        if ($request->has('date_to')) {
            $expenseQuery->whereDate('date', '<=', $request->get('date_to'));
        }
        if ($request->has('warehouse_id')) {
            $expenseQuery->where('warehouse_id', $request->get('warehouse_id'));
        }
        $summary['operating_expenses'] = round((float) $expenseQuery->sum('amount'), 2);
        $summary['net_profit'] = round($summary['gross_profit'] - $summary['operating_expenses'], 2);

        $srQuery = $this->filteredSaleReturnsQuery($request);
        $summary['sale_return_count'] = (clone $srQuery)->count();
        $summary['sale_return_grand_total'] = round((float) (clone $srQuery)->sum('grand_total'), 2);
        $summary['net_sales_grand_total'] = round(
            (float) $summary['total_grand_total'] - $summary['sale_return_grand_total'],
            2
        );

        // Paginate
        $perPage = $request->get('per_page', 15);
        $sales = $query->paginate($perPage);

        // Calculate profit for each sale (historical cost)
        $sales->getCollection()->transform(function ($sale) {
            $profit = 0;
            foreach ($sale->items as $item) {
                $cost = $item->cost_price !== null ? (float) $item->cost_price : (float) ($item->product->cost_price ?? 0);
                $itemProfit = ((float) $item->unit_price - $cost) * (int) $item->quantity;
                $profit += $itemProfit;
            }
            $sale->profit = round($profit, 2);
            return $sale;
        });

        return response()->json([
            'success' => true,
            'data' => $sales,
            'summary' => $summary,
        ]);
    }

    /**
     * Purchase Report
     */
    public function purchases(Request $request): JsonResponse
    {
        if (!$request->user()->can('reports.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view reports.',
            ], 403);
        }

        $query = Purchase::with(['warehouse', 'supplier', 'user']);

        // Date range filter
        if ($request->has('date_from')) {
            $query->whereDate('date', '>=', $request->get('date_from'));
        }

        if ($request->has('date_to')) {
            $query->whereDate('date', '<=', $request->get('date_to'));
        }

        // Warehouse filter
        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }

        // Supplier filter
        if ($request->has('supplier_id')) {
            $query->where('supplier_id', $request->get('supplier_id'));
        }

        // Payment status filter
        if ($request->has('payment_status')) {
            $query->where('payment_status', $request->get('payment_status'));
        }

        // Purchase status filter
        if ($request->has('status')) {
            $query->where('status', $request->get('status'));
        }

        // Sort
        $sortBy = $request->get('sort_by', 'date');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Calculate summary before pagination
        $summaryQuery = clone $query;
        $summary = [
            'total_purchases' => $summaryQuery->count(),
            'total_amount' => $summaryQuery->sum('total_amount'),
            'total_discount' => $summaryQuery->sum('discount'),
            'total_grand_total' => $summaryQuery->sum('grand_total'),
            'total_paid' => $summaryQuery->sum('paid_amount'),
        ];
        $summary['total_due'] = $summary['total_grand_total'] - $summary['total_paid'];

        $prQuery = $this->filteredPurchaseReturnsQuery($request);
        $summary['purchase_return_count'] = (clone $prQuery)->count();
        $summary['purchase_return_grand_total'] = round((float) (clone $prQuery)->sum('grand_total'), 2);
        $summary['net_purchase_grand_total'] = round(
            (float) $summary['total_grand_total'] - $summary['purchase_return_grand_total'],
            2
        );

        // Paginate
        $perPage = $request->get('per_page', 15);
        $purchases = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $purchases,
            'summary' => $summary,
        ]);
    }

    /**
     * Stock Report
     */
    public function stock(Request $request): JsonResponse
    {
        if (!$request->user()->can('reports.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view reports.',
            ], 403);
        }

        $query = ProductWarehouse::with(['product.category', 'product.brand', 'product.unit', 'warehouse']);

        // Warehouse filter
        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }

        // Product filter
        if ($request->has('product_id')) {
            $query->where('product_id', $request->get('product_id'));
        }

        // Category filter
        if ($request->has('category_id')) {
            $query->whereHas('product', function ($q) use ($request) {
                $q->where('category_id', $request->get('category_id'));
            });
        }

        // Brand filter
        if ($request->has('brand_id')) {
            $query->whereHas('product', function ($q) use ($request) {
                $q->where('brand_id', $request->get('brand_id'));
            });
        }

        // Low stock filter
        if ($request->has('low_stock') && $request->boolean('low_stock')) {
            $query->where('quantity', '<=', $request->get('low_stock_threshold', 10));
        }

        // Zero stock filter
        if ($request->has('zero_stock') && $request->boolean('zero_stock')) {
            $query->where('quantity', '<=', 0);
        }

        // Sort
        $sortBy = $request->get('sort_by', 'quantity');
        $sortOrder = $request->get('sort_order', 'asc');
        $query->orderBy($sortBy, $sortOrder);

        // Calculate summary before pagination
        $summaryQuery = clone $query;
        $summaryData = $summaryQuery->with('product')->get();
        $summary = [
            'total_products' => $summaryData->count(),
            'total_quantity' => $summaryData->sum('quantity'),
            'total_value' => $summaryData->sum(function ($item) {
                return ($item->product->cost_price ?? 0) * $item->quantity;
            }),
        ];

        // Paginate
        $perPage = $request->get('per_page', 15);
        $stock = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $stock,
            'summary' => $summary,
        ]);
    }

    /**
     * Expense Report
     */
    public function expenses(Request $request): JsonResponse
    {
        if (!$request->user()->can('reports.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view reports.',
            ], 403);
        }

        $query = Expense::with(['warehouse', 'expenseCategory', 'user']);

        // Date range filter
        if ($request->has('date_from')) {
            $query->whereDate('date', '>=', $request->get('date_from'));
        }

        if ($request->has('date_to')) {
            $query->whereDate('date', '<=', $request->get('date_to'));
        }

        // Warehouse filter
        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }

        // Category filter
        if ($request->has('expense_category_id')) {
            $query->where('expense_category_id', $request->get('expense_category_id'));
        }

        // Sort
        $sortBy = $request->get('sort_by', 'date');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Calculate summary before pagination
        $summaryQuery = clone $query;
        $summary = [
            'total_expenses' => $summaryQuery->count(),
            'total_amount' => $summaryQuery->sum('amount'),
        ];

        // Paginate
        $perPage = $request->get('per_page', 15);
        $expenses = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $expenses,
            'summary' => $summary,
        ]);
    }

    /**
     * Credit Customers Report
     */
    public function creditCustomers(Request $request): JsonResponse
    {
        if (!$request->user()->can('reports.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view reports.',
            ], 403);
        }

        $query = Customer::where('balance', '>', 0);

        // Search
        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        // Minimum balance filter
        if ($request->has('min_balance')) {
            $query->where('balance', '>=', $request->get('min_balance'));
        }

        // Sort
        $sortBy = $request->get('sort_by', 'balance');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Calculate summary before pagination
        $summaryQuery = clone $query;
        $summary = [
            'total_customers' => $summaryQuery->count(),
            'total_credit' => $summaryQuery->sum('balance'),
        ];

        // Paginate
        $perPage = $request->get('per_page', 15);
        $customers = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $customers,
            'summary' => $summary,
        ]);
    }

    /**
     * Supplier Payables Report
     */
    public function supplierPayables(Request $request): JsonResponse
    {
        if (!$request->user()->can('reports.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view reports.',
            ], 403);
        }

        $query = Supplier::where('payable_balance', '>', 0);

        // Search
        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('company_name', 'like', "%{$search}%");
            });
        }

        // Minimum payable filter
        if ($request->has('min_payable')) {
            $query->where('payable_balance', '>=', $request->get('min_payable'));
        }

        // Sort
        $sortBy = $request->get('sort_by', 'payable_balance');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        // Calculate summary before pagination
        $summaryQuery = clone $query;
        $summary = [
            'total_suppliers' => $summaryQuery->count(),
            'total_payable' => $summaryQuery->sum('payable_balance'),
        ];

        // Paginate
        $perPage = $request->get('per_page', 15);
        $suppliers = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $suppliers,
            'summary' => $summary,
        ]);
    }

    /**
     * Export Sales Report to Excel
     */
    public function exportSales(Request $request): BinaryFileResponse
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $filename = 'sales_report_' . date('Y-m-d_His') . '.xlsx';
        return Excel::download(new SalesReportExport($request), $filename);
    }

    /**
     * Export Purchases Report to Excel
     */
    public function exportPurchases(Request $request): BinaryFileResponse
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $filename = 'purchases_report_' . date('Y-m-d_His') . '.xlsx';
        return Excel::download(new PurchasesReportExport($request), $filename);
    }

    /**
     * Export Stock Report to Excel
     */
    public function exportStock(Request $request): BinaryFileResponse
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $filename = 'stock_report_' . date('Y-m-d_His') . '.xlsx';
        return Excel::download(new StockReportExport($request), $filename);
    }

    /**
     * Export Expenses Report to Excel
     */
    public function exportExpenses(Request $request): BinaryFileResponse
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $filename = 'expenses_report_' . date('Y-m-d_His') . '.xlsx';
        return Excel::download(new ExpensesReportExport($request), $filename);
    }

    /**
     * Export Credit Customers Report to Excel
     */
    public function exportCreditCustomers(Request $request): BinaryFileResponse
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $filename = 'credit_customers_report_' . date('Y-m-d_His') . '.xlsx';
        return Excel::download(new CreditCustomersReportExport($request), $filename);
    }

    /**
     * Export Supplier Payables Report to Excel
     */
    public function exportSupplierPayables(Request $request): BinaryFileResponse
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $filename = 'supplier_payables_report_' . date('Y-m-d_His') . '.xlsx';
        return Excel::download(new SupplierPayablesReportExport($request), $filename);
    }

    // ==================== PDF EXPORT METHODS ====================

    /**
     * Export Sales Report to PDF
     */
    public function pdfSales(Request $request): Response
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $query = Sale::with(['warehouse', 'customer', 'user', 'items.product']);

        if ($request->has('date_from')) {
            $query->whereDate('date', '>=', $request->get('date_from'));
        }
        if ($request->has('date_to')) {
            $query->whereDate('date', '<=', $request->get('date_to'));
        }
        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }
        if ($request->has('customer_id')) {
            $query->where('customer_id', $request->get('customer_id'));
        }
        if ($request->has('user_id')) {
            $query->where('user_id', $request->get('user_id'));
        }
        if ($request->has('payment_status')) {
            $query->where('payment_status', $request->get('payment_status'));
        }
        if ($request->has('payment_method')) {
            $query->where('payment_method', $request->get('payment_method'));
        }

        $data = $query->orderBy('date', 'desc')->get();

        // Calculate profit for each sale and total (historical cost: sale_items.cost_price, fallback product.cost_price)
        $totalProfit = 0;
        foreach ($data as $sale) {
            $saleProfit = 0;
            foreach ($sale->items as $item) {
                $cost = $item->cost_price !== null ? (float) $item->cost_price : (float) ($item->product->cost_price ?? 0);
                $profit = ((float) $item->unit_price - $cost) * (int) $item->quantity;
                $saleProfit += $profit;
            }
            $sale->profit = round($saleProfit, 2);
            $totalProfit += $saleProfit;
        }

        $expenseQuery = Expense::query()
            ->where(function ($q) {
                $q->whereNull('purchase_id')
                    ->orWhereHas('purchase', function ($p) {
                        $p->where('include_expenses_in_product_cost', false);
                    });
            });
        if ($request->has('date_from')) {
            $expenseQuery->whereDate('date', '>=', $request->get('date_from'));
        }
        if ($request->has('date_to')) {
            $expenseQuery->whereDate('date', '<=', $request->get('date_to'));
        }
        if ($request->has('warehouse_id')) {
            $expenseQuery->where('warehouse_id', $request->get('warehouse_id'));
        }
        $operatingExpenses = round((float) $expenseQuery->sum('amount'), 2);

        $totals = [
            'total_amount' => $data->sum('total_amount'),
            'discount' => $data->sum('discount'),
            'grand_total' => $data->sum('grand_total'),
            'total_profit' => round($totalProfit, 2),
            'gross_profit' => round($totalProfit, 2),
            'operating_expenses' => $operatingExpenses,
            'net_profit' => round($totalProfit - $operatingExpenses, 2),
            'paid_amount' => $data->sum('paid_amount'),
            'due_amount' => $data->sum('grand_total') - $data->sum('paid_amount'),
        ];

        $srQuery = $this->filteredSaleReturnsQuery($request);
        $totals['sale_return_count'] = (clone $srQuery)->count();
        $totals['sale_return_grand_total'] = round((float) (clone $srQuery)->sum('grand_total'), 2);
        $totals['net_sales_grand_total'] = round(
            (float) $totals['grand_total'] - $totals['sale_return_grand_total'],
            2
        );

        $pdf = Pdf::loadView('reports.pdf.sales', [
            'title' => 'Sales Report',
            'data' => $data,
            'totals' => $totals,
            'dateFrom' => $request->get('date_from'),
            'dateTo' => $request->get('date_to'),
            'filters' => $this->getActiveFilters($request, ['warehouse_id', 'customer_id', 'user_id', 'payment_status']),
        ])->setPaper('a4', 'landscape');

        $filename = 'sales_report_' . date('Y-m-d_His') . '.pdf';
        return $pdf->download($filename);
    }

    /**
     * Export Purchases Report to PDF
     */
    public function pdfPurchases(Request $request): Response
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $query = Purchase::with(['warehouse', 'supplier', 'user']);

        if ($request->has('date_from')) {
            $query->whereDate('date', '>=', $request->get('date_from'));
        }
        if ($request->has('date_to')) {
            $query->whereDate('date', '<=', $request->get('date_to'));
        }
        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }
        if ($request->has('supplier_id')) {
            $query->where('supplier_id', $request->get('supplier_id'));
        }
        if ($request->has('payment_status')) {
            $query->where('payment_status', $request->get('payment_status'));
        }

        $data = $query->orderBy('date', 'desc')->get();

        $totals = [
            'total_amount' => $data->sum('total_amount'),
            'discount' => $data->sum('discount'),
            'grand_total' => $data->sum('grand_total'),
            'paid_amount' => $data->sum('paid_amount'),
            'due_amount' => $data->sum('grand_total') - $data->sum('paid_amount'),
        ];

        $prQuery = $this->filteredPurchaseReturnsQuery($request);
        $totals['purchase_return_count'] = (clone $prQuery)->count();
        $totals['purchase_return_grand_total'] = round((float) (clone $prQuery)->sum('grand_total'), 2);
        $totals['net_purchase_grand_total'] = round(
            (float) $totals['grand_total'] - $totals['purchase_return_grand_total'],
            2
        );

        $pdf = Pdf::loadView('reports.pdf.purchases', [
            'title' => 'Purchases Report',
            'data' => $data,
            'totals' => $totals,
            'dateFrom' => $request->get('date_from'),
            'dateTo' => $request->get('date_to'),
            'filters' => $this->getActiveFilters($request, ['warehouse_id', 'supplier_id', 'payment_status']),
        ])->setPaper('a4', 'landscape');

        $filename = 'purchases_report_' . date('Y-m-d_His') . '.pdf';
        return $pdf->download($filename);
    }

    /**
     * Export Stock Report to PDF
     */
    public function pdfStock(Request $request): Response
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $query = ProductWarehouse::with(['product.category', 'product.brand', 'product.unit', 'warehouse']);

        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }
        if ($request->has('category_id')) {
            $query->whereHas('product', function ($q) use ($request) {
                $q->where('category_id', $request->get('category_id'));
            });
        }
        if ($request->has('brand_id')) {
            $query->whereHas('product', function ($q) use ($request) {
                $q->where('brand_id', $request->get('brand_id'));
            });
        }
        if ($request->has('low_stock') && $request->boolean('low_stock')) {
            $query->where('quantity', '<=', $request->get('low_stock_threshold', 10));
        }

        $data = $query->orderBy('quantity', 'asc')->get();

        $totals = [
            'quantity' => $data->sum('quantity'),
            'stock_value' => $data->sum(function ($item) {
                return ($item->product?->cost_price ?? 0) * $item->quantity;
            }),
        ];

        $pdf = Pdf::loadView('reports.pdf.stock', [
            'title' => 'Stock Report',
            'data' => $data,
            'totals' => $totals,
            'filters' => $this->getActiveFilters($request, ['warehouse_id', 'category_id', 'brand_id']),
        ])->setPaper('a4', 'landscape');

        $filename = 'stock_report_' . date('Y-m-d_His') . '.pdf';
        return $pdf->download($filename);
    }

    /**
     * Export Expenses Report to PDF
     */
    public function pdfExpenses(Request $request): Response
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $query = Expense::with(['warehouse', 'expenseCategory', 'user']);

        if ($request->has('date_from')) {
            $query->whereDate('date', '>=', $request->get('date_from'));
        }
        if ($request->has('date_to')) {
            $query->whereDate('date', '<=', $request->get('date_to'));
        }
        if ($request->has('warehouse_id')) {
            $query->where('warehouse_id', $request->get('warehouse_id'));
        }
        if ($request->has('expense_category_id')) {
            $query->where('expense_category_id', $request->get('expense_category_id'));
        }

        $data = $query->orderBy('date', 'desc')->get();

        $totals = [
            'total_amount' => $data->sum('amount'),
        ];

        $pdf = Pdf::loadView('reports.pdf.expenses', [
            'title' => 'Expenses Report',
            'data' => $data,
            'totals' => $totals,
            'dateFrom' => $request->get('date_from'),
            'dateTo' => $request->get('date_to'),
            'filters' => $this->getActiveFilters($request, ['warehouse_id', 'expense_category_id']),
        ])->setPaper('a4', 'landscape');

        $filename = 'expenses_report_' . date('Y-m-d_His') . '.pdf';
        return $pdf->download($filename);
    }

    /**
     * Export Credit Customers Report to PDF
     */
    public function pdfCreditCustomers(Request $request): Response
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $query = Customer::where('balance', '>', 0);

        if ($request->has('min_balance')) {
            $query->where('balance', '>=', $request->get('min_balance'));
        }

        $data = $query->orderBy('balance', 'desc')->get();

        $totals = [
            'total_balance' => $data->sum('balance'),
        ];

        $pdf = Pdf::loadView('reports.pdf.credit-customers', [
            'title' => 'Credit Customers Report',
            'data' => $data,
            'totals' => $totals,
            'filters' => $this->getActiveFilters($request, ['min_balance']),
        ])->setPaper('a4', 'portrait');

        $filename = 'credit_customers_report_' . date('Y-m-d_His') . '.pdf';
        return $pdf->download($filename);
    }

    /**
     * Export Supplier Payables Report to PDF
     */
    public function pdfSupplierPayables(Request $request): Response
    {
        if (!$request->user()->can('reports.export')) {
            abort(403, 'Unauthorized. You do not have permission to export reports.');
        }

        $query = Supplier::where('payable_balance', '>', 0);

        if ($request->has('min_payable')) {
            $query->where('payable_balance', '>=', $request->get('min_payable'));
        }

        $data = $query->orderBy('payable_balance', 'desc')->get();

        $totals = [
            'total_payable' => $data->sum('payable_balance'),
        ];

        $pdf = Pdf::loadView('reports.pdf.supplier-payables', [
            'title' => 'Supplier Payables Report',
            'data' => $data,
            'totals' => $totals,
            'filters' => $this->getActiveFilters($request, ['min_payable']),
        ])->setPaper('a4', 'portrait');

        $filename = 'supplier_payables_report_' . date('Y-m-d_His') . '.pdf';
        return $pdf->download($filename);
    }

    /**
     * Sale return transactions for report filters (date = return created_at).
     */
    protected function filteredSaleReturnsQuery(Request $request)
    {
        $q = ReturnTransaction::query()->where('type', ReturnTransaction::TYPE_SALE_RETURN);

        if ($request->has('date_from')) {
            $q->whereDate('created_at', '>=', $request->get('date_from'));
        }
        if ($request->has('date_to')) {
            $q->whereDate('created_at', '<=', $request->get('date_to'));
        }
        if ($request->has('warehouse_id')) {
            $q->where('warehouse_id', $request->get('warehouse_id'));
        }
        if ($request->has('customer_id')) {
            $q->where('customer_id', $request->get('customer_id'));
        }
        if ($request->has('user_id')) {
            $q->where('user_id', $request->get('user_id'));
        }

        return $q;
    }

    /**
     * Purchase return transactions for report filters (date = return created_at).
     */
    protected function filteredPurchaseReturnsQuery(Request $request)
    {
        $q = ReturnTransaction::query()->where('type', ReturnTransaction::TYPE_PURCHASE_RETURN);

        if ($request->has('date_from')) {
            $q->whereDate('created_at', '>=', $request->get('date_from'));
        }
        if ($request->has('date_to')) {
            $q->whereDate('created_at', '<=', $request->get('date_to'));
        }
        if ($request->has('warehouse_id')) {
            $q->where('warehouse_id', $request->get('warehouse_id'));
        }
        if ($request->has('supplier_id')) {
            $q->where('supplier_id', $request->get('supplier_id'));
        }

        return $q;
    }

    /**
     * Helper to get active filters for PDF display
     */
    protected function getActiveFilters(Request $request, array $filterKeys): array
    {
        $filters = [];
        foreach ($filterKeys as $key) {
            if ($request->has($key) && $request->get($key)) {
                $filters[$key] = $request->get($key);
            }
        }
        return $filters;
    }
}
