/**
 * V3 Markdown 博客引擎
 * --------------------------------------------------------------------------
 * 写新文章：在 ./posts/ 下新建 `my-slug.md`，文件名即 slug。frontmatter 示例：
 *
 *   ---
 *   title: 文章标题
 *   date: 2026-12-31
 *   tags: [日常, 前端]
 *   summary: 一句话摘要
 *   cover: /images/cover.jpg   # 可选
 *   draft: true                # 可选，生产环境不会出现
 *   ---
 *
 * 只依赖 marked + highlight.js/core（仅注册少量语言，控制体积）。
 */
import { Marked, type Tokens } from 'marked';
import hljs from 'highlight.js/lib/core';
import typescript from 'highlight.js/lib/languages/typescript';
import javascript from 'highlight.js/lib/languages/javascript';
import css from 'highlight.js/lib/languages/css';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import xml from 'highlight.js/lib/languages/xml';

hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('css', css);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('json', json);
hljs.registerLanguage('xml', xml);
hljs.registerAliases(['ts', 'tsx'], { languageName: 'typescript' });
hljs.registerAliases(['js', 'jsx', 'mjs'], { languageName: 'javascript' });
hljs.registerAliases(['sh', 'shell', 'zsh', 'powershell'], { languageName: 'bash' });
hljs.registerAliases(['html', 'svg', 'vue'], { languageName: 'xml' });

/* ------------------------------------------------------------------ types */

export interface TocItem {
  id: string;
  text: string;
  depth: 2 | 3;
}

export interface PostMeta {
  slug: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  tags: string[];
  summary: string;
  cover?: string;
  draft: boolean;
  /** 估算阅读分钟数（中文 ≈ 400 字/分钟，英文 ≈ 200 词/分钟） */
  readingMinutes: number;
  /** 字数（中文按字、英文按词） */
  wordCount: number;
}

export interface Post extends PostMeta {
  html: string;
  toc: TocItem[];
}

type FrontmatterValue = string | boolean | string[];

/* ------------------------------------------------------- frontmatter */

function unquote(value: string): string {
  const v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1).replace(/\\"/g, '"');
  }
  return v;
}

function parseScalar(raw: string): FrontmatterValue {
  const v = raw.trim();
  if (v.startsWith('[') && v.endsWith(']')) {
    return v
      .slice(1, -1)
      .split(',')
      .map((s) => unquote(s))
      .filter(Boolean);
  }
  if (v === 'true') return true;
  if (v === 'false') return false;
  return unquote(v);
}

/** 极简 frontmatter 解析：字符串 / 引号字符串 / [a, b] 数组 / `- item` 块数组 / 布尔值 / 日期（按字符串保留） */
export function parseFrontmatter(raw: string): { data: Record<string, FrontmatterValue>; body: string } {
  const match = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw);
  if (!match) return { data: {}, body: raw };
  const data: Record<string, FrontmatterValue> = {};
  let listKey: string | null = null;
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const listItem = /^\s+-\s+(.*)$/.exec(line);
    if (listItem && listKey) {
      const current = data[listKey];
      const arr = Array.isArray(current) ? current : [];
      arr.push(unquote(listItem[1]));
      data[listKey] = arr;
      continue;
    }
    const kv = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!kv) continue;
    const [, key, rest] = kv;
    // 去掉行尾注释（不在引号内时）
    const value = /^["']/.test(rest.trim()) ? rest : rest.replace(/\s+#.*$/, '');
    if (value.trim() === '') {
      listKey = key;
      data[key] = [];
    } else {
      listKey = null;
      data[key] = parseScalar(value);
    }
  }
  return { data, body: raw.slice(match[0].length) };
}

/* ---------------------------------------------------------- helpers */

const CJK_RE = /[\u3400-\u9fff\uf900-\ufaff]/g;

function toPlainText(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
    .replace(/[#>*_~|\-[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(plain: string): { cjk: number; latin: number } {
  const cjk = (plain.match(CJK_RE) ?? []).length;
  const latin = (plain.replace(CJK_RE, ' ').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) ?? []).length;
  return { cjk, latin };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

/** 生成标题锚点：保留中文、字母、数字，其他转成连字符 */
export function slugifyHeading(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/<[^>]+>/g, '')
      .replace(/&[a-z#0-9]+;/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

/* ---------------------------------------------------------- renderer */

let activeToc: TocItem[] = [];
let usedIds = new Map<string, number>();

const md = new Marked({ gfm: true, breaks: false });
md.use({
  renderer: {
    heading(token: Tokens.Heading) {
      const inner = this.parser.parseInline(token.tokens);
      const text = inner.replace(/<[^>]+>/g, '').trim();
      const base = `h-${slugifyHeading(text)}`;
      const n = usedIds.get(base) ?? 0;
      usedIds.set(base, n + 1);
      const id = n ? `${base}-${n}` : base;
      if (token.depth === 2 || token.depth === 3) {
        activeToc.push({ id, text, depth: token.depth });
      }
      return `<h${token.depth} id="${id}" class="v3p-md-h">${inner}</h${token.depth}>\n`;
    },
    code(token: Tokens.Code) {
      const rawLang = (token.lang ?? '').trim().split(/\s+/)[0].toLowerCase();
      const known = rawLang && hljs.getLanguage(rawLang);
      const highlighted = known
        ? hljs.highlight(token.text, { language: rawLang, ignoreIllegals: true }).value
        : escapeHtml(token.text);
      const label = rawLang || 'text';
      return (
        `<figure class="v3p-code" data-lang="${escapeHtml(label)}">` +
        `<figcaption class="v3p-code-head"><span class="v3p-code-dots" aria-hidden="true"><i></i><i></i><i></i></span>` +
        `<span class="v3p-code-lang">${escapeHtml(label)}</span>` +
        `<button type="button" class="v3p-code-copy" data-copy-code aria-label="复制代码">复制</button></figcaption>` +
        `<pre><code class="hljs language-${escapeHtml(label)}">${highlighted}</code></pre></figure>\n`
      );
    },
    link(token: Tokens.Link) {
      const inner = this.parser.parseInline(token.tokens);
      const external = /^https?:\/\//.test(token.href);
      const title = token.title ? ` title="${escapeHtml(token.title)}"` : '';
      return `<a href="${escapeHtml(token.href)}"${title}${external ? ' target="_blank" rel="noreferrer noopener"' : ''}>${inner}</a>`;
    },
    image(token: Tokens.Image) {
      const title = token.title ? `<figcaption>${escapeHtml(token.title)}</figcaption>` : '';
      return `<figure class="v3p-md-img"><img src="${escapeHtml(token.href)}" alt="${escapeHtml(token.text)}" loading="lazy" decoding="async" />${title}</figure>`;
    },
  },
});

function renderMarkdown(body: string): { html: string; toc: TocItem[] } {
  activeToc = [];
  usedIds = new Map();
  const raw = md.parse(body, { async: false }) as string;
  const html = raw
    .replace(/<table>/g, '<div class="v3p-md-table"><table>')
    .replace(/<\/table>/g, '</table></div>');
  const toc = activeToc;
  activeToc = [];
  return { html, toc };
}

/* ------------------------------------------------------------- store */

interface PostRecord extends PostMeta {
  body: string;
  plain: string;
}

const rawFiles = import.meta.glob('./posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function toDateString(v: FrontmatterValue | undefined): string {
  if (typeof v !== 'string') return '1970-01-01';
  return v.slice(0, 10);
}

const records: PostRecord[] = Object.entries(rawFiles)
  .map(([path, raw]): PostRecord => {
    const slug = path.split('/').pop()!.replace(/\.md$/, '');
    const { data, body } = parseFrontmatter(raw);
    const plain = toPlainText(body);
    const { cjk, latin } = countWords(plain);
    const tagsValue = data.tags;
    return {
      slug,
      title: typeof data.title === 'string' ? data.title : slug,
      date: toDateString(data.date),
      tags: Array.isArray(tagsValue) ? tagsValue : typeof tagsValue === 'string' ? [tagsValue] : [],
      summary: typeof data.summary === 'string' ? data.summary : plain.slice(0, 80),
      cover: typeof data.cover === 'string' ? data.cover : undefined,
      draft: data.draft === true,
      wordCount: cjk + latin,
      readingMinutes: Math.max(1, Math.ceil(cjk / 400 + latin / 200)),
      body,
      plain,
    };
  })
  .filter((p) => !(import.meta.env.PROD && p.draft))
  .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

function toMeta(r: PostRecord): PostMeta {
  const { body: _body, plain: _plain, ...meta } = r;
  void _body;
  void _plain;
  return meta;
}

const metas: PostMeta[] = records.map(toMeta);
const rendered = new Map<string, Post>();

/** 全部文章（按日期倒序，生产环境不含草稿） */
export function getAllPosts(): PostMeta[] {
  return metas;
}

/** 单篇文章（首次访问时渲染并缓存） */
export function getPost(slug: string): Post | undefined {
  const cached = rendered.get(slug);
  if (cached) return cached;
  const rec = records.find((r) => r.slug === slug);
  if (!rec) return undefined;
  const { html, toc } = renderMarkdown(rec.body);
  const post: Post = { ...toMeta(rec), html, toc };
  rendered.set(slug, post);
  return post;
}

/** 上一篇（更新） / 下一篇（更早） */
export function getAdjacentPosts(slug: string): { newer?: PostMeta; older?: PostMeta } {
  const i = metas.findIndex((p) => p.slug === slug);
  if (i < 0) return {};
  return { newer: metas[i - 1], older: metas[i + 1] };
}

/** 全部标签及其文章数（按数量倒序） */
export function getAllTags(): { tag: string; count: number }[] {
  const map = new Map<string, number>();
  for (const p of metas) for (const t of p.tags) map.set(t, (map.get(t) ?? 0) + 1);
  return [...map.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** 摘录正文纯文本（供终端 `cat` 等使用） */
export function getPostExcerpt(slug: string, maxChars = 360): string {
  const rec = records.find((r) => r.slug === slug);
  if (!rec) return '';
  return rec.plain.length > maxChars ? `${rec.plain.slice(0, maxChars)}…` : rec.plain;
}

/** 全文搜索：标题 > 标签 > 摘要 > 正文 */
export function searchPosts(q: string): PostMeta[] {
  const query = q.trim().toLowerCase();
  if (!query) return metas;
  const terms = query.split(/\s+/).filter(Boolean);
  return records
    .map((r) => {
      let score = 0;
      for (const t of terms) {
        const title = r.title.toLowerCase().includes(t) ? 8 : 0;
        const tag = r.tags.some((x) => x.toLowerCase().includes(t)) ? 5 : 0;
        const summary = r.summary.toLowerCase().includes(t) ? 3 : 0;
        const body = r.plain.toLowerCase().includes(t) ? 1 : 0;
        const s = title + tag + summary + body;
        if (!s) return { r, score: 0 };
        score += s;
      }
      return { r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.r.date.localeCompare(a.r.date))
    .map((x) => toMeta(x.r));
}
