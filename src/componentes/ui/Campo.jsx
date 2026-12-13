export default function Campo({ nombre, label, error, ayuda, nota, children, ...props }) {
  const ayudaVisible = error ? null : ayuda
  const descripciones = [
    error && `${nombre}-error`,
    ayudaVisible && `${nombre}-ayuda`,
    nota && `${nombre}-nota`,
  ].filter(Boolean)
  const inputProps = {
    id: nombre,
    name: nombre,
    'aria-invalid': Boolean(error),
    'aria-describedby': descripciones.length ? descripciones.join(' ') : undefined,
    ...props,
  }
  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={nombre}>
        {label}
      </label>
      {children ? (
        children(inputProps)
      ) : (
        <input className={`form-control ${error ? 'is-invalid' : ''}`} {...inputProps} />
      )}{' '}
      {error && (
        <div className="field-error" id={`${nombre}-error`} aria-live="polite">
          {error}
        </div>
      )}
      {ayudaVisible && (
        <div className="field-help" id={`${nombre}-ayuda`}>
          {ayudaVisible}
        </div>
      )}
      {nota && (
        <div className="field-note" id={`${nombre}-nota`}>
          {nota}
        </div>
      )}
    </div>
  )
}
