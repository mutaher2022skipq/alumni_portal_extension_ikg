const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/reverse'

export async function reverseGeocode(lat, lon) {
  const url = `${NOMINATIM_URL}?format=json&lat=${lat}&lon=${lon}&addressdetails=1`
  const res = await fetch(url, {
    headers: { 'User-Agent': 'ikGhar/1.0' },
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw new Error(`Nominatim returned ${res.status}`)
  const data = await res.json()
  if (!data || data.error) throw new Error(data?.error || 'No result')
  return data
}

export function formatAddress(data) {
  const addr = data.address || {}
  const parts = [addr.road, addr.suburb, addr.city || addr.town || addr.village || addr.municipality]
    .filter(Boolean)
  if (!parts.length) {
    return data.display_name?.split(',')[0]?.trim() || ''
  }
  return parts.join(', ')
}

export function extractCountry(addr) {
  return addr.country || null
}

export function extractCountryCode(addr) {
  return addr.country_code?.toUpperCase() || null
}

export function extractCity(addr) {
  return addr.city || addr.town || addr.village || addr.municipality || addr.county || null
}
