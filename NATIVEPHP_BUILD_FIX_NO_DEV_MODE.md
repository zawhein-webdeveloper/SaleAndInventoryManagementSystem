# NativePHP Build Fix - Without Developer Mode

## 🔴 Issue: Developer Mode Button Disabled

If Developer Mode is disabled in Windows 11, here are alternative solutions:

## ✅ Solution 1: Run as Administrator (Easiest)

### Steps:

1. **Close your current terminal/command prompt**

2. **Open Command Prompt as Administrator:**
   - Press `Win + X`
   - Select **"Windows Terminal (Admin)"** or **"Command Prompt (Admin)"**
   - Or right-click on Command Prompt → **"Run as administrator"**

3. **Navigate to your project:**
   ```bash
   cd C:\wamp64\www\inventory
   ```

4. **Clear the problematic cache:**
   ```bash
   rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache\winCodeSign"
   ```

5. **Run the build:**
   ```bash
   php artisan native:build
   ```

6. **When prompted, select:**
   - Operating system: `win` (0)
   - Architecture: `x64` (0)

## ✅ Solution 2: Enable Symbolic Link Privilege via Group Policy

If you have Windows 11 Pro/Enterprise:

1. **Open Group Policy Editor:**
   - Press `Win + R`
   - Type `gpedit.msc` and press Enter

2. **Navigate to:**
   ```
   Computer Configuration → Windows Settings → Security Settings → Local Policies → User Rights Assignment
   ```

3. **Find "Create symbolic links"**
   - Double-click it
   - Click "Add User or Group"
   - Add your user account
   - Click OK

4. **Restart your computer**

5. **Try building again**

## ✅ Solution 3: Use PowerShell to Enable Symbolic Links

Run PowerShell as Administrator:

```powershell
# Check current policy
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "SymlinkEvaluation"

# Enable symbolic links for current user (requires admin)
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "SymlinkEvaluation" -Value 1 -PropertyType DWORD -Force

# Or enable for all users (less secure)
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "SymlinkEvaluation" -Value 2 -PropertyType DWORD -Force
```

Then restart your computer and try building again.

## ✅ Solution 4: Skip Code Signing Entirely

Modify the build process to skip code signing:

1. **Clear the cache first:**
   ```bash
   rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache\winCodeSign"
   ```

2. **Set environment variable to skip signing:**
   ```bash
   set CSC_IDENTITY_AUTO_DISCOVERY=false
   php artisan native:build
   ```

3. **Or modify the electron-builder config** (if accessible)

## ✅ Solution 5: Manual Cache Cleanup + Retry

The error is specifically about macOS code signing tools. Since you're building for Windows, you can:

1. **Delete the problematic cache folder:**
   ```bash
   rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache\winCodeSign"
   ```

2. **Run build with skip signing:**
   ```bash
   set WIN_CSC_LINK=false
   php artisan native:build
   ```

## ✅ Solution 6: Use WSL (Windows Subsystem for Linux)

If you have WSL installed:

1. **Open WSL terminal**
2. **Navigate to your project** (mount Windows drive)
3. **Run the build from WSL** (may have better symbolic link support)

## 🎯 Recommended Approach

**For immediate solution:**

1. **Run Command Prompt as Administrator**
2. **Clear the cache:**
   ```bash
   rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache"
   ```
3. **Set environment variable:**
   ```bash
   set CSC_IDENTITY_AUTO_DISCOVERY=false
   ```
4. **Run build:**
   ```bash
   cd C:\wamp64\www\inventory
   php artisan native:build
   ```

## 📝 Additional Notes

### Why Developer Mode Might Be Disabled

- **Group Policy restrictions** (corporate/domain computers)
- **Windows 11 Home edition** (some features limited)
- **User account permissions**
- **Windows updates needed**

### About the Error

The error occurs because:
- Electron Builder tries to extract macOS code signing tools
- These tools contain symbolic links
- Windows requires special privileges to create symbolic links
- Since you're building for Windows, these macOS tools aren't needed

### Workaround

The build process will retry 3 times, but if it keeps failing, the cache cleanup + admin privileges should resolve it.

---

**Quick Command Sequence (Run as Admin):**

```bash
cd C:\wamp64\www\inventory
rmdir /s /q "%LOCALAPPDATA%\electron-builder\Cache"
set CSC_IDENTITY_AUTO_DISCOVERY=false
php artisan native:build
```

