// import { useQuery } from '@tanstack/react-query';
// import { getAdminStats } from '../api/admin';

// export const useAdminStats = () =>
//   useQuery({
//     queryKey: ['admin', 'stats'],
//     queryFn: getAdminStats,
//   });

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createAdminUser,
  getAdminProducts,
  getAdminStats,   
  getAdminUsers,
  updateUserRole,
  updateUserStatus,
} from '../api/admin';

export const useAdminStats = () =>
  useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: getAdminStats,
  });

export const useAdminUsers = (params) =>
  useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: () => getAdminUsers(params),
    placeholderData: keepPreviousData,
  });

export const useAdminProducts = (params) =>
  useQuery({
    queryKey: ['admin', 'products', params],
    queryFn: () => getAdminProducts(params),
    placeholderData: keepPreviousData,
  });

// Any admin change can alter the overview numbers, so everything under "admin" is refreshed
const useAdminMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['admin'] }),
  });
};

export const useCreateUser = () => useAdminMutation(createAdminUser);
export const useUpdateUserRole = () =>
  useAdminMutation(({ id, role }) => updateUserRole(id, role));
export const useUpdateUserStatus = () =>
  useAdminMutation(({ id, status }) => updateUserStatus(id, status));