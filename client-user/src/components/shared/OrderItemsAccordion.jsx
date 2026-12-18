import { useState } from 'react';
import { ChevronDown, Package } from 'lucide-react';

const money = (amount) => `Rp ${Number(amount || 0).toLocaleString('id-ID')}`;
const resolveImage = (image) => {
  if (Array.isArray(image)) return image[0] || '';
  if (typeof image === 'string') return image.split(',').map((value) => value.trim()).find(Boolean) || '';
  return '';
};

export default function OrderItemsAccordion({ items = [], renderDetails, ariaLabel = 'Daftar barang' }) {
  const [expandedItems, setExpandedItems] = useState(() => new Set());

  const toggleItem = (key) => {
    setExpandedItems((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="divide-y divide-[#DDE5EA]" aria-label={ariaLabel}>
      {items.map((item, index) => {
        const key = item.id || item.key || `order-item-${index}`;
        const expanded = expandedItems.has(key);
        const detailId = `order-item-detail-${String(key).replace(/[^a-zA-Z0-9_-]/g, '-')}`;
        return (
          <article key={key} className="py-3 first:pt-0 last:pb-0">
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={detailId}
              onClick={() => toggleItem(key)}
              className="flex min-h-16 w-full items-center gap-3 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F47321]"
            >
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#DDE5EA] bg-[#F8FAFC]">
                {resolveImage(item.image) ? <img src={resolveImage(item.image)} alt="" className="h-full w-full object-contain" loading="lazy" /> : <Package className="h-5 w-5 text-[#8EA8C3]" aria-hidden="true" />}
              </div>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-[#24333C]">{item.name || 'Produk'}</span>
                {item.subtitle ? <span className="mt-0.5 block truncate text-xs text-[#526470]">{item.subtitle}</span> : null}
                <span className="mt-0.5 block text-xs text-[#526470]">{item.quantity || 1} barang</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-sm font-bold text-[#24333C]">
                {money(item.total)}
                <ChevronDown className={`h-4 w-4 text-[#526470] transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
              </span>
            </button>
            {expanded ? <div id={detailId} className="ml-[4.25rem] mt-2 rounded-lg bg-[#F8FAFC] p-3 text-sm text-[#526470]">
              {renderDetails ? renderDetails(item.source, index) : <p>{money(item.unitPrice)} per barang</p>}
            </div> : null}
          </article>
        );
      })}
    </div>
  );
}
