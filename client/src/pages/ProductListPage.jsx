import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { listProductsApi, getCategoriesApi } from '../api/products.js';
import ProductCard from '../components/ProductCard.jsx';
import SearchBar from '../components/SearchBar.jsx';
import CategoryFilter from '../components/CategoryFilter.jsx';
import Pagination from '../components/Pagination.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import EmptyState from '../components/EmptyState.jsx';
import './ProductListPage.css';

const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name_asc', label: 'Name: A–Z' },
];

export default function ProductListPage() {
  // Browse state lives in the URL, not useState. That buys a working back
  // button, refresh-safe filters, and shareable links for free.
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'newest';
  const page = Number(params.get('page')) || 1;

  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    getCategoriesApi()
      .then((d) => setCategories(d.categories))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    listProductsApi({ q, category, page, sort }, { signal: controller.signal })
      .then(setData)
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [q, category, page, sort, reloadKey]);

  /** Writes one param and resets to page 1, since filtered results reflow. */
  const update = useCallback(
    (patch, { replace = false } = {}) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v) next.set(k, String(v));
            else next.delete(k);
          }
          if (!('page' in patch)) next.delete('page');
          return next;
        },
        { replace }
      );
    },
    [setParams]
  );

  const onSearch = useCallback(
    (value) => {
      // The first keystroke of a new search PUSHES, so Back returns to the
      // unfiltered list. Every keystroke after that replaces, so typing one word
      // doesn't stuff the history stack. Replacing on the first keystroke too
      // would overwrite the unfiltered entry and make Back leave the site.
      update({ q: value }, { replace: Boolean(q) });
    },
    [update, q]
  );

  const hasFilters = Boolean(q || category || sort !== 'newest');

  return (
    <div className="container page">
      <h1 className="page-title">Shop</h1>
      <p className="page-subtitle">Audio, wearables, peripherals, and desk gear.</p>

      <div className="browse-controls">
        <SearchBar value={q} onChange={onSearch} />
        <div className="browse-controls__sort">
          <label htmlFor="sort" className="sr-only">
            Sort by
          </label>
          <select
            id="sort"
            className="input"
            value={sort}
            onChange={(e) => update({ sort: e.target.value === 'newest' ? '' : e.target.value })}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="browse-filters">
        <CategoryFilter categories={categories} value={category} onChange={(c) => update({ category: c })} />
        {hasFilters && (
          <button type="button" className="btn btn--ghost" onClick={() => setParams({}, { replace: true })}>
            Clear filters
          </button>
        )}
      </div>

      <ErrorBanner message={error} onRetry={() => setReloadKey((k) => k + 1)} />

      {loading ? (
        <div className="product-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton product-skeleton" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No products found"
          message={
            hasFilters ? 'Try a different search term or category.' : 'The catalogue is empty — run `npm run seed`.'
          }
          action={
            hasFilters && (
              <button type="button" className="btn" onClick={() => setParams({})}>
                Clear filters
              </button>
            )
          }
        />
      ) : (
        <>
          <p className="browse-count">
            {data.total} {data.total === 1 ? 'product' : 'products'}
            {category && ` in ${category}`}
            {q && ` matching “${q}”`}
          </p>
          <div className="product-grid">
            {data.items.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={(n) => update({ page: n > 1 ? n : '' })} />
        </>
      )}
    </div>
  );
}
