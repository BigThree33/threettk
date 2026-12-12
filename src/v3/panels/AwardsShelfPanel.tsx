import { useState } from 'react';
import { Award, Calendar, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { awards } from '../content/site';
import { CloseButton, type PanelProps } from './shared';

function TrophyEmblem({ index }: { index: number }) {
  const variant = index % 3;
  if (variant === 0) {
    // 经典黄铜高脚奖杯
    return (
      <svg viewBox="0 0 64 76" className="v3p-trophy-svg" aria-hidden="true">
        <defs>
          <linearGradient id={`v3pBrass-${index}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f9df97" />
            <stop offset="48%" stopColor="#d99a3c" />
            <stop offset="100%" stopColor="#8c5718" />
          </linearGradient>
        </defs>
        <path
          d="M16 14 H48 V28 C48 40 40 48 32 48 C24 48 16 40 16 28 Z"
          fill={`url(#v3pBrass-${index})`}
        />
        <path d="M16 18 H9 C9 30 13 35 19 35" fill="none" stroke="#d99a3c" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M48 18 H55 C55 30 51 35 45 35" fill="none" stroke="#b67725" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="28" y="47" width="8" height="12" rx="2" fill="#b67725" />
        <rect x="19" y="59" width="26" height="6" rx="2" fill="#5e3a1f" />
        <rect x="15" y="65" width="34" height="7" rx="2" fill="#3f2513" />
        <circle cx="32" cy="27" r="5" fill="rgba(255,248,225,0.45)" />
      </svg>
    );
  }
  if (variant === 1) {
    // 桂冠勋章
    return (
      <svg viewBox="0 0 64 76" className="v3p-trophy-svg" aria-hidden="true">
        <defs>
          <linearGradient id={`v3pMedal-${index}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fae4a6" />
            <stop offset="50%" stopColor="#dc9c42" />
            <stop offset="100%" stopColor="#945a1a" />
          </linearGradient>
        </defs>
        <path d="M22 44 L17 69 L28 62 L32 70" fill="#a84932" />
        <path d="M42 44 L47 69 L36 62 L32 70" fill="#893724" />
        <circle cx="32" cy="30" r="20" fill={`url(#v3pMedal-${index})`} stroke="#f7dfa0" strokeWidth="2" />
        <circle cx="32" cy="30" r="14" fill="none" stroke="rgba(67,45,28,0.35)" strokeDasharray="3 2" />
        <path
          d="M32 20 L34.8 26.2 L41.5 27 L36.5 31.6 L37.8 38.2 L32 34.8 L26.2 38.2 L27.5 31.6 L22.5 27 L29.2 26.2 Z"
          fill="#fff3d1"
        />
      </svg>
    );
  }
  // 几何方尖星芒奖座
  return (
    <svg viewBox="0 0 64 76" className="v3p-trophy-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`v3pObelisk-${index}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8df9c" />
          <stop offset="55%" stopColor="#cf8e34" />
          <stop offset="100%" stopColor="#7f4c14" />
        </linearGradient>
      </defs>
      <polygon points="32,8 46,34 40,58 24,58 18,34" fill={`url(#v3pObelisk-${index})`} />
      <polygon points="32,8 39,34 32,58 25,34" fill="rgba(255,248,225,0.28)" />
      <rect x="17" y="58" width="30" height="6" rx="2" fill="#5e3a1f" />
      <rect x="13" y="64" width="38" height="8" rx="2" fill="#3f2513" />
    </svg>
  );
}

export function AwardsShelfPanel({ onClose }: PanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(awards[0]?.id ?? null);

  const toggle = (id: string) => {
    setExpandedId((cur) => (cur === id ? null : id));
  };

  return (
    <div className="v3p-awards" role="dialog" aria-modal="true" aria-label="原木奖杯隔板 · 荣誉陈列">
      <header className="v3p-awards-header">
        <div className="v3p-awards-title-wrap">
          <span className="v3p-awards-kicker">TROPHY SHELF · {awards.length} MILESTONES</span>
          <h2>荣誉陈列架</h2>
        </div>
        <CloseButton onClose={onClose} />
      </header>

      <div className="v3p-awards-scroll" data-lenis-prevent>
        <p className="v3p-awards-intro">
          原木隔板上摆着一路走来的小里程碑。点击任意铭牌可展开完整说明与亮点。
        </p>

        <div className="v3p-shelf-tiers">
          {awards.map((award, idx) => {
            const isOpen = expandedId === award.id;
            return (
              <section key={award.id} className="v3p-shelf-tier">
                <div className="v3p-tier-row">
                  <div className="v3p-trophy-stand">
                    <TrophyEmblem index={idx} />
                  </div>

                  <button
                    type="button"
                    className={`v3p-plaque ${isOpen ? 'is-open' : ''}`}
                    onClick={() => toggle(award.id)}
                    aria-expanded={isOpen}
                  >
                    <div className="v3p-plaque-top">
                      <span className="v3p-plaque-rank">
                        <Award size={12} />
                        {award.rank}
                      </span>
                      <span className="v3p-plaque-year">
                        <Calendar size={12} />
                        {award.year}
                      </span>
                    </div>

                    <h3 className="v3p-plaque-title">{award.title}</h3>
                    <div className="v3p-plaque-issuer">{award.issuer}</div>

                    <span className="v3p-plaque-toggle">
                      <span>{isOpen ? '收起详情' : '展开详情'}</span>
                      {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </span>
                  </button>
                </div>

                {/* 展开的详细铭文抽屉 */}
                {isOpen && (
                  <div className="v3p-plaque-detail">
                    <p>{award.summary}</p>
                    <div className="v3p-plaque-highlights">
                      <span>
                        <Sparkles size={12} /> 颁发机构：{award.issuer}
                      </span>
                      <span>年度：{award.year}</span>
                      <span>等级：{award.rank}</span>
                    </div>
                  </div>
                )}

                {/* 立体原木隔板底座 */}
                <div className="v3p-wood-plank" aria-hidden="true">
                  <span className="v3p-wood-plank-lip" />
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
