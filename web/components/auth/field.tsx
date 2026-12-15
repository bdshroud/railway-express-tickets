export const authInputClasses =
  "mt-2 h-12 w-full border border-navy/20 bg-cloud px-3.5 text-base text-navy outline-none transition-colors placeholder:text-navy/65 focus:border-blue focus:bg-white focus:ring-2 focus:ring-blue/15"

export const authInputErrorClasses =
  "border-red-400 focus:border-red-500 focus:ring-red-500/10"

export function AuthField({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-navy">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-navy/65">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
