import { useState } from 'react';
import {
  BookOpen,
  Cpu,
  ExternalLink,
  Film,
  Gamepad2,
  Headphones,
  Layers,
  Star,
  Wrench,
} from 'lucide-react';
import { shelf, skills, uses, type ShelfKind } from '../content/site';
import { CloseButton, type PanelProps } from './shared';

type PegTab = 'skills' | 'uses' | 'shelf';

const KIND_META: Record<ShelfKind, { label: string; icon: typeof BookOpen }> = {
  book: { label: '书', icon: BookOpen },
  film: { label: '影', icon: Film },
  game: { label: '游', icon: Gamepad2 },
  music: { label: '乐', icon: Headphones },
};

function levelClass(level: '主力' | '熟练' | '常用'): string {
  if (level === '主力') return 'v3p-lvl-core';
  if (level === '熟练') return 'v3p-lvl-solid';
  return 'v3p-lvl-handy';
}

export function UsesPegboardPanel({ onClose }: PanelProps) {
  const [tab, setTab] = useState<PegTab>('skills');
  const [shelfFilter, setShelfFilter] = useState<'all' | ShelfKind>('all');

  const visibleShelf = shelfFilter === 'all' ? shelf : shelf.filter((item) => item.kind === shelfFilter);

  return (
    <div className="v3p-pegboard" role="dialog" aria-modal="true" aria-label="原木洞洞板 · 技术栈与装备">
      <header className="v3p-peg-header">
        <div>
          <span className="v3p-peg-kicker">WOODEN PEGBOARD</span>
          <h2>原木洞洞板</h2>
        </div>
        <CloseButton onClose={onClose} />
      </header>

      {/* 三个挂牌式标签页 */}
      <nav className="v3p-peg-tabs" role="tablist" aria-label="洞洞板分类">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'skills'}
          className={`v3p-peg-tab ${tab === 'skills' ? 'is-active' : ''}`}
          onClick={() => setTab('skills')}
        >
          <Layers size={15} />
          <span>技术栈</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'uses'}
          className={`v3p-peg-tab ${tab === 'uses' ? 'is-active' : ''}`}
          onClick={() => setTab('uses')}
        >
          <Wrench size={15} />
          <span>装备与软件</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'shelf'}
          className={`v3p-peg-tab ${tab === 'shelf' ? 'is-active' : ''}`}
          onClick={() => setTab('shelf')}
        >
          <BookOpen size={15} />
          <span>书影音</span>
        </button>
      </nav>

      {/* 洞洞板挂件滚动区 */}
      <div className="v3p-peg-scroll" data-lenis-prevent>
        {tab === 'skills' && (
          <div className="v3p-peg-groups">
            {skills.map((group) => (
              <section key={group.category} className="v3p-peg-group">
                <div className="v3p-peg-group-head">
                  <Cpu size={15} />
                  <div>
                    <h3>{group.category}</h3>
                    <p>{group.subtitle}</p>
                  </div>
                </div>
                <div className="v3p-peg-grid">
                  {group.items.map((item) => (
                    <div key={item.name} className="v3p-peg-card">
                      <span className="v3p-peg-hook" aria-hidden="true" />
                      <div className="v3p-peg-card-top">
                        <strong>{item.name}</strong>
                        <span className={`v3p-lvl-badge ${levelClass(item.level)}`}>{item.level}</span>
                      </div>
                      {item.note && <p className="v3p-peg-card-note">{item.note}</p>}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {tab === 'uses' && (
          <div className="v3p-peg-groups">
            {uses.map((group) => (
              <section key={group.id} className="v3p-peg-group">
                <div className="v3p-peg-group-head">
                  <Wrench size={15} />
                  <div>
                    <h3>{group.title}</h3>
                    <p>{group.subtitle}</p>
                  </div>
                </div>
                <div className="v3p-peg-grid">
                  {group.items.map((item) => (
                    <div key={item.name} className="v3p-peg-card">
                      <span className="v3p-peg-hook v3p-peg-hook-wood" aria-hidden="true" />
                      <div className="v3p-peg-card-top">
                        {item.link ? (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="v3p-peg-card-link"
                          >
                            <strong>{item.name}</strong>
                            <ExternalLink size={12} />
                          </a>
                        ) : (
                          <strong>{item.name}</strong>
                        )}
                      </div>
                      <p className="v3p-peg-card-note">{item.note}</p>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {tab === 'shelf' && (
          <div className="v3p-peg-groups">
            <div className="v3p-shelf-filters" role="group" aria-label="按媒介筛选">
              {(
                [
                  { id: 'all' as const, label: '全部' },
                  { id: 'book' as const, label: '书' },
                  { id: 'film' as const, label: '影' },
                  { id: 'game' as const, label: '游' },
                  { id: 'music' as const, label: '乐' },
                ]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`v3p-tag-pill ${shelfFilter === f.id ? 'is-active' : ''}`}
                  onClick={() => setShelfFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="v3p-peg-grid v3p-shelf-grid">
              {visibleShelf.map((item) => {
                const meta = KIND_META[item.kind];
                const KindIcon = meta.icon;
                return (
                  <article key={`${item.kind}-${item.title}`} className="v3p-peg-card v3p-shelf-card">
                    <span className="v3p-peg-hook" aria-hidden="true" />
                    <div className="v3p-shelf-badges">
                      <span className={`v3p-kind-badge v3p-kind-${item.kind}`}>
                        <KindIcon size={12} />
                        <span>{meta.label}</span>
                      </span>
                      <span className="v3p-shelf-status">{item.status}</span>
                    </div>
                    <h3 className="v3p-shelf-title">{item.title}</h3>
                    {item.creator && <div className="v3p-shelf-creator">{item.creator}</div>}
                    {typeof item.rating === 'number' && (
                      <div className="v3p-shelf-stars" aria-label={`评分 ${item.rating} / 5`}>
                        {Array.from({ length: 5 }, (_, idx) => (
                          <Star
                            key={idx}
                            size={13}
                            className={idx < item.rating! ? 'is-filled' : ''}
                          />
                        ))}
                      </div>
                    )}
                    <p className="v3p-shelf-review">{item.review}</p>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
