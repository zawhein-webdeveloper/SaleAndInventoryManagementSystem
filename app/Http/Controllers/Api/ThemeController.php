<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;

class ThemeController extends Controller
{
    /**
     * Display the current global brand color override.
     */
    public function show(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => [
                'brand_color' => Cache::get('theme:global_brand_color'),
            ],
        ]);
    }

    /**
     * Update the global brand color override.
     */
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        if (!$user || !$user->can('ui.customize')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to customize the theme.',
            ], 403);
        }

        $validated = $request->validate([
            'brand_color' => ['required', 'string', Rule::in(config('theme.brand_colors', []))],
        ]);

        Cache::forever('theme:global_brand_color', $validated['brand_color']);
        Cache::increment('theme:brand_nonce');

        return response()->json([
            'success' => true,
            'message' => 'Theme updated successfully',
            'data' => [
                'brand_color' => $validated['brand_color'],
            ],
        ]);
    }

    /**
     * Remove the global override and fall back to role-based colors.
     */
    public function reset(Request $request): JsonResponse
    {
        $user = $request->user();

        if (!$user || !$user->can('ui.customize')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to customize the theme.',
            ], 403);
        }

        Cache::forget('theme:global_brand_color');
        Cache::increment('theme:brand_nonce');

        return response()->json([
            'success' => true,
            'message' => 'Theme reset to role defaults',
            'data' => [
                'brand_color' => $request->user()->resolveRoleBrandColor(),
            ],
        ]);
    }
}
