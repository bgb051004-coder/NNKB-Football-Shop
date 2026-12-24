import { Link } from 'react-router-dom';
import StoreFooter from '../../components/StoreFooter';

export default function HomePage() {
  return <div className="storefront">
    <section className="hero-section">
      <div className="hero-copy"><span className="hero-eyebrow"><i/> NEW SEASON / FOOTBALL CULTURE</span><h1>BUILT FOR<br/><em>THE GAME.</em></h1><p>Mỗi màu áo là một niềm tin. Mỗi trận đấu là một ký ức. Chọn chiếc áo kể câu chuyện bóng đá của bạn.</p><div className="hero-actions"><Link className="hero-cta" to="/shop">KHÁM PHÁ CỬA HÀNG <span>↗</span></Link><span className="hero-note">YOUR CLUB. YOUR COLORS. YOUR STORY.</span></div></div>
      <div className="hero-art" aria-label="Sân bóng đá dưới ánh đèn"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-stadium-photo"/><div className="hero-stamp"><strong>90’</strong><span>MINUTES<br/>OF PASSION</span></div><div className="hero-art-caption">THE GAME NEVER STOPS <span>— 12SPORT</span></div></div>
      <div className="hero-index"><span>01</span><span className="hero-index-line"/><span>03</span></div>
    </section>
    <section className="ticker-strip" aria-label="Thông điệp thương hiệu">
      <div className="ticker-track">
        <div className="ticker-group">
          <span>PLAY WITH HEART</span><b aria-hidden="true">✳</b>
          <span>LIVE THE GAME</span><b aria-hidden="true">✳</b>
          <span>REPRESENT YOUR CLUB</span><b aria-hidden="true">✳</b>
          <span>PLAY WITH HEART</span><b aria-hidden="true">✳</b>
          <span>LIVE THE GAME</span><b aria-hidden="true">✳</b>
        </div>
        <div className="ticker-group" aria-hidden="true">
          <span>PLAY WITH HEART</span><b>✳</b>
          <span>LIVE THE GAME</span><b>✳</b>
          <span>REPRESENT YOUR CLUB</span><b>✳</b>
          <span>PLAY WITH HEART</span><b>✳</b>
          <span>LIVE THE GAME</span><b>✳</b>
        </div>
      </div>
    </section>
    <section className="collection-section" id="collections">
      <div className="section-heading"><div><span className="section-kicker">FIND YOUR COLORS / 01</span><h2>THE GAME<br/><em>COLLECTIONS.</em></h2></div><p>Từ những sân cỏ huyền thoại đến từng trận cầu cuối tuần — tìm cảm hứng cho phong cách bóng đá của riêng bạn.</p></div>
      <div className="collection-grid">
        <a className="collection-card collection-club" href="/shop"><div className="collection-image"/><span className="collection-number">01 / CLUB CULTURE</span><div className="collection-info"><div><h3>CLUB<br/>LEGENDS.</h3><p>Khoác lên màu áo bạn yêu.</p></div><span className="collection-arrow">↗</span></div></a>
        <a className="collection-card collection-match" href="/shop"><div className="collection-image"/><span className="collection-number">02 / MATCH DAY</span><div className="collection-info"><div><h3>MATCH<br/>DAY.</h3><p>Sẵn sàng cho ngày bóng lăn.</p></div><span className="collection-arrow">↗</span></div></a>
        <a className="collection-card collection-training" href="/shop"><div className="collection-image"/><span className="collection-number">03 / TRAINING GROUND</span><div className="collection-info"><div><h3>TRAINING<br/>MINDSET.</h3><p>Năng lượng trên mọi mặt sân.</p></div><span className="collection-arrow">↗</span></div></a>
      </div>
    </section>
    <section className="manifesto-section" id="story"><div><span className="section-kicker">OUR FOOTBALL DNA / 02</span><h2>IT'S NOT JUST<br/>A <em>SHIRT.</em></h2><p>Đó là màu cờ sắc áo. Là những người xa lạ cùng ăn mừng một bàn thắng. Là cảm xúc không cần lời giải thích. 12SPORT dành cho những người sống cùng bóng đá — trên sân và ngoài sân cỏ.</p><div className="story-benefits"><div className="story-benefit"><span>01 / DISCOVER</span><strong>CHỌN ÁO DỄ DÀNG</strong><p>Tìm kiếm theo đội bóng, mùa giải và phong cách.</p></div><div className="story-benefit"><span>02 / SHOP</span><strong>MUA SẮM THUẬN TIỆN</strong><p>Trải nghiệm chọn áo và quản lý giỏ hàng rõ ràng.</p></div><div className="story-benefit"><span>03 / COMMUNITY</span><strong>ĐỒNG HÀNH ĐAM MÊ</strong><p>Không gian dành riêng cho cộng đồng yêu bóng đá.</p></div></div><Link to="/shop" className="text-link">KHÁM PHÁ BỘ SƯU TẬP <span>↗</span></Link></div><div className="manifesto-side">EST. 2026<br/>BUILT FOR THE LOVE OF FOOTBALL</div></section>

    <StoreFooter />
  </div>;
}
