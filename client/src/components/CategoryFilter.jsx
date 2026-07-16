import './CategoryFilter.css';

export default function CategoryFilter({ categories, value, onChange }) {
  return (
    <div className="category-filter" role="group" aria-label="Filter by category">
      <button
        type="button"
        className={`chip${!value ? ' chip--active' : ''}`}
        onClick={() => onChange('')}
        aria-pressed={!value}
      >
        All
      </button>
      {categories.map((c) => (
        <button
          key={c}
          type="button"
          className={`chip${value === c ? ' chip--active' : ''}`}
          onClick={() => onChange(value === c ? '' : c)}
          aria-pressed={value === c}
        >
          {c}
        </button>
      ))}
    </div>
  );
}
