# Function and trigger audit

Scope: `database function cihuyy.txt` supplied with the request, the supplied
schema excerpt, the two trigger screenshots, and application call sites in
`backend-admin/api/models`. The SQL documents are references from an existing
PostgreSQL database, not executable project migrations. PostgreSQL-only
functions and triggers cannot run unchanged on MySQL or SQLite.

## Consolidated in the application

| Supplied function(s) | Finding | Current implementation |
| --- | --- | --- |
| `decrease_product_stock`, `decrement_stock`; `decrease_variant_stock`, `decrement_variant_stock`; `increase_*`, `increment_*` | Same four atomic stock operations use multiple names and slightly different errors. | `ProductModel.changeStock` is the shared Knex implementation. It validates a positive integer and decrements with a stock predicate in the same update. Supabase still calls its RPC adapter and now fails closed if that RPC is missing; it no longer falls back to a read/modify/write update. |
| Three `checkout_atomic` versions | Competing implementations have different discount, payment, and result behavior. Choosing one SQL body silently would change checkout semantics. | `OrderModel.checkoutAtomic` is the application implementation for SQL providers. Supabase keeps its existing RPC adapter pending an explicit database rollout that selects and replaces the deployed function. |
| `increment_terjual` | Row loop duplicates app aggregation. | `OrderModel.incrementTerjual` aggregates quantities before updating products for SQL providers. Supabase retains the RPC adapter. |
| `delete_user_cascade` | Database function deletes only carts, while application deletion removes dependent chats, ratings, orders, finance, and follows transactionally. | `UserModel.deleteCascade` remains the full application path for SQL providers. Supabase retains its RPC adapter until its function is replaced with equivalent cleanup semantics. |
| `cleanup_unverified_user` | Supplied SQL only deletes seller and user rows; application cleanup also removes associated balances and carts. | `UserModel.cleanupUnverifiedByEmail` is the SQL-provider path. Supabase retains the RPC adapter pending rollout of matching cleanup. |

## PostgreSQL-specific or policy-dependent

- `check_event_stock` and `check_flash_stock` are trigger guards. Checkout
  validates stock while applying the purchase; the trigger screenshots show
  additional database-side stock restoration and product variant aggregation.
- `delete_user_keep_orders` differs from cascade deletion by anonymizing orders.
  It must stay a separate operation until account-retention policy says when to
  use it.
- `restore_stock_on_event_delete`, `update_product_stock`, and
  `update_seller_daily_stats` encode trigger behavior and must be migrated into
  application workflows before claiming equivalent behavior on MySQL/SQLite.
- `notify_new_message` depends on `pg_notify`; the Node WebSocket chat is the
  cross-provider notification path. PostgreSQL LISTEN/NOTIFY is not portable.

The project migration runner does not install the supplied functions or
triggers. Their deployment state in a remote database was not inspected or
changed. The database screenshots are treated as examples of extensions and
trigger configuration; PostgreSQL service extensions must be enabled by the
database owner where supported.
