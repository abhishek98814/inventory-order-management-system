import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'customer') return <Navigate to="/products" replace />;

  // Placeholder for admin and wholesaler until their pages are built
  return (
    <div className="card">
      <h2 className="text-xl font-semibold">Welcome, {user.name}</h2>
      <p>Your role: <strong>{user.role}</strong></p>
    </div>
  );
}