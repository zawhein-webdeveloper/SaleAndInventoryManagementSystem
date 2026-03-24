<?php

namespace App\Http\Middleware;

use Inertia\Middleware;
use Illuminate\Http\Request;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';
    public function share(Request $request): array
    {
        // User should already be authenticated by AuthenticateWebWithToken middleware
        // This just shares the user data with Inertia
        $user = $request->user();

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'language' => $user->language ?? 'en',
                    'brand_color' => $user->brand_color,
                ] : null,
            ],
        ];
    }
}
