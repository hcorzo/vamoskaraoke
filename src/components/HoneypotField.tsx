type HoneypotFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

export function HoneypotField({ value, onChange }: HoneypotFieldProps) {
  return (
    <div className="honeypot" aria-hidden="true">
      <label htmlFor="website">Website</label>
      <input
        id="website"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
