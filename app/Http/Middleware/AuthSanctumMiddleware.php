<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

class AuthSanctumMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $apiToken = $request->header('X-API-Token') ??
            $request->bearerToken() ??
            $request->header('Authorization');
        if ($apiToken && str_starts_with($apiToken, 'Bearer ')) {
            $apiToken = substr($apiToken, 7);
        }
        if ($apiToken) {
            $token = PersonalAccessToken::findToken($apiToken);
            if ($token) {
                if ($token->expires_at && $token->expires_at->isPast()) {
                    return response()->json([

                        'status' => 'error',
                        'success' => false,
                        'message' => 'Unauthenticated. Token has expired.',
                    ], 401);
                }
                $expirationMinutes = (int) (config('sanctum.expiration') ?? 120);
                $token->expires_at = now()->addMinutes($expirationMinutes);
                $token->last_used_at = now();
                $token->save();
                $user = $token->tokenable;
                if (!$user) {
                    return response()->json([
                        'status' => 'error',
                        'success' => false,
                        'message' => 'Unauthenticated. User not found for token.',
                    ], 401);
                }
                $request->setUserResolver(function () use ($user) {
                    return $user;
                });
                $user->withAccessToken($token);
                return $next($request);
            }
        }
        return response()->json([
            'status' => 'error',
            'success' => false,
            'message' => 'Unauthenticated.',
        ], 401);
    }
}
