import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BatteryFull,
  Check,
  ExternalLink,
  Mail,
  Signal,
  Sparkles,
  Wifi,
} from 'lucide-react';
import {
  chatIntro,
  chatQuickReplies,
  contact,
  now as nowData,
  owner,
  type ChatLine,
} from '../content/site';
import {
  CloseButton,
  formatClock,
  prefersReducedMotion,
  useClock,
  useCopy,
  type PanelProps,
} from './shared';

interface ChatMessage extends ChatLine {
  id: number;
  from: 'owner' | 'guest';
}

function buildNowBubbles(): ChatLine[] {
  return [
    { text: `更新于 ${nowData.updatedAt} · ${nowData.location}` },
    ...nowData.items.map((item) => ({ text: `• ${item}` })),
  ];
}

export function ContactPhonePanel({ onSfx, onClose }: PanelProps) {
  const clock = useClock(10000);
  const [, copy] = useCopy();
  const nextId = useRef(1);
  const timersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const [askedIds, setAskedIds] = useState<string[]>([]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      if (mountedRef.current) fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const streamOwnerLines = useCallback(
    (lines: ChatLine[], initialDelay = 240) => {
      if (lines.length === 0) return;
      if (prefersReducedMotion()) {
        setMessages((prev) => [
          ...prev,
          ...lines.map((line) => ({ ...line, id: nextId.current++, from: 'owner' as const })),
        ]);
        onSfx('pop');
        return;
      }

      setTyping(true);
      let cursor = initialDelay;
      lines.forEach((line, idx) => {
        const delay = idx === 0 ? 480 : Math.min(720, 380 + line.text.length * 10);
        cursor += delay;
        const isLast = idx === lines.length - 1;
        schedule(() => {
          setMessages((prev) => [...prev, { ...line, id: nextId.current++, from: 'owner' }]);
          onSfx('pop');
          if (isLast) {
            setTyping(false);
          }
        }, cursor);
      });
    },
    [onSfx, schedule],
  );

  // 打开手机时播放轻微震动音效，并逐条推送开场白
  useEffect(() => {
    mountedRef.current = true;
    onSfx('phoneBuzz');
    streamOwnerLines(chatIntro, 180);
    return () => {
      mountedRef.current = false;
      clearTimers();
    };
  }, [clearTimers, onSfx, streamOwnerLines]);

  // 每次新气泡或「正在输入」变化时滚动到底部
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }, [messages, typing]);

  const handleQuickReply = async (item: (typeof chatQuickReplies)[number]) => {
    if (typing) return;

    setMessages((prev) => [...prev, { id: nextId.current++, from: 'guest', text: item.ask }]);
    onSfx('pop');
    setAskedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));

    if (item.id === 'email') {
      const ok = await copy(owner.email, 'phone-email');
      const replyLines: ChatLine[] = ok
        ? item.reply
        : [{ text: `当然：${owner.email}` }, { text: '可以长按或点击上面直接复制邮箱地址哦 ✉️' }];
      streamOwnerLines(replyLines, 120);
      return;
    }

    if (item.id === 'now') {
      streamOwnerLines(buildNowBubbles(), 120);
      return;
    }

    streamOwnerLines(item.reply, 120);
  };

  return (
    <div className="v3p-phone-shell" role="dialog" aria-modal="true" aria-label="桌面手机 · 联系我与 Now">
      <div className="v3p-phone-bezel">
        {/* 顶部听筒刘海 */}
        <div className="v3p-phone-notch" aria-hidden="true">
          <span className="v3p-phone-speaker" />
          <span className="v3p-phone-cam" />
        </div>

        {/* 状态栏 */}
        <div className="v3p-phone-status" aria-hidden="true">
          <time>{formatClock(clock)}</time>
          <div className="v3p-phone-status-icons">
            <Signal size={12} />
            <Wifi size={12} />
            <BatteryFull size={14} />
          </div>
        </div>

        {/* 聊天应用顶栏 */}
        <header className="v3p-phone-header">
          <div className="v3p-phone-peer">
            <div className="v3p-phone-avatar" aria-hidden="true">
              T3
              <span className="v3p-phone-online-dot" />
            </div>
            <div>
              <h2>{owner.name}</h2>
              <span>{typing ? '对方正在输入...' : contact.responseTime}</span>
            </div>
          </div>
          <CloseButton onClose={onClose} className="v3p-phone-close" label="放下手机" />
        </header>

        {/* 消息流 */}
        <div className="v3p-phone-thread" ref={scrollRef} data-lenis-prevent role="log" aria-live="polite">
          <div className="v3p-phone-day-chip">今天 · {owner.location}</div>

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`v3p-bubble-row ${msg.from === 'guest' ? 'is-guest' : 'is-owner'}`}
            >
              {msg.kind === 'link' && msg.href ? (
                <a
                  href={msg.href}
                  target={msg.href.startsWith('mailto:') ? undefined : '_blank'}
                  rel={msg.href.startsWith('mailto:') ? undefined : 'noreferrer noopener'}
                  className="v3p-bubble v3p-bubble-link"
                >
                  <div className="v3p-bubble-link-icon">
                    {msg.href.startsWith('mailto:') ? <Mail size={16} /> : <Sparkles size={16} />}
                  </div>
                  <div className="v3p-bubble-link-body">
                    <strong>{msg.label || msg.text}</strong>
                    <span>{msg.text}</span>
                  </div>
                  <ExternalLink size={14} className="v3p-bubble-link-arrow" />
                </a>
              ) : (
                <div className="v3p-bubble">{msg.text}</div>
              )}
            </div>
          ))}

          {typing && (
            <div className="v3p-bubble-row is-owner" aria-label="正在输入">
              <div className="v3p-bubble v3p-typing-bubble">
                <span />
                <span />
                <span />
              </div>
            </div>
          )}
        </div>

        {/* 底部快捷回复栏 */}
        <footer className="v3p-phone-footer">
          <div className="v3p-phone-chips" role="group" aria-label="快捷回复">
            {chatQuickReplies.map((item) => {
              const asked = askedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`v3p-chat-chip ${asked ? 'is-asked' : ''}`}
                  disabled={typing}
                  onClick={() => void handleQuickReply(item)}
                >
                  {asked && <Check size={12} />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <div className="v3p-phone-home-bar" aria-hidden="true" />
        </footer>
      </div>
    </div>
  );
}
