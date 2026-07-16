import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShoppingBag, Heart, ChefHat, Clock, Star, ArrowRight, Menu, X } from 'lucide-react'
import api from '../services/api'
import useOrders from '../hooks/useOrders'
import { BRAND_MOTTO } from '../constants'

const TEAL = '#00E0BA'
const PINK = '#FF3483'
const YELLOW = '#FFCF00'
const BASE = '#150A1C'

const howItWorks = [
  {
    icon: ChefHat,
    title: 'Cook with Love',
    desc: 'Whip up your signature dishes at home and list them on ikGhar. Set your price, portions, and delivery preferences.',
    color: TEAL,
  },
  {
    icon: ShoppingBag,
    title: 'Order with Ease',
    desc: 'Browse meals from your neighbours, place an order, and arrange pickup or delivery — all from your phone.',
    color: PINK,
  },
  {
    icon: Heart,
    title: 'Build Community',
    desc: 'Share food, swap recipes, and connect with the people who live right around you. Every meal brings us closer.',
    color: YELLOW,
  },
]

export default function Landing() {
  const navigate = useNavigate()
  const { placeOrder } = useOrders()
  const [meals, setMeals] = useState([])
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeTab, setActiveTab] = useState(0)

  useEffect(() => {
    api.get('/meals/').then(({ data }) => {
      setMeals(data.results || [])
    }).catch(() => {})
  }, [])

  const handleReserve = async (mealId) => {
    const result = await placeOrder(mealId, 1, 'SELF_PICKUP', null)
    if (result === true) {
      navigate('/orders')
    }
  }

  return (
    <div style={{ background: BASE, color: 'white', minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
      {/* Nav */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: BASE, borderBottom: '1px solid rgba(255,255,255,0.08)',
      }}>
        <div style={{
          maxWidth: 1200, margin: '0 auto', padding: '16px 24px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: `linear-gradient(135deg, ${TEAL}, ${PINK})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
            }}>ik</div>
            <span style={{ fontWeight: 700, fontSize: 18, letterSpacing: '-0.02em' }}>
              ikGhar
            </span>
          </div>

          {/* Desktop nav */}
          <div style={{ display: 'none', alignItems: 'center', gap: 32, '@media (min-width: 640px)': { display: 'flex' } }}>
            <a href="#how-it-works" style={{ color: '#999', textDecoration: 'none', fontSize: 14, fontWeight: 500 }}>How It Works</a>
            <a href="#meals" style={{ color: '#999', textDecoration: 'none', fontSize: 14, fontWeight: 500 }}>Meals</a>
            <button
              onClick={() => navigate('/login')}
              style={{
                padding: '10px 24px', borderRadius: 9999, border: 'none',
                fontWeight: 600, fontSize: 14, cursor: 'pointer',
                background: TEAL, color: BASE,
              }}
            >
              Sign In
            </button>
          </div>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', display: 'block', '@media (min-width: 640px)': { display: 'none' } }}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div style={{
            padding: '16px 24px 24px', display: 'flex', flexDirection: 'column', gap: 16,
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} style={{ color: '#999', textDecoration: 'none', fontSize: 14, fontWeight: 500 }}>How It Works</a>
            <a href="#meals" onClick={() => setMobileMenuOpen(false)} style={{ color: '#999', textDecoration: 'none', fontSize: 14, fontWeight: 500 }}>Meals</a>
            <button
              onClick={() => navigate('/login')}
              style={{
                padding: '10px 24px', borderRadius: 9999, border: 'none',
                fontWeight: 600, fontSize: 14, cursor: 'pointer',
                background: TEAL, color: BASE, width: '100%',
              }}
            >
              Sign In
            </button>
          </div>
        )}
      </nav>

      {/* Hero */}
      <section style={{
        maxWidth: 1200, margin: '0 auto', padding: '60px 24px 80px',
        display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center',
        gap: 32,
      }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '6px 16px', borderRadius: 9999,
          background: 'rgba(0,224,186,0.12)', color: TEAL,
          fontSize: 13, fontWeight: 600, letterSpacing: '0.02em',
        }}>
          <Star size={14} fill={TEAL} /> Hyperlocal Home Food
        </div>

        <h1 style={{
          fontFamily: '"Playfair Display", serif',
          fontSize: 'clamp(2.25rem, 7vw, 4rem)',
          fontWeight: 600, lineHeight: 1.1,
          background: `linear-gradient(135deg, ${TEAL}, ${PINK}, ${YELLOW})`,
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          maxWidth: 720, margin: 0,
        }}>
          {BRAND_MOTTO}
        </h1>

        <p style={{
          fontSize: 'clamp(1rem, 2.5vw, 1.2rem)',
          color: '#888', lineHeight: 1.6, maxWidth: 540, margin: 0,
        }}>
          Discover and share home-cooked meals with your neighbours.
          Real food, real people, real community.
        </p>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            onClick={() => document.getElementById('meals')?.scrollIntoView({ behavior: 'smooth' })}
            style={{
              padding: '14px 32px', borderRadius: 9999, border: 'none',
              fontWeight: 600, fontSize: 15, cursor: 'pointer',
              background: TEAL, color: BASE,
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            Explore Meals <ArrowRight size={18} />
          </button>
          <button
            onClick={() => navigate('/login')}
            style={{
              padding: '14px 32px', borderRadius: 9999, border: `1px solid rgba(255,255,255,0.2)`,
              fontWeight: 600, fontSize: 15, cursor: 'pointer',
              background: 'transparent', color: 'white',
            }}
          >
            Join Us
          </button>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" style={{
        background: '#1D0F24', padding: '80px 24px',
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <h2 style={{
            fontFamily: '"Playfair Display", serif',
            fontSize: 'clamp(1.75rem, 5vw, 2.5rem)',
            fontWeight: 600, textAlign: 'center', margin: '0 0 12px',
          }}>
            How It Works
          </h2>
          <p style={{
            textAlign: 'center', color: '#888', fontSize: 15,
            margin: '0 0 48px', maxWidth: 480, marginLeft: 'auto', marginRight: 'auto',
          }}>
            Three simple steps to start sharing home-cooked meals with your community.
          </p>

          {/* Tab switcher */}
          <div style={{
            display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 40,
          }}>
            {howItWorks.map((tab, i) => (
              <button
                key={i}
                onClick={() => setActiveTab(i)}
                style={{
                  padding: '10px 24px', borderRadius: 9999, border: 'none',
                  fontWeight: 600, fontSize: 14, cursor: 'pointer',
                  transition: 'all 0.2s',
                  background: activeTab === i ? tab.color : 'rgba(255,255,255,0.06)',
                  color: activeTab === i ? BASE : '#999',
                  display: 'flex', alignItems: 'center', gap: 8,
                }}
              >
                <tab.icon size={16} />
                {tab.title}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div style={{
            background: 'rgba(255,255,255,0.04)',
            borderRadius: 24, padding: '40px 32px',
            border: `1px solid ${howItWorks[activeTab].color}33`,
            textAlign: 'center',
          }}>
            {(() => {
              const TabIcon = howItWorks[activeTab].icon
              return (
                <>
                  <div style={{
                    width: 64, height: 64, borderRadius: 16,
                    background: `${howItWorks[activeTab].color}1A`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 20px',
                  }}>
                    <TabIcon size={32} color={howItWorks[activeTab].color} />
                  </div>
                  <h3 style={{
                    fontFamily: '"Playfair Display", serif',
                    fontSize: 24, fontWeight: 600, margin: '0 0 12px',
                  }}>
                    {howItWorks[activeTab].title}
                  </h3>
                  <p style={{ color: '#aaa', fontSize: 15, lineHeight: 1.7, maxWidth: 480, margin: '0 auto' }}>
                    {howItWorks[activeTab].desc}
                  </p>
                </>
              )
            })()}
          </div>
        </div>
      </section>

      {/* Featured Meals */}
      <section id="meals" style={{ padding: '80px 24px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <h2 style={{
            fontFamily: '"Playfair Display", serif',
            fontSize: 'clamp(1.75rem, 5vw, 2.5rem)',
            fontWeight: 600, textAlign: 'center', margin: '0 0 12px',
          }}>
            Today's Meals
          </h2>
          <p style={{
            textAlign: 'center', color: '#888', fontSize: 15,
            margin: '0 0 48px',
          }}>
            Freshly cooked and available near you.
          </p>

          {meals.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '60px 20px',
              color: '#666', fontSize: 15,
            }}>
              <Clock size={40} style={{ margin: '0 auto 16px', opacity: 0.4 }} />
              <p>No meals available right now. Check back soon!</p>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 24,
            }}>
              {meals.map((meal) => (
                <div
                  key={meal.id}
                  style={{
                    borderRadius: 20, overflow: 'hidden',
                    background: '#1D0F24', border: '1px solid rgba(255,255,255,0.06)',
                    transition: 'transform 0.2s',
                  }}
                >
                  <div style={{
                    height: 180, overflow: 'hidden',
                    background: '#2A1533',
                  }}>
                    {meal.image ? (
                      <img
                        src={meal.image}
                        alt={meal.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        loading="lazy"
                      />
                    ) : (
                      <div style={{
                        height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#555', fontSize: 13,
                      }}>
                        No Image
                      </div>
                    )}
                  </div>

                  <div style={{ padding: 20 }}>
                    <h3 style={{
                      fontFamily: '"Playfair Display", serif',
                      fontSize: 18, fontWeight: 600, margin: '0 0 6px',
                    }}>
                      {meal.title}
                    </h3>

                    {meal.chef?.username && (
                      <p style={{ fontSize: 13, color: '#888', margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <ChefHat size={14} /> by {meal.chef.username}
                      </p>
                    )}

                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                    }}>
                      <span style={{
                        fontSize: 20, fontWeight: 700, color: TEAL,
                      }}>
                        Rs {meal.price}
                      </span>

                      <button
                        onClick={() => handleReserve(meal.id)}
                        style={{
                          padding: '8px 20px', borderRadius: 9999, border: 'none',
                          fontWeight: 600, fontSize: 13, cursor: 'pointer',
                          background: PINK, color: 'white',
                          transition: 'opacity 0.2s',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Reserve
                      </button>
                    </div>

                    {meal.portions_available != null && (
                      <p style={{ fontSize: 12, color: '#666', margin: '8px 0 0' }}>
                        {meal.portions_available} portion{meal.portions_available !== 1 ? 's' : ''} available
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section style={{
        padding: '80px 24px',
        background: `linear-gradient(135deg, ${TEAL}15, ${PINK}15)`,
        textAlign: 'center',
      }}>
        <div style={{ maxWidth: 500, margin: '0 auto' }}>
          <h2 style={{
            fontFamily: '"Playfair Display", serif',
            fontSize: 'clamp(1.5rem, 4vw, 2rem)',
            fontWeight: 600, margin: '0 0 16px',
          }}>
            Ready to Share Your Cooking?
          </h2>
          <p style={{ color: '#888', fontSize: 15, margin: '0 0 32px' }}>
            Join ikGhar today and start sharing your home-cooked meals with neighbours.
          </p>
          <button
            onClick={() => navigate('/login')}
            style={{
              padding: '14px 36px', borderRadius: 9999, border: 'none',
              fontWeight: 600, fontSize: 15, cursor: 'pointer',
              background: TEAL, color: BASE,
            }}
          >
            Get Started
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid rgba(255,255,255,0.06)',
        padding: '40px 24px',
      }}>
        <div style={{
          maxWidth: 1100, margin: '0 auto',
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: `linear-gradient(135deg, ${TEAL}, ${PINK})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
            }}>ik</div>
            <span style={{ fontWeight: 600, fontSize: 15 }}>ikGhar</span>
          </div>
          <p style={{ color: '#555', fontSize: 13, margin: 0 }}>
            &copy; {new Date().getFullYear()} ikGhar. Real food, real community.
          </p>
        </div>
      </footer>
    </div>
  )
}
