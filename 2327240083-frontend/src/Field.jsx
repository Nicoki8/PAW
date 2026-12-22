export default function Field({ label, error, ...props }) {
  return (
    <label>
      {label}
      <input {...props} aria-invalid={!!error} />
      {error && <small className="error">{error}</small>}
    </label>
  );
}
