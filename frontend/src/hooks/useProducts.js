import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adjustStock,
  deleteProduct,
  getProduct,
  getProducts,
  getStockHistory,
  setProductActive,
} from '../api/products';

// keepPreviousData keeps the old rows on screen while the next page loads
export const useProducts = (params) =>
  useQuery({
    queryKey: ['products', 'list', params],
    queryFn: () => getProducts(params),
    placeholderData: keepPreviousData,
  });

// One product with its full image gallery. Only runs when an id is given.
export const useProduct = (id) =>
  useQuery({
    queryKey: ['products', 'detail', id],
    queryFn: () => getProduct(id),
    enabled: Boolean(id),
  });

export const useStockHistory = (id, params) =>
  useQuery({
    queryKey: ['products', 'history', id, params],
    queryFn: () => getStockHistory(id, params),
    enabled: Boolean(id), // only fetch while the dialog is open
  });

// Any product change also changes the admin numbers, so both are refreshed
const useProductMutation = (mutationFn) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
};

export const useAdjustStock = () =>
  useProductMutation(({ id, change }) => adjustStock(id, change));
export const useDeactivateProduct = () => useProductMutation(deleteProduct);
export const useSetProductActive = () =>
  useProductMutation(({ id, isActive }) => setProductActive(id, isActive));