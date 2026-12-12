import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  List,
  Search,
  Tag,
  X,
} from 'lucide-react';
import {
  getAdjacentPosts,
  getAllPosts,
  getAllTags,
  getPost,
  searchPosts,
} from '../content/blog';
import { CloseButton, formatDateDots, useCopy, type PanelProps } from './shared';

export function BlogJournalPanel({ slug, actions, onSfx, onClose }: PanelProps) {
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [tocOpen, setTocOpen] = useState(false);
  const [activeHeading, setActiveHeading] = useState<string>('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevSlugRef = useRef<string | undefined>(slug);
  const [, copyText] = useCopy();

  const allPosts = useMemo(() => getAllPosts(), []);
  const allTags = useMemo(() => getAllTags(), []);

  const activePost = useMemo(() => (slug ? getPost(slug) : undefined), [slug]);
  const adjacent = useMemo(
    () => (activePost ? getAdjacentPosts(activePost.slug) : {}),
    [activePost],
  );

  const filteredPosts = useMemo(() => {
    const base = query.trim() ? searchPosts(query) : allPosts;
    if (!selectedTag) return base;
    return base.filter((p) => p.tags.includes(selectedTag));
  }, [allPosts, query, selectedTag]);

  // 切换文章或目录↔正文时重置滚动、进度条并播放翻页音效
  useEffect(() => {
    if (prevSlugRef.current !== slug) {
      prevSlugRef.current = slug;
      onSfx('pageFlip');
    }
    setProgress(0);
    setTocOpen(false);
    setActiveHeading(activePost?.toc[0]?.id ?? '');
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0 });
    }
  }, [slug, activePost, onSfx]);

  // 监听阅读进度与当前目录小节
  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || !activePost) return;
    const max = el.scrollHeight - el.clientHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 1;
    setProgress(ratio);

    if (activePost.toc.length > 0) {
      const containerTop = el.getBoundingClientRect().top;
      let current = activePost.toc[0].id;
      for (const item of activePost.toc) {
        const headingEl = el.querySelector<HTMLElement>(`#${CSS.escape(item.id)}`);
        if (!headingEl) continue;
        const delta = headingEl.getBoundingClientRect().top - containerTop;
        if (delta <= 112) {
          current = item.id;
        } else {
          break;
        }
      }
      setActiveHeading(current);
    }
  }, [activePost]);

  const scrollToHeading = useCallback((id: string) => {
    const el = scrollRef.current;
    if (!el) return;
    const target = el.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (!target) return;
    const top = target.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 76;
    el.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    setActiveHeading(id);
  }, []);

  // 委托处理代码块内的 `.v3p-code-copy` 复制按钮
  const handleMarkdownClick = useCallback(
    (e: ReactMouseEvent<HTMLElement>) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.v3p-code-copy');
      if (!btn) return;
      const figure = btn.closest('.v3p-code');
      const codeText = figure?.querySelector('pre code')?.textContent ?? '';
      if (!codeText) return;
      void copyText(codeText, `code-${Date.now()}`).then((ok) => {
        if (!ok) return;
        const prev = btn.dataset.origLabel || btn.textContent || '复制';
        btn.dataset.origLabel = prev;
        btn.textContent = '已复制 ✓';
        btn.classList.add('is-copied');
        window.setTimeout(() => {
          btn.textContent = btn.dataset.origLabel || '复制';
          btn.classList.remove('is-copied');
        }, 1800);
      });
    },
    [copyText],
  );

  const openList = useCallback(() => {
    actions.openPanel('blog');
  }, [actions]);

  const openPost = useCallback(
    (targetSlug: string) => {
      actions.openPanel('blog', targetSlug);
    },
    [actions],
  );

  const jumpToTag = useCallback(
    (tag: string) => {
      setSelectedTag(tag);
      setQuery('');
      actions.openPanel('blog');
    },
    [actions],
  );

  return (
    <div className="v3p-journal" role="dialog" aria-modal="true" aria-label="皮质手账博客">
      {/* 左侧皮质书脊 */}
      <div className="v3p-journal-spine" aria-hidden="true">
        <span className="v3p-journal-stitch" />
        <span className="v3p-journal-spine-mark">JOURNAL</span>
      </div>

      {/* 纸张书页主体 */}
      <div className="v3p-journal-paper">
        {/* 丝带书签装饰 */}
        <span className="v3p-journal-ribbon" aria-hidden="true" />

        {/* 阅读进度条（文章视图） */}
        {activePost && (
          <div className="v3p-journal-progress" aria-hidden="true">
            <span style={{ transform: `scaleX(${progress})` }} />
          </div>
        )}

        {/* 顶部栏 */}
        <header className="v3p-journal-bar">
          {activePost ? (
            <>
              <button type="button" className="v3p-journal-back" onClick={openList}>
                <ArrowLeft size={15} />
                <span>返回目录</span>
              </button>
              <span className="v3p-journal-bar-title" title={activePost.title}>
                {activePost.title}
              </span>
              <div className="v3p-journal-bar-right">
                {activePost.toc.length > 0 && (
                  <button
                    type="button"
                    className={`v3p-journal-toc-btn ${tocOpen ? 'is-open' : ''}`}
                    onClick={() => setTocOpen((v) => !v)}
                    aria-expanded={tocOpen}
                  >
                    <List size={14} />
                    <span>目录</span>
                    {tocOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                )}
                <CloseButton onClose={onClose} />
              </div>
            </>
          ) : (
            <>
              <div className="v3p-journal-brand">
                <BookOpen size={17} />
                <div>
                  <h2>手账博客</h2>
                  <span>共 {allPosts.length} 篇随笔与笔记</span>
                </div>
              </div>
              <CloseButton onClose={onClose} />
            </>
          )}
        </header>

        {/* 可折叠悬浮目录（文章视图） */}
        {activePost && tocOpen && activePost.toc.length > 0 && (
          <nav className="v3p-journal-toc-drawer" aria-label="文章目录" data-lenis-prevent>
            <div className="v3p-journal-toc-head">本文目录</div>
            <ul>
              {activePost.toc.map((item) => (
                <li key={item.id} className={`v3p-toc-d${item.depth}`}>
                  <button
                    type="button"
                    className={activeHeading === item.id ? 'is-active' : ''}
                    onClick={() => {
                      scrollToHeading(item.id);
                      setTocOpen(false);
                    }}
                  >
                    {item.text}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* 主滚动区域 */}
        <div
          className="v3p-journal-scroll"
          ref={scrollRef}
          onScroll={handleScroll}
          data-lenis-prevent
        >
          <div key={activePost ? activePost.slug : '__index__'} className="v3p-page-turn">
            {activePost ? (
              <div className="v3p-article-wrap">
                <header className="v3p-article-head">
                  <div className="v3p-article-meta">
                    <time>{formatDateDots(activePost.date)}</time>
                    <span aria-hidden="true">·</span>
                    <span>
                      <Clock size={12} /> 约 {activePost.readingMinutes} 分钟
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <FileText size={12} /> {activePost.wordCount} 字
                    </span>
                  </div>
                  <h1 className="v3p-article-title">{activePost.title}</h1>
                  {activePost.tags.length > 0 && (
                    <div className="v3p-article-tags">
                      {activePost.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className="v3p-journal-tag"
                          onClick={() => jumpToTag(tag)}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                  {activePost.cover && (
                    <figure className="v3p-article-cover">
                      <img src={activePost.cover} alt={activePost.title} loading="lazy" />
                    </figure>
                  )}
                </header>

                {/* 内嵌可展开小目录提示 */}
                {activePost.toc.length >= 2 && (
                  <details className="v3p-inline-toc">
                    <summary>
                      <List size={14} />
                      <span>快速目录（{activePost.toc.length} 节）</span>
                    </summary>
                    <ul>
                      {activePost.toc.map((item) => (
                        <li key={item.id} className={`v3p-toc-d${item.depth}`}>
                          <button
                            type="button"
                            className={activeHeading === item.id ? 'is-active' : ''}
                            onClick={() => scrollToHeading(item.id)}
                          >
                            {item.text}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                <article
                  className="v3p-md"
                  onClick={handleMarkdownClick}
                  dangerouslySetInnerHTML={{ __html: activePost.html }}
                />

                {/* 上一篇 / 下一篇 */}
                <nav className="v3p-article-nav" aria-label="相邻文章">
                  {adjacent.newer ? (
                    <button
                      type="button"
                      className="v3p-article-nav-card"
                      onClick={() => openPost(adjacent.newer!.slug)}
                    >
                      <span className="v3p-article-nav-dir">
                        <ArrowLeft size={13} /> 上一篇（更新）
                      </span>
                      <strong>{adjacent.newer.title}</strong>
                      <small>{formatDateDots(adjacent.newer.date)}</small>
                    </button>
                  ) : (
                    <div className="v3p-article-nav-empty">已是最新一篇</div>
                  )}

                  {adjacent.older ? (
                    <button
                      type="button"
                      className="v3p-article-nav-card v3p-article-nav-right"
                      onClick={() => openPost(adjacent.older!.slug)}
                    >
                      <span className="v3p-article-nav-dir">
                        下一篇（更早） <ArrowRight size={13} />
                      </span>
                      <strong>{adjacent.older.title}</strong>
                      <small>{formatDateDots(adjacent.older.date)}</small>
                    </button>
                  ) : (
                    <div className="v3p-article-nav-empty v3p-article-nav-right">已是最初一篇</div>
                  )}
                </nav>
              </div>
            ) : (
              <div className="v3p-blog-index">
                <div className="v3p-blog-intro">
                  <p>翻开书桌一角的皮质手账本，里面记着关于这间房间的幕后、开发笔记与一些安静的想法。</p>
                </div>

                {/* 搜索框 */}
                <div className="v3p-blog-search">
                  <Search size={15} className="v3p-blog-search-icon" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="搜索标题、标签或正文关键词..."
                    aria-label="搜索博客文章"
                  />
                  {query && (
                    <button
                      type="button"
                      className="v3p-blog-search-clear"
                      onClick={() => setQuery('')}
                      aria-label="清空搜索"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* 标签筛选 */}
                <div className="v3p-blog-tags" role="group" aria-label="按标签筛选">
                  <button
                    type="button"
                    className={`v3p-tag-pill ${selectedTag === null ? 'is-active' : ''}`}
                    onClick={() => setSelectedTag(null)}
                  >
                    <Tag size={12} />
                    <span>全部 ({allPosts.length})</span>
                  </button>
                  {allTags.map(({ tag, count }) => (
                    <button
                      key={tag}
                      type="button"
                      className={`v3p-tag-pill ${selectedTag === tag ? 'is-active' : ''}`}
                      onClick={() => setSelectedTag((cur) => (cur === tag ? null : tag))}
                    >
                      <span>#{tag}</span>
                      <small>{count}</small>
                    </button>
                  ))}
                </div>

                {/* 文章列表 */}
                <div className="v3p-post-list">
                  {filteredPosts.map((post) => (
                    <button
                      key={post.slug}
                      type="button"
                      className="v3p-post-card"
                      onClick={() => openPost(post.slug)}
                    >
                      <div className="v3p-post-card-meta">
                        <time>{formatDateDots(post.date)}</time>
                        <span>约 {post.readingMinutes} 分钟 · {post.wordCount} 字</span>
                      </div>
                      <h3 className="v3p-post-card-title">{post.title}</h3>
                      <p className="v3p-post-card-summary">{post.summary}</p>
                      <div className="v3p-post-card-foot">
                        <div className="v3p-post-card-tags">
                          {post.tags.map((t) => (
                            <span key={t} className="v3p-journal-tag-static">
                              #{t}
                            </span>
                          ))}
                        </div>
                        <span className="v3p-post-card-read">
                          翻阅全文 <ArrowRight size={13} />
                        </span>
                      </div>
                    </button>
                  ))}

                  {filteredPosts.length === 0 && (
                    <div className="v3p-blog-empty">
                      <p>没有翻到匹配「{query || selectedTag}」的记录。</p>
                      <button
                        type="button"
                        className="v3p-btn-ghost"
                        onClick={() => {
                          setQuery('');
                          setSelectedTag(null);
                        }}
                      >
                        重置筛选条件
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
