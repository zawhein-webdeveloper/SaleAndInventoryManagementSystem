<?php

namespace App\Services;

use Exception;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Intervention\Image\Laravel\Facades\Image;

class FileUploadService
{
    public static function uploadImage(
        UploadedFile $file,
        string $folder,
        string $name,
        array $options = []
    ): ?string {
        $defaultOptions = [
            'width' => 400,
            'height' => 400,
            'quality' => 90,
            'is_resize' => true,
            'is_watermark' => false,
            'disk' => 'public',
        ];

        $options = array_merge($defaultOptions, $options);

        try {
            $extension = strtolower($file->getClientOriginalExtension());
            $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

            if (!in_array($extension, $allowedExtensions)) {
                Log::warning("Invalid file extension: {$extension}");
                return null;
            }
            $cleanName = preg_replace('/[^A-Za-z0-9_\-]/', '_', $name);
            $timestamp = now()->format('Ymd_His');
            $filename = "{$cleanName}_{$timestamp}.{$extension}";
            $filePath = "{$folder}/{$filename}";
            $image = Image::read($file->getRealPath());
            if ($options['is_resize']) {
                $image->cover($options['width'], $options['height']);
            }
            if ($options['is_watermark']) {
                $watermarkPath = public_path('assets/img/logo.png');
                if (File::exists($watermarkPath)) {
                    $watermark = Image::read($watermarkPath);
                    $watermarkWidth = (int) ($image->width() * 0.25);
                    $watermark->scale(width: $watermarkWidth);
                    $image->place($watermark, 'bottom-right', 10, 10);
                }
            }

            $tempPath = tempnam(sys_get_temp_dir(), 'img_') . '.' . $extension;

            if ($extension === 'png') {
                $image->toPng()->save($tempPath);
            } elseif ($extension === 'gif') {
                $image->toGif()->save($tempPath);
            } elseif ($extension === 'webp') {
                $image->toWebp($options['quality'])->save($tempPath);
            } else {
                $image->toJpeg($options['quality'])->save($tempPath);
            }
            Storage::disk($options['disk'])->put($filePath, file_get_contents($tempPath));
            @unlink($tempPath);
            return $filePath;
        } catch (Exception $e) {
            Log::error('Image upload failed: ' . $e->getMessage());
            return null;
        }
    }


    public static function uploadBase64Image(
        string $base64,
        string $folder,
        string $name,
        array $options = []
    ): ?string {
        $defaultOptions = [
            'width' => 400,
            'height' => 400,
            'quality' => 90,
            'is_resize' => true,
            'is_watermark' => false,
            'disk' => 'public',
        ];

        $options = array_merge($defaultOptions, $options);

        try {
            if (preg_match('/^data:image\/(\w+);base64,/', $base64, $matches)) {
                $extension = strtolower($matches[1]);
                $base64 = substr($base64, strpos($base64, ',') + 1);
            } else {
                $extension = 'jpg';
            }
            $allowedExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
            if (!in_array($extension, $allowedExtensions)) {
                $extension = 'jpg';
            }

            $imageData = base64_decode($base64);
            if ($imageData === false) {
                Log::warning("Failed to decode base64 image");
                return null;
            }
            $cleanName = preg_replace('/[^A-Za-z0-9_\-]/', '_', $name);
            $timestamp = now()->format('Ymd_His');
            $filename = "{$cleanName}_{$timestamp}.{$extension}";
            $filePath = "{$folder}/{$filename}";
            $image = Image::read($imageData);
            if ($options['is_resize']) {
                $image->cover($options['width'], $options['height']);
            }
            if ($options['is_watermark']) {
                $watermarkPath = public_path('assets/img/logo.png');
                if (File::exists($watermarkPath)) {
                    $watermark = Image::read($watermarkPath);
                    $watermarkWidth = (int) ($image->width() * 0.25);
                    $watermark->scale(width: $watermarkWidth);
                    $image->place($watermark, 'bottom-right', 10, 10);
                }
            }
            $tempPath = tempnam(sys_get_temp_dir(), 'img_') . '.' . $extension;
            if ($extension === 'png') {
                $image->toPng()->save($tempPath);
            } elseif ($extension === 'gif') {
                $image->toGif()->save($tempPath);
            } elseif ($extension === 'webp') {
                $image->toWebp($options['quality'])->save($tempPath);
            } else {
                $image->toJpeg($options['quality'])->save($tempPath);
            }
            Storage::disk($options['disk'])->put($filePath, file_get_contents($tempPath));
            @unlink($tempPath);
            return $filePath;
        } catch (Exception $e) {
            Log::error('Base64 image upload failed: ' . $e->getMessage());
            return null;
        }
    }

    public static function extractPath(?string $filePath, string $disk = 'public'): ?string
    {
        if (empty($filePath)) {
            return null;
        }
        if (filter_var($filePath, FILTER_VALIDATE_URL)) {
            $baseUrl = Storage::disk($disk)->url('');
            $path = str_replace($baseUrl, '', $filePath);
            return ltrim($path, '/');
        }
        return $filePath;
    }

    public static function getFile(?string $filePath, string $disk = 'public'): string
    {
        if (empty($filePath)) {
            return "";
        }
        if (filter_var($filePath, FILTER_VALIDATE_URL)) {
            return $filePath;
        }
        if (!Storage::disk($disk)->exists($filePath)) {
            return asset('assets/img/no-image.jpeg');
        }

        return Storage::disk($disk)->url($filePath);
    }

    public static function deleteFile(?string $path, string $disk = 'public'): bool
    {
        if (empty($path)) {
            return true;
        }
        try {
            if (filter_var($path, FILTER_VALIDATE_URL)) {
                $path = str_replace(Storage::disk($disk)->url(''), '', $path);
                $path = ltrim($path, '/');
            }

            if (Storage::disk($disk)->exists($path)) {
                return Storage::disk($disk)->delete($path);
            }

            return true;
        } catch (Exception $e) {
            Log::error('File deletion failed: ' . $e->getMessage());
            return false;
        }
    }
}
