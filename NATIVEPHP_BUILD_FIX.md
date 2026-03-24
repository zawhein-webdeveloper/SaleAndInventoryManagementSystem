# NativePHP Build Issues - Fix Guide

## 🔴 Current Issues

### Issue 1: Symbolic Link Creation Error
```
ERROR: Cannot create symbolic link : A required privilege is not held by the client.
```

### Issue 2: Node.js Version Mismatch
```
npm warn EBADENGINE   required: { node: '>=22.0.0' },
npm warn EBADENGINE   current: { node: 'v20.19.4' }
```

## ✅ Solutions

### Solution 1: Enable Developer Mode (Recommended)

**Windows 10/11:**
1. Press `Win + I` to open Settings
2. Go to **Privacy & Security** → **For developers**
3. Enable **Developer Mode**
4. Restart your computer

This allows creating symbolic links without administrator privileges.

### Solution 2: Run as Administrator

1. Close your current terminal
2. Right-click on **Command Prompt** or **Git Bash**
3. Select **Run as administrator**
4. Navigate to your project:
   ```bash
   cd C:\wamp64\www\inventory
   ```
5. Run the build command again:
   ```bash
   php artisan native:build
   ```

### Solution 3: Upgrade Node.js

**Current version:** v20.19.4  
**Required version:** >= 22.0.0

#### Option A: Using Node Version Manager (nvm) - Recommended

1. **Install nvm-windows** (if not already installed):
   - Download from: https://github.com/coreybutler/nvm-windows/releases
   - Install `nvm-setup.exe`

2. **Install Node.js 22:**
   ```bash
   nvm install 22
   nvm use 22
   ```

3. **Verify installation:**
   ```bash
   node -v
   # Should show v22.x.x
   ```

4. **Reinstall npm packages:**
   ```bash
   npm install
   ```

#### Option B: Direct Installation

1. Download Node.js 22 LTS from: https://nodejs.org/
2. Install it (this will replace your current version)
3. Restart your terminal
4. Verify: `node -v`

### Solution 4: Skip Code Signing (For Testing)

If you just want to test the build without code signing, you can skip it:

```bash
php artisan native:build --no-sign
```

However, this still requires the symbolic link issue to be resolved.

## 🔧 Step-by-Step Fix Process

### Recommended Approach:

1. **Enable Developer Mode** (easiest solution)
   - Settings → Privacy & Security → For developers → Enable Developer Mode
   - Restart computer

2. **Upgrade Node.js to v22+**
   ```bash
   # Using nvm (recommended)
   nvm install 22
   nvm use 22
   
   # Or download from nodejs.org
   ```

3. **Clear build cache:**
   ```bash
   # Clear electron-builder cache
   rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache"
   
   # Or manually delete:
   # C:\Users\YourUsername\AppData\Local\electron-builder\Cache
   ```

4. **Rebuild:**
   ```bash
   php artisan native:build
   ```

## 🛠️ Alternative: Build Without Code Signing

If you're just testing and don't need code signing:

1. The build will show "INSECURE BUILD" warning (this is normal for development)
2. The app will still work, but source files will be exposed
3. For production, you should enable Developer Mode or run as admin

## 📝 Additional Notes

### About the Warnings

- **Deprecated packages**: These are from Electron dependencies and can be ignored
- **Security vulnerabilities**: Run `npm audit fix` after upgrading Node.js
- **Missing composer.json**: This warning can be ignored (it's in a subdirectory)

### About the "INSECURE BUILD" Warning

This appears because:
- No code signing certificate is configured
- Source files are exposed in the bundle

For development/testing, this is acceptable. For production distribution, you should:
1. Configure code signing (see NativePHP documentation)
2. Or use the secure build process

## ✅ Quick Fix Command Sequence

```bash
# 1. Enable Developer Mode in Windows Settings first, then:

# 2. Upgrade Node.js (if using nvm)
nvm install 22
nvm use 22

# 3. Clear cache
rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache"

# 4. Rebuild
php artisan native:build
```

## 🎯 Expected Result

After applying these fixes, the build should complete successfully and create:
- `nativephp/electron/dist/win-unpacked/` - Unpacked application
- `nativephp/electron/dist/*.exe` - Windows installer (if configured)

---

**Note**: The symbolic link error is specifically about macOS code signing tools (darwin files) being extracted. Since you're building for Windows, these can be safely ignored if Developer Mode is enabled, or you can skip code signing entirely for development builds.

