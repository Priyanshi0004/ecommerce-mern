import { useEffect, useState } from 'react';
import './SearchBar.css';

/**
 * Debounced so typing "headphones" writes to the URL once, not ten times —
 * otherwise one word stuffs the history stack and fires ten requests.
 */
export default function SearchBar({ value, onChange, delay = 300 }) {
  const [text, setText] = useState(value);

  // Keep in sync when the URL changes from elsewhere (back button, clear filters).
  useEffect(() => setText(value), [value]);

  useEffect(() => {
    if (text === value) return;
    const t = setTimeout(() => onChange(text), delay);
    return () => clearTimeout(t);
  }, [text, value, onChange, delay]);

  return (
    <div className="search-bar">
      <label htmlFor="product-search" className="sr-only">
        Search products
      </label>
      <input
        id="product-search"
        type="search"
        className="input search-bar__input"
        placeholder="Search products…"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
    </div>
  );
}
