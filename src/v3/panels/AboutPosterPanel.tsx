import { ArrowUpRight, BookOpen, Compass, FolderGit2, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { owner, site } from '../content/site';
import { CloseButton, type PanelProps } from './shared';

export function AboutPosterPanel({ actions, onClose }: PanelProps) {
  return (
    <div className="v3p-poster-frame" role="dialog" aria-modal="true" aria-label="装裱画框 · 关于我">
      <div className="v3p-poster-mat">
        <div className="v3p-poster-bar">
          <span className="v3p-poster-catalogue">EXHIBITION № 03 · ABOUT THE MAKER</span>
          <CloseButton onClose={onClose} />
        </div>

        <div className="v3p-poster-scroll" data-lenis-prevent>
          <article className="v3p-poster-sheet">
            {/* 几何暖色版画 Monogram 头图 */}
            <div className="v3p-poster-art" aria-hidden="true">
              <svg viewBox="0 0 560 210" className="v3p-poster-art-svg">
                <defs>
                  <linearGradient id="v3pPosterSky" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#3c2618" />
                    <stop offset="55%" stopColor="#6b4228" />
                    <stop offset="100%" stopColor="#b87139" />
                  </linearGradient>
                  <linearGradient id="v3pPosterSun" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f6cc76" />
                    <stop offset="100%" stopColor="#de8745" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="560" height="210" rx="10" fill="url(#v3pPosterSky)" />
                {/* 柔和拱窗与几何光影 */}
                <path
                  d="M210 210 L210 92 A70 70 0 0 1 350 92 L350 210 Z"
                  fill="rgba(246, 239, 226, 0.12)"
                  stroke="rgba(246, 204, 118, 0.45)"
                  strokeWidth="1.5"
                />
                <circle cx="280" cy="96" r="42" fill="url(#v3pPosterSun)" opacity="0.92" />
                <circle cx="445" cy="54" r="24" fill="rgba(246, 239, 226, 0.14)" />
                <path d="M0 164 Q140 128 280 162 T560 156 L560 210 L0 210 Z" fill="rgba(42, 26, 16, 0.56)" />
                <line x1="28" y1="28" x2="146" y2="28" stroke="rgba(246,239,226,0.35)" strokeWidth="1" />
                <line x1="414" y1="184" x2="532" y2="184" stroke="rgba(246,239,226,0.35)" strokeWidth="1" />
                <text
                  x="280"
                  y="112"
                  textAnchor="middle"
                  fill="#2a1b10"
                  fontFamily="Noto Serif SC, Georgia, serif"
                  fontSize="44"
                  fontWeight="700"
                  letterSpacing="3"
                >
                  T3
                </text>
                <text
                  x="28"
                  y="48"
                  fill="rgba(246,239,226,0.75)"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10"
                  letterSpacing="2"
                >
                  {site.name.toUpperCase()}
                </text>
                <text
                  x="532"
                  y="174"
                  textAnchor="end"
                  fill="rgba(246,239,226,0.75)"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10"
                  letterSpacing="2"
                >
                  EST. {site.since}
                </text>
              </svg>
            </div>

            {/* 身份落款 */}
            <header className="v3p-poster-identity">
              <div>
                <h1 className="v3p-poster-name">{owner.name}</h1>
                <p className="v3p-poster-title">{owner.title}</p>
              </div>
              <div className="v3p-poster-loc">
                <span>
                  <MapPin size={13} /> {owner.location}
                </span>
                <span className="v3p-poster-status">
                  <Sparkles size={12} /> {owner.statusText}
                </span>
              </div>
            </header>

            {/* 签名引言 */}
            <blockquote className="v3p-poster-quote">
              <span className="v3p-poster-qmark" aria-hidden="true">“</span>
              <p>{owner.tagline}</p>
            </blockquote>

            {/* 个人故事 */}
            <section className="v3p-poster-bio">
              {owner.bioParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </section>

            {/* 三条创作原则 */}
            <section className="v3p-poster-section">
              <h2 className="v3p-poster-section-title">
                <Compass size={15} />
                <span>三条创作原则</span>
              </h2>
              <div className="v3p-principles-grid">
                {owner.principles.map((p, idx) => (
                  <div key={p.title} className="v3p-principle-card">
                    <span className="v3p-principle-num">0{idx + 1}</span>
                    <h3>{p.title}</h3>
                    <p>{p.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* 爱好标签 */}
            <section className="v3p-poster-section">
              <h2 className="v3p-poster-section-title">生活碎片与爱好</h2>
              <div className="v3p-hobby-tags">
                {owner.hobbies.map((hobby) => (
                  <span key={hobby} className="v3p-hobby-pill">
                    {hobby}
                  </span>
                ))}
              </div>
            </section>

            {/* 快捷跳转 */}
            <footer className="v3p-poster-links">
              <button
                type="button"
                className="v3p-poster-link-btn"
                onClick={() => actions.openPanel('projects')}
              >
                <FolderGit2 size={15} />
                <span>看看代表作品</span>
                <ArrowUpRight size={14} />
              </button>
              <button
                type="button"
                className="v3p-poster-link-btn"
                onClick={() => actions.openPanel('blog')}
              >
                <BookOpen size={15} />
                <span>翻阅博客手账</span>
                <ArrowUpRight size={14} />
              </button>
              <button
                type="button"
                className="v3p-poster-link-btn"
                onClick={() => actions.openPanel('contact')}
              >
                <MessageCircle size={15} />
                <span>和我打个招呼</span>
                <ArrowUpRight size={14} />
              </button>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
