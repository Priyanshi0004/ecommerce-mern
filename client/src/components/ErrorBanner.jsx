import './ErrorBanner.css';

export default function ErrorBanner({ message, details, onRetry }) {
  if (!message) return null;
  return (
    <div className="error-banner" role="alert">
      <div className="error-banner__body">
        <strong>{message}</strong>
        {details?.length > 0 && (
          <ul className="error-banner__details">
            {details.map((d, i) => (
              <li key={i}>{d.path ? `${d.path}: ${d.message}` : d.message}</li>
            ))}
          </ul>
        )}
      </div>
      {onRetry && (
        <button type="button" className="btn btn--secondary" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
