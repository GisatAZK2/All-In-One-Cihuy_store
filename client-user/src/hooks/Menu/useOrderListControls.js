import { useMemo, useState } from 'react';

const normalize = (value) => String(value ?? '').toLocaleLowerCase('id-ID').trim();

const searchableOrderText = (order) => [
  order.id,
  order.status,
  order.payment_method,
  order.pickup_method,
  order.seller_name,
  order.store_name,
  order.seller_full_address,
  ...(order.order_items || []).flatMap((item) => [item.product_name, item.name, item.product?.name, item.variant_name]),
].map(normalize).join(' ');

const matchesPeriod = (order, filter) => {
  if (filter === 'all') return true;
  const timestamp = new Date(order.created_at).getTime();
  if (!Number.isFinite(timestamp)) return false;
  const age = Date.now() - timestamp;
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;
  const ninetyDays = 90 * 24 * 60 * 60 * 1000;
  if (filter === 'last30') return age >= 0 && age <= thirtyDays;
  if (filter === 'days31to90') return age > thirtyDays && age <= ninetyDays;
  if (filter === 'older90') return age > ninetyDays;
  return true;
};

export function useOrderListControls(orders, { filterMode = 'status', pageSize = 10 } = {}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  const filteredOrders = useMemo(() => {
    const search = normalize(query);
    return orders.filter((order) => {
      if (search && !searchableOrderText(order).includes(search)) return false;
      if (filterMode === 'period') return matchesPeriod(order, filter);
      return filter === 'all' || normalize(order.status) === normalize(filter);
    });
  }, [orders, query, filter, filterMode]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageOrders = useMemo(
    () => filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredOrders, currentPage, pageSize]
  );

  const updateQuery = (value) => {
    setQuery(value);
    setPage(1);
  };
  const updateFilter = (value) => {
    setFilter(value);
    setPage(1);
  };
  const changePage = (value) => setPage(Math.max(1, Math.min(value, totalPages)));
  const clear = () => {
    setQuery('');
    setFilter('all');
    setPage(1);
  };

  return {
    query,
    filter,
    filteredOrders,
    pageOrders,
    currentPage,
    totalPages,
    setQuery: updateQuery,
    setFilter: updateFilter,
    setPage: changePage,
    clear,
  };
}
