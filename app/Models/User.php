<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Spatie\Permission\Traits\HasRoles;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Facades\Cache;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasRoles, HasFactory, Notifiable, TwoFactorAuthenticatable, HasApiTokens;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'language',
        'is_active',
        'default_warehouse_id',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'two_factor_secret',
        'two_factor_recovery_codes',
        'remember_token',
    ];

    protected $appends = [
        'brand_color',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Get the default warehouse for the user.
     */
    public function defaultWarehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class, 'default_warehouse_id');
    }

    /**
     * Get all warehouses assigned to the user.
     */
    public function warehouses(): BelongsToMany
    {
        return $this->belongsToMany(Warehouse::class, 'user_warehouses')
            ->withPivot('is_default')
            ->withTimestamps();
    }

    /**
     * Check if user has access to a specific warehouse.
     */
    public function hasWarehouseAccess(int $warehouseId): bool
    {
        // Super admin or users with 'warehouses.view.all' permission can access all warehouses
        if ($this->hasPermissionTo('warehouses.view.all') || $this->hasRole('admin')) {
            return true;
        }

        // Check if user is assigned to this warehouse
        return $this->warehouses()->where('warehouses.id', $warehouseId)->exists();
    }

    /**
     * Get accessible warehouse IDs for the user.
     */
    public function getAccessibleWarehouseIds(): array
    {
        // Super admin or users with 'warehouses.view.all' permission can access all warehouses
        if ($this->hasPermissionTo('warehouses.view.all') || $this->hasRole('admin')) {
            return Warehouse::pluck('id')->toArray();
        }

        // Return only assigned warehouse IDs
        return $this->warehouses()->pluck('warehouses.id')->toArray();
    }

    /**
     * Get the effective default warehouse for the user.
     */
    public function getEffectiveDefaultWarehouse(): ?Warehouse
    {
        // Return explicitly set default warehouse
        if ($this->default_warehouse_id && $this->defaultWarehouse) {
            return $this->defaultWarehouse;
        }

        // Return warehouse marked as default in pivot table
        $defaultWarehouse = $this->warehouses()->wherePivot('is_default', true)->first();
        if ($defaultWarehouse) {
            return $defaultWarehouse;
        }

        // Return first assigned warehouse
        return $this->warehouses()->first();
    }

    public function getBrandColorAttribute(): string
    {
        $globalBrand = Cache::get('theme:global_brand_color');
        if ($globalBrand) {
            return $globalBrand;
        }

        return Cache::remember(
            $this->brandCacheKey(),
            now()->addMinutes(60),
            function () {
                return $this->resolveRoleBrandColor();
            }
        );
    }

    public function clearBrandColorCache(): void
    {
        Cache::forget($this->brandCacheKey());
    }

    protected function brandCacheKey(): string
    {
        return "user_brand_color_{$this->id}_v{$this->brandCacheVersion()}";
    }

    protected function brandCacheVersion(): int
    {
        return Cache::get('theme:brand_nonce', 1);
    }

    public function resolveRoleBrandColor(): string
    {
        return $this->roles()->orderBy('id')->value('brand_color')
            ?: config('theme.default_brand', 'blue');
    }
}
