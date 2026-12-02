export const ROLES = {
  ADMIN: 'admin',
  WHOLESALER: 'wholesaler',
  CUSTOMER: 'customer',
};

export const STAFF_ROLES = [ROLES.ADMIN, ROLES.WHOLESALER];

export const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'cancelled'];

export const HOME_BY_ROLE = {
  [ROLES.CUSTOMER]: '/products',
  [ROLES.WHOLESALER]: '/manage-products',
  // [ROLES.ADMIN]: '/manage-products',
   [ROLES.ADMIN]: '/overview',
};