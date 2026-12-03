import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cancelOrder,
  getMyOrders,
  getOrder,
  getOrders,
  placeOrder,
  updateOrderStatus,
} from '../api/orders';

export const useMyOrders = (params) =>
  useQuery({
    queryKey: ['orders', 'mine', params],
    queryFn: () => getMyOrders(params),
    placeholderData: keepPreviousData,
  });

export const useOrders = (params) =>
  useQuery({
    queryKey: ['orders', 'all', params],
    queryFn: () => getOrders(params),
    placeholderData: keepPreviousData,
  });

export const useOrder = (id) =>
  useQuery({
    queryKey: ['orders', 'detail', id],
    queryFn: () => getOrder(id),
    enabled: Boolean(id), // only fetch while the dialog is open
  });

// An order changes stock (products) and the admin numbers too, so refresh all three
const useOrderMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      ['orders', 'products', 'admin'].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      );
    },
  });
};

export const usePlaceOrder = () => useOrderMutation(placeOrder);
export const useCancelOrder = () => useOrderMutation(cancelOrder);
export const useUpdateOrderStatus = () =>
  useOrderMutation(({ id, status }) => updateOrderStatus(id, status));