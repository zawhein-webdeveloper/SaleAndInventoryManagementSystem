import {
    FormInput,
    FormMultipleSelect,
    FormSelect,
    FormSwitch,
} from '@/components/common';
import { useTranslation } from '@/hooks/useTranslation';
import roleService from '@/lib/roleService';
import userService, { User } from '@/lib/userService';
import warehouseService from '@/lib/warehouseService';
import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';

interface UserFormProps {
    user?: User | null;
    onSuccess: () => void;
    onCancel: () => void;
}

export interface UserFormRef {
    submit: () => Promise<void>;
    isSubmitting: boolean;
}

export const UserForm = forwardRef<UserFormRef, UserFormProps>(
    ({ user, onSuccess, onCancel }, ref) => {
        const { t } = useTranslation();
        const [isSubmitting, setIsSubmitting] = useState(false);
        const [errors, setErrors] = useState<Record<string, string[]>>({});
        const [roles, setRoles] = useState<
            Array<{ value: number; label: string }>
        >([]);
        const [warehouseOptions, setWarehouseOptions] = useState<
            Array<{ value: number; label: string }>
        >([]);
        const [formData, setFormData] = useState({
            name: '',
            email: '',
            password: '',
            password_confirmation: '',
            language: 'en',
            is_active: true,
            roles: [] as number[],
            warehouses: [] as number[],
            default_warehouse_id: null as number | null,
        });

        useEffect(() => {
            const loadRoles = async () => {
                try {
                    const response = await roleService.all();
                    if (response.success && response.data) {
                        setRoles(
                            response.data.map((role) => ({
                                value: role.id,
                                label: role.name,
                            })),
                        );
                    }
                } catch (error) {
                    console.error('Failed to load roles:', error);
                }
            };

            const loadWarehouses = async () => {
                try {
                    const response = await warehouseService.all();
                    if (response.success && response.data) {
                        setWarehouseOptions(
                            response.data.map((warehouse) => ({
                                value: warehouse.id,
                                label: warehouse.name,
                            })),
                        );
                    }
                } catch (error) {
                    console.error('Failed to load warehouses:', error);
                }
            };

            loadRoles();
            loadWarehouses();
        }, []);

        useEffect(() => {
            if (user) {
                const assignedWarehouses =
                    user.warehouses?.map((w) => w.id) || [];
                const defaultWarehouseId =
                    user.default_warehouse_id ??
                    user.defaultWarehouse?.id ??
                    assignedWarehouses[0] ??
                    null;

                setFormData({
                    name: user.name || '',
                    email: user.email || '',
                    password: '',
                    password_confirmation: '',
                    language: user.language || 'en',
                    is_active: user.is_active ?? true,
                    roles: user.roles?.map((r) => r.id) || [],
                    warehouses: assignedWarehouses,
                    default_warehouse_id: defaultWarehouseId,
                });
            } else {
                setFormData({
                    name: '',
                    email: '',
                    password: '',
                    password_confirmation: '',
                    language: 'en',
                    is_active: true,
                    roles: [],
                    warehouses: [],
                    default_warehouse_id: null,
                });
            }
            setErrors({});
        }, [user]);

        const clearFieldError = (field: string) => {
            if (errors[field]) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors[field];
                    return newErrors;
                });
            }
        };

        const handleInputChange = (field: string, value: any) => {
            setFormData((prev) => ({ ...prev, [field]: value }));
            clearFieldError(field);
        };

        const handleWarehouseChange = (value: (string | number)[]) => {
            const selectedIds = value.map(Number);
            setFormData((prev) => {
                let nextDefault = prev.default_warehouse_id;
                if (nextDefault && !selectedIds.includes(nextDefault)) {
                    nextDefault = selectedIds.length ? selectedIds[0] : null;
                }

                return {
                    ...prev,
                    warehouses: selectedIds,
                    default_warehouse_id: nextDefault,
                };
            });
            clearFieldError('warehouses');
            clearFieldError('default_warehouse_id');
        };

        const handleDefaultWarehouseChange = (value: string) => {
            setFormData((prev) => ({
                ...prev,
                default_warehouse_id: value ? Number(value) : null,
            }));
            clearFieldError('default_warehouse_id');
        };

        const handleSubmit = async () => {
            setIsSubmitting(true);
            setErrors({});

            try {
                // Prepare data (remove password fields if empty when editing)
                const submitData: any = {
                    name: formData.name,
                    email: formData.email,
                    language: formData.language,
                    is_active: formData.is_active,
                    roles: formData.roles,
                    warehouses: formData.warehouses,
                    default_warehouse_id: formData.default_warehouse_id,
                };

                // Only include password if provided
                if (user) {
                    // Editing - password is optional
                    if (formData.password) {
                        submitData.password = formData.password;
                        submitData.password_confirmation =
                            formData.password_confirmation;
                    }
                } else {
                    // Creating - password is required
                    submitData.password = formData.password;
                    submitData.password_confirmation =
                        formData.password_confirmation;
                }

                let response;
                if (user) {
                    response = await userService.update(user.id, submitData);
                } else {
                    response = await userService.create(submitData);
                }

                if (response.success) {
                    onSuccess();
                } else {
                    if (response.errors) {
                        setErrors(response.errors);
                    } else {
                        setErrors({
                            general: [response.message || 'Operation failed'],
                        });
                    }
                }
            } catch (error: any) {
                console.error('Form submission error:', error);
                if (error.errors) {
                    setErrors(error.errors);
                } else {
                    setErrors({
                        general: [
                            error.message || 'An unexpected error occurred',
                        ],
                    });
                }
            } finally {
                setIsSubmitting(false);
            }
        };

        useImperativeHandle(
            ref,
            () => ({
                submit: handleSubmit,
                isSubmitting,
            }),
            [formData, user, onSuccess, isSubmitting],
        );

        const selectedWarehouseOptions = warehouseOptions.filter((option) =>
            formData.warehouses.includes(option.value),
        );

        return (
            <div className="space-y-4">
                {/* General Error */}
                {errors.general && (
                    <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                        {errors.general[0]}
                    </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                    {/* Name */}
                    <FormInput
                        label="Full Name"
                        placeholder="Enter full name"
                        value={formData.name}
                        onChange={(e) =>
                            handleInputChange('name', e.target.value)
                        }
                        error={errors.name?.map((msg) => ({ message: msg }))}
                        required
                        disabled={isSubmitting}
                        autoFocus
                    />
                    {/* Email */}
                    <FormInput
                        label="Email Address"
                        type="email"
                        placeholder="user@example.com"
                        value={formData.email}
                        onChange={(e) =>
                            handleInputChange('email', e.target.value)
                        }
                        error={errors.email?.map((msg) => ({ message: msg }))}
                        required
                        disabled={isSubmitting}
                    />

                    {/* Password */}
                    <FormInput
                        label={
                            user
                                ? 'New Password (leave blank to keep current)'
                                : 'Password'
                        }
                        type="password"
                        placeholder="Enter password"
                        value={formData.password}
                        onChange={(e) =>
                            handleInputChange('password', e.target.value)
                        }
                        error={errors.password?.map((msg) => ({
                            message: msg,
                        }))}
                        required={!user}
                        disabled={isSubmitting}
                        helper={
                            user
                                ? 'Optional: Only fill if you want to change password'
                                : ''
                        }
                    />

                    {/* Password Confirmation */}
                    {formData.password && (
                        <FormInput
                            label="Confirm Password"
                            type="password"
                            placeholder="Confirm password"
                            value={formData.password_confirmation}
                            onChange={(e) =>
                                handleInputChange(
                                    'password_confirmation',
                                    e.target.value,
                                )
                            }
                            error={errors.password_confirmation?.map((msg) => ({
                                message: msg,
                            }))}
                            required
                            disabled={isSubmitting}
                        />
                    )}

                    {/* Language */}
                    <FormSelect
                        label="Language"
                        options={[
                            { value: 'en', label: 'English' },
                            { value: 'es', label: 'Spanish' },
                            { value: 'fr', label: 'French' },
                            { value: 'de', label: 'German' },
                        ]}
                        value={String(formData.language)}
                        onValueChange={(value) =>
                            handleInputChange('language', value)
                        }
                        disabled={isSubmitting}
                    />

                    {/* Active Status */}
                    <FormSwitch
                        label="Active Account"
                        checked={formData.is_active}
                        onCheckedChange={(checked) =>
                            handleInputChange('is_active', checked)
                        }
                        disabled={isSubmitting}
                        helper="Inactive users cannot login"
                    />

                    {/* Roles */}
                    <FormMultipleSelect
                        label="Roles"
                        options={roles}
                        value={formData.roles}
                        onChange={(value) =>
                            handleInputChange('roles', value.map(Number))
                        }
                        searchable
                        placeholder="Select roles for this user"
                        helper="Select one or more roles for this user"
                    />

                    <div className="space-y-3 rounded-lg border bg-card/30 p-4">
                        <div>
                            <p className="text-sm font-semibold">
                                {t('users.branchAccess')}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {t('users.branchAccessDescription')}
                            </p>
                        </div>

                        <FormMultipleSelect
                            label={t('users.branches')}
                            options={warehouseOptions}
                            value={formData.warehouses}
                            onChange={handleWarehouseChange}
                            searchable
                            placeholder={t('users.branchesPlaceholder')}
                            helper={t('users.branchesHelper')}
                            error={errors.warehouses?.map((msg) => ({
                                message: msg,
                            }))}
                        />

                        {selectedWarehouseOptions.length > 0 && (
                            <FormSelect
                                label={t('users.defaultBranch')}
                                options={selectedWarehouseOptions}
                                value={
                                    formData.default_warehouse_id !== null
                                        ? String(formData.default_warehouse_id)
                                        : undefined
                                }
                                onValueChange={handleDefaultWarehouseChange}
                                placeholder={t(
                                    'users.defaultBranchPlaceholder',
                                )}
                                helper={t('users.defaultBranchHelper')}
                                error={errors.default_warehouse_id?.map(
                                    (msg) => ({
                                        message: msg,
                                    }),
                                )}
                                disabled={isSubmitting}
                            />
                        )}
                        {selectedWarehouseOptions.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {selectedWarehouseOptions.map((option) => {
                                    const isDefault =
                                        option.value ===
                                        formData.default_warehouse_id;
                                    return (
                                        <span
                                            key={option.value}
                                            className={`rounded border px-2 py-1 text-xs ${
                                                isDefault
                                                    ? 'border-blue-200 bg-blue-50 font-semibold text-blue-800'
                                                    : 'border-border bg-muted text-muted-foreground'
                                            }`}
                                        >
                                            {option.label}
                                            {isDefault && (
                                                <span className="ml-1 text-[10px] text-blue-700 uppercase">
                                                    {t('users.defaultShort')}
                                                </span>
                                            )}
                                        </span>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="rounded-md border border-dashed border-muted-foreground/40 bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                                {t('users.branchAccessEmpty')}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    },
);

UserForm.displayName = 'UserForm';
