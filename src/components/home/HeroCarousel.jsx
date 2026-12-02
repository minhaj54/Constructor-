import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const slides = [
  {
    id: 1,
    image: '/images/cement.png',
    alt: 'Construction materials delivered in 60 minutes across Delhi NCR',
  },
  {
    id: 2,
    image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=2200&q=85',
    alt: 'Premium paints and waterproofing materials for construction projects',
  },
  {
    id: 3,
    image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=2200&q=85',
    alt: 'TMT steel and construction materials for building sites',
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
    }, 5000);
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

  return <section className="hero-carousel" aria-label="Construction marketplace promotions" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
    <div className="hero-carousel-track" style={{ transform: `translateX(-${activeIndex * 100}%)` }}>
      {slides.map((slide, index) => <div className="hero-carousel-slide" key={slide.id} aria-hidden={index !== activeIndex}>
        <img src={slide.image} alt={slide.alt} loading={index === 0 ? 'eager' : 'lazy'} />
      </div>)}
    </div>
    <button className="hero-carousel-control previous" type="button" aria-label="Previous banner" onClick={() => move(-1)}><ChevronLeft size={20} /></button>
    <button className="hero-carousel-control next" type="button" aria-label="Next banner" onClick={() => move(1)}><ChevronRight size={20} /></button>
    <div className="hero-carousel-dots" aria-label="Banner pagination">{slides.map((slide, index) => <button key={slide.id} type="button" aria-label={`Go to banner ${index + 1}`} aria-current={index === activeIndex ? 'true' : undefined} className={index === activeIndex ? 'active' : ''} onClick={() => setActiveIndex(index)} />)}</div>
  </section>;
}
