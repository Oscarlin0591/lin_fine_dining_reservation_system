import React from 'react';
import Navbar from './Navbar';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => (
  <div className="d-flex flex-column min-vh-100">
    <Navbar />
    <main className="flex-grow-1">{children}</main>
    <footer className="py-4 mt-auto" style={{ backgroundColor: '#1a1a2e', borderTop: '1px solid rgba(201,168,76,0.2)' }}>
      <div className="container text-center">
        <img src="/favicon.svg" alt="La Maison" width="22" height="22" className="mb-2" />
        <p className="mb-0 text-white-50" style={{ fontSize: '0.8rem', letterSpacing: '0.12em' }}>
          LA MAISON &mdash; FINE DINING
        </p>
        <p className="mb-0 text-white-50" style={{ fontSize: '0.72rem' }}>
          123 Elm Street, New Haven, CT &bull; Reservations: (203) 555-0100
        </p>
      </div>
    </footer>
  </div>
);

export default Layout;
