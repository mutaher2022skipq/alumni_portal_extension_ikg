import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useMealsStore from '../stores/mealsStore'
import { useToast } from '../components/Toast'
import TextField from '../components/TextField'

const PRICING_TYPES = [
  { value: 'CASH', label: 'Cash (PKR)', desc: 'Sell for money', icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
  { value: 'CREDIT', label: 'Credits', desc: 'Earn food credits', icon: 'M12 6v6m0 0v6m0-6h6m-6 0H6' },
  { value: 'SWAP', label: 'Swap', desc: 'Trade dishes', icon: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4' },
]

export default function CreateMealPage() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    title: '',
    description: '',
    pricing_mode: 'CASH',
    price: '',
    portions_available: 1,
    is_preorder: false,
    available_at: '',
    wanted_in_exchange: '',
  })
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const { createMeal, loading, error } = useMealsStore()
  const navigate = useNavigate()
  const toast = useToast()

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5 MB.')
      e.target.value = ''
      return
    }
    setImage(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const isSwap = form.pricing_mode === 'SWAP'
  const currentPricing = PRICING_TYPES.find(p => p.value === form.pricing_mode)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const payload = new FormData()
    Object.entries(form).forEach(([key, value]) => {
      if (key === 'available_at' && !form.is_preorder) return
      if (key === 'price' && isSwap) return
      if (key === 'wanted_in_exchange' && !isSwap) return
      payload.append(key, value)
    })
    if (image) payload.append('image', image)
    const success = await createMeal(payload)
    if (success) {
      toast.success('Meal published successfully!')
      navigate('/feed')
    }
  }

  const canProceed = () => {
    if (step === 1) return form.title && form.description
    if (step === 2) return isSwap ? form.wanted_in_exchange : form.price
    return true
  }

  return (
    <div className="max-w-xl mx-auto animate-fade-up">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-600">Your Kitchen</p>
        <h1 className="text-2xl font-bold text-primary-green">Create Listing</h1>
      </div>

      <div className="flex gap-2 mb-6" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={3}>
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex-1 flex items-center">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold transition-all ${
              s < step ? 'bg-primary-green text-white' :
              s === step ? 'bg-primary-green text-white shadow-md' :
              'bg-gray-200 text-gray-400'
            }`}>
              {s < step ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              ) : s}
            </div>
            {s < 3 && (
              <div className={`flex-1 h-0.5 mx-2 transition-all ${s < step ? 'bg-primary-green' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
        {error && (
          <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl flex items-center gap-2 border border-red-100">
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        {/* Step 1: Details */}
        {step === 1 && (
          <div className="space-y-4 animate-slide-up">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Meal Name</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                placeholder="e.g. Homemade Chicken Biryani"
                className="input"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Meal Photo <span className="font-normal text-gray-400">(optional)</span>
              </label>
              <div className="relative border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-primary-green/50 transition-colors group">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                {imagePreview ? (
                  <div className="relative">
                    <img src={imagePreview} alt="Meal preview" className="h-40 w-full rounded-lg object-cover" />
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setImage(null); setImagePreview('') }}
                      className="absolute top-2 right-2 w-8 h-8 bg-black/50 text-white rounded-full flex items-center justify-center hover:bg-black/70 transition-colors"
                    >
                      &times;
                    </button>
                  </div>
                ) : (
                  <div className="py-4">
                    <svg className="w-10 h-10 mx-auto text-gray-300 group-hover:text-primary-green transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p className="text-sm text-gray-400 mt-2">Click to upload a photo</p>
                    <p className="text-xs text-gray-300 mt-1">JPEG, PNG, or WebP - max 5 MB</p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                required
                rows={3}
                placeholder="Ingredients, portion size, special notes..."
                className="input resize-none"
              />
            </div>
          </div>
        )}

        {/* Step 2: Type & Price */}
        {step === 2 && (
          <div className="space-y-4 animate-slide-up">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">Listing Type</label>
              <div className="grid grid-cols-3 gap-2">
                {PRICING_TYPES.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm({ ...form, pricing_mode: opt.value })}
                    className={`p-3 rounded-xl border-2 text-center transition-all active:scale-95 ${
                      form.pricing_mode === opt.value
                        ? 'border-primary-green bg-primary-green/5 shadow-sm'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <svg className={`w-5 h-5 mx-auto mb-1 ${form.pricing_mode === opt.value ? 'text-primary-green' : 'text-gray-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={opt.icon} />
                    </svg>
                    <span className={`text-xs font-semibold ${form.pricing_mode === opt.value ? 'text-primary-green' : 'text-gray-600'}`}>{opt.label}</span>
                    <span className="block text-[10px] text-gray-400 mt-0.5">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {isSwap ? (
              <div className="p-4 bg-gradient-to-br from-primary-green/5 to-primary-green/10 rounded-xl border border-primary-green/20 animate-scale-in">
                <label className="block text-sm font-medium text-primary-green-dark mb-1.5">
                  What do you want in exchange?
                </label>
                <textarea
                  name="wanted_in_exchange"
                  value={form.wanted_in_exchange}
                  onChange={handleChange}
                  required
                  rows={2}
                  placeholder="e.g. 2 portions of kebab, or a homemade dessert"
                  className="input bg-white border-primary-green/20 focus:ring-2 focus:ring-primary-green focus:border-primary-green"
                />
                <p className="text-xs text-primary-green mt-1.5 flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Describe what you'd like to receive in return
                </p>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Price {form.pricing_mode === 'CASH' ? '(PKR)' : '(Credits)'}
                </label>
                <TextField
                  name="price"
                  type="number"
                  min="1"
                  max="100000"
                  value={form.price}
                  onChange={handleChange}
                  required
                  placeholder={form.pricing_mode === 'CASH' ? 'e.g. 350' : 'e.g. 3'}
                  prefix={
                    <span className="text-gray-400 font-medium text-sm">{form.pricing_mode === 'CASH' ? 'Rs' : 'Cr'}</span>
                  }
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Portions Available</label>
              <input
                name="portions_available"
                type="number"
                min="1"
                value={form.portions_available}
                onChange={handleChange}
                className="input"
              />
            </div>
          </div>
        )}

        {/* Step 3: Extras */}
        {step === 3 && (
          <div className="space-y-4 animate-slide-up">
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
              <div className="flex items-center gap-3">
                <input
                  name="is_preorder"
                  type="checkbox"
                  checked={form.is_preorder}
                  onChange={handleChange}
                  className="w-5 h-5 text-primary-green rounded border-gray-300 focus:ring-primary-green"
                />
                <div>
                  <label className="text-sm font-medium text-gray-700">Pre-order</label>
                  <p className="text-xs text-gray-500">Meal will be available at a later time</p>
                </div>
              </div>
            </div>

            {form.is_preorder && (
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 animate-slide-up">
                <label className="block text-sm font-medium text-amber-800 mb-1.5">Available At</label>
                <input
                  name="available_at"
                  type="datetime-local"
                  value={form.available_at}
                  onChange={handleChange}
                  required
                  className="input bg-white border-amber-200 focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>
            )}

            {isSwap && form.wanted_in_exchange && (
              <div className="p-4 bg-primary-green/5 rounded-xl border border-primary-green/20">
                <p className="text-xs font-semibold text-primary-green uppercase tracking-wider">Swap Summary</p>
                <p className="text-sm text-primary-green-dark mt-1">
                  You'll accept: <span className="font-semibold">{form.wanted_in_exchange}</span>
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="px-5 py-3 border border-gray-200 text-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-all"
            >
              Back
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/feed')}
              className="px-5 py-3 border border-gray-200 text-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="flex-1 py-3 bg-primary-green text-white rounded-xl font-semibold hover:bg-primary-green-dark disabled:opacity-40 transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98]"
            >
              Continue
            </button>
          ) : (
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 bg-primary-green text-white rounded-xl font-semibold hover:bg-primary-green-dark disabled:opacity-50 transition-all shadow-lg shadow-primary-green/20 active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isSwap ? 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4' : 'M5 13l4 4L19 7'} />
                  </svg>
                  {isSwap ? 'List for Swap' : 'Publish Meal'}
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}