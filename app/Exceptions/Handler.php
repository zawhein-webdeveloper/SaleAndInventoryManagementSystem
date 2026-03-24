<?php

namespace App\Exceptions;

use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Throwable;

class Handler extends ExceptionHandler
{
  /**
   * The list of the inputs that are never flashed to the session on validation exceptions.
   *
   * @var array<int, string>
   */
  protected $dontFlash = [
    'current_password',
    'password',
    'password_confirmation',
  ];

  /**
   * Register the exception handling callbacks for the application.
   */
  public function register(): void
  {
    $this->reportable(function (Throwable $e) {
      //
    });
  }

  /**
   * Render an exception into an HTTP response.
   *
   * @param  \Illuminate\Http\Request  $request
   * @param  \Throwable  $e
   * @return \Symfony\Component\HttpFoundation\Response
   *
   * @throws \Throwable
   */
  public function render($request, Throwable $e)
  {
    // For API requests in production, hide error details
    if ($request->expectsJson() && config('app.env') === 'production') {
      return $this->handleApiException($request, $e);
    }

    return parent::render($request, $e);
  }

  /**
   * Handle API exceptions in production
   */
  protected function handleApiException($request, Throwable $e)
  {
    $statusCode = method_exists($e, 'getStatusCode') ? $e->getStatusCode() : 500;

    // Don't expose error details in production
    $message = 'An error occurred. Please try again.';

    // Only show specific messages for validation errors
    if ($e instanceof \Illuminate\Validation\ValidationException) {
      $message = 'Validation failed. Please check your input.';
      $statusCode = 422;
    }

    // Show authentication errors
    if ($e instanceof \Illuminate\Auth\AuthenticationException) {
      $message = 'Unauthenticated.';
      $statusCode = 401;
    }

    return response()->json([
      'success' => false,
      'message' => $message,
    ], $statusCode);
  }
}
