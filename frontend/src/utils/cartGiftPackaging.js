export function updateGiftPackaging(items, itemKey, enabled, price) {
  const amount = Number(price);
  if (!Number.isFinite(amount) || amount < 0) return items;
  const target = items.find(item => item.key === itemKey);
  if (!target || target.isBundle) return items;
  const nextKey = `p_${target.productId}${target.variantId ? `_v_${target.variantId}` : ''}${enabled ? '_wrapped' : ''}`;
  const updated = { ...target, key: nextKey, giftWrap: enabled, giftWrapPrice: enabled ? amount : 0 };
  const matching = items.find(item => item.key !== itemKey && item.key === nextKey);
  if (matching) {
    return items.filter(item => item.key !== itemKey).map(item => item.key === nextKey
      ? { ...updated, quantity: matching.quantity + target.quantity } : item);
  }
  return items.map(item => item.key === itemKey ? updated : item);
}
