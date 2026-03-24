<?php

use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;

// Auth routes
Route::get('/login', fn() => Inertia::render('auth/Login'))->name('login');

Route::post('/logout', function () {
    if (request()->hasSession()) {
        request()->session()->forget('auth_token');
    }
    Auth::guard('web')->logout();
    request()->session()->invalidate();
    request()->session()->regenerateToken();
    return redirect()->route('login');
})->name('logout');

Route::get('/', fn() => Inertia::render('Dashboard'))->name('dashboard');
Route::get('/products', fn() => Inertia::render('Products'))->name('products');
Route::get('/categories', fn() => Inertia::render('Categories'))->name('categories');
Route::get('/brands', fn() => Inertia::render('Brands'))->name('brands');
Route::get('/units', fn() => Inertia::render('Units'))->name('units');
Route::get('/inventory', fn() => Inertia::render('Inventory'))->name('inventory');
Route::get('/sales', fn() => Inertia::render('Sales'))->name('sales');
Route::get('/pos', fn() => Inertia::render('POSSale'))->name('pos');
Route::get('/sale-returns', fn() => Inertia::render('SaleReturns'))->name('sale-returns');
Route::get('/sale-returns/create', function (\Illuminate\Http\Request $request) {
    $raw = $request->query('sale_id');
    $saleId = null;
    if ($raw !== null && $raw !== '' && ctype_digit((string) $raw)) {
        $saleId = (int) $raw;
    }

    return Inertia::render('SaleReturnCreate', [
        'sale_id' => $saleId,
    ]);
})->name('sale-returns.create');
Route::get('/purchases', fn() => Inertia::render('Purchases'))->name('purchases');
Route::get('/purchase-returns', fn() => Inertia::render('PurchaseReturns'))->name('purchase-returns');
Route::get('/purchase-returns/create', function (\Illuminate\Http\Request $request) {
    $raw = $request->query('purchase_id');
    $purchaseId = null;
    if ($raw !== null && $raw !== '' && ctype_digit((string) $raw)) {
        $purchaseId = (int) $raw;
    }

    return Inertia::render('PurchaseReturnCreate', [
        'purchase_id' => $purchaseId,
    ]);
})->name('purchase-returns.create');
Route::get('/expenses', fn() => Inertia::render('Expenses'))->name('expenses');
Route::get('/expense-categories', fn() => Inertia::render('ExpenseCategories'))->name('expense-categories');
Route::get('/customers', fn() => Inertia::render('Customers'))->name('customers');
Route::get('/suppliers', fn() => Inertia::render('Suppliers'))->name('suppliers');
Route::get('/warehouses', fn() => Inertia::render('Warehouses'))->name('warehouses');
Route::get('/users', fn() => Inertia::render('Users'))->name('users');
Route::get('/roles', fn() => Inertia::render('Roles'))->name('roles');
Route::get('/discounts', fn() => Inertia::render('Discounts'))->name('discounts');
Route::get('/reports', fn() => Inertia::render('Reports'))->name('reports');
Route::get('/settings', fn() => Inertia::render('Settings'))->name('settings');
