import { useQuery } from '@tanstack/react-query';
import { getAdminStats } from '../api/admin';

export const useAdminStats = () =>
  useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: getAdminStats,
  });