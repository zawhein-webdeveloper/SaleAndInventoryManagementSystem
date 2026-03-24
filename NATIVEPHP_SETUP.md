# NativePHP Desktop App Setup Guide

## 📱 Overview

Your Inventory Management System is now configured to run as a native desktop application using NativePHP. This allows you to package your Laravel + React application as a standalone desktop app for Windows, macOS, and Linux.

## ✅ Installation Complete

NativePHP has been successfully installed and configured. The following components have been set up:

- ✅ NativePHP Desktop package installed
- ✅ Configuration file created (`config/nativephp.php`)
- ✅ Service provider created (`app/Providers/NativeAppServiceProvider.php`)
- ✅ Composer scripts added for development
- ✅ NPM dependencies installed

## 🚀 Quick Start

### Development Mode

Run your app in desktop mode during development:

```bash
composer native:dev
```

This command will:
- Start the NativePHP desktop app
- Run Vite in development mode
- Enable hot module replacement (HMR)

### Alternative: Run Desktop App Only

```bash
php artisan native:run
```

**Note**: Make sure your app works in the browser first before testing in desktop mode, as debugging is easier in the browser.

## ⚙️ Configuration

### App Settings

Edit `config/nativephp.php` or set environment variables in `.env`:

```env
# App Identity
NATIVEPHP_APP_ID=com.inventory.management
NATIVEPHP_APP_VERSION=1.0.0
NATIVEPHP_APP_AUTHOR=Your Name
NATIVEPHP_APP_COPYRIGHT=Copyright © 2024
NATIVEPHP_APP_DESCRIPTION=Inventory Management System - Desktop Application
NATIVEPHP_APP_WEBSITE=https://inventory.local

# Deep Linking (optional)
NATIVEPHP_DEEPLINK_SCHEME=inventory

# Updater (optional)
NATIVEPHP_UPDATER_ENABLED=true
NATIVEPHP_UPDATER_PROVIDER=github
```

### Window Configuration

The window settings are configured in `app/Providers/NativeAppServiceProvider.php`:

- **Default Size**: 1400x900 pixels
- **Minimum Size**: 1024x768 pixels
- **Title**: "Inventory Management System"
- **State**: Remembers size and position

You can customize these settings in the `boot()` method.

## 📦 Building for Production

### Build Desktop App

Build your application for distribution:

```bash
php artisan native:build
```

This will create platform-specific installers in the `dist` directory:
- **Windows**: `.exe` installer
- **macOS**: `.dmg` or `.app`
- **Linux**: `.AppImage` or `.deb`

### Platform-Specific Builds

Build for a specific platform:

```bash
# Windows
php artisan native:build windows

# macOS
php artisan native:build macos

# Linux
php artisan native:build linux
```

### Build Options

```bash
# Build with specific configuration
php artisan native:build --configuration=release

# Build without code signing (faster, but not recommended for distribution)
php artisan native:build --no-sign
```

## 🔧 Development Workflow

### 1. Web Development (Recommended First)

Develop and test in the browser:

```bash
composer dev
```

Visit `http://localhost:8000` to test your application.

### 2. Desktop Development

Once your app works in the browser, test in desktop mode:

```bash
composer native:dev
```

### 3. Production Build

When ready, build for distribution:

```bash
npm run build
php artisan native:build
```

## 📋 System Requirements

### Development

- **PHP**: 8.2 or higher
- **Laravel**: 12.0
- **Node.js**: 22 or higher
- **Composer**: Latest version
- **Operating System**: Windows 10+, macOS 12+, or Linux

### Runtime (End Users)

- **Windows**: Windows 10 or later
- **macOS**: macOS 12 (Monterey) or later
- **Linux**: Most modern distributions

## 🎨 Customization

### Window Settings

Edit `app/Providers/NativeAppServiceProvider.php`:

```php
public function boot(): void
{
    Window::open()
        ->width(1600)           // Change default width
        ->height(1000)          // Change default height
        ->minWidth(1200)        // Change minimum width
        ->minHeight(800)        // Change minimum height
        ->title('My Custom Title')  // Change window title
        ->rememberState()       // Remember window state
        ->rememberSize()        // Remember window size
        ->rememberPosition();   // Remember window position
}
```

### PHP Configuration

Add PHP ini directives in `phpIni()` method:

```php
public function phpIni(): array
{
    return [
        'memory_limit' => '1G',
        'max_execution_time' => '600',
        'upload_max_filesize' => '50M',
        'post_max_size' => '50M',
    ];
}
```

### Menu Bar (macOS/Linux)

You can add a menu bar in the `boot()` method:

```php
use Native\Desktop\Facades\MenuBar;

public function boot(): void
{
    MenuBar::create()
        ->label('Inventory')
        ->submenu('File', [
            MenuBar::item('New Sale')->shortcut('cmd+n'),
            MenuBar::item('Quit')->shortcut('cmd+q')->quit(),
        ]);
    
    Window::open();
}
```

### Global Shortcuts

Register global keyboard shortcuts:

```php
use Native\Desktop\Facades\GlobalShortcut;

public function boot(): void
{
    GlobalShortcut::new()
        ->key('CommandOrControl+Shift+S')
        ->action(function () {
            // Open POS or perform action
        })
        ->register();
    
    Window::open();
}
```

## 🔐 Security Considerations

### Environment Variables

NativePHP automatically removes sensitive environment variables from the bundled app. Check `config/nativephp.php` for the `cleanup_env_keys` array.

**Important**: Never commit sensitive credentials to your repository. Use environment variables and ensure they're in the cleanup list.

### Database

For desktop apps, consider using SQLite for local storage:

```env
DB_CONNECTION=sqlite
DB_DATABASE=database/inventory.sqlite
```

### File Permissions

Ensure proper file permissions for:
- `storage/` directory
- `database/` directory (if using SQLite)
- `bootstrap/cache/` directory

## 📊 Features Available in Desktop Mode

All your existing features work in desktop mode:

- ✅ Full inventory management
- ✅ POS system
- ✅ Sales and purchases
- ✅ Reports
- ✅ User management
- ✅ SMS notifications
- ✅ Offline support (with IndexedDB)
- ✅ All API endpoints
- ✅ File uploads
- ✅ Barcode scanning

## 🐛 Troubleshooting

### App Won't Start

1. **Check PHP version**: `php -v` (must be 8.2+)
2. **Check Node.js version**: `node -v` (must be 22+)
3. **Clear caches**: 
   ```bash
   php artisan config:clear
   php artisan cache:clear
   ```

### Build Fails

#### Symbolic Link Error (Windows)

**Error**: `Cannot create symbolic link : A required privilege is not held by the client`

**Solutions**:

1. **Run as Administrator** (Recommended if Developer Mode is disabled):
   - Press `Win + X` → Select "Windows Terminal (Admin)" or "Command Prompt (Admin)"
   - Navigate to project: `cd C:\wamp64\www\inventory`
   - Clear cache: `rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache\winCodeSign"`
   - Set environment: `set CSC_IDENTITY_AUTO_DISCOVERY=false`
   - Run build: `php artisan native:build`

2. **Enable Developer Mode** (If available):
   - Windows Settings → Privacy & Security → For developers → Enable Developer Mode
   - Restart computer

3. **Skip Code Signing** (for testing):
   ```bash
   set CSC_IDENTITY_AUTO_DISCOVERY=false
   php artisan native:build
   ```

4. **Enable Symbolic Links via Group Policy** (Windows Pro/Enterprise):
   - Run `gpedit.msc` as admin
   - Navigate to: Computer Configuration → Windows Settings → Security Settings → Local Policies → User Rights Assignment
   - Find "Create symbolic links" → Add your user account
   - Restart computer

**Note**: If Developer Mode button is disabled, use Solution 1 (Run as Administrator) instead.

#### Node.js Version Error

**Error**: `required: { node: '>=22.0.0' }, current: { node: 'v20.x.x' }`

**Solution**:
```bash
# Using nvm (recommended)
nvm install 22
nvm use 22

# Or download from nodejs.org
```

#### Other Build Issues

1. **Check build logs**: Look in `storage/logs/`
2. **Ensure assets are built**: `npm run build`
3. **Check disk space**: Builds require significant space
4. **Verify permissions**: Ensure write access to `dist/` directory
5. **Clear electron cache**:
   ```bash
   rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache"
   ```

### Window Not Opening

1. Check `app/Providers/NativeAppServiceProvider.php`
2. Verify the service provider is registered
3. Check for errors in console/logs

### Performance Issues

1. **Optimize assets**: Run `npm run build` for production
2. **Increase memory**: Adjust `memory_limit` in `phpIni()`
3. **Disable dev tools**: Remove debug code in production builds

## 📚 Additional Resources

- [NativePHP Documentation](https://nativephp.com/docs)
- [Electron Documentation](https://www.electronjs.org/docs)
- [Laravel Documentation](https://laravel.com/docs)

## 🎯 Next Steps

1. **Test in Desktop Mode**:
   ```bash
   composer native:dev
   ```

2. **Customize Window Settings**:
   Edit `app/Providers/NativeAppServiceProvider.php`

3. **Configure App Identity**:
   Update `config/nativephp.php` or `.env`

4. **Build for Production**:
   ```bash
   npm run build
   php artisan native:build
   ```

5. **Distribute Your App**:
   Share the installer from the `dist/` directory

---

**Note**: The first build may take several minutes as it downloads Electron and compiles your application. Subsequent builds will be faster.

