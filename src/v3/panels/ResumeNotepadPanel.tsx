import { useEffect } from 'react';
import { Briefcase, Check, Copy, GraduationCap, Mail, MapPin, Printer, Sparkles, Github } from 'lucide-react';
import { owner, resume, skills } from '../content/site';
import { CloseButton, useCopy, type PanelProps } from './shared';

const SPIRAL_RINGS = Array.from({ length: 14 }, (_, i) => i);

export function ResumeNotepadPanel({ onClose }: PanelProps) {
  const [copied, copy] = useCopy();

  // 挂在 body 上的类名用于作用域化 @media print，仅在简历打开时单独打印简历页
  useEffect(() => {
    document.body.classList.add('v3p-print-resume');
    return () => {
      document.body.classList.remove('v3p-print-resume');
    };
  }, []);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="v3p-notepad" role="dialog" aria-modal="true" aria-label="螺旋便签本 · 一页纸简历">
      {/* 顶部真实感螺旋装订环（打印时隐藏） */}
      <div className="v3p-spiral-bar v3p-no-print" aria-hidden="true">
        {SPIRAL_RINGS.map((i) => (
          <span key={i} className="v3p-spiral-ring">
            <i className="v3p-spiral-wire" />
            <i className="v3p-spiral-hole" />
          </span>
        ))}
      </div>

      {/* 顶部操作条（打印时隐藏） */}
      <header className="v3p-notepad-toolbar v3p-no-print">
        <div className="v3p-notepad-toolbar-left">
          <span className="v3p-notepad-kicker">ONE-PAGE RESUME</span>
          <h2>一页纸简历</h2>
        </div>
        <div className="v3p-notepad-toolbar-right">
          <button
            type="button"
            className="v3p-btn-ghost v3p-btn-sm"
            onClick={() => void copy(owner.email, 'resume-email')}
          >
            {copied === 'resume-email' ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied === 'resume-email' ? '已复制邮箱' : '复制邮箱'}</span>
          </button>
          <button type="button" className="v3p-btn-primary v3p-btn-sm" onClick={handlePrint}>
            <Printer size={14} />
            <span>打印 / 保存 PDF</span>
          </button>
          <CloseButton onClose={onClose} />
        </div>
      </header>

      {/* 可滚动的横线信纸主体（打印唯一输出目标） */}
      <div className="v3p-notepad-scroll" data-lenis-prevent>
        <article className="v3p-resume-sheet v3p-resume-print-root">
          <header className="v3p-resume-header">
            <div>
              <h1 className="v3p-resume-name">
                {owner.name} <span className="v3p-resume-handle">{owner.handle}</span>
              </h1>
              <p className="v3p-resume-role">{owner.title}</p>
            </div>
            <ul className="v3p-resume-contact">
              <li>
                <MapPin size={13} />
                <span>{owner.location}</span>
              </li>
              <li>
                <Mail size={13} />
                <a href={`mailto:${owner.email}`}>{owner.email}</a>
              </li>
              <li>
                <Github size={13} />
                <a href={owner.github} target="_blank" rel="noreferrer noopener">
                  {owner.github.replace(/^https?:\/\//, '')}
                </a>
              </li>
            </ul>
          </header>

          {/* 个人简介 */}
          <section className="v3p-resume-section">
            <h3 className="v3p-resume-heading">个人简介</h3>
            <p className="v3p-resume-summary">{resume.summary}</p>
          </section>

          {/* 核心亮点 */}
          <section className="v3p-resume-section">
            <h3 className="v3p-resume-heading">
              <Sparkles size={14} />
              <span>核心亮点</span>
            </h3>
            <ul className="v3p-resume-highlights">
              {resume.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          {/* 经历时间线 */}
          <section className="v3p-resume-section">
            <h3 className="v3p-resume-heading">
              <Briefcase size={14} />
              <span>经历时间线</span>
            </h3>
            <ol className="v3p-timeline">
              {resume.experiences.map((exp) => (
                <li key={`${exp.period}-${exp.role}`} className="v3p-timeline-item">
                  <div className="v3p-timeline-dot" aria-hidden="true" />
                  <div className="v3p-timeline-content">
                    <div className="v3p-timeline-head">
                      <strong>{exp.role}</strong>
                      <span className="v3p-timeline-period">{exp.period}</span>
                    </div>
                    <div className="v3p-timeline-org">{exp.org}</div>
                    <ul className="v3p-timeline-bullets">
                      {exp.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* 核心技术速览 */}
          <section className="v3p-resume-section">
            <h3 className="v3p-resume-heading">技术能力</h3>
            <div className="v3p-resume-skills">
              {skills.map((group) => (
                <div key={group.category} className="v3p-resume-skill-row">
                  <span className="v3p-resume-skill-cat">{group.category}</span>
                  <span className="v3p-resume-skill-items">
                    {group.items.map((i) => i.name).join(' · ')}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* 教育背景 */}
          <section className="v3p-resume-section v3p-resume-section-last">
            <h3 className="v3p-resume-heading">
              <GraduationCap size={15} />
              <span>教育背景</span>
            </h3>
            <div className="v3p-resume-edu">
              <div>
                <strong>{resume.education.school}</strong>
                <p>{resume.education.major}</p>
              </div>
              <span className="v3p-timeline-period">{resume.education.period}</span>
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
