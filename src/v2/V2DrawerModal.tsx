import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Github,
  Mail,
  MapPin,
  Monitor,
  Smartphone,
  Sparkles,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { PROFILE_DATA, type DrawerKey, type TimeMode } from '../data/profile';

interface V2DrawerModalProps {
  activeDrawer: DrawerKey | null;
  mode: TimeMode;
  onClose: () => void;
  onSwitchDrawer: (key: DrawerKey) => void;
}

const DRAWER_META: Record<
  DrawerKey,
  { title: string; subtitle: string; objectTag: string }
> = {
  projects: {
    title: '代表项目',
    subtitle: '贴满便利贴的屏幕背后，正在打磨的作品与实验',
    objectTag: '桌面宽屏显示器',
  },
  about: {
    title: '关于我',
    subtitle: '这间斜角暖灯书房的主人',
    objectTag: '左墙装裱海报',
  },
  skills: {
    title: '技术栈与工具墙',
    subtitle: '挂在原木洞洞板上的顺手开发武器库',
    objectTag: '原木洞洞板',
  },
  awards: {
    title: '获奖与里程碑',
    subtitle: '摆在原木窄隔板上的小小纪念',
    objectTag: '原木窄隔板',
  },
  resume: {
    title: '一页纸简历',
    subtitle: '翻开皮质手账本，快速了解我的经历',
    objectTag: '皮质手账本',
  },
  contact: {
    title: '联系我',
    subtitle: '来信交流、合作，或聊聊咖啡与萨摩耶',
    objectTag: '桌面充电手机',
  },
};

const QUICK_TABS: { key: DrawerKey; label: string }[] = [
  { key: 'projects', label: '项目' },
  { key: 'about', label: '关于我' },
  { key: 'skills', label: '技术栈' },
  { key: 'awards', label: '获奖' },
  { key: 'resume', label: '简历' },
  { key: 'contact', label: '联系' },
];

export function V2DrawerModal({
  activeDrawer,
  mode,
  onClose,
  onSwitchDrawer,
}: V2DrawerModalProps) {
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  useEffect(() => {
    if (!activeDrawer) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeDrawer, onClose]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedValue(text);
      window.setTimeout(() => setCopiedValue(null), 2000);
    } catch {
      setCopiedValue(null);
    }
  };

  if (!activeDrawer) return null;
  const meta = DRAWER_META[activeDrawer];

  const renderIcon = (key: DrawerKey) => {
    switch (key) {
      case 'projects':
        return <Monitor size={17} />;
      case 'about':
        return <User size={17} />;
      case 'skills':
        return <Wrench size={17} />;
      case 'awards':
        return <Award size={17} />;
      case 'resume':
        return <FileText size={17} />;
      case 'contact':
        return <Smartphone size={17} />;
    }
  };

  return (
    <div
      className={`v2-drawer-backdrop ${mode === 'day' ? 'is-day' : 'is-night'}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
    >
      <aside
        className="v2-drawer-panel"
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        <header className="v2-drawer-header">
          <div className="v2-drawer-header-top">
            <span className="v2-drawer-object-pill">
              {renderIcon(activeDrawer)}
              <span>{meta.objectTag}</span>
            </span>
            <button
              type="button"
              className="v2-drawer-close-btn"
              onClick={onClose}
              aria-label="关闭抽屉"
            >
              <X size={18} />
            </button>
          </div>
          <h2 className="v2-drawer-title">{meta.title}</h2>
          <p className="v2-drawer-subtitle">{meta.subtitle}</p>

          <nav className="v2-drawer-quick-tabs" aria-label="切换内容分区">
            {QUICK_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`v2-drawer-tab-btn ${activeDrawer === tab.key ? 'is-active' : ''}`}
                onClick={() => onSwitchDrawer(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        <div className="v2-drawer-body" data-lenis-prevent>
          {activeDrawer === 'projects' && (
            <div className="v2-drawer-stack">
              {PROFILE_DATA.projects.map((proj) => (
                <article key={proj.id} className="v2-card">
                  <div className="v2-card-top">
                    <h3 className="v2-card-title">{proj.name}</h3>
                    <span className={`v2-status v2-status-${proj.status}`}>
                      {proj.status}
                    </span>
                  </div>
                  <p className="v2-proj-tagline">{proj.tagline}</p>
                  <p className="v2-card-desc">{proj.description}</p>
                  {proj.highlight && (
                    <div className="v2-proj-highlight">
                      <Sparkles size={13} />
                      <span>{proj.highlight}</span>
                    </div>
                  )}
                  <div className="v2-tags">
                    {proj.techStack.map((tech) => (
                      <span key={tech} className="v2-tag">
                        {tech}
                      </span>
                    ))}
                  </div>
                  {(proj.liveUrl || proj.repoUrl) && (
                    <div className="v2-card-actions">
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="v2-btn-link is-primary"
                        >
                          <ExternalLink size={14} />
                          在线体验
                        </a>
                      )}
                      {proj.repoUrl && (
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="v2-btn-link"
                        >
                          <Github size={14} />
                          查看源码
                        </a>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {activeDrawer === 'about' && (
            <div className="v2-drawer-stack">
              <section className="v2-card">
                <div className="v2-about-id">
                  <div className="v2-monogram" aria-hidden="true">
                    33
                  </div>
                  <div>
                    <h3 className="v2-about-name">{PROFILE_DATA.owner.name}</h3>
                    <p className="v2-about-role">{PROFILE_DATA.owner.title}</p>
                    <p className="v2-about-loc">
                      <MapPin size={13} />
                      <span>{PROFILE_DATA.owner.location}</span>
                    </p>
                  </div>
                </div>
                <blockquote className="v2-quote">
                  “{PROFILE_DATA.owner.tagline}”
                </blockquote>
              </section>

              <section className="v2-card">
                <h4 className="v2-sec-title">
                  <BookOpen size={15} />
                  个人简介
                </h4>
                <div className="v2-prose">
                  {PROFILE_DATA.owner.bioParagraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </section>

              <section className="v2-card">
                <h4 className="v2-sec-title">
                  <Sparkles size={15} />
                  创作习惯与原则
                </h4>
                <div className="v2-principles">
                  {PROFILE_DATA.owner.principles.map((item) => (
                    <div key={item.title} className="v2-principle">
                      <strong>{item.title}</strong>
                      <p>{item.desc}</p>
                    </div>
                  ))}
                </div>
                <div className="v2-tags" style={{ marginTop: 14 }}>
                  {PROFILE_DATA.owner.hobbies.map((hobby) => (
                    <span key={hobby} className="v2-tag is-warm">
                      # {hobby}
                    </span>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeDrawer === 'skills' && (
            <div className="v2-drawer-stack">
              {PROFILE_DATA.skills.map((group) => (
                <section key={group.category} className="v2-card">
                  <h3 className="v2-card-title">{group.category}</h3>
                  <p className="v2-card-sub">{group.subtitle}</p>
                  <div className="v2-skills">
                    {group.items.map((item) => (
                      <div key={item.name} className="v2-skill-row">
                        <div className="v2-skill-main">
                          <span className="v2-skill-name">{item.name}</span>
                          <span className={`v2-level v2-level-${item.level}`}>
                            {item.level}
                          </span>
                        </div>
                        {item.note && <p className="v2-skill-note">{item.note}</p>}
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {activeDrawer === 'awards' && (
            <div className="v2-drawer-stack">
              {PROFILE_DATA.awards.map((award) => (
                <article key={award.id} className="v2-card">
                  <div className="v2-card-top">
                    <span className="v2-year">{award.year}</span>
                    <span className="v2-rank">{award.rank}</span>
                  </div>
                  <h3 className="v2-card-title">{award.title}</h3>
                  <p className="v2-issuer">{award.issuer}</p>
                  <p className="v2-card-desc">{award.summary}</p>
                </article>
              ))}
            </div>
          )}

          {activeDrawer === 'resume' && (
            <div className="v2-drawer-stack">
              <section className="v2-card">
                <h4 className="v2-sec-title">核心概览</h4>
                <p className="v2-card-desc">{PROFILE_DATA.resume.summary}</p>
                <ul className="v2-bullets">
                  {PROFILE_DATA.resume.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </section>

              <section className="v2-card">
                <h4 className="v2-sec-title">工作与实践经历</h4>
                <div className="v2-timeline">
                  {PROFILE_DATA.resume.experiences.map((exp) => (
                    <div key={exp.period + exp.role} className="v2-tl-item">
                      <span className="v2-tl-period">{exp.period}</span>
                      <h5 className="v2-tl-role">{exp.role}</h5>
                      <p className="v2-tl-org">{exp.org}</p>
                      <ul className="v2-tl-bullets">
                        {exp.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              <section className="v2-card">
                <h4 className="v2-sec-title">教育背景</h4>
                <div className="v2-tl-item">
                  <span className="v2-tl-period">
                    {PROFILE_DATA.resume.education.period}
                  </span>
                  <h5 className="v2-tl-role">
                    {PROFILE_DATA.resume.education.school}
                  </h5>
                  <p className="v2-tl-org">
                    {PROFILE_DATA.resume.education.major}
                  </p>
                </div>
              </section>
            </div>
          )}

          {activeDrawer === 'contact' && (
            <div className="v2-drawer-stack">
              <section className="v2-card">
                <p className="v2-card-desc">{PROFILE_DATA.contact.greeting}</p>
                <p className="v2-contact-reply">
                  <Sparkles size={13} />
                  <span>{PROFILE_DATA.contact.responseTime}</span>
                </p>
              </section>

              <div className="v2-drawer-stack">
                {PROFILE_DATA.contact.socials.map((s) => (
                  <div key={s.name} className="v2-card v2-contact-card">
                    <div className="v2-contact-info">
                      <div className="v2-contact-ico">
                        {s.name === 'Email' ? (
                          <Mail size={18} />
                        ) : (
                          <Github size={18} />
                        )}
                      </div>
                      <div>
                        <h4 className="v2-contact-name">{s.name}</h4>
                        <p className="v2-contact-val">{s.value}</p>
                        <p className="v2-contact-note">{s.note}</p>
                      </div>
                    </div>
                    <div className="v2-card-actions">
                      {s.copyable && (
                        <button
                          type="button"
                          className="v2-btn-link is-primary"
                          onClick={() => handleCopy(s.value)}
                        >
                          {copiedValue === s.value ? (
                            <>
                              <Check size={14} />
                              已复制
                            </>
                          ) : (
                            <>
                              <Copy size={14} />
                              复制邮箱
                            </>
                          )}
                        </button>
                      )}
                      <a
                        href={s.href}
                        target={s.href.startsWith('http') ? '_blank' : undefined}
                        rel="noreferrer"
                        className="v2-btn-link"
                      >
                        <ExternalLink size={14} />
                        前往
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
