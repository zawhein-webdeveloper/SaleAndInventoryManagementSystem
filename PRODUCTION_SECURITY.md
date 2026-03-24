# Production Security - Hiding Network Calls

## ⚠️ Important Note
**You cannot completely hide network calls from browser DevTools** - this is a browser security feature. However, you can minimize exposure and secure your API.

## ✅ Implemented Security Measures

### 1. Response Sanitization Middleware
- **File**: `app/Http/Middleware/SanitizeApiResponse.php`
- **Purpose**: Removes sensitive information from API responses in production
- **Features**:
  - Removes error details (stack traces, file paths, line numbers)
  - Removes server headers (X-Powered-By, Server)
  - Adds security headers
  - Sanitizes JSON responses

### 2. Exception Handler
- **File**: `app/Exceptions/Handler.php`
- **Purpose**: Custom error handling for production
- **Features**:
  - Generic error messages in production
  - Hides stack traces
  - Removes file paths and line numbers
  - Only shows validation errors appropriately

### 3. Axios Interceptor
- **File**: `resources/js/lib/axios.ts`
- **Purpose**: Client-side response sanitization
- **Features**:
  - Removes sensitive data from responses
  - Sanitizes error objects
  - Prevents accidental logging of sensitive info

### 4. App Service Provider
- **File**: `app/Providers/AppServiceProvider.php`
- **Purpose**: Global production settings
- **Features**:
  - Removes X-Powered-By header
  - Disables debug mode in production

## 🔒 Additional Security Recommendations

### 1. Environment Configuration

Add to your `.env` file:
```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://yourdomain.com

# Security
SESSION_SECURE_COOKIE=true
SESSION_HTTP_ONLY=true
SESSION_SAME_SITE=lax
```

### 2. Server Configuration (Apache/Nginx)

#### Apache (.htaccess)
```apache
# Hide server information
ServerTokens Prod
ServerSignature Off

# Security headers
<IfModule mod_headers.c>
    Header always set X-Content-Type-Options "nosniff"
    Header always set X-Frame-Options "DENY"
    Header always set X-XSS-Protection "1; mode=block"
    Header always set Referrer-Policy "strict-origin-when-cross-origin"
    Header unset X-Powered-By
    Header unset Server
</IfModule>
```

#### Nginx
```nginx
# Hide server information
server_tokens off;

# Security headers
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "DENY" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
```

### 3. Rate Limiting

Add to `routes/api.php`:
```php
Route::middleware(['auth:sanctum', 'throttle:60,1'])->group(function () {
    // Your API routes
});
```

### 4. HTTPS Enforcement

Add to `bootstrap/app.php`:
```php
if (app()->environment('production')) {
    URL::forceScheme('https');
}
```

### 5. Response Compression

Enable in `config/app.php` or via middleware to reduce response sizes.

### 6. API Route Obfuscation (Optional)

You can use route name aliases instead of exposing actual endpoints:
```php
// Instead of: /api/products
// Use: /api/inv/items (obfuscated)
```

### 7. Request/Response Encryption (Advanced)

For highly sensitive data, consider:
- End-to-end encryption
- JWT token encryption
- Payload encryption

## 🛡️ What Gets Hidden in Production

### ✅ Hidden Information:
- Stack traces
- File paths
- Line numbers
- Database error details
- Server version information
- Laravel version
- PHP version
- Internal error messages

### ✅ Sanitized Responses:
- Error details replaced with generic messages
- Sensitive data removed
- Debug information stripped

### ✅ Security Headers Added:
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection: 1; mode=block
- Referrer-Policy: strict-origin-when-cross-origin

## 📝 Testing

### Test in Production Mode:
```bash
# Set environment
APP_ENV=production
APP_DEBUG=false

# Clear cache
php artisan config:clear
php artisan cache:clear
php artisan route:clear
php artisan view:clear

# Test API responses
curl -X GET https://yourdomain.com/api/products \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Accept: application/json"
```

## ⚠️ Limitations

### What Cannot Be Hidden:
1. **Network requests in DevTools** - Browser security feature
2. **API endpoints** - Required for functionality
3. **Request/Response structure** - Needed for app to work
4. **HTTP methods** - Standard protocol

### What Can Be Minimized:
1. ✅ Error details
2. ✅ Debug information
3. ✅ Server information
4. ✅ Sensitive data in responses
5. ✅ Stack traces

## 🔐 Best Practices

1. **Always use HTTPS** in production
2. **Enable rate limiting** to prevent abuse
3. **Use strong authentication** (tokens, sessions)
4. **Validate all inputs** server-side
5. **Sanitize all outputs**
6. **Log errors** server-side (not in responses)
7. **Monitor API usage** for suspicious activity
8. **Regular security audits**

## 📊 Monitoring

Consider adding:
- API usage monitoring
- Error logging (server-side only)
- Rate limit monitoring
- Suspicious activity alerts
- Access logs analysis

## 🚀 Deployment Checklist

- [ ] Set `APP_ENV=production`
- [ ] Set `APP_DEBUG=false`
- [ ] Enable HTTPS
- [ ] Configure security headers
- [ ] Enable rate limiting
- [ ] Test error responses
- [ ] Verify no debug info leaks
- [ ] Check server headers
- [ ] Test API responses
- [ ] Monitor error logs

---

**Remember**: Security is about layers. These measures help minimize exposure, but always follow security best practices and keep your application updated.

