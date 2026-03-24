<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SanitizeApiResponse
{
  /**
   * Handle an incoming request.
   *
   * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
   */
  public function handle(Request $request, Closure $next): Response
  {
    $response = $next($request);
    if (config('app.env') === 'production') {
      $response->headers->remove('X-Powered-By');
      $response->headers->remove('Server');
      $response->headers->set('X-Content-Type-Options', 'nosniff');
      $response->headers->set('X-Frame-Options', 'DENY');
      $response->headers->set('X-XSS-Protection', '1; mode=block');
      $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
      if ($response->headers->get('Content-Type') === 'application/json') {
        $content = $response->getContent();
        $data = json_decode($content, true);
        if (json_last_error() === JSON_ERROR_NONE && is_array($data)) {
          if (isset($data['error']) && is_string($data['error'])) {
            unset($data['error']);
            $data['message'] = 'An error occurred. Please try again.';
          }
          if (isset($data['trace'])) {
            unset($data['trace']);
          }
          if (isset($data['file'])) {
            unset($data['file']);
          }
          if (isset($data['line'])) {
            unset($data['line']);
          }
          $response->setContent(json_encode($data));
        }
      }
    }

    return $response;
  }
}
