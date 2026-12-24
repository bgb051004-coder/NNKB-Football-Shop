import { Link } from 'react-router-dom';

export default function StoreFooter() {
  return (
    <footer className="store-footer">
      <Link className="public-brand" to="/home">
        <span className="brand-word">12SPORT<small>FOOTBALL APPAREL</small></span>
      </Link>
      <span>FOOTBALL CONNECTS US ALL.</span>
      <span>© 2026 12SPORT FOOTBALL APPAREL</span>
    </footer>
  );
}
