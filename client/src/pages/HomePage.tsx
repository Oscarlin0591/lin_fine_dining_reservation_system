import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const HomePage: React.FC = () => {
  const { user } = useAuth();

  return (
    <>
      <section className="hero-section">
        <div className="container text-center px-4">
          <div className="hero-divider" />
          <h1 className="hero-title">Lin Fine Dining</h1>
          <div className="hero-divider" />
          <p className="hero-subtitle mb-4">Fine Dining &bull; New Haven, Connecticut</p>
          <p className="text-white-50 mb-5" style={{ maxWidth: '480px', margin: '0 auto 2rem', fontSize: '0.95rem', lineHeight: '1.7' }}>
            An intimate experience where classical French technique meets the finest seasonal ingredients.
            Reserve your table for an evening you will not forget.
          </p>
          <div className="d-flex gap-3 justify-content-center flex-wrap">
            <Link to="/search" className="btn btn-gold px-4">Reserve a Table</Link>
            {!user && (
              <Link to="/register" className="btn btn-outline-gold px-4">Create Account</Link>
            )}
            {user?.role === 'host' && (
              <Link to="/host" className="btn btn-outline-gold px-4">Host Dashboard</Link>
            )}
          </div>
        </div>
      </section>

      <section className="py-6 bg-white" style={{ padding: '5rem 0' }}>
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="page-title" style={{ fontSize: '1.4rem' }}>The Experience</h2>
            <div className="section-divider" />
          </div>
          <div className="row g-4">
            {[
              {
                img: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=600&q=70',
                title: 'The Dining Room',
                text: 'Our intimate interior seats 40 guests across hand-selected tables, each thoughtfully spaced for private conversation.',
              },
              {
                img: 'https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=600&q=70',
                title: 'The Menu',
                text: 'Chef-driven tasting menus change with the seasons. Every dish is crafted from ingredients sourced within 100 miles.',
              },
              {
                img: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=600&q=70',
                title: 'The Cellar',
                text: 'Over 300 selections curated by our sommelier, with emphasis on small-production Burgundy and domestic natural wines.',
              },
            ].map((card) => (
              <div className="col-md-4" key={card.title}>
                <div className="card card-elegant h-100 overflow-hidden border-0">
                  <img
                    src={card.img}
                    alt={card.title}
                    className="card-img-top"
                    style={{ height: '220px', objectFit: 'cover' }}
                  />
                  <div className="card-body p-4">
                    <h5 style={{ letterSpacing: '0.06em', fontWeight: 400, marginBottom: '0.6rem' }}>{card.title}</h5>
                    <p className="text-muted mb-0" style={{ fontSize: '0.9rem', lineHeight: '1.65' }}>{card.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="about-section py-5">
        <div className="container text-center" style={{ maxWidth: '640px' }}>
          <h2 style={{ color: 'var(--gold)', letterSpacing: '0.1em', fontWeight: 400, fontSize: '1.1rem', textTransform: 'uppercase' }}>
            Hours of Service
          </h2>
          <div className="section-divider" />
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.95rem', lineHeight: '1.8' }}>
            Tuesday &ndash; Sunday &bull; Dinner service from 5:00 PM<br />
            Last seating at 8:30 PM &bull; Closed Monday
          </p>
          <p className="mt-3" style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem' }}>
            123 Elm Street, New Haven, CT 06510 &bull; (203) 555-0100
          </p>
          <Link to="/search" className="btn btn-outline-gold mt-3">Make a Reservation</Link>
        </div>
      </section>
    </>
  );
};

export default HomePage;
