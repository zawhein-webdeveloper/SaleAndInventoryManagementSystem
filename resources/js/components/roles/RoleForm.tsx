import { useState, useEffect } from 'react';
import { FormInput, FormButton, FormMultipleSelect } from '@/components/common';
import { useTranslation } from '@/hooks/useTranslation';
import roleService, { Role, Permission } from '@/lib/roleService';

interface RoleFormProps {
    role?: Role | null;
    onSuccess: () => void;
    onCancel: () => void;
}

export function RoleForm({ role, onSuccess, onCancel }: RoleFormProps) {
    const { t } = useTranslation();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState<Record<string, any>>({});
    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [selectedPermissions, setSelectedPermissions] = useState<
        (string | number)[]
    >([]);
    const [name, setName] = useState('');
    const [guardName, setGuardName] = useState('web');

    useEffect(() => {
        loadPermissions();
        if (role) {
            setName(role.name);
            setGuardName(role.guard_name || 'web');
            if (role.permissions) {
                const permIds = role.permissions.map((p) => p.id);
                setSelectedPermissions(permIds);
            }
        }
    }, [role]);

    const loadPermissions = async () => {
        try {
            const response = await roleService.allPermissions();
            if (response.success && response.data) {
                setPermissions(response.data);
            }
        } catch (error) {
            console.error('Failed to load permissions:', error);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setErrors({});

        if (!name.trim()) {
            setErrors({ name: [t('validation.required')] });
            setIsSubmitting(false);
            return;
        }

        try {
            const permissionIds = selectedPermissions.map((p) =>
                typeof p === 'string' ? parseInt(p) : p,
            );

            if (role) {
                // Update existing role
                const response = await roleService.update(role.id, {
                    name: name.trim(),
                    guard_name: guardName || 'web',
                    permissions: permissionIds,
                });

                if (response.success) {
                    onSuccess();
                } else {
                    setErrors({ general: [response.message || 'Update failed'] });
                }
            } else {
                // Create new role
                const response = await roleService.create({
                    name: name.trim(),
                    guard_name: guardName || 'web',
                    permissions: permissionIds,
                });

                if (response.success) {
                    onSuccess();
                } else {
                    setErrors({ general: [response.message || 'Create failed'] });
                }
            }
        } catch (error: any) {
            if (error.errors) {
                setErrors(error.errors);
            } else {
                setErrors({
                    general: [error.message || 'An error occurred'],
                });
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const permissionOptions = permissions.map((perm) => ({
        value: perm.id,
        label: perm.name,
    }));

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput
                label={t('navigation.roles')}
                placeholder="Enter role name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                error={errors.name}
                required
            />

            <FormInput
                label="Guard Name"
                placeholder="web"
                value={guardName}
                onChange={(e) => setGuardName(e.target.value)}
                error={errors.guard_name}
                helper="Usually 'web' for web applications"
            />

            <div className="rounded-md border p-4">
                <p className="mb-2 text-sm font-medium">
                    {t('navigation.permissions')}
                </p>
                <p className="mb-4 text-xs text-muted-foreground">
                    You can assign {t('navigation.permissions').toLowerCase()} after creating the role
                </p>
            </div>

            {errors.general && (
                <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    {Array.isArray(errors.general)
                        ? errors.general.join(', ')
                        : errors.general}
                </div>
            )}

            {/* Form Actions */}
            <div className="flex gap-2 justify-end pt-4">
                <FormButton
                    type="button"
                    variant="outline"
                    onClick={onCancel}
                    disabled={isSubmitting}
                >
                    {t('common.cancel')}
                </FormButton>
                <FormButton
                    type="submit"
                    isLoading={isSubmitting}
                    loadingText={role ? t('common.saving') : t('common.saving')}
                >
                    {role ? t('common.update') : t('common.create')}
                </FormButton>
            </div>
        </form>
    );
}

