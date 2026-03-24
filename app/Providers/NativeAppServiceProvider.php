<?php

namespace App\Providers;

use Native\Desktop\Facades\Window;
use Native\Desktop\Contracts\ProvidesPhpIni;

class NativeAppServiceProvider implements ProvidesPhpIni
{
    /**
     * Executed once the native application has been booted.
     * Use this method to open windows, register global shortcuts, etc.
     */
    public function boot(): void
    {
        Window::open()
            ->width(1400)
            ->height(900)
            ->minWidth(1024)
            ->minHeight(768)
            ->title('Inventory Management System')
            ->rememberState();
    }

    /**
     * Return an array of php.ini directives to be set.
     */
    public function phpIni(): array
    {
        return [
            'memory_limit' => '1G',
            'max_execution_time' => '600',
            'upload_max_filesize' => '50M',
            'post_max_size' => '50M',
        ];
    }
}
