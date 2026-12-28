interface Props {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

export function Stepper({ label, value, min, max, onChange }: Props) {
  const set = (next: number) => onChange(Math.min(max, Math.max(min, next)))
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label="One less" disabled={value <= min} onClick={() => set(value - 1)}>
        −
      </button>
      <input
        aria-label={label}
        inputMode="numeric"
        value={value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => set(Number(e.target.value.replace(/\D/g, '')))}
      />
      <button type="button" aria-label="One more" disabled={value >= max} onClick={() => set(value + 1)}>
        +
      </button>
    </div>
  )
}
