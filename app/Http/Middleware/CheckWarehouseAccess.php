<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckWarehouseAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated',
            ], 401);
        }
        $warehouseId = $request->route('warehouse') ?? $request->input('warehouse_id');
        if (!$warehouseId) {
            return $next($request);
        }
        if (!$user->hasWarehouseAccess($warehouseId)) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have access to this warehouse/branch.',
            ], 403);
        }
        return $next($request);
    }
}
