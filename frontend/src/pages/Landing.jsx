import React, { useState, useEffect } from "react";
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Utensils, Repeat, Wallet, MapPin, Clock, Star, Smartphone, Globe } from "lucide-react";
import api from '../services/api'
import useOrders from '../hooks/useOrders'
import useAuthStore from '../stores/authStore'

const listings = [
  { title: "Daal Chawal Thali", cook: "Rukhsana's Kitchen", area: "Gulberg", time: "Ready in 20 min", price: "Rs 280", type: "cash" },
  { title: "Karahi Gosht + Naan", cook: "Bilal's Home Deck", area: "DHA Phase 3", time: "Ready in 40 min", price: "3 credits", type: "credit" },
  { title: "Aloo Paratha (4 pcs)", cook: "Ammi's Tawa", area: "Model Town", time: "Ready now", price: "Swap for dessert", type: "swap" },
  { title: "Chicken Biryani (1 plate)", cook: "Ferozan's Deg", area: "Johar Town", time: "Ready in 30 min", price: "Rs 350", type: "cash" },
];

const typeStyles = {
  cash: { bg: "#E9FBF7", fg: "#007A65", label: "Cash" },
  credit: { bg: "#FFE9F2", fg: "#B0004F", label: "Credit" },
  swap: { bg: "#FFF6D9", fg: "#8A6800", label: "Swap" },
};

function TiffinMark({ className }) {
  const tiers = ["#00E0BA", "#FF3483", "#FFCF00", "#91008D"];
  return (
    <svg viewBox="0 0 220 320" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="60" y="40" width="100" height="10" rx="3" fill="#FFCF00" />
      <path d="M95 10 C95 25, 125 25, 125 10" stroke="#FFCF00" strokeWidth="6" strokeLinecap="round" />
      {tiers.map((color, i) => (
        <g key={i}>
          <rect x="50" y={58 + i * 62} width="120" height="56" rx="10" fill="#21102B" stroke={color} strokeOpacity="0.8" strokeWidth="1.5" />
          <rect x="50" y={58 + i * 62 + 50} width="120" height="8" fill="#150A1C" opacity="0.6" />
        </g>
      ))}
      <rect x="30" y="50" width="8" height="230" rx="4" fill="#91008D" opacity="0.7" />
      <rect x="182" y="50" width="8" height="230" rx="4" fill="#91008D" opacity="0.7" />
    </svg>
  );
}

function StepCard({ n, title, body }) {
  return (
    <div className="rounded-2xl p-6" style={{ background: "#FBF6FC", border: "1px solid #E4D2EA" }}>
      <div className="w-8 h-8 rounded-full flex items-center justify-center mb-4 text-sm font-semibold" style={{ background: "#150A1C", color: "#FFCF00" }}>
        {n}
      </div>
      <h3 className="font-semibold text-sm mb-2" style={{ color: "#150A1C" }}>{title}</h3>
      <p className="text-xs leading-relaxed" style={{ color: "#8A7B96" }}>{body}</p>
    </div>
  );
}

export default function IkgharLanding() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuthStore()
  const { placeOrder } = useOrders()
  const [tab, setTab] = useState("cash");
  const [meals, setMeals] = useState([])

  useEffect(() => {
    api.get('/meals/').then(({ data }) => {
      setMeals(data.results || [])
    }).catch(() => {})
  }, [])

  const handleReserve = async (mealId) => {
    if (!isAuthenticated) { navigate('/login'); return }
    const result = await placeOrder(mealId, 1, 'SELF_PICKUP', null)
    if (result === true) navigate('/orders')
  }

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", background: "#F7F3FA", color: "#150A1C" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Inter:wght@400;500;600;700&display=swap');
        .voice { font-family: 'Playfair Display', serif; }
        .btn-primary { transition: transform 0.15s ease, background 0.15s ease; }
        .btn-primary:hover { transform: translateY(-1px); }
        .btn-primary:active { transform: translateY(0px) scale(0.98); }
        .card-hover { transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .card-hover:hover { transform: translateY(-3px); }
        .tab-btn { transition: all 0.15s ease; }
      `}</style>

      {/* NAV */}
      <nav className="sticky top-0 z-30" style={{ background: "#150A1C", borderBottom: "1px solid #91008D33" }}>
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "#00E0BA" }}>
              <Utensils size={16} color="#150A1C" strokeWidth={2.5} />
            </div>
            <span className="voice text-xl" style={{ color: "#F5EFFA" }}>ikghar</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm" style={{ color: "#C9B8D6" }}>
            <a href="#browse" className="hover:text-white transition-colors">Browse meals</a>
            <a href="#how" className="hover:text-white transition-colors">How it works</a>
            <a href="#app" className="hover:text-white transition-colors">Get the app</a>
          </div>
            <button
            onClick={() => navigate('/login')}
            className="btn-primary text-sm font-medium px-5 py-2.5 rounded-full"
            style={{ background: "#00E0BA", color: "#0A2E27", cursor: 'pointer', border: 'none', minHeight: 44 }}
          >
            Sign in
          </button>
        </div>
      </nav>

      {/* HERO — overflow-hidden on a wrapper around the glows only, not the header itself */}
      <header style={{ background: "#150A1C" }} className="relative">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full" style={{ background: "radial-gradient(circle, #91008D55 0%, transparent 70%)" }} />
          <div className="absolute bottom-0 left-1/4 w-64 h-64 rounded-full" style={{ background: "radial-gradient(circle, #FF348322 0%, transparent 70%)" }} />
        </div>
        <div className="max-w-6xl mx-auto px-6 pt-16 pb-24 md:py-24 grid md:grid-cols-2 gap-8 md:gap-12 items-center relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full mb-6" style={{ background: "#21102B", color: "#7EE8D4", border: "1px solid #00E0BA33" }}>
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: "#00E0BA" }} />
              Home kitchens near you, live now
            </div>
            <h1 className="voice leading-[1.08] mb-6" style={{ fontSize: "clamp(2rem, 5vw, 3.4rem)", color: "#F5EFFA", fontWeight: 600 }}>
              Someone nearby<br />is cooking dinner<br />for two.
            </h1>
            <p className="text-base leading-relaxed mb-8 max-w-md" style={{ color: "#C9B8D6" }}>
              ikghar connects home cooks with neighbours who'd rather eat something
              made with care than order the usual. Pay cash, spend credits, or
              swap a dish for a dish.
            </p>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                onClick={() => document.getElementById('browse')?.scrollIntoView({ behavior: 'smooth' })}
                className="btn-primary flex items-center gap-2 px-6 py-3.5 rounded-full font-medium"
                style={{ background: "#00E0BA", color: "#0A2E27", cursor: 'pointer', border: 'none', minHeight: 48 }}
              >
                Browse today's meals <ArrowRight size={16} />
              </button>
              <button
                onClick={() => navigate('/login')}
                className="btn-primary flex items-center gap-2 px-6 py-3.5 rounded-full font-medium border"
                style={{ border: "1px solid #FF3483", color: "#F5EFFA", cursor: 'pointer', background: 'transparent', minHeight: 48 }}
              >
                Start cooking <Utensils size={15} />
              </button>
            </div>
            <div className="flex items-center gap-6 mt-8 md:mt-10 text-sm" style={{ color: "#8A7B96" }}>
              <div><span className="font-semibold" style={{ color: "#FFCF00" }}>1,200+</span> home kitchens</div>
              <div><span className="font-semibold" style={{ color: "#FFCF00" }}>4.8</span> average rating</div>
            </div>
          </div>
          <div className="hidden md:flex items-center justify-center p-4">
            <TiffinMark className="w-56 md:w-64 relative" />
          </div>
        </div>
      </header>

      {/* LISTINGS */}
      <section id="browse" className="max-w-6xl mx-auto px-6 py-20">
        <div className="flex items-end justify-between mb-2">
          <h2 className="voice" style={{ fontSize: "1.9rem", color: "#150A1C" }}>What's on the stove today</h2>
        </div>
        <p className="text-sm mb-8" style={{ color: "#6B5B78" }}>
          Real dishes from real kitchens, updated as they're cooked.
        </p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {(meals.length > 0 ? meals : listings).map((item, i) => {
            const isApi = meals.length > 0
            const title = isApi ? item.title : item.title
            const cook = isApi ? (item.chef?.username || 'Home Kitchen') : item.cook
            const area = isApi ? (item.chef?.area || 'Near you') : item.area
            const price = isApi ? `Rs ${item.price}` : item.price
            const type = isApi ? 'cash' : item.type
            const t = typeStyles[type]
            const mealId = isApi ? item.id : null

            return (
              <div key={i} className="card-hover rounded-2xl overflow-hidden" style={{ background: "#FFFFFF", border: "1px solid #E9DEEF" }}>
                <div className="h-32 flex items-center justify-center" style={{ background: "#F3EAF6" }}>
                  {isApi && item.image ? (
                    <img src={item.image} alt={title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Utensils size={28} color="#91008D" strokeWidth={1.5} />
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="font-semibold text-sm leading-snug" style={{ color: "#150A1C" }}>{title}</h3>
                    <span className="text-[10px] font-medium px-2 py-1 rounded-full whitespace-nowrap" style={{ background: t.bg, color: t.fg }}>{t.label}</span>
                  </div>
                  <p className="text-xs mb-3" style={{ color: "#8A7B96" }}>{cook}</p>
                  <div className="flex items-center gap-3 text-xs mb-3" style={{ color: "#8A7B96" }}>
                    <span className="flex items-center gap-1"><MapPin size={12} />{area}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs mb-4" style={{ color: "#8A7B96" }}>
                    <span className="flex items-center gap-1"><Clock size={12} />{item.time || 'Today'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm" style={{ color: "#150A1C" }}>{price}</span>
                    <button
                      onClick={() => mealId ? handleReserve(mealId) : navigate('/login')}
                      className="text-xs font-medium px-4 py-2 rounded-full"
                      style={{ background: "#150A1C", color: "#F5EFFA", cursor: 'pointer', border: 'none', minHeight: 44 }}
                    >
                      Reserve
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" style={{ background: "#EEE3F2" }} className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="voice mb-2" style={{ fontSize: "1.9rem", color: "#150A1C" }}>Three ways to eat well</h2>
          <p className="text-sm mb-12" style={{ color: "#6B5B78" }}>
            Choose however you'd rather pay — nothing about a home-cooked meal should feel rigid.
          </p>

          <div className="flex flex-wrap gap-2 sm:gap-3 mb-10">
            {[
              { id: "cash", label: "Pay cash", icon: Wallet, color: "#00E0BA" },
              { id: "credit", label: "Spend credits", icon: Star, color: "#FF3483" },
              { id: "swap", label: "Swap a dish", icon: Repeat, color: "#FFCF00" },
            ].map(({ id, label, icon: Icon, color }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className="tab-btn flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full text-sm font-medium"
                style={{
                  background: tab === id ? "#150A1C" : "transparent",
                  color: tab === id ? color : "#6B5B78",
                  border: tab === id ? "none" : "1px solid #D5C2DC",
                  cursor: 'pointer',
                  minHeight: 44,
                }}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {tab === "cash" && (
              <>
                <StepCard n="1" title="Find a dish nearby" body="Browse what's cooking within your area, sorted by distance and ready time." />
                <StepCard n="2" title="Reserve and pay" body="Pay directly through your wallet — no cash changes hands at pickup." />
                <StepCard n="3" title="Pick up warm" body="Walk over, grab your order, leave a rating. That's it." />
              </>
            )}
            {tab === "credit" && (
              <>
                <StepCard n="1" title="Top up your wallet" body="Load food credits once, spend them across any kitchen on ikghar." />
                <StepCard n="2" title="Order without re-paying" body="Credits deduct instantly — faster checkout than entering payment details each time." />
                <StepCard n="3" title="Track your balance" body="See exactly what's left and top up whenever it runs low." />
              </>
            )}
            {tab === "swap" && (
              <>
                <StepCard n="1" title="Offer what you've cooked" body="List a dish you made today that you're willing to trade." />
                <StepCard n="2" title="Match with a neighbour" body="Find someone offering something you'd rather eat, and propose a swap." />
                <StepCard n="3" title="Trade at pickup" body="Meet, exchange dishes, no money involved at all." />
              </>
            )}
          </div>
        </div>
      </section>

      {/* APP CTA */}
      <section id="app" style={{ background: "#150A1C" }} className="py-20 relative">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-80 h-80 rounded-full" style={{ background: "radial-gradient(circle, #FFCF0022 0%, transparent 70%)" }} />
        </div>
        <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-2 gap-8 md:gap-12 items-center relative z-10">
          <div>
            <h2 className="voice mb-4" style={{ fontSize: "2rem", color: "#F5EFFA" }}>
              Carry the kitchen<br />in your pocket.
            </h2>
            <p className="text-sm mb-8 max-w-sm" style={{ color: "#C9B8D6" }}>
              Same listings, same wallet, same neighbours — on web or as a native app.
              Get notified the moment something good is ready near you.
            </p>
            <div className="flex flex-wrap gap-4">
              <a
                href="/apk/ikghar.apk"
                download="ikghar.apk"
                className="btn-primary flex items-center gap-3 px-5 py-3 rounded-xl"
                style={{ background: "#21102B", border: "1px solid #91008D55", textDecoration: 'none' }}
              >
                <Smartphone size={20} color="#00E0BA" />
                <div className="text-left">
                  <div className="text-[10px]" style={{ color: "#8A7B96" }}>Download for</div>
                  <div className="text-sm font-medium" style={{ color: "#F5EFFA" }}>Android</div>
                </div>
              </a>
              <button
                onClick={() => navigate('/feed')}
                className="btn-primary flex items-center gap-3 px-5 py-3 rounded-xl"
                style={{ background: "#21102B", border: "1px solid #91008D55", cursor: 'pointer', minHeight: 48 }}
              >
                <Globe size={20} color="#FF3483" />
                <div className="text-left">
                  <div className="text-[10px]" style={{ color: "#8A7B96" }}>Continue on</div>
                  <div className="text-sm font-medium" style={{ color: "#F5EFFA" }}>Web</div>
                </div>
              </button>
            </div>
          </div>
          <div className="flex justify-center">
            <div className="w-56 h-[420px] rounded-[2.5rem] p-3" style={{ background: "#21102B", border: "1px solid #91008D55" }}>
              <div className="w-full h-full rounded-[2rem] overflow-hidden" style={{ background: "#F7F3FA" }}>
                <div className="p-4">
                  <div className="text-[10px] mb-3" style={{ color: "#8A7B96" }}>Today, 6:40 PM</div>
                  <div className="rounded-xl p-3 mb-2" style={{ background: "#FFFFFF", border: "1px solid #E9DEEF" }}>
                    <div className="text-xs font-semibold mb-1">Karahi Gosht + Naan</div>
                    <div className="text-[10px]" style={{ color: "#B0004F" }}>Bilal's Home Deck · 3 credits</div>
                  </div>
                  <div className="rounded-xl p-3" style={{ background: "#FFFFFF", border: "1px solid #E9DEEF" }}>
                    <div className="text-xs font-semibold mb-1">Aloo Paratha (4 pcs)</div>
                    <div className="text-[10px]" style={{ color: "#8A6800" }}>Ammi's Tawa · Swap</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-10" style={{ background: "#0D0512" }}>
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="voice text-sm" style={{ color: "#8A7B96" }}>ikghar &copy; 2026</span>
          <div className="flex gap-6 text-xs" style={{ color: "#8A7B96" }}>
            <a href="#" className="hover:text-white transition-colors">About</a>
            <a href="#" className="hover:text-white transition-colors">Safety</a>
            <a href="#" className="hover:text-white transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
