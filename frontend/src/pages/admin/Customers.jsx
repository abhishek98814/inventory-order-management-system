import AdminUsers from './Users';
import { ROLES } from '../../constants/roles';

export default function AdminCustomers() {
  return (
    <AdminUsers
      fixedRole={ROLES.CUSTOMER}
      title="Customers"
      subtitle="View customer accounts and manage their access."
    />
  );
}