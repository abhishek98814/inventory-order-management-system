import { LayoutDashboard, Package, ShoppingCart, ClipboardList, Boxes } from 'lucide-react';
import { ROLES } from './roles';

export const NAV_ITEMS = {
  [ROLES.CUSTOMER]: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/products', label: 'Products', icon: Package, group: 'Shop' },
    { to: '/cart', label: 'Cart', icon: ShoppingCart, group: 'Shop' },
    { to: '/orders', label: 'My Orders', icon: ClipboardList, group: 'Orders' },
  ],
  [ROLES.WHOLESALER]: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/wholesaler/products', label: 'Products', icon: Package, group: 'Catalog' },
    { to: '/wholesaler/orders', label: 'Orders', icon: ClipboardList, group: 'Sales' },
  ],
  [ROLES.ADMIN]: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/wholesaler/products', label: 'Products', icon: Boxes, group: 'Catalog' },
  ],
};