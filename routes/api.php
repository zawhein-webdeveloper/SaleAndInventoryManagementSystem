<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\RoleController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\UnitController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\BrandController;
use App\Http\Controllers\Api\ThemeController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\DiscountCampaignController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\LanguageController;
use App\Http\Controllers\Api\PurchaseController;
use App\Http\Controllers\Api\SupplierController;
use App\Http\Controllers\Api\UserRoleController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\WarehouseController;
use App\Http\Controllers\Api\PermissionController;
use App\Http\Controllers\Api\SaleReturnController;
use App\Http\Controllers\Api\TranslationController;
use App\Http\Controllers\Api\UserWarehouseController;
use App\Http\Controllers\Api\PurchaseReturnController;
use App\Http\Controllers\Api\RolePermissionController;
use App\Http\Controllers\Api\UserPermissionController;
use App\Http\Controllers\Api\ExpenseCategoryController;
use App\Http\Controllers\Api\SmsController;
use App\Http\Controllers\Api\SeederController;
use App\Http\Controllers\Api\SettingsController;


Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'message' => 'API is running',
    ]);
});

Route::get('/translations/{locale}', [TranslationController::class, 'index'])->name('api.translations.index');

Route::post('/auth/login', [AuthController::class, 'login'])->name('auth.login');
Route::get('/settings', [SettingsController::class, 'index'])->name('api.settings.index');

// Seeder routes (for Electron app - no auth required for initial setup)
Route::prefix('seeders')->group(function () {
    Route::get('/', [SeederController::class, 'list'])->name('api.seeders.list');
    Route::get('/run-all', [SeederController::class, 'runAll'])->name('api.seeders.run-all');
    Route::post('/run/{seederName}', [SeederController::class, 'runSpecific'])->name('api.seeders.run-specific');
});

Route::middleware('sanctum')->group(function () {
    Route::get('/auth/user', [AuthController::class, 'user'])->name('auth.user');
    Route::post('/auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
    Route::post('/auth/refresh', [AuthController::class, 'refresh'])->name('auth.refresh');

    // Language preference
    Route::post('/user/language', [LanguageController::class, 'store'])->name('api.user.language');

    // Theme customization
    Route::get('/ui/brand', [ThemeController::class, 'show'])->name('api.ui.brand.show');
    Route::post('/ui/brand', [ThemeController::class, 'update'])->name('api.ui.brand.update');
    Route::delete('/ui/brand', [ThemeController::class, 'reset'])->name('api.ui.brand.reset');

    // Application settings (update requires authentication)
    Route::put('/settings', [SettingsController::class, 'update'])->name('api.settings.update');

    Route::prefix('roles')->group(function () {
        Route::get('/', [RoleController::class, 'index'])->name('api.roles.index');
        Route::post('/', [RoleController::class, 'store'])->name('api.roles.store');
        Route::get('/{role}', [RoleController::class, 'show'])->name('api.roles.show');
        Route::put('/{role}', [RoleController::class, 'update'])->name('api.roles.update');
        Route::delete('/{role}', [RoleController::class, 'destroy'])->name('api.roles.destroy');
    });

    Route::prefix('permissions')->group(function () {
        Route::get('/', [PermissionController::class, 'index'])->name('api.permissions.index');
        Route::post('/', [PermissionController::class, 'store'])->name('api.permissions.store');
        Route::get('/{permission}', [PermissionController::class, 'show'])->name('api.permissions.show');
        Route::put('/{permission}', [PermissionController::class, 'update'])->name('api.permissions.update');
        Route::delete('/{permission}', [PermissionController::class, 'destroy'])->name('api.permissions.destroy');
    });

    Route::prefix('users/{user}/roles')->group(function () {
        Route::get('/', [UserRoleController::class, 'index'])->name('api.users.roles.index');
        Route::get('/show', [UserRoleController::class, 'show'])->name('api.users.roles.show');
        Route::post('/', [UserRoleController::class, 'store'])->name('api.users.roles.store');
        Route::post('/assign', [UserRoleController::class, 'assignRole'])->name('api.users.roles.assign');
        Route::delete('/remove', [UserRoleController::class, 'removeRole'])->name('api.users.roles.remove');
    });

    Route::prefix('roles/{role}/permissions')->group(function () {
        Route::get('/', [RolePermissionController::class, 'index'])->name('api.roles.permissions.index');
        Route::get('/show', [RolePermissionController::class, 'show'])->name('api.roles.permissions.show');
        Route::post('/', [RolePermissionController::class, 'store'])->name('api.roles.permissions.store');
        Route::post('/assign', [RolePermissionController::class, 'assignPermission'])->name('api.roles.permissions.assign');
        Route::delete('/remove', [RolePermissionController::class, 'removePermission'])->name('api.roles.permissions.remove');
    });

    // User routes (with permission checks in controller)
    Route::prefix('users')->group(function () {
        Route::get('/', [UserController::class, 'index'])->name('api.users.index');
        Route::post('/', [UserController::class, 'store'])->name('api.users.store');
        Route::get('/{user}', [UserController::class, 'show'])->name('api.users.show');
        Route::put('/{user}', [UserController::class, 'update'])->name('api.users.update');
        Route::delete('/{user}', [UserController::class, 'destroy'])->name('api.users.destroy');

        // User permissions routes
        Route::prefix('{user}/permissions')->group(function () {
            Route::get('/', [UserPermissionController::class, 'index'])->name('api.users.permissions.index');
            Route::post('/', [UserPermissionController::class, 'store'])->name('api.users.permissions.store');
            Route::post('/assign', [UserPermissionController::class, 'assignPermission'])->name('api.users.permissions.assign');
            Route::delete('/remove', [UserPermissionController::class, 'removePermission'])->name('api.users.permissions.remove');
        });

        // User warehouses routes
        Route::prefix('{user}/warehouses')->group(function () {
            Route::get('/', [UserWarehouseController::class, 'index'])->name('api.users.warehouses.index');
            Route::post('/', [UserWarehouseController::class, 'store'])->name('api.users.warehouses.store');
            Route::delete('/{warehouse}', [UserWarehouseController::class, 'destroy'])->name('api.users.warehouses.destroy');
        });
    });

    // Warehouse routes (with permission checks in controller)
    Route::prefix('warehouses')->group(function () {
        Route::get('/all', [WarehouseController::class, 'all'])->name('api.warehouses.all');
        Route::get('/', [WarehouseController::class, 'index'])->name('api.warehouses.index');
        Route::post('/', [WarehouseController::class, 'store'])->name('api.warehouses.store');
        Route::get('/{warehouse}', [WarehouseController::class, 'show'])->name('api.warehouses.show');
        Route::put('/{warehouse}', [WarehouseController::class, 'update'])->name('api.warehouses.update');
        Route::delete('/{warehouse}', [WarehouseController::class, 'destroy'])->name('api.warehouses.destroy');
    });

    // Category routes
    Route::prefix('categories')->group(function () {
        Route::get('/all', [CategoryController::class, 'all'])->name('api.categories.all');
        Route::get('/', [CategoryController::class, 'index'])->name('api.categories.index');
        Route::post('/', [CategoryController::class, 'store'])->name('api.categories.store');
        Route::get('/{category}', [CategoryController::class, 'show'])->name('api.categories.show');
        Route::put('/{category}', [CategoryController::class, 'update'])->name('api.categories.update');
        Route::delete('/{category}', [CategoryController::class, 'destroy'])->name('api.categories.destroy');
    });

    // Brand routes
    Route::prefix('brands')->group(function () {
        Route::get('/all', [BrandController::class, 'all'])->name('api.brands.all');
        Route::get('/', [BrandController::class, 'index'])->name('api.brands.index');
        Route::post('/', [BrandController::class, 'store'])->name('api.brands.store');
        Route::get('/{brand}', [BrandController::class, 'show'])->name('api.brands.show');
        Route::put('/{brand}', [BrandController::class, 'update'])->name('api.brands.update');
        Route::delete('/{brand}', [BrandController::class, 'destroy'])->name('api.brands.destroy');
    });

    // Unit routes
    Route::prefix('units')->group(function () {
        Route::get('/all', [UnitController::class, 'all'])->name('api.units.all');
        Route::get('/', [UnitController::class, 'index'])->name('api.units.index');
        Route::post('/', [UnitController::class, 'store'])->name('api.units.store');
        Route::get('/{unit}', [UnitController::class, 'show'])->name('api.units.show');
        Route::put('/{unit}', [UnitController::class, 'update'])->name('api.units.update');
        Route::delete('/{unit}', [UnitController::class, 'destroy'])->name('api.units.destroy');
    });

    // Customer routes
    Route::prefix('customers')->group(function () {
        Route::get('/all', [CustomerController::class, 'all'])->name('api.customers.all');
        Route::get('/', [CustomerController::class, 'index'])->name('api.customers.index');
        Route::post('/', [CustomerController::class, 'store'])->name('api.customers.store');
        Route::get('/{customer}', [CustomerController::class, 'show'])->name('api.customers.show');
    });

    // Supplier routes
    Route::prefix('suppliers')->group(function () {
        Route::get('/all', [SupplierController::class, 'all'])->name('api.suppliers.all');
        Route::get('/', [SupplierController::class, 'index'])->name('api.suppliers.index');
        Route::post('/', [SupplierController::class, 'store'])->name('api.suppliers.store');
        Route::get('/{supplier}', [SupplierController::class, 'show'])->name('api.suppliers.show');
        Route::put('/{supplier}', [SupplierController::class, 'update'])->name('api.suppliers.update');
        Route::delete('/{supplier}', [SupplierController::class, 'destroy'])->name('api.suppliers.destroy');
    });

    // Product routes
    Route::prefix('products')->group(function () {
        Route::get('/all', [ProductController::class, 'all'])->name('api.products.all');
        Route::get('/', [ProductController::class, 'index'])->name('api.products.index');
        Route::post('/', [ProductController::class, 'store'])->name('api.products.store');
        Route::get('/export', [ProductController::class, 'export'])->name('api.products.export');
        Route::post('/import', [ProductController::class, 'import'])->name('api.products.import');
        Route::get('/export-price-update', [ProductController::class, 'exportPriceUpdate'])->name('api.products.export-price-update');
        Route::post('/import-price-update', [ProductController::class, 'importPriceUpdate'])->name('api.products.import-price-update');
        Route::get('/{product}/price-history', [ProductController::class, 'priceHistory'])->name('api.products.price-history');
        Route::put('/{product}/warehouse-discount', [ProductController::class, 'updateWarehouseDiscount'])->name('api.products.warehouse-discount');
        Route::get('/{product}', [ProductController::class, 'show'])->name('api.products.show');
        Route::put('/{product}', [ProductController::class, 'update'])->name('api.products.update');
        Route::delete('/{product}', [ProductController::class, 'destroy'])->name('api.products.destroy');
    });

    // Discount Campaign routes
    Route::prefix('discount-campaigns')->group(function () {
        Route::get('/', [DiscountCampaignController::class, 'index'])->name('api.discount-campaigns.index');
        Route::post('/', [DiscountCampaignController::class, 'store'])->name('api.discount-campaigns.store');
        Route::get('/{discountCampaign}', [DiscountCampaignController::class, 'show'])->name('api.discount-campaigns.show');
        Route::put('/{discountCampaign}', [DiscountCampaignController::class, 'update'])->name('api.discount-campaigns.update');
        Route::delete('/{discountCampaign}', [DiscountCampaignController::class, 'destroy'])->name('api.discount-campaigns.destroy');
    });

    // Purchase routes
    Route::prefix('purchases')->group(function () {
        Route::get('/', [PurchaseController::class, 'index'])->name('api.purchases.index');
        Route::post('/', [PurchaseController::class, 'store'])->name('api.purchases.store');
        Route::get('/{purchase}', [PurchaseController::class, 'show'])->name('api.purchases.show');
        Route::put('/{purchase}', [PurchaseController::class, 'update'])->name('api.purchases.update');
        Route::delete('/{purchase}', [PurchaseController::class, 'destroy'])->name('api.purchases.destroy');
    });

    // Purchase Return routes
    Route::prefix('purchase-returns')->group(function () {
        Route::get('/', [PurchaseReturnController::class, 'index'])->name('api.purchase-returns.index');
        Route::post('/', [PurchaseReturnController::class, 'store'])->name('api.purchase-returns.store');
        Route::get('/{returnTransaction}', [PurchaseReturnController::class, 'show'])->name('api.purchase-returns.show');
        Route::delete('/{returnTransaction}', [PurchaseReturnController::class, 'destroy'])->name('api.purchase-returns.destroy');
    });

    // Sale routes
    Route::prefix('sales')->group(function () {
        Route::get('/stock', [SaleController::class, 'getStock'])->name('api.sales.stock');
        Route::get('/stock/batch', [SaleController::class, 'getBatchStock'])->name('api.sales.stock.batch');
        Route::get('/product-by-barcode', [SaleController::class, 'getProductByBarcode'])->name('api.sales.product-by-barcode');
        Route::get('/', [SaleController::class, 'index'])->name('api.sales.index');
        Route::post('/', [SaleController::class, 'store'])->name('api.sales.store');
        Route::post('/{sale}/repay', [SaleController::class, 'repay'])->name('api.sales.repay');
        Route::get('/{sale}', [SaleController::class, 'show'])->name('api.sales.show');
        Route::delete('/{sale}', [SaleController::class, 'destroy'])->name('api.sales.destroy');
    });

    // Sale Return routes
    Route::prefix('sale-returns')->group(function () {
        Route::get('/', [SaleReturnController::class, 'index'])->name('api.sale-returns.index');
        Route::post('/', [SaleReturnController::class, 'store'])->name('api.sale-returns.store');
        Route::get('/{returnTransaction}', [SaleReturnController::class, 'show'])->name('api.sale-returns.show');
        Route::delete('/{returnTransaction}', [SaleReturnController::class, 'destroy'])->name('api.sale-returns.destroy');
    });

    // Expense Category routes
    Route::prefix('expense-categories')->group(function () {
        Route::get('/all', [ExpenseCategoryController::class, 'all'])->name('api.expense-categories.all');
        Route::get('/', [ExpenseCategoryController::class, 'index'])->name('api.expense-categories.index');
        Route::post('/', [ExpenseCategoryController::class, 'store'])->name('api.expense-categories.store');
        Route::get('/{expenseCategory}', [ExpenseCategoryController::class, 'show'])->name('api.expense-categories.show');
        Route::put('/{expenseCategory}', [ExpenseCategoryController::class, 'update'])->name('api.expense-categories.update');
        Route::delete('/{expenseCategory}', [ExpenseCategoryController::class, 'destroy'])->name('api.expense-categories.destroy');
    });

    // Expense routes
    Route::prefix('expenses')->group(function () {
        Route::get('/', [ExpenseController::class, 'index'])->name('api.expenses.index');
        Route::post('/', [ExpenseController::class, 'store'])->name('api.expenses.store');
        Route::get('/{expense}', [ExpenseController::class, 'show'])->name('api.expenses.show');
        Route::put('/{expense}', [ExpenseController::class, 'update'])->name('api.expenses.update');
        Route::delete('/{expense}', [ExpenseController::class, 'destroy'])->name('api.expenses.destroy');
    });

    // Report routes
    Route::prefix('reports')->group(function () {
        Route::get('/sales', [ReportController::class, 'sales'])->name('api.reports.sales');
        Route::get('/purchases', [ReportController::class, 'purchases'])->name('api.reports.purchases');
        Route::get('/stock', [ReportController::class, 'stock'])->name('api.reports.stock');
        Route::get('/expenses', [ReportController::class, 'expenses'])->name('api.reports.expenses');
        Route::get('/credit-customers', [ReportController::class, 'creditCustomers'])->name('api.reports.credit-customers');
        Route::get('/supplier-payables', [ReportController::class, 'supplierPayables'])->name('api.reports.supplier-payables');

        // Excel Export routes
        Route::get('/sales/export', [ReportController::class, 'exportSales'])->name('api.reports.sales.export');
        Route::get('/purchases/export', [ReportController::class, 'exportPurchases'])->name('api.reports.purchases.export');
        Route::get('/stock/export', [ReportController::class, 'exportStock'])->name('api.reports.stock.export');
        Route::get('/expenses/export', [ReportController::class, 'exportExpenses'])->name('api.reports.expenses.export');
        Route::get('/credit-customers/export', [ReportController::class, 'exportCreditCustomers'])->name('api.reports.credit-customers.export');
        Route::get('/supplier-payables/export', [ReportController::class, 'exportSupplierPayables'])->name('api.reports.supplier-payables.export');

        // PDF Export routes
        Route::get('/sales/pdf', [ReportController::class, 'pdfSales'])->name('api.reports.sales.pdf');
        Route::get('/purchases/pdf', [ReportController::class, 'pdfPurchases'])->name('api.reports.purchases.pdf');
        Route::get('/stock/pdf', [ReportController::class, 'pdfStock'])->name('api.reports.stock.pdf');
        Route::get('/expenses/pdf', [ReportController::class, 'pdfExpenses'])->name('api.reports.expenses.pdf');
        Route::get('/credit-customers/pdf', [ReportController::class, 'pdfCreditCustomers'])->name('api.reports.credit-customers.pdf');
        Route::get('/supplier-payables/pdf', [ReportController::class, 'pdfSupplierPayables'])->name('api.reports.supplier-payables.pdf');
    });

    // Dashboard routes
    Route::get('/dashboard/stats', [DashboardController::class, 'stats'])->name('api.dashboard.stats');
    Route::get('/dashboard/warehouses', [DashboardController::class, 'accessibleWarehouses'])->name('api.dashboard.warehouses');

    // SMS routes
    Route::prefix('sms')->group(function () {
        Route::get('/settings', [SmsController::class, 'getSettings'])->name('api.sms.settings');
        Route::put('/settings', [SmsController::class, 'updateSettings'])->name('api.sms.settings.update');
        Route::post('/test', [SmsController::class, 'sendTest'])->name('api.sms.test');
        Route::get('/logs', [SmsController::class, 'getLogs'])->name('api.sms.logs');
        Route::get('/stats', [SmsController::class, 'getStats'])->name('api.sms.stats');
        Route::get('/balance', [SmsController::class, 'getBalance'])->name('api.sms.balance');
    });
});
