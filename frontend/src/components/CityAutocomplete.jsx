import { useState, useEffect, useRef } from 'react'
import api from '../services/api'

export default function CityAutocomplete({ value, onChange, placeholder = 'Search city...', required, countryId }) {
  const [query, setQuery] = useState(value ? '' : '')
  const [suggestions, setSuggestions] = useState([])
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const timerRef = useRef(null)
  const wrapperRef = useRef(null)

  useEffect(() => {
    setQuery(value ? value.name || '' : '')
  }, [value])

  useEffect(() => {
    const handleClick = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const fetchCities = (q) => {
    if (!q || q.length < 1) { setSuggestions([]); setIsOpen(false); return }
    setLoading(true)
    const params = `q=${encodeURIComponent(q)}${countryId ? `&country_id=${countryId}` : ''}`
    api.get(`/users/cities/?${params}`)
      .then(({ data }) => { setSuggestions(data); setIsOpen(data.length > 0); setLoading(false) })
      .catch(() => setLoading(false))
  }

  const handleInput = (val) => {
    setQuery(val)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => fetchCities(val), 300)
  }

  const select = (city) => {
    onChange(city)
    setQuery(city.name)
    setIsOpen(false)
  }

  const clear = () => {
    onChange(null)
    setQuery('')
    setIsOpen(false)
  }

  return (
    <div className="relative" ref={wrapperRef}>
      <div className="relative">
        <input
          value={query}
          onChange={(e) => handleInput(e.target.value)}
          onFocus={() => query && fetchCities(query)}
          placeholder={placeholder}
          className="input"
          autoComplete="off"
        />
        {value && !query && (
          <button type="button" onClick={clear} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
        {loading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-gray-200 border-t-primary-green rounded-full animate-spin" />
        )}
      </div>
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl max-h-48 overflow-y-auto">
          {suggestions.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => select(c)}
              className={`w-full text-left px-4 py-2.5 text-sm hover:bg-primary-green/5 transition-colors ${
                value?.id === c.id ? 'bg-primary-green/10 font-semibold text-primary-green' : 'text-gray-700'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}