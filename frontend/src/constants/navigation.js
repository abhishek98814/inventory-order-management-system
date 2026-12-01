import { Boxes, ClipboardList, Package, ShoppingCart, UserCog, Users } from 'lucide-react';

export const NAV_ITEMS = {
  customer: [
    { to: '/products', label: 'Products', icon: Package },
    { to: '/cart', label: 'Cart', icon: ShoppingCart },
    { to: '/my-orders', label: 'My Orders', icon: ClipboardList },
  ],
  wholesaler: [
    { to: '/manage-products', label: 'Products', icon: Boxes },
    { to: '/customers', label: 'Customers', icon: Users },
    { to: '/orders', label: 'Orders', icon: ClipboardList },
  ],
  admin: [
    { to: '/manage-products', label: 'Products', icon: Boxes },
    { to: '/customers', label: 'Customers', icon: Users },
    { to: '/orders', label: 'Orders', icon: ClipboardList },
    { to: '/users', label: 'Users', icon: UserCog },
  ],
};