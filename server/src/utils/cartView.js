/**
 * The one canonical cart shape. Every cart endpoint returns exactly this, so the
 * client never recomputes totals — it just does setCart(res.cart). That removes
 * an entire class of client/server drift bugs, and keeps money arithmetic
 * server-side where prices come from the database rather than the request.
 *
 * Expects a Cart doc with `items.product` populated.
 */
export function buildCartView(cartDoc) {
  const items = (cartDoc?.items ?? [])
    // A product deleted after being added populates as null; without this the
    // cart 500s on `.priceCents` of null.
    .filter((item) => item.product)
    .map((item) => {
      const p = item.product;
      return {
        product: {
          _id: p._id,
          name: p.name,
          priceCents: p.priceCents,
          image: p.image,
          countInStock: p.countInStock,
          category: p.category,
        },
        qty: item.qty,
        lineTotalCents: p.priceCents * item.qty,
      };
    });

  return {
    items,
    subtotalCents: items.reduce((sum, i) => sum + i.lineTotalCents, 0),
    itemCount: items.reduce((sum, i) => sum + i.qty, 0),
  };
}
