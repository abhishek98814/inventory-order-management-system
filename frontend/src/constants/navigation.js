import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Package,
  ShoppingCart,
  UserCog,
  Users,
} from 'lucide-react';
import { ROLES } from './roles';

// Every `to` must match a <Route path> in App.jsx.
// `group` becomes a small heading in the sidebar.
export const NAV_ITEMS = {
  [ROLES.CUSTOMER]: [
    { to: '/products', label: 'Products', icon: Package, group: 'Shop' },
    { to: '/cart', label: 'Cart', icon: ShoppingCart, group: 'Shop' },
    { to: '/my-orders', label: 'My Orders', icon: ClipboardList, group: 'Orders' },
  ],
  [ROLES.WHOLESALER]: [
    { to: '/manage-products', label: 'Products', icon: Boxes, group: 'Catalogue' },
    { to: '/orders', label: 'Orders', icon: ClipboardList, group: 'Sales' },
    { to: '/customers', label: 'Customers', icon: Users, group: 'Sales' },
  ],
  [ROLES.ADMIN]: [
    { to: '/overview', label: 'Overview', icon: LayoutDashboard, group: 'Admin' },
    { to: '/users', label: 'Users', icon: UserCog, group: 'Admin' },
    { to: '/manage-products', label: 'Products', icon: Boxes, group: 'Catalogue' },
    { to: '/orders', label: 'Orders', icon: ClipboardList, group: 'Sales' },
    { to: '/customers', label: 'Customers', icon: Users, group: 'Sales' },
  ],
};