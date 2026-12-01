import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LINKS = {
  customer: [
    { to: '/products', label: 'Products' },
    { to: '/cart', label: 'Cart' },
    { to: '/my-orders', label: 'My Orders' },
  ],
  wholesaler: [
    { to: '/manage-products', label: 'Products' },
    { to: '/customers', label: 'Customers' },
    { to: '/orders', label: 'Orders' },
  ],
  admin: [
    { to: '/manage-products', label: 'Products' },
    { to: '/customers', label: 'Customers' },
    { to: '/orders', label: 'Orders' },
    { to: '/users', label: 'Users' },
  ],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  // Falls back to an empty list if the role is unknown, so it never crashes
  const links = LINKS[user.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <strong>Inventory System</strong>
      {links.map((link) => (
        <Link key={link.to} to={link.to}>{link.label}</Link>
      ))}
      <span className="spacer" />
      <span>{user.name} ({user.role})</span>
      <button onClick={handleLogout}>Logout</button>
    </nav>
  );
}