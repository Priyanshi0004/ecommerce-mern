import './QtyStepper.css';

export default function QtyStepper({ qty, max = 99, disabled = false, onChange }) {
  return (
    <div className="qty-stepper">
      <button
        type="button"
        className="qty-stepper__btn"
        onClick={() => onChange(qty - 1)}
        disabled={disabled || qty <= 1}
        aria-label="Decrease quantity"
      >
        −
      </button>
      <span className="qty-stepper__value" aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        className="qty-stepper__btn"
        onClick={() => onChange(qty + 1)}
        disabled={disabled || qty >= max}
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}
