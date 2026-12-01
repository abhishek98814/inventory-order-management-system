import { useQuery } from '@tanstack/react-query';
import { getProducts } from '../api/products';


export const useProducts = (params) =>
  useQuery({
    queryKey: ['products', params],
    queryFn: () => getProducts(params),
  });