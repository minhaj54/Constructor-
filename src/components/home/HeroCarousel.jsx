import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Truck } from 'lucide-react';

const slides = [
  {
    id: 1,
    image: '/images/cement.png',
    alt: 'Construction materials delivered in 60 minutes across Delhi NCR',
    headline: 'Materials at Site Speed',
    subheadline: 'Construction materials delivered to your site in 60 minutes across Delhi NCR',
    ctaText: 'Shop Materials',
    ctaLink: '/category',
    accentColor: '#f5c400',
    icon: Truck,
    stats: { label: 'Orders this week', value: '4,892+' },
    bgColor: '#c9b896',
  },
];

export default function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef(null);

  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

  function move(direction) {
    setActiveIndex((current) => (current + direction + slides.length) % slides.length);
  }

  function handleTouchStart(event) {
    touchStart.current = event.touches[0].clientX;
  }

  function handleTouchEnd(event) {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(distance) > 45) move(distance > 0 ? -1 : 1);
    touchStart.current = null;
  }

  return (
    <section
      className="hero-carousel"
      aria-label="Construction marketplace promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="hero-carousel-track" style={{ transform: `translateX(-${activeIndex * 100}%)` }}>
        {slides.map((slide, index) => (
          <div className="hero-carousel-slide" key={slide.id} aria-hidden={index !== activeIndex} data-accent={slide.accentColor} style={{ backgroundColor: slide.bgColor }}>
            <img src={slide.image} alt={slide.alt} loading={index === 0 ? 'eager' : 'lazy'} />
            <div className="hero-slide-gradient" />
            <div className="hero-slide-content">
              <div className="hero-slide-badge" style={{ backgroundColor: slide.accentColor }}>
                <span className="hero-badge-dot" style={{ backgroundColor: slide.accentColor }} />
                <span>Limited Time Offer</span>
              </div>
              <h1 className="hero-slide-headline">{slide.headline}</h1>
              <p className="hero-slide-subheadline">{slide.subheadline}</p>
              <div className="hero-slide-stats">
                <span className="hero-stat-value">{slide.stats.value}</span>
                <span className="hero-stat-label">{slide.stats.label}</span>
              </div>
              <a className="hero-slide-cta" href={slide.ctaLink} style={{ backgroundColor: slide.accentColor }}>
                {slide.ctaText}
                <ChevronRight size={18} />
              </a>
              <div className="hero-slide-trust">
                <span className="hero-trust-icon" style={{ backgroundColor: slide.accentColor }}>
                  <slide.icon size={16} />
                </span>
                <span className="hero-trust-text">Trusted by 10,000+ contractors</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <button
            className="hero-carousel-control previous"
            type="button"
            aria-label="Previous banner"
            onClick={() => move(-1)}
          >
            <ChevronLeft size={22} />
          </button>
          <button
            className="hero-carousel-control next"
            type="button"
            aria-label="Next banner"
            onClick={() => move(1)}
          >
            <ChevronRight size={22} />
          </button>
          <div className="hero-carousel-dots" aria-label="Banner pagination">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Go to banner ${index + 1}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                className={index === activeIndex ? 'active' : ''}
                onClick={() => setActiveIndex(index)}
                style={{ '--accent-color': slide.accentColor }}
              >
                <span className="dot-progress" />
              </button>
            ))}
          </div>
        </>
      )}
      <div className="hero-carousel-progress" aria-hidden="true">
        <div
          className="hero-progress-bar"
          style={{
            width: `${((Date.now() % 6000) / 6000) * 100}%`,
            backgroundColor: slides[activeIndex].accentColor,
          }}
        />
      </div>
    </section>
  );
}