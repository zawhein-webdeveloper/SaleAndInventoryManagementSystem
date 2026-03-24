<?php

use Illuminate\Foundation\Application;
use App\Http\Middleware\SanitizeApiResponse;
use Illuminate\Auth\AuthenticationException;
use App\Http\Middleware\AuthSanctumMiddleware;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Validation\ValidationException;
use App\Http\Middleware\AuthenticateWebWithToken;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // $middleware->web(append: [
        //     HandleInertiaRequests::class,
        // ]);
        // $middleware->api(prepend: [
        //     EnsureFrontendRequestsAreStateful::class,
        // ]);
        // $middleware->api(append: [
        //     SanitizeApiResponse::class,
        // ]);
        $middleware->alias([
            'sanctum' => AuthSanctumMiddleware::class,
        ]);
        $middleware->redirectGuestsTo('/login');
        $middleware->redirectUsersTo('/');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // In production, hide exception details
        $exceptions->dontReport([
            AuthenticationException::class,
            AuthorizationException::class,
            ModelNotFoundException::class,
            ValidationException::class,
        ]);
    })->create();
