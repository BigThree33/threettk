import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { PenLine, Plus, Send, Trash2, X } from 'lucide-react';
import { notes as ownerNotes, type NoteColor, type StickyNote } from '../content/site';
import { CloseButton, formatDateDots, hashString, type PanelProps } from './shared';

interface VisitorNote extends StickyNote {
  author: string;
  isVisitor: true;
}

type BoardNote = (StickyNote & { author: string; isVisitor: false }) | VisitorNote;

/**
 * 访客留言墙持久化存储键。
 * --------------------------------------------------------------------------
 * 后续若接入后端（如 Supabase `guestbook` 表或 Vercel KV / Upstash Redis），
 * 只需把下面的 `loadVisitorNotes` / `saveVisitorNotes` 替换为异步 API 调用
 * （GET / POST / DELETE `/api/guestbook`），并保留 localStorage 作为离线兜底即可。
 */
const GUESTBOOK_STORAGE_KEY = 'v3-guestbook';
const MAX_NOTE_CHARS = 120;

const NOTE_COLORS: { id: NoteColor; label: string }[] = [
  { id: 'yellow', label: '奶油黄' },
  { id: 'pink', label: '樱花粉' },
  { id: 'mint', label: '薄荷绿' },
  { id: 'blue', label: '晴空蓝' },
  { id: 'lilac', label: '淡丁香' },
  { id: 'peach', label: '蜜桃橙' },
];

function loadVisitorNotes(): VisitorNote[] {
  try {
    const raw = localStorage.getItem(GUESTBOOK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is VisitorNote =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as VisitorNote).id === 'string' &&
        typeof (item as VisitorNote).text === 'string',
    );
  } catch {
    return [];
  }
}

function saveVisitorNotes(list: VisitorNote[]): void {
  try {
    localStorage.setItem(GUESTBOOK_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // 忽略隐私模式或配额超限
  }
}

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function noteTilt(id: string): string {
  const deg = ((hashString(id) % 9) - 4) * 0.7;
  return `${deg.toFixed(1)}deg`;
}

export function NotesWallPanel({ onSfx, onClose }: PanelProps) {
  const [visitorNotes, setVisitorNotes] = useState<VisitorNote[]>(() => loadVisitorNotes());
  const [composerOpen, setComposerOpen] = useState(false);
  const [nickname, setNickname] = useState('');
  const [text, setText] = useState('');
  const [color, setColor] = useState<NoteColor>('yellow');
  const [filter, setFilter] = useState<'all' | 'owner' | 'visitor'>('all');
  const [freshId, setFreshId] = useState<string | null>(null);

  useEffect(() => {
    saveVisitorNotes(visitorNotes);
  }, [visitorNotes]);

  const allBoardNotes: BoardNote[] = useMemo(() => {
    const builtIn: BoardNote[] = ownerNotes.map((n) => ({
      ...n,
      author: '房间主人',
      isVisitor: false,
    }));
    return [...visitorNotes, ...builtIn];
  }, [visitorNotes]);

  const visibleNotes = useMemo(() => {
    if (filter === 'owner') return allBoardNotes.filter((n) => !n.isVisitor);
    if (filter === 'visitor') return allBoardNotes.filter((n) => n.isVisitor);
    return allBoardNotes;
  }, [allBoardNotes, filter]);

  const remaining = MAX_NOTE_CHARS - text.length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim().slice(0, MAX_NOTE_CHARS);
    if (!cleaned) return;
    const id = `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newNote: VisitorNote = {
      id,
      date: todayIso(),
      text: cleaned,
      color,
      author: nickname.trim().slice(0, 20) || '路过的访客',
      isVisitor: true,
    };
    setVisitorNotes((prev) => [newNote, ...prev]);
    setFreshId(id);
    setText('');
    setComposerOpen(false);
    setFilter('all');
    onSfx('stickyNote');
  };

  const handleDelete = (id: string) => {
    setVisitorNotes((prev) => prev.filter((n) => n.id !== id));
    onSfx('stickyNote');
  };

  return (
    <div className="v3p-corkboard" role="dialog" aria-modal="true" aria-label="软木便利贴墙 · 碎碎念与访客留言">
      <div className="v3p-cork-inner">
        <header className="v3p-cork-header">
          <div>
            <span className="v3p-cork-kicker">CORKBOARD · {allBoardNotes.length} NOTES</span>
            <h2>便利贴墙</h2>
          </div>
          <div className="v3p-cork-header-actions">
            <button
              type="button"
              className="v3p-btn-primary v3p-btn-sm"
              onClick={() => setComposerOpen((v) => !v)}
            >
              {composerOpen ? <X size={14} /> : <Plus size={14} />}
              <span>{composerOpen ? '收起便签' : '留一张便利贴'}</span>
            </button>
            <CloseButton onClose={onClose} />
          </div>
        </header>

        {/* 筛选条 */}
        <div className="v3p-cork-filters" role="group" aria-label="筛选便利贴">
          <button
            type="button"
            className={`v3p-tag-pill ${filter === 'all' ? 'is-active' : ''}`}
            onClick={() => setFilter('all')}
          >
            全部 ({allBoardNotes.length})
          </button>
          <button
            type="button"
            className={`v3p-tag-pill ${filter === 'owner' ? 'is-active' : ''}`}
            onClick={() => setFilter('owner')}
          >
            主人碎碎念 ({ownerNotes.length})
          </button>
          <button
            type="button"
            className={`v3p-tag-pill ${filter === 'visitor' ? 'is-active' : ''}`}
            onClick={() => setFilter('visitor')}
          >
            访客留言 ({visitorNotes.length})
          </button>
        </div>

        <div className="v3p-cork-scroll" data-lenis-prevent>
          {/* 写一张新便利贴 */}
          {composerOpen && (
            <form className={`v3p-note-composer v3p-note-${color}`} onSubmit={handleSubmit}>
              <span className="v3p-note-pin" aria-hidden="true" />
              <div className="v3p-composer-head">
                <PenLine size={14} />
                <span>写一张便利贴贴在墙上（保存在本地浏览器）</span>
              </div>

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, MAX_NOTE_CHARS))}
                rows={3}
                maxLength={MAX_NOTE_CHARS}
                placeholder="说点什么吧：路过打卡、喜欢的唱片、或者一句给房间主人的话..."
                aria-label="便利贴内容"
                required
              />

              <div className="v3p-composer-row">
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value.slice(0, 20))}
                  placeholder="昵称（可选，默认：路过的访客）"
                  aria-label="昵称"
                  className="v3p-composer-nick"
                />
                <span className={`v3p-composer-count ${remaining <= 15 ? 'is-low' : ''}`}>
                  {text.length}/{MAX_NOTE_CHARS}
                </span>
              </div>

              <div className="v3p-composer-foot">
                <div className="v3p-color-swatches" role="radiogroup" aria-label="选择便签颜色">
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={color === c.id}
                      aria-label={c.label}
                      title={c.label}
                      className={`v3p-swatch v3p-swatch-${c.id} ${color === c.id ? 'is-active' : ''}`}
                      onClick={() => setColor(c.id)}
                    />
                  ))}
                </div>
                <button type="submit" className="v3p-btn-primary v3p-btn-sm" disabled={!text.trim()}>
                  <Send size={13} />
                  <span>贴到墙上</span>
                </button>
              </div>
            </form>
          )}

          {/* 便利贴网格 */}
          <div className="v3p-notes-grid">
            {visibleNotes.map((note) => (
              <article
                key={note.id}
                className={`v3p-sticky v3p-note-${note.color} ${freshId === note.id ? 'v3p-note-fresh' : ''}`}
                style={{ '--v3p-tilt': noteTilt(note.id) } as CSSProperties}
              >
                <span className="v3p-note-pin" aria-hidden="true" />
                <p className="v3p-sticky-text">{note.text}</p>
                <footer className="v3p-sticky-foot">
                  <div className="v3p-sticky-meta">
                    <strong>{note.author}</strong>
                    <time>{formatDateDots(note.date)}</time>
                  </div>
                  {note.isVisitor && (
                    <button
                      type="button"
                      className="v3p-sticky-del"
                      onClick={() => handleDelete(note.id)}
                      aria-label="撕下这张便利贴"
                      title="撕下我的便利贴"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </footer>
              </article>
            ))}

            {visibleNotes.length === 0 && (
              <div className="v3p-notes-empty">
                <p>这里还没有访客便利贴，成为第一位留言的客人吧～</p>
                <button
                  type="button"
                  className="v3p-btn-primary v3p-btn-sm"
                  onClick={() => setComposerOpen(true)}
                >
                  <Plus size={14} />
                  <span>留一张便利贴</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
