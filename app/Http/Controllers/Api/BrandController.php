<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BrandStoreRequest;
use App\Http\Requests\BrandUpdateRequest;
use App\Models\Brand;
use App\Services\FileUploadService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class BrandController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('brands.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view brands.',
            ], 403);
        }

        $query = Brand::query();
        if ($request->has('search') && $request->get('search')) {
            $search = $request->get('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%");
            });
        }
        if ($request->boolean('with_products_count')) {
            $query->withCount('products');
        }
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);
        $perPage = $request->get('per_page', 15);
        $brands = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $brands->items(),
            'meta' => [
                'current_page'  => $brands->currentPage(),
                'from'          => $brands->firstItem(),
                'last_page'     => $brands->lastPage(),
                'per_page'      => $brands->perPage(),
                'to'            => $brands->lastItem(),
                'total'         => $brands->total(),
            ]
        ]);
    }

    public function all(Request $request): JsonResponse
    {
        if (!$request->user()->can('brands.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view brands.',
            ], 403);
        }

        $brands = Brand::select('id', 'name', 'code')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $brands,
        ]);
    }

    public function store(BrandStoreRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();

            if (!empty($validated['image']) && str_starts_with($validated['image'], 'data:image')) {
                $imagePath = FileUploadService::uploadBase64Image(
                    $validated['image'],
                    'brands',
                    $validated['name'],
                    [
                        'width' => 400,
                        'height' => 400,
                        'is_resize' => true,
                        'is_watermark' => false,
                    ]
                );
                $validated['image'] = $imagePath;
            }

            $brand = Brand::create($validated);

            return response()->json([
                'success' => true,
                'message' => 'Brand created successfully',
                'data' => $brand,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create brand',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function show(Request $request, Brand $brand): JsonResponse
    {
        if (!$request->user()->can('brands.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view brands.',
            ], 403);
        }

        if ($request->boolean('with_products')) {
            $brand->load('products');
        }

        if ($request->boolean('with_products_count')) {
            $brand->loadCount('products');
        }

        return response()->json([
            'success' => true,
            'data' => $brand,
        ]);
    }

    public function update(BrandUpdateRequest $request, Brand $brand): JsonResponse
    {
        try {
            $validated = $request->validated();

            $oldImagePath = $brand->getRawOriginal('image');
            if (!empty($validated['image']) && str_starts_with($validated['image'], 'data:image')) {
                if ($oldImagePath) {
                    FileUploadService::deleteFile($oldImagePath);
                }

                $imagePath = FileUploadService::uploadBase64Image(
                    $validated['image'],
                    'brands',
                    $validated['name'],
                    [
                        'width' => 400,
                        'height' => 400,
                        'is_resize' => true,
                        'is_watermark' => false,
                    ]
                );
                $validated['image'] = $imagePath;
            } elseif (empty($validated['image']) && $oldImagePath) {
                FileUploadService::deleteFile($oldImagePath);
                $validated['image'] = null;
            } elseif (!empty($validated['image']) && !str_starts_with($validated['image'], 'data:image')) {
                unset($validated['image']);
            }

            $brand->update($validated);

            return response()->json([
                'success' => true,
                'message' => 'Brand updated successfully',
                'data' => $brand->fresh(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update brand',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function destroy(Request $request, Brand $brand): JsonResponse
    {
        if (!$request->user()->can('brands.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete brands.',
            ], 403);
        }

        try {
            if ($brand->products()->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete brand. It has associated products.',
                ], 422);
            }

            $imagePath = $brand->getRawOriginal('image');
            if ($imagePath) {
                FileUploadService::deleteFile($imagePath);
            }

            $brand->delete();

            return response()->json([
                'success' => true,
                'message' => 'Brand deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete brand',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
