import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function useLogout() {
  const { logout } = useAuth();
  const { clear } = useCart();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return () => {
    logout(); 
    clear?.();
    navigate('/login', { replace: true });
    queryClient.clear(); 
  };
}