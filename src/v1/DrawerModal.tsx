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

interface DrawerModalProps {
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
    subtitle: '屏幕背后正在发光的作品与实验',
    objectTag: '桌面显示器',
  },
  about: {
    title: '关于我',
    subtitle: '这间暖灯小屋的主人',
    objectTag: '墙上海报',
  },
  skills: {
    title: '技术栈与工具墙',
    subtitle: '挂在洞洞板上的顺手武器库',
    objectTag: '原木洞洞板',
  },
  awards: {
    title: '获奖与里程碑',
    subtitle: '摆在原木窄隔板上的小小纪念',
    objectTag: '原木窄隔板',
  },
  resume: {
    title: '一页纸简历',
    subtitle: '翻开手账本，快速了解我的经历',
    objectTag: '皮质手账本',
  },
  contact: {
    title: '联系我',
    subtitle: '来信交流、合作或聊聊生活',
    objectTag: '桌面手机',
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

export function DrawerModal({
  activeDrawer,
  mode,
  onClose,
  onSwitchDrawer,
}: DrawerModalProps) {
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
        return <Monitor size={18} />;
      case 'about':
        return <User size={18} />;
      case 'skills':
        return <Wrench size={18} />;
      case 'awards':
        return <Award size={18} />;
      case 'resume':
        return <FileText size={18} />;
      case 'contact':
        return <Smartphone size={18} />;
    }
  };

  return (
    <div
      className={`drawer-backdrop ${mode === 'day' ? 'is-day' : 'is-night'}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
    >
      <aside
        className="drawer-panel"
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        <header className="drawer-header">
          <div className="drawer-header-top">
            <span className="drawer-object-pill">
              {renderIcon(activeDrawer)}
              <span>{meta.objectTag}</span>
            </span>
            <button
              type="button"
              className="drawer-close-btn"
              onClick={onClose}
              aria-label="关闭抽屉"
            >
              <X size={18} />
            </button>
          </div>
          <h2 className="drawer-title">{meta.title}</h2>
          <p className="drawer-subtitle">{meta.subtitle}</p>

          <nav className="drawer-quick-tabs" aria-label="切换内容分区">
            {QUICK_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`drawer-tab-btn ${activeDrawer === tab.key ? 'is-active' : ''}`}
                onClick={() => onSwitchDrawer(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        <div className="drawer-body" data-lenis-prevent>
          {activeDrawer === 'projects' && (
            <div className="drawer-stack">
              {PROFILE_DATA.projects.map((proj) => (
                <article key={proj.id} className="cozy-card project-card">
                  <div className="card-top-row">
                    <h3 className="card-title">{proj.name}</h3>
                    <span className={`status-badge status-${proj.status}`}>
                      {proj.status}
                    </span>
                  </div>
                  <p className="project-tagline">{proj.tagline}</p>
                  <p className="card-desc">{proj.description}</p>
                  {proj.highlight && (
                    <div className="project-highlight">
                      <Sparkles size={14} />
                      <span>{proj.highlight}</span>
                    </div>
                  )}
                  <div className="tag-list">
                    {proj.techStack.map((tech) => (
                      <span key={tech} className="tag-chip">
                        {tech}
                      </span>
                    ))}
                  </div>
                  {(proj.liveUrl || proj.repoUrl) && (
                    <div className="card-actions">
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="action-link is-primary"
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
                          className="action-link"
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
            <div className="drawer-stack">
              <section className="cozy-card about-hero-card">
                <div className="about-identity">
                  <div className="about-monogram" aria-hidden="true">
                    33
                  </div>
                  <div>
                    <h3 className="about-name">{PROFILE_DATA.owner.name}</h3>
                    <p className="about-role">{PROFILE_DATA.owner.title}</p>
                    <p className="about-location">
                      <MapPin size={13} />
                      <span>{PROFILE_DATA.owner.location}</span>
                    </p>
                  </div>
                </div>
                <blockquote className="about-quote">
                  “{PROFILE_DATA.owner.tagline}”
                </blockquote>
              </section>

              <section className="cozy-card">
                <h4 className="section-heading">
                  <BookOpen size={15} />
                  个人简介
                </h4>
                <div className="prose-block">
                  {PROFILE_DATA.owner.bioParagraphs.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </section>

              <section className="cozy-card">
                <h4 className="section-heading">
                  <Sparkles size={15} />
                  创作习惯与原则
                </h4>
                <div className="principle-grid">
                  {PROFILE_DATA.owner.principles.map((item) => (
                    <div key={item.title} className="principle-item">
                      <strong>{item.title}</strong>
                      <p>{item.desc}</p>
                    </div>
                  ))}
                </div>
                <div className="tag-list" style={{ marginTop: '14px' }}>
                  {PROFILE_DATA.owner.hobbies.map((hobby) => (
                    <span key={hobby} className="tag-chip is-warm">
                      # {hobby}
                    </span>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeDrawer === 'skills' && (
            <div className="drawer-stack">
              {PROFILE_DATA.skills.map((group) => (
                <section key={group.category} className="cozy-card">
                  <h3 className="card-title">{group.category}</h3>
                  <p className="card-subnote">{group.subtitle}</p>
                  <div className="skill-list">
                    {group.items.map((item) => (
                      <div key={item.name} className="skill-row">
                        <div className="skill-row-main">
                          <span className="skill-name">{item.name}</span>
                          <span className={`level-pill level-${item.level}`}>
                            {item.level}
                          </span>
                        </div>
                        {item.note && <p className="skill-note">{item.note}</p>}
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {activeDrawer === 'awards' && (
            <div className="drawer-stack">
              {PROFILE_DATA.awards.map((award) => (
                <article key={award.id} className="cozy-card award-card">
                  <div className="card-top-row">
                    <span className="award-year">{award.year}</span>
                    <span className="award-rank">{award.rank}</span>
                  </div>
                  <h3 className="card-title">{award.title}</h3>
                  <p className="award-issuer">{award.issuer}</p>
                  <p className="card-desc">{award.summary}</p>
                </article>
              ))}
            </div>
          )}

          {activeDrawer === 'resume' && (
            <div className="drawer-stack">
              <section className="cozy-card">
                <h4 className="section-heading">核心概览</h4>
                <p className="card-desc">{PROFILE_DATA.resume.summary}</p>
                <ul className="highlight-bullets">
                  {PROFILE_DATA.resume.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </section>

              <section className="cozy-card">
                <h4 className="section-heading">工作与实践经历</h4>
                <div className="timeline-list">
                  {PROFILE_DATA.resume.experiences.map((exp) => (
                    <div key={exp.period + exp.role} className="timeline-item">
                      <span className="timeline-period">{exp.period}</span>
                      <h5 className="timeline-role">{exp.role}</h5>
                      <p className="timeline-org">{exp.org}</p>
                      <ul className="timeline-bullets">
                        {exp.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              <section className="cozy-card">
                <h4 className="section-heading">教育背景</h4>
                <div className="timeline-item">
                  <span className="timeline-period">
                    {PROFILE_DATA.resume.education.period}
                  </span>
                  <h5 className="timeline-role">
                    {PROFILE_DATA.resume.education.school}
                  </h5>
                  <p className="timeline-org">
                    {PROFILE_DATA.resume.education.major}
                  </p>
                </div>
              </section>
            </div>
          )}

          {activeDrawer === 'contact' && (
            <div className="drawer-stack">
              <section className="cozy-card">
                <p className="card-desc">{PROFILE_DATA.contact.greeting}</p>
                <p className="contact-response">
                  <Sparkles size={14} />
                  <span>{PROFILE_DATA.contact.responseTime}</span>
                </p>
              </section>

              <div className="contact-list">
                {PROFILE_DATA.contact.socials.map((s) => (
                  <div key={s.name} className="cozy-card contact-card">
                    <div className="contact-info">
                      <div className="contact-icon">
                        {s.name === 'Email' ? (
                          <Mail size={18} />
                        ) : (
                          <Github size={18} />
                        )}
                      </div>
                      <div>
                        <h4 className="contact-name">{s.name}</h4>
                        <p className="contact-value">{s.value}</p>
                        <p className="contact-note">{s.note}</p>
                      </div>
                    </div>
                    <div className="contact-actions">
                      {s.copyable && (
                        <button
                          type="button"
                          className="action-link is-primary"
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
                        className="action-link"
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
