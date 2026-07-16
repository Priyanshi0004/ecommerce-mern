import './Pagination.css';

export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;

  const nums = Array.from({ length: pages }, (_, i) => i + 1);

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
      >
        Previous
      </button>

      <ul className="pagination__pages">
        {nums.map((n) => (
          <li key={n}>
            <button
              type="button"
              className={`pagination__num${n === page ? ' pagination__num--active' : ''}`}
              onClick={() => onChange(n)}
              aria-current={n === page ? 'page' : undefined}
            >
              {n}
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
      >
        Next
      </button>
    </nav>
  );
}
