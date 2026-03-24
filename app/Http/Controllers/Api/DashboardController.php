<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Sale;
use App\Models\Purchase;
use App\Models\Expense;
use App\Models\ProductWarehouse;
use App\Models\Customer;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class DashboardController extends Controller
{
    /**
     * Get dashboard statistics
     */
    public function stats(Request $request): JsonResponse
    {
        if (!$request->user()->can('dashboard.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view dashboard.',
            ], 403);
        }

        $period = $request->input('period', 'day'); // day, week, month, year
        $requestedWarehouseId = $request->input('warehouse_id');
        $user = $request->user();

        // Get user's accessible warehouses
        $accessibleWarehouseIds = $user->getAccessibleWarehouseIds();
        
        // Filter by requested warehouse if provided, but ensure user has access
        $warehouseIds = [];
        if ($requestedWarehouseId && $requestedWarehouseId !== 'all') {
            $requestedWarehouseId = (int) $requestedWarehouseId;
            if (in_array($requestedWarehouseId, $accessibleWarehouseIds)) {
                $warehouseIds = [$requestedWarehouseId];
            } else {
                // User doesn't have access to requested warehouse, use all accessible
                $warehouseIds = $accessibleWarehouseIds;
            }
        } else {
            // No specific warehouse requested, use all accessible
            $warehouseIds = $accessibleWarehouseIds;
        }

        // Calculate date ranges based on period
        $now = Carbon::now();
        $startDate = null;
        $endDate = $now->copy()->endOfDay();

        switch ($period) {
            case 'day':
                $startDate = $now->copy()->startOfDay();
                break;
            case 'week':
                $startDate = $now->copy()->startOfWeek();
                break;
            case 'month':
                $startDate = $now->copy()->startOfMonth();
                break;
            case 'year':
                $startDate = $now->copy()->startOfYear();
                break;
            default:
                $startDate = $now->copy()->startOfDay();
        }

        // Summary Stats
        $summarySales = Sale::whereBetween('date', [$startDate, $endDate])
            ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                $query->whereIn('warehouse_id', $warehouseIds);
            })
            ->selectRaw('COUNT(*) as count, COALESCE(SUM(grand_total), 0) as total_amount')
            ->first();

        $summaryPurchases = Purchase::whereBetween('date', [$startDate, $endDate])
            ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                $query->whereIn('warehouse_id', $warehouseIds);
            })
            ->selectRaw('COUNT(*) as count, COALESCE(SUM(grand_total), 0) as total_amount')
            ->first();

        $summarySalesReturn = \App\Models\ReturnTransaction::where('type', \App\Models\ReturnTransaction::TYPE_SALE_RETURN)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                $query->whereIn('warehouse_id', $warehouseIds);
            })
            ->selectRaw('COUNT(*) as count, COALESCE(SUM(grand_total), 0) as total_amount')
            ->first();

        $summaryPurchasesReturn = \App\Models\ReturnTransaction::where('type', \App\Models\ReturnTransaction::TYPE_PURCHASE_RETURN)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                $query->whereIn('warehouse_id', $warehouseIds);
            })
            ->selectRaw('COUNT(*) as count, COALESCE(SUM(grand_total), 0) as total_amount')
            ->first();

        // Generate chart data based on period
        $chartData = [];
        $paymentData = [];
        
        if ($period === 'day') {
            // Hourly data for the day (up to current hour)
            $currentHour = $now->hour;
            for ($i = 0; $i <= $currentHour; $i++) {
                $hourStart = $now->copy()->startOfDay()->addHours($i);
                $hourEnd = $hourStart->copy()->addHour();
                if ($i === $currentHour) {
                    $hourEnd = $now->copy();
                }
                $dateStr = $hourStart->format('H:00');

                $salesVal = Sale::whereBetween('date', [$hourStart, $hourEnd])
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('grand_total');

                $purchasesVal = Purchase::whereBetween('date', [$hourStart, $hourEnd])
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('grand_total');

                $received = Sale::whereBetween('date', [$hourStart, $hourEnd])
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('paid_amount');

                $sentPurchases = Purchase::whereBetween('date', [$hourStart, $hourEnd])
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('paid_amount');

                $sentExpenses = Expense::whereBetween('date', [$hourStart, $hourEnd])
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('amount');

                $chartData[] = [
                    'date' => $dateStr,
                    'sales' => (float) $salesVal,
                    'purchases' => (float) $purchasesVal,
                ];

                $paymentData[] = [
                    'date' => $dateStr,
                    'sent' => (float) ($sentPurchases + $sentExpenses),
                    'received' => (float) $received,
                ];
            }
        } elseif ($period === 'week') {
            // Daily data for the week
            for ($i = 6; $i >= 0; $i--) {
                $date = $now->copy()->subDays($i);
                $dateStr = $date->format('Y-m-d');

                $salesVal = Sale::whereDate('date', $date)
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('grand_total');

                $purchasesVal = Purchase::whereDate('date', $date)
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('grand_total');

                $received = Sale::whereDate('date', $date)
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('paid_amount');

                $sentPurchases = Purchase::whereDate('date', $date)
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('paid_amount');

                $sentExpenses = Expense::whereDate('date', $date)
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('amount');

                $chartData[] = [
                    'date' => $dateStr,
                    'sales' => (float) $salesVal,
                    'purchases' => (float) $purchasesVal,
                ];

                $paymentData[] = [
                    'date' => $dateStr,
                    'sent' => (float) ($sentPurchases + $sentExpenses),
                    'received' => (float) $received,
                ];
            }
        } elseif ($period === 'month') {
            // Daily data for the month
            $daysInMonth = $now->daysInMonth;
            for ($i = $daysInMonth - 1; $i >= 0; $i--) {
                $date = $now->copy()->startOfMonth()->addDays($i);
                if ($date->gt($now)) continue;
                $dateStr = $date->format('Y-m-d');

                $salesVal = Sale::whereDate('date', $date)
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('grand_total');

                $purchasesVal = Purchase::whereDate('date', $date)
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('grand_total');

                $received = Sale::whereDate('date', $date)
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('paid_amount');

                $sentPurchases = Purchase::whereDate('date', $date)
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('paid_amount');

                $sentExpenses = Expense::whereDate('date', $date)
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('amount');

                $chartData[] = [
                    'date' => $dateStr,
                    'sales' => (float) $salesVal,
                    'purchases' => (float) $purchasesVal,
                ];

                $paymentData[] = [
                    'date' => $dateStr,
                    'sent' => (float) ($sentPurchases + $sentExpenses),
                    'received' => (float) $received,
                ];
            }
        } else { // year
            // Monthly data for the year (up to current month)
            $currentMonth = $now->month - 1; // 0-indexed
            for ($i = 0; $i <= $currentMonth; $i++) {
                $monthStart = $now->copy()->startOfYear()->addMonths($i);
                $monthEnd = $monthStart->copy()->endOfMonth();
                if ($i === $currentMonth) {
                    $monthEnd = $now->copy();
                }
                $dateStr = $monthStart->format('Y-m');

                $salesVal = Sale::whereBetween('date', [$monthStart, $monthEnd])
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('grand_total');

                $purchasesVal = Purchase::whereBetween('date', [$monthStart, $monthEnd])
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('grand_total');

                $received = Sale::whereBetween('date', [$monthStart, $monthEnd])
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('paid_amount');

                $sentPurchases = Purchase::whereBetween('date', [$monthStart, $monthEnd])
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('paid_amount');

                $sentExpenses = Expense::whereBetween('date', [$monthStart, $monthEnd])
                    ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                        $query->whereIn('warehouse_id', $warehouseIds);
                    })
                    ->sum('amount');

                $chartData[] = [
                    'date' => $dateStr,
                    'sales' => (float) $salesVal,
                    'purchases' => (float) $purchasesVal,
                ];

                $paymentData[] = [
                    'date' => $dateStr,
                    'sent' => (float) ($sentPurchases + $sentExpenses),
                    'received' => (float) $received,
                ];
            }
        }

        // Top Selling Products (Table)
        $topSellingProducts = \App\Models\SaleItem::join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->join('products', 'sale_items.product_id', '=', 'products.id')
            ->whereBetween('sales.date', [$startDate, $endDate])
            ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                $query->whereIn('sales.warehouse_id', $warehouseIds);
            })
            ->selectRaw('products.name, SUM(sale_items.quantity) as total_qty, SUM(sale_items.sub_total) as total_amount')
            ->groupBy('products.id', 'products.name')
            ->orderByDesc('total_qty')
            ->limit(5)
            ->get()
            ->map(function ($item) {
                return [
                    'name' => $item->name,
                    'total_qty' => (int) $item->total_qty,
                    'total_amount' => (float) $item->total_amount,
                ];
            })
            ->toArray();

        // Top Selling Products (Pie Chart)
        $topProductsYear = \App\Models\SaleItem::join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->join('products', 'sale_items.product_id', '=', 'products.id')
            ->whereBetween('sales.date', [$startDate, $endDate])
            ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                $query->whereIn('sales.warehouse_id', $warehouseIds);
            })
            ->selectRaw('products.name, SUM(sale_items.quantity) as value')
            ->groupBy('products.id', 'products.name')
            ->orderByDesc('value')
            ->limit(5)
            ->get()
            ->map(function ($item) {
                return [
                    'name' => $item->name,
                    'value' => (float) $item->value,
                ];
            })
            ->toArray();

        // Top 5 Customers (Pie Chart)
        $topCustomersMonth = Sale::join('customers', 'sales.customer_id', '=', 'customers.id')
            ->whereBetween('sales.date', [$startDate, $endDate])
            ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                $query->whereIn('sales.warehouse_id', $warehouseIds);
            })
            ->selectRaw('customers.name, SUM(sales.grand_total) as value')
            ->groupBy('customers.id', 'customers.name')
            ->orderByDesc('value')
            ->limit(5)
            ->get()
            ->map(function ($item) {
                return [
                    'name' => $item->name,
                    'value' => (float) $item->value,
                ];
            })
            ->toArray();

        // Recent Sales Table
        $recentSales = Sale::with(['customer', 'warehouse'])
            ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                $query->whereIn('warehouse_id', $warehouseIds);
            })
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(function ($sale) {
                return [
                    'reference' => $sale->reference_no,
                    'customer' => $sale->customer->name ?? 'N/A',
                    'warehouse' => $sale->warehouse->name ?? 'N/A',
                    'status' => 'Completed', // Placeholder or add real status
                    'grand_total' => (float) $sale->grand_total,
                    'paid_amount' => (float) $sale->paid_amount,
                    'due' => (float) ($sale->grand_total - $sale->paid_amount),
                    'payment_status' => $sale->payment_status_label,
                ];
            })
            ->toArray();

        // Stock Alert (Low Stock)
        $lowStockItems = ProductWarehouse::with(['product', 'warehouse'])
            ->where('quantity', '<=', 10)
            ->when(!empty($warehouseIds), function ($query) use ($warehouseIds) {
                $query->whereIn('warehouse_id', $warehouseIds);
            })
            ->orderBy('quantity', 'asc')
            ->limit(5)
            ->get()
            ->map(function ($item) {
                return [
                    'code' => $item->product->code ?? 'N/A',
                    'product' => $item->product->name ?? 'N/A',
                    'warehouse' => $item->warehouse->name ?? 'N/A',
                    'quantity' => $item->quantity,
                    'alert_quantity' => 10, // Assuming 10 for now
                ];
            })
            ->toArray();

        return response()->json([
            'success' => true,
            'data' => [
                'summary' => [
                    'sales' => (float) $summarySales->total_amount,
                    'purchases' => (float) $summaryPurchases->total_amount,
                    'sales_return' => (float) $summarySalesReturn->total_amount,
                    'purchase_return' => (float) $summaryPurchasesReturn->total_amount,
                ],
                'weekly_data' => $chartData,
                'payment_data' => $paymentData,
                'top_selling_month' => $topSellingProducts,
                'top_selling_year' => $topProductsYear,
                'top_customers_month' => $topCustomersMonth,
                'recent_sales' => $recentSales,
                'stock_alerts' => $lowStockItems,
            ],
        ]);
    }

    /**
     * Get accessible warehouses for the current user
     */
    public function accessibleWarehouses(Request $request): JsonResponse
    {
        if (!$request->user()->can('dashboard.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view dashboard.',
            ], 403);
        }

        $user = $request->user();
        $accessibleWarehouseIds = $user->getAccessibleWarehouseIds();
        
        $warehouses = \App\Models\Warehouse::whereIn('id', $accessibleWarehouseIds)
            ->select('id', 'name')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $warehouses,
        ]);
    }
}
