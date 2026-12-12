---
title: 一篇 Markdown 排版示例
date: 2026-11-20
tags: [示例, Markdown, 排版]
summary: （示例文章）标题、列表、引用、表格、行内代码与多语言代码块——一次看完这本手账能排出什么样子。
---

这是一篇**排版测试**用的示例文章，覆盖了常见的 Markdown 语法。写新文章时，可以把它当作速查表。

## 文字与强调

普通段落里可以有 **粗体**、*斜体*、~~删除线~~，以及 `行内代码`。链接长这样：[Vite 官网](https://vitejs.dev)。

中文排版的一个小细节：中英文之间留一个空格，比如「用 React 写界面」，读起来会更舒服。

## 列表

### 无序列表

- 一杯手冲咖啡
- 一张黑胶唱片
  - Lo-fi
  - 钢琴
- 一个安静的下午

### 有序列表

1. 打开编辑器
2. 写下第一行
3. 保存，然后去散个步

### 任务列表

- [x] 搭好博客引擎
- [x] 写一篇示例文章
- [ ] 写一篇真正的文章

## 引用

> 好的界面像一间收拾得刚刚好的房间：东西都在手边，但你不会被它们打扰。
>
> —— 写在便利贴上的一句话

## 表格

| 语法 | 效果 | 备注 |
| :--- | :---: | ---: |
| `**粗体**` | **粗体** | 最常用 |
| `*斜体*` | *斜体* | 中文慎用 |
| `` `code` `` | `code` | 等宽字体 |

## 代码块

TypeScript：

```ts
interface Post {
  slug: string;
  title: string;
  tags: string[];
}

export function byDateDesc(a: Post & { date: string }, b: Post & { date: string }) {
  return b.date.localeCompare(a.date);
}
```

CSS：

```css
.v3p-paper {
  background: #f6efe2;
  color: #2a221b;
  /* 纸张的横线 */
  background-image: repeating-linear-gradient(transparent 0 31px, rgba(107, 74, 47, 0.08) 31px 32px);
}
```

Bash：

```bash
# 新建一篇文章
touch src/v3/content/posts/my-first-post.md
npm run dev
```

JSON：

```json
{ "title": "Hello", "draft": false, "tags": ["日常"] }
```

## 分割线

上面是正文，下面是结尾。

---

写完了。去泡杯茶吧。
