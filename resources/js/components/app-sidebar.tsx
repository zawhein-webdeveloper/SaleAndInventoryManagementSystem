import { usePermissions } from '@/hooks/usePermissions';
import { useAuth } from '@/hooks/useAuth';
import { Link, usePage } from '@inertiajs/react';
import {
    Award,
    ArrowLeftRight,
    BarChart3,
    CreditCard,
    FileText,
    LayoutDashboard,
    LogOut,
    Package,
    Receipt,
    Ruler,
    Settings,
    Shield,
    ShoppingBag,
    Tags,
    Truck,
    Users,
    Warehouse,
    List,
    Percent,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
} from '@/components/ui/sidebar';

interface NavItem {
    title: string;
    url: string;
    icon: React.ComponentType<{ className?: string }>;
    key: string;
    permission?: string;
    permissions?: string[];
}

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        url: '/',
        icon: LayoutDashboard,
        key: 'dashboard',
        permission: 'dashboard.view',
    },
];

const inventoryNavItems: NavItem[] = [
    {
        title: 'Products',
        url: '/products',
        icon: Package,
        key: 'products',
        permission: 'products.view',
    },
    {
        title: 'Categories',
        url: '/categories',
        icon: Tags,
        key: 'categories',
        permission: 'categories.view',
    },
    {
        title: 'Brands',
        url: '/brands',
        icon: Award,
        key: 'brands',
        permission: 'brands.view',
    },
    {
        title: 'Units',
        url: '/units',
        icon: Ruler,
        key: 'units',
        permission: 'units.view',
    },
    {
        title: 'Warehouses',
        url: '/warehouses',
        icon: Warehouse,
        key: 'warehouses',
        permission: 'warehouses.view',
    },
    {
        title: 'Discounts',
        url: '/discounts',
        icon: Percent,
        key: 'discounts',
        permission: 'products.view',
    },
];

const transactionsNavItems: NavItem[] = [
    {
        title: 'POS Sale',
        url: '/pos',
        icon: CreditCard,
        key: 'pos',
        permission: 'sales.create',
    },
    {
        title: 'Sales',
        url: '/sales',
        icon: List,
        key: 'sales',
        permission: 'sales.view',
    },
    {
        title: 'Sale Returns',
        url: '/sale-returns',
        icon: ArrowLeftRight,
        key: 'sale-returns',
        permission: 'sale-returns.view',
    },
    {
        title: 'Purchases',
        url: '/purchases',
        icon: ShoppingBag,
        key: 'purchases',
        permission: 'purchases.view',
    },
    {
        title: 'Purchase Returns',
        url: '/purchase-returns',
        icon: ArrowLeftRight,
        key: 'purchase-returns',
        permission: 'purchase-returns.view',
    },
    {
        title: 'Expenses',
        url: '/expenses',
        icon: Receipt,
        key: 'expenses',
        permission: 'expenses.view',
    },
    {
        title: 'Expense Categories',
        url: '/expense-categories',
        icon: FileText,
        key: 'expense-categories',
        permission: 'expense-categories.view',
    },
];

const peopleNavItems: NavItem[] = [
    {
        title: 'Customers',
        url: '/customers',
        icon: Users,
        key: 'customers',
        permission: 'customers.view',
    },
    {
        title: 'Suppliers',
        url: '/suppliers',
        icon: Truck,
        key: 'suppliers',
        permission: 'suppliers.view',
    },
];

const systemNavItems: NavItem[] = [
    {
        title: 'Reports',
        url: '/reports',
        icon: BarChart3,
        key: 'reports',
        permission: 'reports.view',
    },
    {
        title: 'Settings',
        url: '/settings',
        icon: Settings,
        key: 'settings',
    },
    {
        title: 'Users',
        url: '/users',
        icon: Users,
        key: 'users',
        permission: 'users.view',
    },
    {
        title: 'Roles & Permissions',
        url: '/roles',
        icon: Shield,
        key: 'roles',
        permission: 'roles.view',
    },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { url } = usePage();
    const { t } = useTranslation();
    const { hasPermission, hasAnyPermission } = usePermissions();
    const { logout } = useAuth();
    const [isLoggingOut, setIsLoggingOut] = useState(false);

    const isActive = (itemUrl: string) => {
        if (itemUrl === '/') {
            return url === '/';
        }
        return url.startsWith(itemUrl);
    };

    const filterNavItems = (items: NavItem[]): NavItem[] => {
        return items.filter((item) => {
            if (!item.permission && !item.permissions) {
                return true;
            }

            if (item.permission) {
                return hasPermission(item.permission);
            }
            if (item.permissions && item.permissions.length > 0) {
                return hasAnyPermission(item.permissions);
            }

            return false;
        });
    };

    const renderNavItems = (items: NavItem[]) => {
        const filteredItems = filterNavItems(items);

        if (filteredItems.length === 0) {
            return null;
        }

        return filteredItems.map((item) => {
            const active = isActive(item.url);
            return (
                <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={t(`navigation.${item.key}`)}
                        size="lg"
                        className={
                            active
                                ? 'bg-primary font-semibold text-primary-foreground shadow-sm hover:bg-primary/90'
                                : ''
                        }
                    >
                        <Link href={item.url}>
                            <item.icon
                                className={`size-5 ${active ? 'text-primary' : ''}`}
                            />
                            <span
                                className={`text-base ${active ? 'font-semibold text-primary' : ''}`}
                            >
                                {t(`navigation.${item.key}`)}
                            </span>
                        </Link>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            );
        });
    };

    return (
        <Sidebar collapsible="icon" {...props}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/">
                                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                    <Warehouse className="size-4" />
                                </div>
                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-semibold">
                                        {t('navigation.inventory')}
                                    </span>
                                    <span className="truncate text-xs">
                                        {t('navigation.dashboard')}
                                    </span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {/* Main */}
                {filterNavItems(mainNavItems).length > 0 && (
                    <SidebarGroup>
                        <SidebarGroupLabel>
                            {t('navigation.dashboard')}
                        </SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {renderNavItems(mainNavItems)}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                )}

                {/* Inventory */}
                {filterNavItems(inventoryNavItems).length > 0 && (
                    <SidebarGroup>
                        <SidebarGroupLabel>
                            {t('navigation.inventory')}
                        </SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {renderNavItems(inventoryNavItems)}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                )}

                {/* Transactions */}
                {filterNavItems(transactionsNavItems).length > 0 && (
                    <SidebarGroup>
                        <SidebarGroupLabel>
                            {t('navigation.sales')}
                        </SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {renderNavItems(transactionsNavItems)}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                )}

                {/* People */}
                {filterNavItems(peopleNavItems).length > 0 && (
                    <SidebarGroup>
                        <SidebarGroupLabel>
                            {t('navigation.customers')}
                        </SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {renderNavItems(peopleNavItems)}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                )}

                {/* System */}
                {filterNavItems(systemNavItems).length > 0 && (
                    <SidebarGroup>
                        <SidebarGroupLabel>
                            {t('navigation.settings')}
                        </SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {renderNavItems(systemNavItems)}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                )}
            </SidebarContent>

            <SidebarFooter className="space-y-3">
                <SidebarMenu>
                    {/* <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            tooltip={t('navigation.settings')}
                            size="lg"
                        >
                            <Link href="/settings">
                                <Settings className="size-5" />
                                <span className="text-base">
                                    {t('navigation.settings')}
                                </span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem> */}
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            tooltip={t('auth.logout')}
                            size="lg"
                            disabled={isLoggingOut}
                            onClick={async () => {
                                setIsLoggingOut(true);
                                try {
                                    await logout();
                                } catch (error) {
                                    console.error('Logout error:', error);
                                } finally {
                                    setIsLoggingOut(false);
                                    window.location.href = '/login';
                                }
                            }}
                            className="w-full cursor-pointer"
                        >
                            <LogOut className="size-5" />
                            <span className="text-base">
                                {isLoggingOut ? t('auth.logging_out') || 'Logging out...' : t('auth.logout')}
                            </span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}
