import './EmptyState.css';

export default function EmptyState({ title, message, action }) {
  return (
    <div className="empty-state card">
      <h2 className="empty-state__title">{title}</h2>
      {message && <p className="empty-state__message">{message}</p>}
      {action}
    </div>
  );
}
