import { FormButton } from '@/components/common';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/lib/toast';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { useTranslation } from '@/hooks/useTranslation';
import roleService, { Permission, Role } from '@/lib/roleService';
import { cn } from '@/lib/utils';
import {
    forwardRef,
    useEffect,
    useImperativeHandle,
    useMemo,
    useState,
} from 'react';

interface RolePermissionFormProps {
    role: Role;
    onSuccess: () => void;
    onCancel: () => void;
    onSelectionChange?: (count: number) => void;
}

export interface RolePermissionFormRef {
    submit: () => Promise<void>;
    isSubmitting: boolean;
    totalSelected: number;
}

interface PermissionModule {
    module: string;
    label: string;
    permissions: {
        view?: Permission;
        create?: Permission;
        edit?: Permission;
        delete?: Permission;
    };
}

const ACTION_TYPES = ['view', 'create', 'edit', 'delete'] as const;
type ActionType = (typeof ACTION_TYPES)[number];

export const RolePermissionForm = forwardRef<
    RolePermissionFormRef,
    RolePermissionFormProps
>(({ role, onSuccess, onCancel, onSelectionChange }, ref) => {
    const { t } = useTranslation();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
    const [selectedPermissions, setSelectedPermissions] = useState<Set<number>>(
        new Set(),
    );
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadData();
    }, [role]);

    const loadData = async () => {
        try {
            // Load all available permissions
            const permsResponse = await roleService.allPermissions();
            if (permsResponse.success && permsResponse.data) {
                setAllPermissions(permsResponse.data);
            }

            // Load role's current permissions
            const rolePermsResponse = await roleService.getRolePermissions(
                role.id,
            );
            if (rolePermsResponse.success && rolePermsResponse.data) {
                const permIds = new Set(
                    rolePermsResponse.data.map((p) => p.id),
                );
                setSelectedPermissions(permIds);
            }
        } catch (error) {
            console.error('Failed to load data:', error);
        }
    };

    // Organize permissions by module and action
    const permissionModules = useMemo(() => {
        const modules: Record<string, PermissionModule> = {};

        allPermissions.forEach((perm) => {
            const parts = perm.name.split('.');
            if (parts.length >= 2) {
                const module = parts[0];
                const action = parts[1] as ActionType;
                if (!modules[module]) {
                    modules[module] = {
                        module,
                        label: module.charAt(0).toUpperCase() + module.slice(1),
                        permissions: {},
                    };
                }

                if (ACTION_TYPES.includes(action)) {
                    modules[module].permissions[action] = perm;
                }
            }
        });

        // Sort modules alphabetically
        return Object.values(modules).sort((a, b) =>
            a.label.localeCompare(b.label),
        );
    }, [allPermissions]);

    // Filter modules by search term
    const filteredModules = useMemo(() => {
        if (!searchTerm) return permissionModules;

        const term = searchTerm.toLowerCase();
        return permissionModules.filter((mod) => {
            const matchesModule = mod.module.toLowerCase().includes(term);
            const matchesPermissions = Object.values(mod.permissions).some(
                (perm) => perm?.name.toLowerCase().includes(term),
            );
            return matchesModule || matchesPermissions;
        });
    }, [permissionModules, searchTerm]);

    const handlePermissionToggle = (permissionId: number) => {
        setSelectedPermissions((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(permissionId)) {
                newSet.delete(permissionId);
            } else {
                newSet.add(permissionId);
            }
            return newSet;
        });
    };

    const handleSelectAllInModule = (module: PermissionModule) => {
        const modulePermIds = Object.values(module.permissions)
            .filter((p) => p !== undefined)
            .map((p) => p!.id);

        const allSelected = modulePermIds.every((id) =>
            selectedPermissions.has(id),
        );

        setSelectedPermissions((prev) => {
            const newSet = new Set(prev);
            modulePermIds.forEach((id) => {
                if (allSelected) {
                    newSet.delete(id);
                } else {
                    newSet.add(id);
                }
            });
            return newSet;
        });
    };

    const handleSelectAllInAction = (action: ActionType) => {
        const actionPermIds = permissionModules
            .map((mod) => mod.permissions[action]?.id)
            .filter((id) => id !== undefined) as number[];

        const allSelected = actionPermIds.every((id) =>
            selectedPermissions.has(id),
        );

        setSelectedPermissions((prev) => {
            const newSet = new Set(prev);
            actionPermIds.forEach((id) => {
                if (allSelected) {
                    newSet.delete(id);
                } else {
                    newSet.add(id);
                }
            });
            return newSet;
        });
    };

    const handleSelectAll = () => {
        const allIds = new Set(allPermissions.map((p) => p.id));
        const allSelected = allPermissions.every((p) =>
            selectedPermissions.has(p.id),
        );

        if (allSelected) {
            setSelectedPermissions(new Set());
        } else {
            setSelectedPermissions(allIds);
        }
    };

    const totalSelected = selectedPermissions.size;
    const totalPermissions = allPermissions.length;
    const allSelected =
        totalSelected === totalPermissions && totalPermissions > 0;

    // Notify parent of selection changes
    useEffect(() => {
        if (onSelectionChange) {
            onSelectionChange(totalSelected);
        }
    }, [totalSelected, onSelectionChange]);

    const handleSubmit = async () => {
        setIsSubmitting(true);
        try {
            const permissionIds = Array.from(selectedPermissions);

            const response = await roleService.assignPermissions(
                role.id,
                permissionIds,
            );

            if (response.success) {
                onSuccess();
            } else {
                toast({
                    title: 'Error',
                    description: response.message || 'Failed to update permissions',
                    variant: 'destructive',
                });
            }
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to update permissions',
                variant: 'destructive',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Expose submit handler and state to parent via ref
    useImperativeHandle(
        ref,
        () => ({
            submit: handleSubmit,
            isSubmitting,
            totalSelected,
        }),
        [selectedPermissions, isSubmitting, totalSelected, role.id, onSuccess],
    );

    const getActionLabel = (action: ActionType) => {
        const labels: Record<ActionType, string> = {
            view: 'View',
            create: 'Create',
            edit: 'Edit',
            delete: 'Delete',
        };
        return labels[action];
    };

    const getActionColor = (action: ActionType) => {
        const colors: Record<ActionType, string> = {
            view: 'bg-blue-100 text-blue-800',
            create: 'bg-green-100 text-green-800',
            edit: 'bg-yellow-100 text-yellow-800',
            delete: 'bg-red-100 text-red-800',
        };
        return colors[action];
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="rounded-lg border bg-muted/50 p-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-semibold">{role.name}</h3>
                        <p className="text-sm text-muted-foreground">
                            {t('navigation.roles')}{' '}
                            {t('navigation.permissions')}
                        </p>
                    </div>
                    <div className="text-right">
                        <div className="text-2xl font-bold text-primary">
                            {totalSelected}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            of {totalPermissions} selected
                        </div>
                    </div>
                </div>
            </div>

            {/* Search and Select All */}
            <div className="flex items-center justify-between gap-4">
                <div className="relative flex-1">
                    <input
                        type="text"
                        placeholder={`Search ${t('navigation.permissions').toLowerCase()}...`}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 pr-10 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 hover:bg-muted"
                        >
                            <span className="sr-only">Clear search</span>×
                        </button>
                    )}
                </div>
                <FormButton
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAll}
                >
                    {allSelected ? 'Deselect All' : 'Select All'}
                </FormButton>
            </div>

            {/* Permissions Matrix Table */}
            <div className="overflow-hidden rounded-lg border bg-card">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="sticky left-0 z-10 min-w-[200px] bg-muted/50">
                                    <div className="flex items-center gap-2">
                                        <Checkbox
                                            checked={allSelected}
                                            onCheckedChange={handleSelectAll}
                                        />
                                        <span className="font-semibold">
                                            Module / Section
                                        </span>
                                    </div>
                                </TableHead>
                                {ACTION_TYPES.map((action) => {
                                    const actionPermIds = permissionModules
                                        .map(
                                            (mod) =>
                                                mod.permissions[action]?.id,
                                        )
                                        .filter(
                                            (id) => id !== undefined,
                                        ) as number[];
                                    const allActionSelected =
                                        actionPermIds.length > 0 &&
                                        actionPermIds.every((id) =>
                                            selectedPermissions.has(id),
                                        );

                                    return (
                                        <TableHead
                                            key={action}
                                            className="min-w-[120px] text-center"
                                        >
                                            <div className="flex flex-col items-center gap-2">
                                                <Checkbox
                                                    checked={allActionSelected}
                                                    onCheckedChange={() =>
                                                        handleSelectAllInAction(
                                                            action,
                                                        )
                                                    }
                                                />
                                                <span
                                                    className={cn(
                                                        'rounded-full px-3 py-1 text-xs font-semibold',
                                                        getActionColor(action),
                                                    )}
                                                >
                                                    {getActionLabel(action)}
                                                </span>
                                            </div>
                                        </TableHead>
                                    );
                                })}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredModules.map((module) => {
                                const modulePermIds = Object.values(
                                    module.permissions,
                                )
                                    .filter((p) => p !== undefined)
                                    .map((p) => p!.id);
                                const allModuleSelected =
                                    modulePermIds.length > 0 &&
                                    modulePermIds.every((id) =>
                                        selectedPermissions.has(id),
                                    );

                                return (
                                    <TableRow key={module.module}>
                                        <TableCell className="sticky left-0 z-10 bg-background font-medium">
                                            <div className="flex items-center gap-2">
                                                <Checkbox
                                                    checked={allModuleSelected}
                                                    onCheckedChange={() =>
                                                        handleSelectAllInModule(
                                                            module,
                                                        )
                                                    }
                                                />
                                                <span>{module.label}</span>
                                            </div>
                                        </TableCell>
                                        {ACTION_TYPES.map((action) => {
                                            const permission =
                                                module.permissions[action];
                                            const isSelected = permission
                                                ? selectedPermissions.has(
                                                    permission.id,
                                                )
                                                : false;

                                            return (
                                                <TableCell
                                                    key={action}
                                                    className="text-center"
                                                >
                                                    {permission ? (
                                                        <div className="flex justify-center">
                                                            <Checkbox
                                                                checked={
                                                                    isSelected
                                                                }
                                                                onCheckedChange={() =>
                                                                    handlePermissionToggle(
                                                                        permission.id,
                                                                    )
                                                                }
                                                            />
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">
                                                            -
                                                        </span>
                                                    )}
                                                </TableCell>
                                            );
                                        })}
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {filteredModules.length === 0 && (
                <div className="py-12 text-center text-muted-foreground">
                    {searchTerm
                        ? 'No permissions found matching your search'
                        : 'No permissions available'}
                </div>
            )}
        </div>
    );
});

RolePermissionForm.displayName = 'RolePermissionForm';
