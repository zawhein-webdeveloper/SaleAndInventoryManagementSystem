<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DiscountCampaign;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DiscountCampaignController extends Controller
{
    /**
     * Display a listing of discount campaigns.
     */
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('products.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view discount campaigns.',
            ], 403);
        }

        $query = DiscountCampaign::with('products');

        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where('title', 'like', "%{$search}%");
        }

        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        $perPage = $request->get('per_page', 15);
        $campaigns = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $campaigns->items(),
            'meta' => [
                'current_page'  => $campaigns->currentPage(),
                'from'          => $campaigns->firstItem(),
                'last_page'     => $campaigns->lastPage(),
                'per_page'      => $campaigns->perPage(),
                'to'            => $campaigns->lastItem(),
                'total'         => $campaigns->total(),
            ]
        ]);
    }

    /**
     * Store a newly created discount campaign.
     */
    public function store(Request $request): JsonResponse
    {
        if (!$request->user()->can('products.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to create discount campaigns.',
            ], 403);
        }

        $request->validate([
            'title' => 'required|string|max:255',
            'discount_amount' => 'nullable|numeric|min:0',
            'discount_percent' => 'nullable|numeric|min:0|max:100',
            'start_time' => 'required|date',
            'end_time' => 'required|date|after:start_time',
            'is_active' => 'boolean',
            'product_ids' => 'required|array|min:1',
            'product_ids.*' => 'exists:products,id',
        ]);

        $discountAmount = $request->get('discount_amount', 0);
        $discountPercent = $request->get('discount_percent', 0);

        // Ensure only one discount type is set
        if ($discountAmount > 0 && $discountPercent > 0) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot set both discount amount and discount percent. Please choose one.',
            ], 422);
        }

        // Ensure at least one discount is set
        if ($discountAmount === 0 && $discountPercent === 0) {
            return response()->json([
                'success' => false,
                'message' => 'Please set either discount amount or discount percent.',
            ], 422);
        }

        try {
            $campaign = DiscountCampaign::create([
                'title' => $request->get('title'),
                'discount_amount' => $discountAmount,
                'discount_percent' => $discountPercent,
                'start_time' => $request->get('start_time'),
                'end_time' => $request->get('end_time'),
                'is_active' => $request->get('is_active', true),
            ]);

            // Attach products
            $campaign->products()->sync($request->get('product_ids'));

            return response()->json([
                'success' => true,
                'message' => 'Discount campaign created successfully',
                'data' => $campaign->load('products'),
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create discount campaign',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Display the specified discount campaign.
     */
    public function show(Request $request, DiscountCampaign $discountCampaign): JsonResponse
    {
        if (!$request->user()->can('products.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view discount campaigns.',
            ], 403);
        }

        return response()->json([
            'success' => true,
            'data' => $discountCampaign->load('products'),
        ]);
    }

    /**
     * Update the specified discount campaign.
     */
    public function update(Request $request, DiscountCampaign $discountCampaign): JsonResponse
    {
        if (!$request->user()->can('products.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to update discount campaigns.',
            ], 403);
        }

        $request->validate([
            'title' => 'required|string|max:255',
            'discount_amount' => 'nullable|numeric|min:0',
            'discount_percent' => 'nullable|numeric|min:0|max:100',
            'start_time' => 'required|date',
            'end_time' => 'required|date|after:start_time',
            'is_active' => 'boolean',
            'product_ids' => 'required|array|min:1',
            'product_ids.*' => 'exists:products,id',
        ]);

        $discountAmount = $request->get('discount_amount', 0);
        $discountPercent = $request->get('discount_percent', 0);

        // Ensure only one discount type is set
        if ($discountAmount > 0 && $discountPercent > 0) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot set both discount amount and discount percent. Please choose one.',
            ], 422);
        }

        // Ensure at least one discount is set
        if ($discountAmount === 0 && $discountPercent === 0) {
            return response()->json([
                'success' => false,
                'message' => 'Please set either discount amount or discount percent.',
            ], 422);
        }

        try {
            $discountCampaign->update([
                'title' => $request->get('title'),
                'discount_amount' => $discountAmount,
                'discount_percent' => $discountPercent,
                'start_time' => $request->get('start_time'),
                'end_time' => $request->get('end_time'),
                'is_active' => $request->get('is_active', true),
            ]);

            // Sync products
            $discountCampaign->products()->sync($request->get('product_ids'));

            return response()->json([
                'success' => true,
                'message' => 'Discount campaign updated successfully',
                'data' => $discountCampaign->fresh()->load('products'),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update discount campaign',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Remove the specified discount campaign.
     */
    public function destroy(Request $request, DiscountCampaign $discountCampaign): JsonResponse
    {
        if (!$request->user()->can('products.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete discount campaigns.',
            ], 403);
        }

        try {
            $discountCampaign->delete();

            return response()->json([
                'success' => true,
                'message' => 'Discount campaign deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete discount campaign',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
