import { forwardRef } from 'react'

const TextField = forwardRef(({
  value,
  onChange,
  placeholder,
  type = 'text',
  name,
  required,
  autoComplete,
  minLength,
  max,
  min,
  step,
  prefix,
  suffix,
  as: Component = 'input',
  children,
  className = '',
}, ref) => {
  const inputProps = { value, onChange, placeholder, required, autoComplete, minLength, max, min, step }
  if (Component === 'input') inputProps.type = type

  return (
    <div className={`flex items-center w-full bg-white border border-gray-200 rounded-xl shadow-sm focus-within:border-primary-green focus-within:ring-2 focus-within:ring-primary-green/15 transition-all ${className}`}>
      {prefix && (
        <span className="flex items-center pl-4 pr-2 text-gray-400 shrink-0 pointer-events-none [&>svg]:w-5 [&>svg]:h-5">
          {prefix}
        </span>
      )}
      <Component
        ref={ref}
        name={name}
        {...inputProps}
        className={`w-full bg-transparent border-none outline-none py-3 text-sm text-gray-900 placeholder-gray-400 ${prefix ? 'pl-0' : 'pl-4'} ${suffix ? 'pr-0' : 'pr-4'} ${Component === 'select' ? 'appearance-none' : ''}`}
      >
        {children}
      </Component>
      {suffix && (
        <span className="flex items-center pr-3 text-gray-400 shrink-0">
          {suffix}
        </span>
      )}
    </div>
  )
})

TextField.displayName = 'TextField'

export default TextField
