<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CategoryStoreRequest;
use App\Http\Requests\CategoryUpdateRequest;
use App\Models\Category;
use App\Services\FileUploadService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class CategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (!$request->user()->can('categories.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view categories.',
            ], 403);
        }

        $query = Category::query();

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
        $categories = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $categories->items(),
            'meta' => [
                'current_page' => $categories->currentPage(),
                'from' => $categories->firstItem(),
                'last_page' => $categories->lastPage(),
                'per_page' => $categories->perPage(),
                'to' => $categories->lastItem(),
                'total' => $categories->total(),
            ],
        ]);
    }

    public function all(Request $request): JsonResponse
    {
        if (!$request->user()->can('categories.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view categories.',
            ], 403);
        }

        $categories = Category::select('id', 'name', 'code')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    public function store(CategoryStoreRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();
            if (!empty($validated['image']) && str_starts_with($validated['image'], 'data:image')) {
                $imagePath = FileUploadService::uploadBase64Image(
                    $validated['image'],
                    'categories',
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

            $category = Category::create($validated);

            return response()->json([
                'success' => true,
                'message' => 'Category created successfully',
                'data' => $category,
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to create category',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function show(Request $request, Category $category): JsonResponse
    {
        if (!$request->user()->can('categories.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view categories.',
            ], 403);
        }

        if ($request->boolean('with_products')) {
            $category->load('products');
        }

        if ($request->boolean('with_products_count')) {
            $category->loadCount('products');
        }

        return response()->json([
            'success' => true,
            'data' => $category,
        ]);
    }

    public function update(CategoryUpdateRequest $request, Category $category): JsonResponse
    {
        try {
            $validated = $request->validated();

            $oldImagePath = $category->getRawOriginal('image');

            if (!empty($validated['image']) && str_starts_with($validated['image'], 'data:image')) {
                if ($oldImagePath) {
                    FileUploadService::deleteFile($oldImagePath);
                }

                $imagePath = FileUploadService::uploadBase64Image(
                    $validated['image'],
                    'categories',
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

            $category->update($validated);

            return response()->json([
                'success' => true,
                'message' => 'Category updated successfully',
                'data' => $category->fresh(),
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to update category',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function destroy(Request $request, Category $category): JsonResponse
    {
        if (!$request->user()->can('categories.delete')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to delete categories.',
            ], 403);
        }

        try {
            if ($category->products()->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cannot delete category. It has associated products.',
                ], 422);
            }

            $imagePath = $category->getRawOriginal('image');
            if ($imagePath) {
                FileUploadService::deleteFile($imagePath);
            }
            $category->delete();

            return response()->json([
                'success' => true,
                'message' => 'Category deleted successfully',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to delete category',
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}
