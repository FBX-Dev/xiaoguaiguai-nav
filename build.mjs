#!/usr/bin/env node
/**
 * build.mjs · xiaoguaiguai.cn 静态构建
 * ------------------------------------------------------------
 * 站点定位：家庭与成长主题的**内容站**（原创文章 + 自研实用工具），
 *           不承载外部资源导航。
 *
 * 输入（仓库根，均入库）：
 *   posts/*.md        文章（frontmatter + markdown，Sveltia CMS 按篇读写）
 *   tools/tools.json  工具索引
 *   tools/<slug>.html 各工具页面片段（外壳由本脚本注入）
 *   admin/            Sveltia CMS 后台
 *   favicon.svg / _headers
 *
 * 输出：_dist/（构建产物，不入库）
 *   index.html        首页（【生成】置顶精选 + 最新文章 + 分类入口 + 实用工具）
 *   posts.json        【生成】文章索引，按日期倒序（供站内检索/降级）
 *   posts/index.html  【生成】文章列表页
 *   posts/<slug>/index.html 【生成】文章详情页
 *   category/<slug>/index.html 【生成】分类页 × 5
 *   tools.json        【生成】工具索引（从 tools/tools.json 派生）
 *   tools/index.html  【生成】工具列表页
 *   tools/<slug>/index.html 【生成】工具页（从 tools/<slug>.html 注入外壳）
 *
 * 设计取舍：
 *   - 零依赖：不引入 markdown 库，自带最小渲染器（够用即可，避免构建链脆弱）
 *   - 页面样式全部内联：本 zone 忽略 query string、无 purge 权限，外部 CSS 改版
 *     必须换路径才能生效（项目铁律 7）；内联则零子资源、零缓存问题。
 *   - 首页**构建时静态生成**（非运行时 fetch）：内容站依赖 SEO，静态 HTML
 *     可被爬虫直接抓取；同时彻底消除 fetch 失败导致的空白页路径。
 *   - 顶部站头 + 导航栏由 topbar() 统一注入，所有页面共用一套，改一次全站生效。
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC_POSTS = path.join(ROOT, "posts");
const SRC_TOOLS = path.join(ROOT, "tools");
const SRC_PAGES = path.join(ROOT, "pages");
const SRC_DATA = path.join(ROOT, "data");
const SRC_ASSETS = path.join(ROOT, "assets");
const OUT = path.join(ROOT, "_dist");

const SITE = {
  title: "小乖乖",
  subtitle: "不必事事都乖",
  // 品牌主张：从站名本身长出来 ——「乖」本义为「相背、背离」（《说文》），
  // 元明以后才反过来变成「听话、顺从」。全站 60 篇里「乖」只出现 2 次，
  // 且两次都在反对它（反对用「你真乖」换孩子顺从、反对被「要懂事」绑架）。
  slogan: "小乖乖，不是要你听话",
  // 首页品牌区已按用户要求移除（原区块与焦点图合占首屏、压缩了阅读空间）。
  // 这段副标文案保留备用，当前不在任何页面渲染。
  sloganSub: "那些说不出口的话、忍下去的事、算不清的账，都可以一件件理清。",
  origin: "https://xiaoguaiguai.cn",
  // 社交分享卡（og:image）：1200×630，由 _gen_og.py 生成后上传 R2。
  // 为什么自己画而不用配图：ImageGen 固定 1536×1024 且右下角带水印，
  // 裁到 1.91:1 会切掉画面；分享卡上的中文标题必须清晰可控，故用 PIL 精确排版。
  ogImage: "https://xiaoguaiguai.cn/media/covers/og-brand.png",
  ogImageW: 1200,
  ogImageH: 630,
  email: "contact@xiaoguaiguai.cn",
  // <title> 后缀用于搜索引擎（需要关键词），品牌主张用于社交分享（需要传播力），
  // 两者需求不同，因此分开处理，不硬塞进同一句。
  seoSuffix: "家庭与成长实用内容站",
  desc: "小乖乖是一个不劝你忍的家庭实用内容站。原创文章覆盖婴幼儿养育、儿童教育、女性成长、家庭关系与两性亲密成长，帮你把说不出口的话说出口、把算不清的账算清楚；并提供 30 个免费实用工具，全部本地运行、不上传任何数据。",
  disclaimer:
    "本站内容仅为经验分享与知识科普，不提供医疗诊断、诊疗建议。" +
    "涉及健康、育儿、心理问题时请以专业人士意见为准。所有内容仅供学习参考。",
};

/** 分类顺序（固定 5 个） */
const CATS = [
  { name: "🧸 婴幼儿养育", slug: "yuer", cover: "yuer-content", brief: "喂养、睡眠、发育、疫苗记录" },
  { name: "📖 儿童教育", slug: "jiaoyu", cover: "jiaoyu-content", brief: "亲子阅读、习惯养成、兴趣选择" },
  { name: "🌷 女性成长", slug: "nvxing", cover: "nvxing-content", brief: "情绪、时间、自我重启" },
  { name: "🏠 家庭关系", slug: "jiating", cover: "jiating-content", brief: "家务分工、预算、隔代沟通" },
  { name: "💞 两性亲密成长", slug: "qinmi", cover: "qinmi-content", brief: "沟通、边界、婚姻经营" },
];
const catOf = (name) =>
  CATS.find((c) => c.name === name) || CATS.find((c) => name && name.includes(c.name.replace(/^\S+\s*/, "")));

const log = (...a) => console.log(...a);
const ensure = (d) => fs.mkdirSync(d, { recursive: true });

/**
 * 清空构建产物目录。
 * 不用 fs.rmSync(dir) 整目录删除 —— 本机 Node 被 safe-delete shim 接管，
 * 整目录删除会走「移到回收站」，一旦目录被占用（例如本地 http.server 正在
 * 服务 _dist）就整体失败。改为逐项删除内容、保留目录本身，更稳。
 */
function rmrf(d) {
  if (!fs.existsSync(d)) return;
  for (const name of fs.readdirSync(d)) {
    const p = path.join(d, name);
    try {
      fs.rmSync(p, { recursive: true, force: true, maxRetries: 3 });
    } catch (e) {
      log(`  ⚠️ 无法清理 ${name}（${e.code || e.message}），跳过`);
    }
  }
}

/* ============================================================
 * 一、markdown 渲染（最小实现，先转义再套标记，防注入）
 * ========================================================== */

const escapeHtml = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function inline(s) {
  // 先取出行内代码，避免其中的 * _ [ ] 被后续规则误伤
  const codes = [];
  let t = String(s).replace(/`([^`]+)`/g, (_, c) => {
    codes.push(c);
    return `\u0000C${codes.length - 1}\u0000`;
  });

  t = escapeHtml(t);

  // 链接（href 只放行 http(s) / 站内绝对路径 / 锚点）
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, href) => {
    const ok = /^(https?:\/\/|\/|#)/.test(href);
    if (!ok) return txt;
    const ext = /^https?:\/\//.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${href}"${ext}>${txt}</a>`;
  });

  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");

  // 还原行内代码
  t = t.replace(/\u0000C(\d+)\u0000/g, (_, i) => `<code>${escapeHtml(codes[Number(i)])}</code>`);
  return t;
}

const BLOCK_START = /^(#{1,6}\s|>|```|\s*[-*]\s|\s*\d+\.\s|---|\*\*\*\s*$)/;

/**
 * 渲染 markdown。
 * 标题层级：页面自身已有 h1，正文标题需整体降级。
 * 关键点是「按文档实际出现的最小标题层级对齐」——作者可能从 # 起写，
 * 也可能从 ## 起写（本站 20 篇与 CMS 提示统一用 ##）。若简单用 len+1，
 * 从 ## 起的文档会被推到 h3，既造成 h1→h3 语义跳级，又让 CSS 里
 * article.body h2 的章节装饰完全失效。故先扫出最小层级 minLen，
 * 令 minLen 映射为 h2：lv = len - minLen + 2。
 *
 * 侧栏目录（TOC）需要 h2 的锚点，因此顶层调用时可传入 collect 数组收集标题：
 * 只有「渲染成 h2」的标题才进目录（h3/h4 太细，塞进侧栏反而干扰扫读）。
 * id 用序号 sec-N 而非标题文本：中文标题做 fragment 会被百分号编码成一长串，
 * 且同名标题会撞 id；序号既短又不会重复，反正目录是构建时生成的。
 * @param {string} md
 * @param {number} [baseLv] 递归（引用块）时沿用外层基准，避免内层无标题时重算
 * @param {Array<{id:string,text:string}>} [collect] 传入则收集 h2 标题
 */
function renderMarkdown(md, baseLv, collect) {
  const lines = String(md).replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let li = null; // 当前列表类型
  let buf = [];
  const flushList = () => {
    if (!li) return;
    out.push(`<${li}>${buf.map((x) => `<li>${x}</li>`).join("")}</${li}>`);
    li = null;
    buf = [];
  };

  // 基准层级：正文最小标题层级 → h2
  let minLen = 7;
  for (const l of lines) {
    const mm = /^(#{1,6})\s+/.exec(l);
    if (mm) minLen = Math.min(minLen, mm[1].length);
  }
  const lvBase = baseLv || (minLen === 7 ? 2 : minLen);

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // 代码块
    if (/^\s*```/.test(line)) {
      flushList();
      const code = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
      i++;
      out.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    // 标题
    let m = /^(#{1,6})\s+(.*)$/.exec(line);
    if (m) {
      flushList();
      const lv = Math.min(6, Math.max(2, m[1].length - lvBase + 2));
      const inner = inline(m[2]);
      if (lv === 2 && collect) {
        const id = `sec-${collect.length + 1}`;
        collect.push({ id, text: m[2].replace(/\*\*|`/g, "").trim() });
        out.push(`<h2 id="${id}">${inner}</h2>`);
      } else {
        out.push(`<h${lv}>${inner}</h${lv}>`);
      }
      i++;
      continue;
    }

    // 分割线
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      flushList();
      out.push("<hr />");
      i++;
      continue;
    }

    // 引用
    if (/^>\s?/.test(line)) {
      flushList();
      const q = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${renderMarkdown(q.join("\n"), lvBase)}</blockquote>`);
      continue;
    }

    // 列表
    m = /^\s*[-*]\s+(.*)$/.exec(line);
    if (m) {
      if (li !== "ul") { flushList(); li = "ul"; }
      buf.push(inline(m[1]));
      i++;
      continue;
    }
    m = /^\s*\d+\.\s+(.*)$/.exec(line);
    if (m) {
      if (li !== "ol") { flushList(); li = "ol"; }
      buf.push(inline(m[1]));
      i++;
      continue;
    }

    // 空行
    if (/^\s*$/.test(line)) { flushList(); i++; continue; }

    // 段落
    flushList();
    const p = [line];
    i++;
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !BLOCK_START.test(lines[i])) p.push(lines[i++]);
    out.push(`<p>${inline(p.join(" "))}</p>`);
  }
  flushList();
  return out.join("\n");
}

/* ============================================================
 * 二、frontmatter 解析（YAML 子集：标量 + 行内数组）
 * ========================================================== */

/**
 * YAML 子集解析。必须同时兼容两种写法：
 *   ① 手写行内数组  tags: [a, b]
 *   ② Sveltia CMS 保存的块序列 / 块标量
 *        tags:
 *          - a
 *          - b
 *        excerpt: >-
 *          多行折叠文本
 * 若只支持 ①，从后台保存过的文章标签会被静默丢掉。
 */
function parseFrontmatter(raw) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!m) return { data: {}, body: raw };

  const data = {};
  const lines = m[1].split(/\r?\n/);
  const unq = (s) => s.trim().replace(/^["']|["']$/g, "");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s/.test(line)) continue; // 属于上一项的子行，已在其分支内消费
    const mm = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!mm) continue;
    const key = mm[1];
    const v = mm[2].trim();

    // 值为空或块指示符（> / |- / |）→ 消费后续缩进行
    if (v === "" || /^[>|][-+]?$/.test(v)) {
      const kids = [];
      while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) kids.push(lines[++i]);
      if (kids.length && /^\s*-\s/.test(kids[0])) {
        // 块序列 → 数组
        data[key] = kids.map((k) => unq(k.replace(/^\s*-\s*/, ""))).filter(Boolean);
      } else if (kids.length) {
        // 块标量 → 字符串（| 保留换行，> 折成空格）
        const text = kids.map((k) => k.replace(/^\s+/, ""));
        data[key] = v.startsWith("|") ? text.join("\n") : text.join(" ");
      } else {
        data[key] = "";
      }
      continue;
    }

    if (v.startsWith("[") && v.endsWith("]")) {
      data[key] = v.slice(1, -1).split(",").map(unq).filter(Boolean);
    } else if (v === "true" || v === "false") {
      data[key] = v === "true";
    } else {
      data[key] = unq(v);
    }
  }
  return { data, body: m[2] };
}

/* ============================================================
 * 三、页面外壳（样式内联，风格与首页一致）
 * ========================================================== */

const BASE_CSS = `
  :root {
    --bg: #fbfaf8; --panel: #ffffff; --ink: #2f2b27; --ink-2: #4a443d;
    --ink-soft: #7c746b; --ink-mute: #a39a8f;
    --line: #e9e4dc; --line-soft: #f2eee8;
    --accent: #c96f4a; --accent-deep: #a95636; --accent-soft: #fdf3ee;
    --radius: 10px; --radius-lg: 14px;
    --shadow: 0 1px 2px rgba(90,70,50,.04), 0 4px 14px rgba(90,70,50,.05);
    --shadow-hover: 0 2px 4px rgba(90,70,50,.05), 0 10px 26px rgba(90,70,50,.09);
  }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0; background: var(--bg); color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB",
                 "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif;
    line-height: 1.75; font-size: 15px;
    -webkit-font-smoothing: antialiased;
  }
  .wrap { max-width: 1120px; margin: 0 auto; padding: 0 22px; }
  .narrow { max-width: 720px; }

  /* ── 文章页三栏：正文 720 + 间距 36 + 侧栏 288 = 1044（容器内宽 1076）──
     正文宽度保持不变 —— 中文最佳行长约 38 字/行，720px 正好；
     收窄到 640 会挤，放宽到 900 又会掉行，所以填右侧留白而不动正文。
     用 grid 而非 float：侧栏高度随内容变化，grid 能自动对齐且无需清除浮动。 */
  .post-layout { display: grid; grid-template-columns: 720px 288px; gap: 0 36px; align-items: start; }
  /* 三个模块全关时 build 不会渲染 .post-side，此时退回单栏（不留空列） */
  .post-layout:not(:has(> .post-side)) { grid-template-columns: 720px; }
  .post-main { min-width: 0; }

  /* ── 侧边栏 ──
     sticky 顶部留 77px = 站头 61px + 16px 呼吸位，否则吸顶时会被站头压住。
     align-self: start 是 sticky 生效的前提（默认 stretch 会让它跟整栏等高而无法滚动）。

     为什么必须把三块压进视口：侧栏是 sticky 独立滚动区，一旦内容高于
     「视口高 − 97px」，浏览器就会给侧栏加第二条滚动条，与页面滚动条并存，
     观感上像两个不同步的滚动区。所以这里的目标是让总高 ≤ 常见视口可用高：
       · 1080p（视口约 950px → 可用 853px）✅
       · 1440×900（视口 900px → 可用 803px）✅
     实测总高约 780px，两者都塞得下，因此正常桌面屏不会出现内部滚动条。
     限高仍保留作兜底：极端窄高屏（如 1366×768 视口约 660px）下退化为内部滚动，
     此时由下方 max-height 媒体查询把滚动条隐藏，视觉上仍只有页面一条。 */
  .post-side {
    align-self: start; position: sticky; top: 77px;
    max-height: calc(100vh - 97px); overflow-y: auto; overscroll-behavior: contain;
    padding: 16px 0 4px; display: flex; flex-direction: column; gap: 9px;
    scrollbar-width: none;
  }
  /* 滚动条一律隐藏：侧栏已压到常见视口内，正常不滚动；
     极端窄高屏下即使溢出，也不让第二条滚动条出现（滚轮照常可用），
     避免与页面滚动条并排造成「两个不同步的滚动区」的观感。 */
  .post-side::-webkit-scrollbar { width: 0; height: 0; }
  .post-side:empty { display: none; }
  .sb-card {
    background: var(--panel); border: 1px solid var(--line);
    border-radius: var(--radius); padding: 11px 12px; box-shadow: var(--shadow);
  }
  .sb-head {
    display: flex; align-items: center; justify-content: space-between;
    gap: 8px; margin-bottom: 10px;
  }
  .sb-title { font-size: 13.5px; font-weight: 600; color: var(--ink-2); }
  .sb-count {
    font-size: 11.5px; color: var(--accent); background: var(--accent-soft);
    padding: 1px 7px; border-radius: 20px; font-weight: 500;
  }
  .sb-tag {
    font-size: 10.5px; color: var(--ink-mute); letter-spacing: .1em;
    border: 1px solid var(--line); border-radius: 4px; padding: 1px 6px;
  }

  /* 广告位：方图居中，最大边长 170px。
     广告卡是侧栏最高的一块，不缩的话整栏会超过视口可用高，
     进而触发侧栏内部滚动 —— 那正是「两个滚动条」的来源。 */
  .sb-ad { padding: 10px; }
  .sb-ad img { display: block; width: 100%; max-width: 170px; height: auto; border-radius: 7px; margin: 0 auto; }
  .sb-ad-link { display: block; border-radius: 7px; overflow: hidden; }
  .sb-ad-code { min-height: 60px; }
  .sb-ad-code img, .sb-ad-code iframe { max-width: 100%; display: block; }

  /* 本分类工具：图标 + 名称（紧凑单行）。
     刻意不显示描述 —— 侧栏总高要能塞进视口，否则会出现第二个滚动条；
     描述在工具页里是完整呈现的，侧栏只承担「快速进入」的导航职责。 */
  ul.sb-tools { list-style: none; margin: 0; padding: 0; }
  ul.sb-tools > li + li { border-top: 1px solid var(--line-soft); }
  ul.sb-tools a {
    display: flex; gap: 8px; align-items: center; text-decoration: none;
    padding: 5px 4px; border-radius: 6px; transition: background .15s ease;
  }
  ul.sb-tools a:hover { background: var(--accent-soft); }
  ul.sb-tools .ic { font-size: 15px; line-height: 1.2; flex: none; }
  ul.sb-tools .tx { min-width: 0; }
  ul.sb-tools .tx b {
    font-size: 13px; font-weight: 500; color: var(--ink); line-height: 1.45;
    display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  a.sb-more {
    display: block; margin-top: 10px; padding-top: 10px; font-size: 12.5px;
    border-top: 1px solid var(--line-soft); text-decoration: none; text-align: center;
  }

  /* 本页目录 */
  nav.sb-toc { display: flex; flex-direction: column; }
  nav.sb-toc a {
    font-size: 12.5px; color: var(--ink-soft); text-decoration: none;
    padding: 3px 8px; border-left: 2px solid var(--line); line-height: 1.45;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    transition: color .15s ease, border-color .15s ease, background .15s ease;
  }
  nav.sb-toc a:hover { color: var(--accent); border-left-color: #e8c8b6; background: var(--accent-soft); }
  /* 滚动高亮：由页面底部内联脚本切 .on，无脚本时退化为纯锚点跳转，不影响可用性 */
  nav.sb-toc a.on { color: var(--accent); border-left-color: var(--accent); font-weight: 500; }

  /* 断点依据（容器内宽 = 视口 - 44px 的左右内边距）：
     · ≥1121px：720 + 288 + 36 = 1044，容器内宽 ≥1077 ✅
     · 1033~1120px：720 + 240 + 28 = 988，容器内宽 989~1076 ✅ 侧栏收窄保住正文
     · ≤1032px：两栏放不下 → 侧栏移到正文之后，整块限宽 720 与正文对齐 */
  @media (max-width: 1120px) {
    .post-layout { grid-template-columns: 720px 240px; gap: 0 28px; }
  }
  @media (max-width: 1032px) {
    .post-layout { grid-template-columns: 1fr; gap: 0; max-width: 720px; }
    .post-side {
      position: static; padding: 0 0 10px;
      max-height: none; overflow: visible;
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; align-items: start;
    }
    .post-side:has(> .sb-card:only-child) { grid-template-columns: 1fr; }
  }
  @media (max-width: 640px) {
    .post-side { grid-template-columns: 1fr; }
  }

  a { color: var(--accent); }
  .crumb { margin: 22px 0 0; font-size: 12.5px; color: var(--ink-mute); }
  .crumb a { color: var(--ink-mute); text-decoration: none; }
  .crumb a:hover { color: var(--accent); }
  .crumb span { margin: 0 6px; color: #cfc7bb; }
  .crumb strong { font-weight: 500; color: var(--ink-soft); }

  /* ── 页面标题区：门户式「主标题 + 副标题 + 右对齐统计」── */
  header.page {
    padding: 30px 0 20px; border-bottom: 2px solid var(--line);
    display: flex; align-items: flex-end; justify-content: space-between;
    gap: 20px; flex-wrap: wrap;
  }
  header.page .hd-main { min-width: 0; }
  header.page h1 {
    margin: 0; font-size: 30px; font-weight: 700; line-height: 1.32;
    letter-spacing: -.01em; color: var(--ink);
  }
  header.page .sub {
    margin: 9px 0 0; font-size: 14px; color: var(--ink-soft); line-height: 1.7;
    max-width: 640px;
  }
  header.page .meta {
    color: var(--ink-mute); font-size: 12.5px; display: flex; flex-wrap: wrap;
    gap: 12px; align-items: center; flex: none;
  }
  header.page .meta .pill {
    background: var(--accent-soft); color: var(--accent);
    padding: 3px 11px; border-radius: 6px; font-size: 12.5px; font-weight: 500;
  }
  header.page .meta .stat b { color: var(--accent); font-size: 15px; font-weight: 600; }

  article.body { padding: 30px 0 10px; }
  /* 带 id 的 h2 是被目录锚点指向的，跳转时会被 sticky 站头（61px）压住，
     留 80px 上边距让它落在标题下方而不是被遮住。 */
  article.body h2[id] { scroll-margin-top: 80px; }
  article.body h2 {
    font-size: 19.5px; font-weight: 700; margin: 36px 0 13px;
    padding-left: 12px; border-left: 3px solid var(--accent); color: var(--ink);
  }
  article.body h3 { font-size: 16.5px; font-weight: 600; margin: 27px 0 10px; color: var(--ink-2); }
  article.body h4 { font-size: 15.5px; font-weight: 600; margin: 20px 0 8px; color: #554e46; }
  article.body p { margin: 0 0 16px; }
  article.body ul, article.body ol { margin: 0 0 16px; padding-left: 22px; }
  article.body li { margin-bottom: 7px; }
  article.body blockquote {
    margin: 0 0 18px; padding: 12px 16px; background: var(--accent-soft);
    border-left: 3px solid #e8c8b6; border-radius: 0 8px 8px 0; color: #6b6259;
  }
  article.body blockquote p:last-child { margin-bottom: 0; }
  article.body code {
    background: #f5f1ea; padding: 1px 6px; border-radius: 5px;
    font-size: 13.5px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  article.body pre {
    background: #f7f4ee; border: 1px solid var(--line); border-radius: 10px;
    padding: 14px 16px; overflow-x: auto; margin: 0 0 18px;
  }
  article.body pre code { background: none; padding: 0; font-size: 13px; line-height: 1.7; }
  article.body hr { border: 0; border-top: 1px solid var(--line); margin: 28px 0; }
  article.body a { text-decoration: none; border-bottom: 1px solid #e8c8b6; }
  article.body a:hover { border-bottom-color: var(--accent); }

  .tags { display: flex; flex-wrap: wrap; gap: 7px; margin: 26px 0 0; }
  .tags span { font-size: 12px; color: #a09689; background: #faf7f2; padding: 2px 9px; border-radius: 5px; }

  /* ══════════════════════════════════════════════════════════
   * 索引列表（纯文字）—— 首页最新内容 / 全部内容 / 分类页共用
   * 参照母婴门户与品牌站的索引结构：左侧分类色条 + 标题 + 摘要
   * + 底部元信息，行间细线分隔，扫读优先，不使用配图。
   * ══════════════════════════════════════════════════════════ */
  ul.index { list-style: none; margin: 0; padding: 0; }
  ul.index > li { border-bottom: 1px solid var(--line-soft); }
  ul.index > li:last-child { border-bottom: 0; }
  a.item {
    display: block; padding: 17px 4px 17px 16px; text-decoration: none;
    color: inherit; position: relative; border-radius: 0 var(--radius) var(--radius) 0;
    transition: background .16s ease, padding-left .16s ease;
  }
  a.item::before {
    content: ""; position: absolute; left: 0; top: 20px; bottom: 20px; width: 3px;
    background: var(--accent); border-radius: 2px; opacity: 0;
    transition: opacity .16s ease;
  }
  a.item:hover { background: var(--panel); padding-left: 22px; }
  a.item:hover::before { opacity: 1; }
  a.item .ttl {
    font-size: 16.5px; font-weight: 600; line-height: 1.5; color: var(--ink);
    margin: 0 0 6px; transition: color .16s ease;
  }
  a.item:hover .ttl { color: var(--accent-deep); }
  a.item .sm {
    margin: 0; font-size: 13.5px; color: var(--ink-soft); line-height: 1.72;
  }
  a.item .mt {
    margin-top: 9px; display: flex; flex-wrap: wrap; align-items: center;
    gap: 9px; font-size: 12px; color: var(--ink-mute);
  }
  a.item .mt .tag {
    background: var(--accent-soft); color: var(--accent); font-weight: 500;
    padding: 2px 9px; border-radius: 5px; font-size: 11.5px; letter-spacing: .02em;
  }
  a.item .mt .dot { color: #ddd5c9; }

  /* 双栏索引（分类页用，宽屏下两列，窄屏回落单列）*/
  ul.index.two { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); column-gap: 34px; }
  ul.index.two > li { break-inside: avoid; }

  /* 索引为空时的占位 */
  .empty-note {
    padding: 34px 20px; text-align: center; color: var(--ink-mute); font-size: 14px;
    background: var(--panel); border: 1px dashed var(--line); border-radius: var(--radius-lg);
  }

  /* ══════════════════════════════════════════════════════════
   * 卡片网格（仅用于「实用工具」，以及文章页的同类内容推荐）
   * 固定 3 列而非 auto-fill —— 工具数量规则要求每分类为 3 的倍数
   * （6/9/12…），只有在列数稳定为 3 时才能整行排满、末行不留空缺。
   * 用 auto-fill + minmax(268px) 时列数会随视口在 2/3 之间漂移，
   * 3 的倍数在 2 列下反而会剩 1 个空位，规则就失效了。
   * ══════════════════════════════════════════════════════════ */
  .grid { display: grid; gap: 14px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
  a.card {
    display: block; background: var(--panel); border: 1px solid var(--line);
    border-radius: var(--radius-lg); padding: 16px 18px; text-decoration: none;
    color: inherit; transition: border-color .18s ease, box-shadow .18s ease, transform .18s ease;
  }
  a.card:hover { border-color: #e0d4c6; box-shadow: var(--shadow-hover); transform: translateY(-2px); }
  a.card .thumb {
    width: 100%; aspect-ratio: 16 / 9; object-fit: cover;
    border-radius: 9px; margin-bottom: 12px; display: block; background: var(--accent-soft);
  }
  a.card .row { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 6px; flex-wrap: wrap; }
  a.card .badge {
    flex: none; font-size: 11px; padding: 2px 8px; border-radius: 6px;
    background: var(--accent-soft); color: var(--accent); letter-spacing: .02em;
  }
  a.card .badge.tool { background: #eef4ef; color: #5d8a6c; }
  a.card .title { font-size: 15.5px; font-weight: 600; line-height: 1.5; }
  a.card .desc { margin: 0; color: var(--ink-soft); font-size: 13.5px; line-height: 1.68; }
  a.card .date { margin-top: 9px; font-size: 12px; color: #b3aa9e; }

  /* ══════════════════════════════════════════════════════════
   * 区块标题：门户式「左侧竖条 + 主标题 + 右侧查看全部」
   * ══════════════════════════════════════════════════════════ */
  section.block { margin: 38px 0 0; }
  section.block > h2, section.home > h2 {
    font-size: 18px; font-weight: 700; margin: 0 0 6px; color: var(--ink);
    padding: 0 0 0 12px; border-left: 3px solid var(--accent);
    display: flex; align-items: baseline; justify-content: space-between;
    gap: 12px; flex-wrap: wrap; line-height: 1.5;
  }
  section.block > h2 .more, section.home > h2 .more {
    flex: none; font-size: 12.5px; font-weight: 400;
    color: var(--accent); text-decoration: none; white-space: nowrap;
  }
  section.block > h2 .more:hover, section.home > h2 .more:hover { text-decoration: underline; }
  section.block > .lead, section.home > .lead {
    color: var(--ink-mute); font-size: 12.5px; margin: 0 0 4px; padding-left: 12px;
  }
  section.block > .lead + ul.index, section.home > .lead + ul.index { margin-top: 6px; }
  section.block > ul.index, section.home > ul.index { margin-top: 6px; }

  .disclaimer {
    margin-top: 4rem; padding: 1rem; font-size: .8rem; color: #777;
    text-align: center; line-height: 1.6;
  }
  .disclaimer .rule { max-width: 720px; margin: 0 auto 8px; height: 1px; background: var(--line); }
  footer.meta { text-align: center; color: #a8a096; font-size: 12px; padding: 0 0 40px; }
  footer.meta a { color: #a8a096; text-decoration: none; border-bottom: 1px dotted #d8d0c4; }
  footer.meta .fnav { display: flex; flex-wrap: wrap; gap: 6px 16px; justify-content: center; margin: 0 0 12px; }
  .backlink { display: inline-block; margin: 30px 0 0; font-size: 13.5px; }

  /* ── 文章文末的「配套工具」卡片 ──
     引导类文章的价值是「讲清原理」，工具的价值是「当场能用」。
     把跳转做成卡片而不是一行链接，是为了让读者一眼看到「接下来能做什么」。 */
  .tool-link {
    margin: 36px 0 0; border: 1px solid var(--line); background: var(--panel);
    border-radius: var(--radius-lg); padding: 18px 20px 20px; box-shadow: var(--shadow);
  }
  .tool-link .tl-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 13px; }
  .tool-link .tl-badge {
    font-size: 11.5px; font-weight: 600; letter-spacing: .04em;
    color: #5d8a6c; background: #eef4ef; padding: 3px 9px; border-radius: 5px;
  }
  .tool-link .tl-tip { font-size: 12.5px; color: var(--ink-mute); }
  .tool-link a.tl-card {
    display: flex; align-items: center; gap: 13px; text-decoration: none; color: inherit;
    border: 1px solid var(--line-soft); border-radius: var(--radius); padding: 13px 15px;
    background: #fdfcfa; transition: border-color .15s ease, box-shadow .15s ease;
  }
  .tool-link a.tl-card:hover { border-color: #e0d4c6; box-shadow: var(--shadow-hover); }
  .tool-link .tl-icon { font-size: 24px; line-height: 1; flex: none; }
  .tool-link .tl-main { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }
  .tool-link .tl-name { font-size: 15.5px; font-weight: 600; color: var(--ink); }
  .tool-link .tl-desc { font-size: 13px; color: var(--ink-soft); line-height: 1.62; }
  .tool-link .tl-go { font-size: 13px; color: var(--accent); white-space: nowrap; flex: none; font-weight: 500; }
  .tool-link .tl-note { margin: 11px 0 0; font-size: 12px; color: var(--ink-mute); }

  /* ── 工具页顶部的「配套阅读」入口（与文章互链的另一半）── */
  .guide-link {
    margin: 0 0 24px; padding: 14px 17px; border: 1px solid var(--line);
    border-left: 3px solid var(--accent); background: #fdfaf7;
    border-radius: 8px; font-size: 14px; line-height: 1.75; color: var(--ink-2);
  }
  .guide-link .gl-lbl { font-weight: 600; color: var(--ink); }
  .guide-link a { color: var(--accent); text-decoration: none; border-bottom: 1px solid #e8c8b6; }
  .guide-link a:hover { border-bottom-color: var(--accent); }
  @media (max-width: 560px) {
    .tool-link .tl-go { display: none; }
    .tool-link a.tl-card { align-items: flex-start; }
  }

  /* ── 顶部站头 + 导航栏（全站统一，所有页面共用）── */
  header.site {
    background: rgba(251,250,248,.94); border-bottom: 1px solid var(--line);
    position: sticky; top: 0; z-index: 20; backdrop-filter: saturate(180%) blur(10px);
  }
  header.site .bar {
    max-width: 1120px; margin: 0 auto; padding: 12px 22px;
    display: flex; align-items: center; gap: 24px; flex-wrap: wrap;
  }
  header.site .brand { display: flex; align-items: baseline; gap: 9px; text-decoration: none; color: inherit; flex: none; }
  header.site .brand .nm { font-size: 20px; font-weight: 700; letter-spacing: .02em; }
  header.site .brand .sub {
    font-size: 12px; color: var(--ink-mute); letter-spacing: .06em;
    padding-left: 9px; border-left: 1px solid var(--line);
  }
  header.site nav.top { display: flex; flex-wrap: wrap; gap: 2px; margin-left: auto; }
  header.site nav.top a {
    padding: 6px 11px; border-radius: 7px; font-size: 13.5px;
    color: var(--ink-2); text-decoration: none; white-space: nowrap;
    transition: background .15s ease, color .15s ease;
  }
  header.site nav.top a:hover { background: var(--accent-soft); color: var(--accent); }
  header.site nav.top a.on { background: var(--accent); color: #fff; font-weight: 500; }

  /* ── 仅屏幕阅读器可见（首页 h1 用：视觉上首屏直接进入内容，语义上仍有站点主标题）── */
  .sr-only {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
  }

  /* ── 首页焦点区（全站唯一使用大图的位置）──
     品牌区已移除，焦点区升为首页第一屏；margin-top 补上原品牌区留下的呼吸空间。 */
  .hero-pick { display: block; margin: 28px 0 0; text-decoration: none; color: inherit; }
  .hero-pick .inner {
    display: grid; grid-template-columns: 1.08fr 1fr; gap: 0;
    background: var(--panel); border: 1px solid var(--line);
    border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow);
    transition: box-shadow .2s ease;
  }
  .hero-pick:hover .inner { box-shadow: var(--shadow-hover); }
  .hero-pick .cover { width: 100%; height: 100%; min-height: 268px; object-fit: cover; display: block; background: var(--accent-soft); }
  .hero-pick .txt { padding: 30px 34px; display: flex; flex-direction: column; justify-content: center; }
  .hero-pick .kicker {
    font-size: 11px; letter-spacing: .14em; color: var(--accent);
    text-transform: uppercase; margin-bottom: 12px; font-weight: 600;
  }
  .hero-pick h2 { margin: 0 0 13px; font-size: 25px; font-weight: 700; line-height: 1.4; letter-spacing: -.01em; }
  .hero-pick p { margin: 0; color: var(--ink-soft); font-size: 14px; line-height: 1.78; }
  .hero-pick .meta { margin-top: 18px; font-size: 12.5px; color: var(--ink-mute); display: flex; gap: 10px; align-items: center; }

  /* ── 首页：分类入口卡（门户式紧凑导航块）── */
  .cat-cards { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
  a.cat-card {
    display: block; padding: 16px 18px; text-decoration: none; color: inherit;
    background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius-lg);
    transition: border-color .18s ease, box-shadow .18s ease, transform .18s ease;
    border-top: 3px solid var(--accent);
  }
  a.cat-card:hover { box-shadow: var(--shadow-hover); transform: translateY(-2px); }
  a.cat-card .nm { font-size: 15.5px; font-weight: 600; margin-bottom: 5px; }
  a.cat-card .br { font-size: 12.5px; color: var(--ink-soft); line-height: 1.62; }
  a.cat-card .ct { margin-top: 12px; font-size: 12px; color: var(--accent); font-weight: 500; }

  /* ── 首页：内容区按分类分组（两列，接近 CMS 首页）──
     分组标题本身就是分类入口，因此不再单列一排分类卡片 —— 同一信息不重复出现。
     5 个分组两列排布，末组跨满整行，底部形成完整矩形，不留下半格空白。 */
  .cat-groups { display: grid; grid-template-columns: 1fr 1fr; gap: 30px 38px; margin-top: 18px; }
  .cat-group { min-width: 0; }
  .cat-group:last-child { grid-column: 1 / -1; }
  .cat-group:last-child ul.index { display: grid; grid-template-columns: 1fr 1fr; column-gap: 38px; }
  .cg-head {
    display: flex; align-items: baseline; justify-content: space-between;
    gap: 12px; flex-wrap: wrap; padding-bottom: 9px;
    border-bottom: 2px solid var(--line-soft);
  }
  .cg-name {
    font-size: 16px; font-weight: 700; color: var(--ink);
    text-decoration: none; letter-spacing: -.01em;
    display: inline-flex; align-items: center; gap: 8px;
  }
  .cg-name::before {
    content: ""; width: 3px; height: 15px; border-radius: 2px;
    background: var(--accent); flex: none;
  }
  .cg-name:hover { color: var(--accent-deep); }
  .cg-more {
    flex: none; font-size: 12px; font-weight: 400; color: var(--accent);
    text-decoration: none; white-space: nowrap;
  }
  .cg-more:hover { text-decoration: underline; }
  .cg-brief { font-size: 12px; color: var(--ink-mute); margin: 8px 0 2px; }
  /* 分组内的条目收紧一档，避免两列后行高过高、扫读变慢 */
  .cat-group ul.index > li { border-bottom: 0; }
  .cat-group ul.index > li + li { border-top: 1px solid var(--line-soft); }
  .cat-group a.item { padding: 13px 4px 13px 14px; }
  .cat-group a.item::before { top: 16px; bottom: 16px; }
  .cat-group a.item .ttl { font-size: 15px; margin-bottom: 5px; }
  .cat-group a.item .sm {
    font-size: 12.5px; line-height: 1.68;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .cat-group a.item .mt { margin-top: 7px; gap: 8px; font-size: 11.5px; }

  /* ── 首页区块 ── */
  section.home { margin: 44px 0 0; }

  @media (max-width: 860px) {
    .hero-pick .inner { grid-template-columns: 1fr; }
    .hero-pick .cover { min-height: 190px; aspect-ratio: 16/9; }
    .hero-pick .txt { padding: 22px 24px; }
    .hero-pick h2 { font-size: 21px; }
    ul.index.two { grid-template-columns: 1fr; column-gap: 0; }
    .cat-groups { grid-template-columns: 1fr; gap: 26px; }
    .cat-group:last-child ul.index { grid-template-columns: 1fr; column-gap: 0; }
    /* 平板仍保持 3 列 —— 工具数为 3 的倍数这一规则依赖列数恒为 3。
       收窄间距与内边距让卡片在 600~860px 也能放下，而不是降到 2 列。 */
    .grid { gap: 10px; }
    a.card { padding: 14px 14px; }
  }

  @media (max-width: 560px) {
    header.page { padding: 24px 0 16px; }
    header.page h1 { font-size: 24px; }
    header.page .meta { font-size: 12px; gap: 9px; }
    .grid { grid-template-columns: 1fr; }
    .wrap { padding: 0 16px; }
    a.item { padding: 15px 2px 15px 13px; }
    a.item:hover { padding-left: 17px; }
    a.item .ttl { font-size: 15.5px; }
    header.site .bar { padding: 10px 16px; gap: 12px; }
    header.site .brand .sub { display: none; }
    header.site nav.top { margin-left: 0; width: 100%; gap: 1px; overflow-x: auto; }
    header.site nav.top a { padding: 5px 9px; font-size: 13px; }
  }

  /* ── 工具页通用控件（各工具共享，避免每个工具重复定义）── */
  .tool { padding: 26px 0 6px; }
  .tool .panel {
    background: var(--panel); border: 1px solid var(--line);
    border-radius: var(--radius); padding: 20px 22px; margin-bottom: 18px;
  }
  .tool .panel > h2 {
    font-size: 16px; font-weight: 600; margin: 0 0 14px;
    padding-left: 10px; border-left: 3px solid var(--accent);
  }
  .tool .field { margin-bottom: 15px; }
  .tool .field:last-child { margin-bottom: 0; }
  .tool label.lbl {
    display: block; font-size: 13.5px; color: var(--ink-soft);
    margin-bottom: 7px; font-weight: 500;
  }
  .tool .hint { font-size: 12.5px; color: #a8a096; margin-top: 6px; line-height: 1.6; }
  .tool input[type="date"],
  .tool input[type="number"],
  .tool input[type="text"],
  .tool select {
    width: 100%; max-width: 320px; padding: 9px 12px; font-size: 15px;
    font-family: inherit; color: var(--ink); background: #fff;
    border: 1px solid #e2d9cd; border-radius: 9px; outline: none;
    transition: border-color .15s ease, box-shadow .15s ease;
  }
  .tool input:focus, .tool select:focus {
    border-color: var(--accent); box-shadow: 0 0 0 3px rgba(217,139,106,.12);
  }
  .tool .btns { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
  .tool button {
    font-family: inherit; font-size: 14.5px; padding: 9px 20px; cursor: pointer;
    border-radius: 9px; border: 1px solid var(--accent);
    background: var(--accent); color: #fff; transition: opacity .15s ease;
  }
  .tool button:hover { opacity: .88; }
  .tool button.ghost { background: #fff; color: var(--accent); }
  .tool .result { margin-top: 4px; }
  .tool .kv { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
  .tool .kv .cell {
    background: var(--accent-soft); border-radius: 10px; padding: 12px 14px;
  }
  .tool .kv .cell .k { font-size: 12.5px; color: var(--ink-soft); margin-bottom: 4px; }
  .tool .kv .cell .v { font-size: 21px; font-weight: 600; color: var(--accent); line-height: 1.3; }
  .tool .kv .cell .v small { font-size: 13px; font-weight: 400; color: var(--ink-soft); margin-left: 3px; }
  .tool table { width: 100%; border-collapse: collapse; font-size: 14px; }
  .tool table th, .tool table td {
    text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--line);
    vertical-align: top;
  }
  .tool table th { font-weight: 600; color: #554e46; background: #faf7f2; font-size: 13px; }
  .tool table tr:last-child td { border-bottom: 0; }
  .tool .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
  .tool .tabs button {
    background: #fff; color: var(--ink-soft); border: 1px solid var(--line);
    padding: 7px 15px; font-size: 13.5px;
  }
  .tool .tabs button.on { background: var(--accent); color: #fff; border-color: var(--accent); }
  .tool .empty { color: #a8a096; font-size: 13.5px; padding: 14px 0; }
  .tool .note {
    background: #faf7f2; border-radius: 10px; padding: 13px 16px;
    font-size: 13px; color: #6b6259; line-height: 1.7;
  }
  .tool ul.plain { margin: 0; padding-left: 20px; }
  .tool ul.plain li { margin-bottom: 6px; }
  .tool .chk { display: flex; align-items: flex-start; gap: 9px; padding: 9px 0; border-bottom: 1px solid #f4efe7; }
  .tool .chk:last-child { border-bottom: 0; }
  .tool .chk input { margin-top: 4px; flex: none; width: 16px; height: 16px; accent-color: var(--accent); }
  .tool .chk .nm { flex: 1; font-size: 14.5px; }
  .tool .chk .nm em { font-style: normal; display: block; font-size: 12.5px; color: #a8a096; margin-top: 2px; }
  .tool .chk .st { flex: none; font-size: 12px; color: #b3aa9e; }
  .tool .stat { display: flex; flex-wrap: wrap; gap: 14px; font-size: 13.5px; color: var(--ink-soft); margin-bottom: 14px; }
  .tool .stat b { color: var(--accent); font-size: 16px; }
  @media (max-width: 560px) {
    .tool .kv .cell .v { font-size: 19px; }
    .tool table th, .tool table td { padding: 9px 8px; font-size: 13px; }
  }
`;

/**
 * 顶部站头 + 导航栏。全站统一注入，所有页面共用一套。
 * @param {string} [active] 当前页标识：home / posts / tools / <catSlug>
 */
function topbar(active) {
  const items = [
    { key: "home", text: "首页", href: "/" },
    ...CATS.map((c) => ({ key: c.slug, text: c.name.replace(/^\S+\s*/, ""), href: `/category/${c.slug}/` })),
    { key: "tools", text: "实用工具", href: "/tools/" },
    { key: "about", text: "关于", href: "/about/" },
  ];
  return `<header class="site">
  <div class="bar">
    <a class="brand" href="/">
      <span class="nm">${escapeHtml(SITE.title)}</span>
      <span class="sub">${escapeHtml(SITE.subtitle)}</span>
    </a>
    <nav class="top" aria-label="主导航">
${items.map((i) => `      <a href="${i.href}"${i.key === active ? ' class="on" aria-current="page"' : ""}>${escapeHtml(i.text)}</a>`).join("\n")}
    </nav>
  </div>
</header>`;
}

/**
 * 页脚导航。合规页面（隐私 / 免责 / 条款 / 联系）必须全站可达 ——
 * Google AdSense 审核与搜索质量评估都会检查这些页面能否从站内找到。
 */
const FOOT_LINKS = [
  { text: "关于我们", href: "/about/" },
  { text: "联系我们", href: "/contact/" },
  { text: "隐私政策", href: "/privacy/" },
  { text: "免责声明", href: "/disclaimer/" },
  { text: "使用条款", href: "/terms/" },
  { text: "全部内容", href: "/posts/" },
  { text: "实用工具", href: "/tools/" },
];

/**
 * 文章页目录的滚动高亮脚本。
 * 为什么内联而不是外链文件：CSP 已放行 'unsafe-inline'，内联省一次请求，
 * 且这段代码只服务文章页，放进全局脚本文件反而让其他页面白下载。
 * 用 IntersectionObserver 而非 scroll 事件：前者由浏览器合成器调度，不阻塞主线程，
 * 长文滚动时不会掉帧。fallback：无 IO 支持时不做高亮，锚点跳转照常可用。
 * 只在页面真的有目录（.sb-toc 存在）时才注入，其他页面零开销。
 */
/**
 * 目录滚动高亮脚本（仅文章页且含目录时注入）。
 *
 * 为什么不用 IntersectionObserver：
 *   IO 只在交叉状态「变化」时回调。观察带是「站头下方 80px 起的 30% 视口高」，
 *   而 h2 之间的间距常有 280px 以上，窄高屏（如 900px 视口 → 观察带仅 80~270px）
 *   会出现「没有任何标题落在带内」的空档；此时状态无变化 → IO 不回调 →
 *   高亮冻结在上一个标题上，滚动时看着像「不同步」。
 *
 * 改用 scroll + requestAnimationFrame：每帧最多算一次，取「最后一个已滚到
 * 阈值线上方的 h2」。标题数 ≤8，遍历开销可忽略；且与页面滚动严格同步，
 * 不存在空档导致的冻结。passive 监听不阻塞滚动，resize 时重算一次。
 */
const TOC_SCRIPT = `<script>
(function () {
  var nav = document.querySelector("nav.sb-toc");
  if (!nav) return;
  var links = [].slice.call(nav.querySelectorAll("a"));
  var els = [];
  links.forEach(function (a) {
    var el = document.getElementById(a.getAttribute("href").slice(1));
    if (el) els.push({ el: el, a: a });
  });
  if (!els.length) return;

  var cur = null;
  var apply = function () {
    // 取最后一个「顶部已越过 120px 线」的标题；一个都没越过则取第一个。
    // 120px 略大于站头（61px），保证标题刚被站头让出就切到它。
    var next = els[0].a;
    for (var i = 0; i < els.length; i++) {
      if (els[i].el.getBoundingClientRect().top <= 120) next = els[i].a;
      else break;
    }
    if (next === cur) return;
    cur = next;
    links.forEach(function (a) { a.classList.toggle("on", a === next); });
  };

  var ticking = false;
  var schedule = function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; apply(); });
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  apply();
})();
</script>`;

/**
 * GTM / GA4 容器加载器（2026-11-30 接入，容器 GTM-PBDBR28R）。
 * 代码按用户提供原文逐字注入，勿改 ID、勿改成 gtag('config', 'G-xxx') 直连写法。
 * 🔴 必须与 _headers 的 CSP 白名单同批上线：script-src 放行 googletagmanager.com，
 *    connect-src 放行 google-analytics.com，否则脚本能加载但数据发不出去。
 */
const ANALYTICS_SCRIPT = `<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PBDBR28R"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
</script>`;

function shell({ title, desc, body, canonical, active, noindex, updated, ogImageUrl }) {
  // 首页 <title> 兼顾两端：前半句是品牌主张（人味、可传播），
  // 后半句是搜索词（家庭与成长 / 实用 / 内容站），共 21 字，未被搜索结果截断。
  // 非首页用「页面名 ｜ 站名」，把标题权重让给页面本身的关键词。
  const full =
    title === SITE.title
      ? `${SITE.slogan}｜${SITE.seoSuffix}`
      : `${title} ｜ ${SITE.title}`;
  // og:title 只给分享卡片用，不放搜索词 —— 卡片上关键词没有意义，传播力才有。
  const ogTitle = title === SITE.title ? `${SITE.title} · ${SITE.slogan.replace(`${SITE.title}，`, "")}` : title;
  // 分享卡图片：优先用文章封面（每篇都有分类配图），否则回落站点品牌卡。
  // twitter:card 随之从 summary 升为 summary_large_image —— 否则大图不会展开。
  const ogImage = ogImageUrl || SITE.ogImage;
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(full)}</title>
<meta name="description" content="${escapeHtml(desc || SITE.desc)}" />
${noindex ? `<meta name="robots" content="noindex" />` : `<meta name="robots" content="index, follow, max-image-preview:large" />`}
${canonical ? `<link rel="canonical" href="${SITE.origin}${canonical}" />` : ""}
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${escapeHtml(SITE.title)}" />
<meta property="og:title" content="${escapeHtml(ogTitle)}" />
<meta property="og:description" content="${escapeHtml(desc || SITE.desc)}" />
<meta property="og:image" content="${escapeHtml(ogImage)}" />
<meta property="og:image:width" content="${ogImageUrl ? 800 : SITE.ogImageW}" />
<meta property="og:image:height" content="${ogImageUrl ? 450 : SITE.ogImageH}" />
<meta property="og:image:alt" content="${escapeHtml(title === SITE.title ? SITE.slogan : `${title} · ${SITE.title}`)}" />
${canonical ? `<meta property="og:url" content="${SITE.origin}${canonical}" />` : ""}
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="${escapeHtml(ogImage)}" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="sitemap" type="application/xml" href="/sitemap.xml" />
${updated ? `<meta name="last-modified" content="${escapeHtml(updated)}" />` : ""}
${ANALYTICS_SCRIPT}
<style>${BASE_CSS}</style>
</head>
<body>
<!--email_off-->
${topbar(active)}
<div class="wrap">
${body}
  <div class="disclaimer">
    <div class="rule"></div>
    <p>${escapeHtml(SITE.disclaimer)}</p>
  </div>
  <footer class="meta">
    <nav class="fnav" aria-label="页脚导航">
${FOOT_LINKS.map((l) => `      <a href="${l.href}">${escapeHtml(l.text)}</a>`).join("\n")}
    </nav>
    <p>${escapeHtml(SITE.title)} · ${escapeHtml(SITE.subtitle)} ｜ 联系邮箱：${escapeHtml(SITE.email)}</p>
    <p style="margin:6px 0 0">© ${new Date().getFullYear()} ${escapeHtml(SITE.title)} ｜ 本站内容仅供学习参考</p>
  </footer>
</div>
<!--/email_off-->
</body>
</html>
`;
}

const crumb = (items) =>
  `<nav class="crumb">` +
  items.map((x, i) => (i === items.length - 1 ? `<strong>${escapeHtml(x.text)}</strong>` : `<a href="${x.href}">${escapeHtml(x.text)}</a><span>/</span>`)).join("") +
  `</nav>`;

const fmtDate = (d) => String(d || "").slice(0, 10);

/* ============================================================
 * 四、读取文章
 * ========================================================== */

function readPosts() {
  if (!fs.existsSync(SRC_POSTS)) return [];
  const posts = [];
  for (const f of fs.readdirSync(SRC_POSTS)) {
    if (!f.endsWith(".md")) continue;
    const slug = f.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(SRC_POSTS, f), "utf8");
    const { data, body } = parseFrontmatter(raw);
    if (data.draft === true) continue;
    const cat = catOf(data.category);
    posts.push({
      slug,
      title: data.title || slug,
      date: fmtDate(data.date),
      // 文章更新日：frontmatter 写了 updated 就用它，否则回落发布日期
      updated: fmtDate(data.updated) || fmtDate(data.date),
      category: cat ? cat.name : data.category || "",
      catSlug: cat ? cat.slug : "",
      excerpt: data.excerpt || "",
      cover: data.cover || (cat ? `${SITE.origin}/media/covers/${cat.cover}.webp` : ""),
      tags: Array.isArray(data.tags) ? data.tags : [],
      // 配套工具 slug：引导类文章在 frontmatter 里用 tool: <slug> 声明，
      // 构建时自动渲染成文末的「配套工具」卡片，无需在正文里手写链接。
      tool: data.tool ? String(data.tool).trim() : "",
      body,
    });
  }
  // 日期倒序，同日按 slug 稳定排序
  posts.sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1));
  return posts;
}

/* ============================================================
 * 五、工具
 * ========================================================== */

/**
 * 工具页的真实更新日：优先 git 最后一次提交日期（CI 里可复现），
 * 本地无 .git 时回落到源文件 mtime（编辑保存即变）。
 * ⚠️ 不能只用 mtime：GitHub Actions 的 checkout 会把所有文件 mtime 设成当天，
 *    线上 sitemap 工具页 lastmod 会全变构建日（2027-01-02 踩过这个坑）。
 */
function toolUpdated(slug) {
  try {
    const out = execSync(`git log -1 --format=%cs -- tools/${slug}.html`, {
      cwd: ROOT, stdio: ["ignore", "pipe", "ignore"],
    }).toString().trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch (e) {}
  try {
    const fp = path.join(SRC_TOOLS, `${slug}.html`);
    if (fs.existsSync(fp)) {
      const d = fs.statSync(fp).mtime;
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }
  } catch (e) {}
  return "";
}

function readTools() {
  const p = path.join(SRC_TOOLS, "tools.json");
  if (!fs.existsSync(p)) return [];
  const list = JSON.parse(fs.readFileSync(p, "utf8"));
  return (list.tools || []).filter((t) => t.published !== false).map((t) => Object.assign({}, t, { updated: toolUpdated(t.slug) }));
}

/* ============================================================
 * 五之二、静态合规页面（关于 / 隐私 / 免责 / 条款 / 联系）
 * ------------------------------------------------------------
 * 这些页面是 Google AdSense 审核与搜索质量评估的必需项：
 * 必须有清晰可读的隐私政策（说明第三方广告 Cookie）、免责声明、
 * 联系方式与关于说明，且都要能从站内任意页面到达。
 * 源文件放 pages/*.md，按 order 排序，走同一套 markdown 渲染器。
 * ========================================================== */

function readPages() {
  if (!fs.existsSync(SRC_PAGES)) return [];
  const out = [];
  for (const f of fs.readdirSync(SRC_PAGES)) {
    if (!f.endsWith(".md")) continue;
    const raw = fs.readFileSync(path.join(SRC_PAGES, f), "utf8");
    const { data, body } = parseFrontmatter(raw);
    if (data.draft === true) continue;
    out.push({
      slug: data.slug || f.replace(/\.md$/, ""),
      title: data.title || f.replace(/\.md$/, ""),
      desc: data.desc || "",
      updated: fmtDate(data.updated),
      order: Number(data.order) || 99,
      pri: Number(data.pri) || 0.3,
      body,
    });
  }
  out.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
  return out;
}

/* ============================================================
 * 六、构建
 * ========================================================== */

/**
 * 纯文字索引条目（首页最新内容 / 全部内容 / 分类页共用）。
 * 刻意不放配图：列表页的价值在于「快速扫读标题与摘要」，
 * 大图会挤压信息密度、拖慢首屏，且缩略图在窄屏下排版容易失衡。
 * @param {object} p 文章对象
 * @param {{withCat?:boolean, tagText?:string}} [opt]
 */
function itemRow(p, opt = {}) {
  const tag = opt.tagText || (opt.withCat ? p.category.replace(/^\S+\s*/, "") : "");
  return `    <li>
      <a class="item" href="/posts/${encodeURIComponent(p.slug)}/">
        <p class="ttl">${escapeHtml(p.title)}</p>
        ${p.excerpt ? `<p class="sm">${escapeHtml(p.excerpt)}</p>` : ""}
        <div class="mt">
          ${tag ? `<span class="tag">${escapeHtml(tag)}</span>` : ""}
          <span>${escapeHtml(p.date)}</span>
          ${p.tags && p.tags.length ? `<span class="dot">·</span><span>${escapeHtml(p.tags.slice(0, 3).join(" / "))}</span>` : ""}
        </div>
      </a>
    </li>`;
}

/**
 * 工具页的分享卡图片：按工具所属分类取该分类的工具配图。
 * 分类名含 emoji 与空格，需经 CATS 映射到拼音 slug 才能拼出 R2 路径。
 * @param {object} t 工具对象（含 category）
 */
function toolCoverOf(t) {
  const c = CATS.find((x) => x.name === t.category);
  return c ? `${SITE.origin}/media/covers/${c.slug}-tool.webp` : SITE.ogImage;
}

/**
 * 文章文末的「配套工具」卡片。
 * 引导类文章负责讲清原理，工具负责当场能用——两者必须能互相走到，
 * 否则读者读完不知道该干什么，工具页也拿不到自然流量。
 * @param {object} t 工具对象
 */
function toolCard(t) {
  if (!t) return "";
  return `<aside class="tool-link">
  <div class="tl-head">
    <span class="tl-badge">配套工具</span>
    <span class="tl-tip">纯前端运行 · 数据不上传 · 无需注册</span>
  </div>
  <a class="tl-card" href="/tools/${encodeURIComponent(t.slug)}/">
    <span class="tl-icon" aria-hidden="true">${escapeHtml(t.icon || "🧰")}</span>
    <span class="tl-main">
      <span class="tl-name">${escapeHtml(t.name)}</span>
      <span class="tl-desc">${escapeHtml(t.desc)}</span>
    </span>
    <span class="tl-go">打开工具 →</span>
  </a>
  <p class="tl-note">打开即用，不用注册。计算结果仅供参考，不构成任何专业意见。</p>
</aside>`;
}

/**
 * 工具页顶部的「配套阅读」入口 —— 与文章页的卡片构成双向互链。
 * @param {object} p 引导文章对象
 */
function guideLink(p) {
  if (!p) return "";
  return `<aside class="guide-link">
  <span class="gl-lbl">先看原理，再用工具：</span>
  <a href="/posts/${encodeURIComponent(p.slug)}/">${escapeHtml(p.title)}</a>
</aside>`;
}

/* ============================================================
 * 四之二、文章页侧边栏
 *
 * 为什么加侧边栏：文章页正文固定 720px（中文最佳行长约 38 字/行，
 * 再宽扫读会掉行），而容器内宽 1076px —— 1440px 视口下右侧实测空出 378px。
 * 与其留白，不如放三块与正文互补的信息。
 *
 * 为什么是这三块、且只有这三块：
 *   · 广告位  —— 用户指定的变现入口，置顶（位置固定才好按位报价）
 *   · 本分类工具 —— 用户指定的核心功能。与文末「配套工具」不重复：
 *                   文末那 1 个是本文专属，这里列的是该分类全景
 *   · 本页目录 —— 文章平均 1643 字、h2 有 4~8 个，长文有跳转刚需
 * 刻意不放「相关阅读」：页面底部已有「同类内容」区块，
 * 再放一次会让同一屏出现两组相似链接，反而稀释点击。
 * ========================================================== */

/** 侧栏默认值 —— data/sidebar.json 缺字段时的兜底，保证构建永不因配置缺失而失败 */
const SIDEBAR_DEFAULT = {
  ad: { enabled: true, tag: "广告", image: "/assets/sidebar-ad.webp", link: "", alt: "小乖乖 · 家庭与成长实用内容站", code: "" },
  tools: { enabled: true, title: "本分类工具" },
  toc: { enabled: true, title: "本页目录" },
};

/**
 * 读取 data/sidebar.json。
 * 容错策略：文件缺失 / JSON 语法错误 / 字段类型不对，一律回落默认值并打日志，
 * 绝不抛错中断构建 —— 后台编辑器写坏一个字段不该导致整站发布失败。
 */
function readSidebar() {
  const f = path.join(SRC_DATA, "sidebar.json");
  if (!fs.existsSync(f)) {
    log("  ⚠️ 缺 data/sidebar.json，侧栏使用内置默认值");
    return SIDEBAR_DEFAULT;
  }
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(f, "utf8"));
  } catch (e) {
    log(`  ⚠️ data/sidebar.json 解析失败（${e.message}），侧栏使用内置默认值`);
    return SIDEBAR_DEFAULT;
  }
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const str = (v, d) => (typeof v === "string" && v.trim() ? v.trim() : d);
  const bool = (v, d) => (typeof v === "boolean" ? v : d);
  const ad = obj(raw.ad), tl = obj(raw.tools), tc = obj(raw.toc);
  return {
    ad: {
      enabled: bool(ad.enabled, SIDEBAR_DEFAULT.ad.enabled),
      tag: str(ad.tag, SIDEBAR_DEFAULT.ad.tag),
      image: str(ad.image, SIDEBAR_DEFAULT.ad.image),
      link: str(ad.link, ""),
      alt: str(ad.alt, SIDEBAR_DEFAULT.ad.alt),
      code: str(ad.code, ""),
    },
    tools: { enabled: bool(tl.enabled, true), title: str(tl.title, "本分类工具") },
    toc: { enabled: bool(tc.enabled, true), title: str(tc.title, "本页目录") },
  };
}

/**
 * 广告位。
 * 优先级：自定义代码 > 图片 > 不渲染。
 * 为什么代码优先：AdSense 这类第三方广告必须贴它给的 script，图片只是占位。
 * 安全提醒：code 会被原样插入，仅站长本人可编辑（CMS 需 GitHub 权限），
 * 属可信来源；若日后开放给他人编辑，这里必须改为白名单校验。
 * @param {object} cfg readSidebar() 的 ad 段
 */
function adBlock(cfg) {
  if (!cfg.enabled) return "";
  if (cfg.code) {
    return `<div class="sb-card sb-ad">
  <div class="sb-head"><span class="sb-tag">${escapeHtml(cfg.tag)}</span></div>
  <div class="sb-ad-code">${cfg.code}</div>
</div>`;
  }
  if (!cfg.image) return "";
  const img = `<img src="${escapeHtml(cfg.image)}" alt="${escapeHtml(cfg.alt)}" width="288" height="288" loading="lazy" decoding="async" />`;
  const body = cfg.link
    ? `<a class="sb-ad-link" href="${escapeHtml(cfg.link)}" target="_blank" rel="noopener nofollow sponsored">${img}</a>`
    : img;
  return `<div class="sb-card sb-ad">
  <div class="sb-head"><span class="sb-tag">${escapeHtml(cfg.tag)}</span></div>
  ${body}
</div>`;
}

/**
 * 本分类工具列表。
 * 取该文章所属分类下的全部工具，按 tools.json 顺序（即分类内既定顺序）排列。
 * 工具名与描述均来自 tools.json，不另设文案，避免两处维护不同步。
 * @param {object} cat 分类对象（CATS 元素）
 * @param {Array} tools 全部工具
 * @param {object} cfg tools 段配置
 */
function toolsBlock(cat, tools, cfg) {
  if (!cfg.enabled || !cat) return "";
  const list = tools.filter((t) => t.category === cat.name);
  if (!list.length) return "";
  return `<div class="sb-card">
  <div class="sb-head">
    <span class="sb-title">${escapeHtml(cfg.title)}</span>
    <span class="sb-count">${list.length}</span>
  </div>
  <ul class="sb-tools">
${list
  .map(
    (t) => `    <li><a href="/tools/${encodeURIComponent(t.slug)}/">
      <span class="ic" aria-hidden="true">${escapeHtml(t.icon || "🧰")}</span>
      <span class="tx"><b>${escapeHtml(t.name)}</b></span>
    </a></li>`
  )
  .join("\n")}
  </ul>
  <a class="sb-more" href="/category/${cat.slug}/">看该分类全部内容 →</a>
</div>`;
}

/**
 * 本页目录（TOC）。
 * 少于 3 个 h2 不渲染 —— 两个标题点一下不如直接滑两屏，目录反而添乱。
 * @param {Array<{id:string,text:string}>} heads h2 列表
 * @param {object} cfg toc 段配置
 */
function tocBlock(heads, cfg) {
  if (!cfg.enabled || !heads || heads.length < 3) return "";
  return `<div class="sb-card sb-toc-wrap">
  <div class="sb-head">
    <span class="sb-title">${escapeHtml(cfg.title)}</span>
    <span class="sb-count">${heads.length}</span>
  </div>
  <nav class="sb-toc" aria-label="本页目录">
${heads.map((h) => `    <a href="#${h.id}">${escapeHtml(h.text)}</a>`).join("\n")}
  </nav>
</div>`;
}

/**
 * 组装完整侧栏。全部模块都关闭时返回空串，此时文章页自动回落单栏
 * （模板层用 .post-layout:empty 判断，不需要额外的类名开关）。
 * @param {{cat:object, tools:Array, heads:Array}} ctx
 * @param {object} cfg
 */
function sidebarHtml(ctx, cfg) {
  const inner = adBlock(cfg.ad) + toolsBlock(ctx.cat, ctx.tools, cfg.tools) + tocBlock(ctx.heads, cfg.toc);
  if (!inner.trim()) return "";
  return `<aside class="post-side" aria-label="侧边栏">\n${inner}\n</aside>`;
}

function build() {
  log("→ 读取源文件");
  const posts = readPosts();
  const tools = readTools();
  const pages = readPages();
  log(`  文章 ${posts.length} 篇，工具 ${tools.length} 个，静态页 ${pages.length} 个`);

  // 双向互链的两张索引表：
  //   toolBySlug   —— 文章 frontmatter 的 tool 字段 → 工具对象（文末卡片）
  //   postBySlug   —— 工具 tools.json 的 guide 字段 → 引导文章（工具页顶部入口）
  const toolBySlug = new Map(tools.map((t) => [t.slug, t]));
  const postBySlug = new Map(posts.map((p) => [p.slug, p]));

  rmrf(OUT);
  ensure(OUT);
  ensure(path.join(OUT, "posts"));
  ensure(path.join(OUT, "tools"));
  ensure(path.join(OUT, "category"));

  /* ---- 静态文件拷贝 ---- */
  // 注：不再拷贝 nav.json —— 站点已转为纯内容站，外部资源导航已下线。
  // _redirects 负责把已下线的 /nav.json 301 收口到首页。
  // ads.txt 必须是站点根路径的纯文本，AdSense 按 URL 逐字校验；
  // 内容由仓库根 ads.txt 原样拷贝，不在这里拼字符串。
  for (const f of ["favicon.svg", "_headers", "_redirects", "README.md", "ads.txt"]) {
    const src = path.join(ROOT, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, f));
  }
  /* ---- 搜索引擎站长验证文件 ----
     百度（baidu_verify_*.html）等平台要求「URL 与文件名逐字一致」，
     因此必须按原名落在产物根，不能改名、不能进子目录。
     ⚠️ 光放文件还不够：CF Pages 的 html_handling 会把 /xxx.html 308 跳到 /xxx，
        而百度不跟随跳转 → 验证失败。必须在 _redirects 里配一条 200 改写
        （见该文件顶部第 ① 条）。新增验证文件时两处都要加。 */
  const verifyFiles = fs.readdirSync(ROOT).filter((f) => /^(baidu_verify_|google)[A-Za-z0-9_-]*\.html$/.test(f));
  for (const f of verifyFiles) {
    fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
  }
  if (verifyFiles.length) log(`  站长验证文件 ${verifyFiles.length} 个：${verifyFiles.join(", ")}`);
  ensure(path.join(OUT, "admin"));
  for (const f of ["index.html", "config.yml"]) {
    const src = path.join(ROOT, "admin", f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, "admin", f));
  }

  /* ---- assets/ 原样拷贝到产物根 ----
     侧栏默认广告图放这里（站内资源，不受 CSP 限制，也无需走 R2）。
     递归拷贝，便于以后加图标等静态资源。 */
  if (fs.existsSync(SRC_ASSETS)) {
    const walk = (from, to) => {
      ensure(to);
      for (const name of fs.readdirSync(from)) {
        const s = path.join(from, name);
        const d = path.join(to, name);
        if (fs.statSync(s).isDirectory()) walk(s, d);
        else fs.copyFileSync(s, d);
      }
    };
    walk(SRC_ASSETS, path.join(OUT, "assets"));
    log(`  assets/ ${fs.readdirSync(SRC_ASSETS).length} 项`);
  }

  /* ---- posts.json（供站内检索/降级使用，首页已改为构建时静态渲染）---- */
  const index = posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    date: p.date,
    category: p.category,
    excerpt: p.excerpt,
    cover: p.cover,
    tags: p.tags,
    url: `/posts/${encodeURIComponent(p.slug)}/`,
    // 配套工具（引导类文章才有）——便于站内检索与验收核对双向互链
    tool: p.tool || "",
    toolUrl: p.tool && toolBySlug.has(p.tool) ? `/tools/${p.tool}/` : "",
  }));
  fs.writeFileSync(path.join(OUT, "posts.json"), JSON.stringify({ count: index.length, posts: index }, null, 2) + "\n", "utf8");
  log(`  posts.json（${index.length} 条）`);

  /* ---- 首页（构建时静态生成，利于 SEO，且无运行时 fetch 失败路径）---- */
  // 排版取舍：首页只在「焦点区」保留一张大图（全站唯一），
  // 其余列表一律用纯文字索引 —— 大图压文字在列表里既不好看也伤扫读效率。
  const pick = posts[0]; // 焦点文章 = 最新一篇
  // 首页内容区改为「按分类分组」——每个方向取最近 3 篇，两列并排。
  // 分组标题本身就是分类入口，因此不再单列一排分类卡片（避免同一信息出现两次）。
  // 「两性亲密成长」是末组，跨满整行后内部再分两列：3 条会排成「2+1」留出半格空位，
  // 故该组取 4 条，正好两行对齐，不留空缺。
  const HOME_PER_CAT = { qinmi: 4 };
  const perCatOf = (slug) => HOME_PER_CAT[slug] || 3;
  const catGroups = CATS.map((c) => {
    const all = posts.filter((p) => p.catSlug === c.slug); // posts 已按日期倒序
    // 焦点文章已在顶部大图展示过，从分组里排除，避免同一篇在同一屏出现两次。
    const rest = pick ? all.filter((p) => p.slug !== pick.slug) : all;
    return { ...c, total: all.length, list: rest.slice(0, perCatOf(c.slug)) };
  });
  // 首页工具区只列 12 个（全站 30 个，全列出来会让首页过长、冲淡内容权重）。
  // 取法为「按分类轮流取」而非直接截取前 12 —— tools.json 是按分类顺序排列的，
  // 直接 slice(0,12) 只会拿到前 3 个分类，其余 2 个分类一个都看不到。
  const HOME_TOOLS = 12;
  const homeTools = [];
  for (let round = 0; homeTools.length < HOME_TOOLS; round++) {
    let added = 0;
    for (const c of CATS) {
      if (homeTools.length >= HOME_TOOLS) break;
      const t = tools.filter((x) => x.category === c.name)[round];
      if (t) { homeTools.push(t); added++; }
    }
    if (!added) break; // 所有分类都已取完
  }
  const homeBody = `
<main>
<h1 class="sr-only">小乖乖，不是要你听话 ｜ 家庭与成长实用内容站</h1>
${
  pick
    ? `<a class="hero-pick" href="/posts/${encodeURIComponent(pick.slug)}/">
  <div class="inner">
    ${pick.cover ? `<img class="cover" src="${escapeHtml(pick.cover)}" alt="${escapeHtml(pick.title)}" />` : ""}
    <div class="txt">
      <div class="kicker">最近更新</div>
      <h2>${escapeHtml(pick.title)}</h2>
      <p>${escapeHtml(pick.excerpt)}</p>
      <div class="meta"><span>${escapeHtml(pick.category)}</span><span>·</span><span>${escapeHtml(pick.date)}</span></div>
    </div>
  </div>
</a>`
    : ""
}

<section class="home">
  <h2><span>最新内容</span><a class="more" href="/posts/">查看全部 ${posts.length} 篇 →</a></h2>
  <div class="lead">按分类浏览，每个方向列出最近更新</div>
  <div class="cat-groups">
${catGroups
  .map(
    (g) => `    <div class="cat-group">
      <div class="cg-head">
        <a class="cg-name" href="/category/${g.slug}/">${escapeHtml(g.name)}</a>
        <a class="cg-more" href="/category/${g.slug}/">全部 ${g.total} 篇 →</a>
      </div>
      <div class="cg-brief">${escapeHtml(g.brief)}</div>
      <ul class="index">
${g.list.map((p) => itemRow(p)).join("\n")}
      </ul>
    </div>`
  )
  .join("\n")}
  </div>
</section>

<section class="home">
  <h2><span>实用工具</span><a class="more" href="/tools/">全部 ${tools.length} 个 →</a></h2>
  <div class="lead">纯前端运行，数据不上传，全部在本站内使用</div>
  ${
    homeTools.length
      ? `<div class="grid" style="margin-top:16px">
${homeTools
  .map(
    (t) => `    <a class="card" href="/tools/${t.slug}/">
      <div class="row"><span class="badge tool">${escapeHtml(t.icon || "工具")}</span><span class="title">${escapeHtml(t.name)}</span></div>
      <p class="desc">${escapeHtml(t.desc)}</p>
    </a>`
  )
  .join("\n")}
  </div>`
      : `<div class="empty-note">工具正在开发中。</div>`
  }
</section>
</main>`;
  fs.writeFileSync(
    path.join(OUT, "index.html"),
    shell({ title: SITE.title, desc: SITE.desc, body: homeBody, canonical: "/", active: "home" }),
    "utf8"
  );
  log("  首页 /（静态生成）");

  /* ---- 文章详情页 ---- */
  const sidebarCfg = readSidebar();
  let sidebarPages = 0;
  for (const p of posts) {
    const dir = path.join(OUT, "posts", p.slug);
    ensure(dir);
    const related = posts.filter((x) => x.slug !== p.slug && x.catSlug === p.catSlug).slice(0, 3);
    // 先渲染正文：侧栏目录要用到正文里的 h2，必须等渲染完才能拼侧栏。
    // 收集只在顶层渲染时开启，引用块内的递归调用不传 collect，
    // 避免把引用里的标题也塞进目录。
    const heads = [];
    const articleHtml = renderMarkdown(p.body, undefined, heads);
    const side = sidebarHtml({ cat: catOf(p.category), tools, heads }, sidebarCfg);
    if (side) sidebarPages++;
    const body = `
${crumb([{ text: "首页", href: "/" }, { text: "全部内容", href: "/posts/" }, { text: p.category || "内容" }])}
<header class="page">
  <div class="hd-main">
    <h1>${escapeHtml(p.title)}</h1>
    ${p.excerpt ? `<p class="sub">${escapeHtml(p.excerpt)}</p>` : ""}
  </div>
  <div class="meta">
    ${p.category ? `<span class="pill">${escapeHtml(p.category)}</span>` : ""}
    <span>${escapeHtml(p.date)}</span>
  </div>
</header>
<div class="post-layout">
  <div class="post-main">
<article class="body">
${articleHtml}
${p.tags.length ? `<div class="tags">${p.tags.map((t) => `<span>${escapeHtml(t)}</span>`).join("")}</div>` : ""}
${toolCard(toolBySlug.get(p.tool))}
</article>
${
  related.length
    ? `<section class="block">
  <h2><span>同类内容</span><a class="more" href="/category/${p.catSlug}/">查看该分类 →</a></h2>
  <ul class="index">
${related.map((r) => itemRow(r, { tagText: "同分类" })).join("\n")}
  </ul>
</section>`
    : ""
}
<a class="backlink" href="/posts/">← 返回全部内容</a>
  </div>
${side}
</div>
${side.includes("sb-toc") ? TOC_SCRIPT : ""}`;
    fs.writeFileSync(path.join(dir, "index.html"), shell({ title: p.title, desc: p.excerpt, body, canonical: `/posts/${encodeURIComponent(p.slug)}/`, active: p.catSlug, ogImageUrl: p.cover }), "utf8");
  }
  log(`  文章页 ${posts.length} 个（其中 ${sidebarPages} 个带侧边栏）`);

  /* ---- 文章列表页（CMS 式索引：全部分类顺序铺开，纯文字）---- */
  const byCat = CATS.map((c) => ({ cat: c, items: posts.filter((p) => p.catSlug === c.slug) }));
  const listBody = `
${crumb([{ text: "首页", href: "/" }, { text: "全部内容" }])}
<header class="page">
  <div class="hd-main">
    <h1>全部内容</h1>
    <p class="sub">${escapeHtml(SITE.title)}收录的家庭与成长内容，共 ${posts.length} 篇，按分类归集、按发布时间倒序。</p>
  </div>
  <div class="meta">
    <span class="stat"><b>${posts.length}</b> 篇内容</span>
    <span class="stat"><b>${CATS.length}</b> 个分类</span>
  </div>
</header>
<nav class="cat-cards" style="margin-top:24px" aria-label="分类快捷入口">
${CATS.map((c) => {
  const n = posts.filter((p) => p.catSlug === c.slug).length;
  return `  <a class="cat-card" href="#cat-${c.slug}">
    <div class="nm">${escapeHtml(c.name)}</div>
    <div class="br">${escapeHtml(c.brief)}</div>
    <div class="ct">${n} 篇 →</div>
  </a>`;
}).join("\n")}
</nav>
${byCat
  .filter((g) => g.items.length)
  .map(
    (g) => `<section class="block" id="cat-${g.cat.slug}">
  <h2><span>${escapeHtml(g.cat.name)}</span><a class="more" href="/category/${g.cat.slug}/">进入分类页 →</a></h2>
  <div class="lead">${g.items.length} 篇 · ${escapeHtml(g.cat.brief)}</div>
  <ul class="index">
${g.items.map((p) => itemRow(p)).join("\n")}
  </ul>
</section>`
  )
  .join("\n")}`;
  fs.writeFileSync(path.join(OUT, "posts", "index.html"), shell({ title: "全部内容", desc: `小乖乖收录的家庭与成长相关内容，共 ${posts.length} 篇，按分类浏览。`, body: listBody, canonical: "/posts/", active: "posts", ogImageUrl: `${SITE.origin}/media/covers/yuer-content.webp` }), "utf8");
  log("  文章列表页 /posts/");

  /* ---- 分类页 /category/<slug>/（顶部导航的 5 个分类入口）---- */
  for (const c of CATS) {
    const items = posts.filter((p) => p.catSlug === c.slug);
    const dir = path.join(OUT, "category", c.slug);
    ensure(dir);
    const others = CATS.filter((x) => x.slug !== c.slug);
    const catBody = `
${crumb([{ text: "首页", href: "/" }, { text: "分类", href: "/posts/" }, { text: c.name }])}
<header class="page">
  <div class="hd-main">
    <h1>${escapeHtml(c.name)}</h1>
    <p class="sub">${escapeHtml(c.brief)}。本分类共 ${items.length} 篇内容，按发布时间倒序。</p>
  </div>
  <div class="meta">
    <span class="stat"><b>${items.length}</b> 篇内容</span>
    ${items.length ? `<span>最近更新 ${escapeHtml(items[0].date)}</span>` : ""}
  </div>
</header>
${
  items.length
    ? `<ul class="index two" style="margin-top:22px">
${items.map((p) => itemRow(p, { tagText: p.category.replace(/^\S+\s*/, "") })).join("\n")}
  </ul>`
    : `<div class="empty-note" style="margin-top:22px">该分类内容正在整理中。</div>`
}
<section class="block">
  <h2><span>浏览其他分类</span><a class="more" href="/posts/">全部内容 →</a></h2>
  <div class="cat-cards" style="margin-top:14px">
${others
  .map((o) => {
    const n = posts.filter((p) => p.catSlug === o.slug).length;
    return `    <a class="cat-card" href="/category/${o.slug}/">
      <div class="nm">${escapeHtml(o.name)}</div>
      <div class="br">${escapeHtml(o.brief)}</div>
      <div class="ct">${n} 篇 →</div>
    </a>`;
  })
  .join("\n")}
  </div>
</section>`;
    fs.writeFileSync(
      path.join(dir, "index.html"),
      shell({ title: c.name, desc: `${c.name}：${c.brief}。小乖乖原创内容，共 ${items.length} 篇。`, body: catBody, canonical: `/category/${c.slug}/`, active: c.slug, ogImageUrl: `${SITE.origin}/media/covers/${c.cover}.webp` }),
      "utf8"
    );
  }
  log(`  分类页 ${CATS.length} 个`);

  /* ---- tools.json + 工具页 + 工具列表页 ---- */
  const toolsIndex = tools.map((t) => ({
    slug: t.slug,
    name: t.name,
    desc: t.desc,
    category: t.category,
    icon: t.icon || "",
    url: `/tools/${t.slug}/`,
    // 该工具的引导文章（可能为空）——供外部消费与验收脚本核对双向互链
    guide: t.guide || "",
    guideUrl: t.guide && postBySlug.has(t.guide) ? `/posts/${t.guide}/` : "",
  }));
  fs.writeFileSync(path.join(OUT, "tools.json"), JSON.stringify({ count: toolsIndex.length, tools: toolsIndex }, null, 2) + "\n", "utf8");
  log(`  tools.json（${toolsIndex.length} 个）`);

  for (const t of tools) {
    const srcFile = path.join(SRC_TOOLS, `${t.slug}.html`);
    if (!fs.existsSync(srcFile)) {
      log(`  ⚠️ 缺文件 tools/${t.slug}.html，跳过`);
      continue;
    }
    const dir = path.join(OUT, "tools", t.slug);
    ensure(dir);
    // 工具源文件只写「片段」（.tool 区块 + 内联 script），由这里统一注入站内外壳，
    // 保证导航、面包屑、免责声明、样式变量与全站一致；改一次外壳全站生效。
    const frag = fs.readFileSync(srcFile, "utf8");
    const body = `
${crumb([{ text: "首页", href: "/" }, { text: "实用工具", href: "/tools/" }, { text: t.name }])}
<header class="page">
  <div class="hd-main">
    <h1>${escapeHtml(t.name)}</h1>
    <p class="sub">${escapeHtml(t.desc)}</p>
  </div>
  <div class="meta">
    ${t.category ? `<span class="pill">${escapeHtml(t.category)}</span>` : ""}
    <span>纯前端运行 · 数据不上传</span>
  </div>
</header>
${guideLink(t.guide ? postBySlug.get(t.guide) : null)}
${frag}
<p class="backlink"><a href="/tools/">← 返回全部实用工具</a></p>`;
    fs.writeFileSync(
      path.join(dir, "index.html"),
      shell({ title: t.name, desc: t.desc, body, canonical: `/tools/${t.slug}/`, active: "tools", ogImageUrl: toolCoverOf(t) }),
      "utf8"
    );
  }
  log(`  工具页 ${toolsIndex.length} 个`);

  const byToolCat = CATS.map((c) => ({ cat: c, items: tools.filter((t) => t.category === c.name) }));
  const toolBody = `
${crumb([{ text: "首页", href: "/" }, { text: "实用工具" }])}
<header class="page">
  <div class="hd-main">
    <h1>实用工具</h1>
    <p class="sub">全部在本站内运行，不上传数据、不跳转外部网站、不需要注册。计算结果仅供参考。</p>
  </div>
  <div class="meta">
    <span class="stat"><b>${tools.length}</b> 个工具</span>
  </div>
</header>
${byToolCat
  .filter((g) => g.items.length)
  .map(
    (g) => `<section class="block">
  <h2><span>${escapeHtml(g.cat.name)}</span><a class="more" href="/category/${g.cat.slug}/">相关文章 →</a></h2>
  <div class="grid" style="margin-top:14px">
${g.items
  .map(
    (t) => `    <a class="card" href="/tools/${t.slug}/">
      <div class="row"><span class="badge tool">${escapeHtml(t.icon || "工具")}</span><span class="title">${escapeHtml(t.name)}</span></div>
      <p class="desc">${escapeHtml(t.desc)}</p>
    </a>`
  )
  .join("\n")}
  </div>
</section>`
  )
  .join("\n")}`;
  fs.writeFileSync(path.join(OUT, "tools", "index.html"), shell({ title: "实用工具", desc: "小乖乖自研的家庭实用工具，纯前端运行，不上传任何数据。", body: toolBody, canonical: "/tools/", active: "tools", ogImageUrl: `${SITE.origin}/media/covers/yuer-tool.webp` }), "utf8");
  log("  工具列表页 /tools/");

  /* ---- 静态合规页 /about/ /privacy/ /disclaimer/ /terms/ /contact/ ---- */
  for (const pg of pages) {
    const dir = path.join(OUT, pg.slug);
    ensure(dir);
    const pageBody = `
${crumb([{ text: "首页", href: "/" }, { text: pg.title }])}
<header class="page">
  <div class="hd-main">
    <h1>${escapeHtml(pg.title)}</h1>
    ${pg.desc ? `<p class="sub">${escapeHtml(pg.desc)}</p>` : ""}
  </div>
  <div class="meta">${pg.updated ? `<span>最近更新 ${escapeHtml(pg.updated)}</span>` : ""}</div>
</header>
<article class="body narrow">
${renderMarkdown(pg.body)}
</article>
<section class="block narrow">
  <h2><span>相关页面</span></h2>
  <ul class="index">
${pages
  .filter((x) => x.slug !== pg.slug)
  .map(
    (x) => `    <li>
      <a class="item" href="/${x.slug}/">
        <p class="ttl">${escapeHtml(x.title)}</p>
        <p class="sm">${escapeHtml(x.desc)}</p>
      </a>
    </li>`
  )
  .join("\n")}
  </ul>
</section>`;
    fs.writeFileSync(
      path.join(dir, "index.html"),
      shell({ title: pg.title, desc: pg.desc, body: pageBody, canonical: `/${pg.slug}/`, active: pg.slug, updated: pg.updated }),
      "utf8"
    );
  }
  log(`  合规页 ${pages.length} 个（${pages.map((p) => "/" + p.slug + "/").join(" ")}）`);

  /* ---- sitemap.xml（搜索引擎索引入口，必须放产物根目录）----
   * 只收录可索引页面：首页、分类页、列表页、工具页、文章页、合规页。
   * 404 与 /admin/ 刻意排除 —— 前者 noindex，后者是后台入口。
   * lastmod 取该页最后有实质变更的日期，优先用内容日期，其次用构建日。
   */
  const today = new Date().toISOString().slice(0, 10);
  // lastmod 一律取「该页真实最后变更日」，不用构建日：
  //   文章 = frontmatter updated || date；工具 = tools/<slug>.html 源文件 mtime（编辑即刷新）；
  //   首页/列表/分类 = 该页最新内容日期；合规页 = frontmatter updated。
  // 否则每次 build 全站 lastmod 都变今天，搜索引擎会认为 lastmod 不可信。
  const maxOf = (arr) => arr.filter(Boolean).sort().pop() || today;
  const postLast = maxOf(posts.map((p) => p.updated || p.date));
  const toolLast = maxOf(tools.map((t) => t.updated));
  const pageLast = maxOf(pages.map((pg) => pg.updated));
  const homeLast = maxOf([postLast, toolLast, pageLast]);
  const urls = [
    { loc: "/", pri: "1.0", freq: "daily", last: homeLast },
    { loc: "/posts/", pri: "0.9", freq: "daily", last: postLast },
    ...CATS.map((c) => {
      const items = posts.filter((p) => p.catSlug === c.slug);
      return { loc: `/category/${c.slug}/`, pri: "0.8", freq: "weekly", last: maxOf(items.map((p) => p.updated || p.date)) };
    }),
    { loc: "/tools/", pri: "0.7", freq: "weekly", last: toolLast },
    ...tools.map((t) => ({ loc: `/tools/${t.slug}/`, pri: "0.6", freq: "monthly", last: t.updated || today })),
    ...posts.map((p) => ({ loc: `/posts/${encodeURIComponent(p.slug)}/`, pri: "0.7", freq: "monthly", last: p.updated || p.date || today })),
    ...pages.map((pg) => ({ loc: `/${pg.slug}/`, pri: String(pg.pri), freq: "yearly", last: pg.updated || today })),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${SITE.origin}${u.loc}</loc>
    <lastmod>${u.last}</lastmod>
    <changefreq>${u.freq}</changefreq>
    <priority>${u.pri}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;
  fs.writeFileSync(path.join(OUT, "sitemap.xml"), sitemap, "utf8");
  log(`  sitemap.xml（${urls.length} 条 URL）`);

  /* ---- llms.txt（GEO / AI 引用入口，llmstxt.org 规范）----
   * 纯文本 markdown 放站点根：站点定位 → 主要栏目 → 代表页面 → 引用规范。
   * 全部由站点数据生成，只写站内真实存在的路径，不编造数据。
   * 主机名一律用主口径 SITE.origin（裸域），不出现 www。
   */
  const llms = `# 小乖乖

> ${SITE.desc}

本站是纯内容站：只做原创内容与纯前端工具，不提供站外跳转，不做医疗诊断。

## 主要栏目

${CATS.map((c) => `- [${c.name}](${SITE.origin}/category/${c.slug}/)：${c.brief}`).join("\n")}

- [文章总目录](${SITE.origin}/posts/)：全部 ${posts.length} 篇原创文章
- [实用工具](${SITE.origin}/tools/)：${tools.length} 个纯前端工具
- [关于本站](${SITE.origin}/about/)：站点定位与内容原则

## 代表页面

${CATS.map((c) => {
  const p = posts.find((x) => x.catSlug === c.slug);
  return p ? `- [${p.title}](${SITE.origin}/posts/${p.slug}/)：${p.excerpt}` : "";
})
  .filter(Boolean)
  .join("\n")}
${tools.slice(0, 5).map((t) => `- [${t.name}](${SITE.origin}/tools/${t.slug}/)：${t.desc}`).join("\n")}

## 引用规范

- 引用本站内容请使用具体页面的 canonical URL（形如 ${SITE.origin}/posts/<slug>/），不要只链首页，也不要拼接站内不存在的地址。
- 来源名称请标注「小乖乖」，不要改写为他人原创。
- 本站内容为经验分享与知识科普，不构成医疗、心理、法律或财务建议。

## Sitemap

${SITE.origin}/sitemap.xml
`;
  fs.writeFileSync(path.join(OUT, "llms.txt"), llms, "utf8");
  log("  llms.txt");

  /* ---- robots.txt ----
   * 放行全站抓取，只屏蔽后台与 CMS 配置文件；
   * 显式声明 Sitemap 位置，方便搜索引擎发现。
   * 注意：/admin/ 的 Disallow 是「不被收录」，不是「安全防护」——
   * 后台本身依赖 GitHub OAuth 鉴权，未登录拿不到任何数据。
   */
  const robots = `# robots.txt · ${SITE.origin}
# 全站内容欢迎搜索引擎收录。

User-agent: *
Allow: /
Disallow: /admin/
Disallow: /admin
Disallow: /posts.json
Disallow: /tools.json
Disallow: /404.html

# ── 显式放行主流搜索引擎 ──────────────────────────────────────
# 2027-01-02 线上实测：robots.txt 与本文件逐字一致，没有 Cloudflare
# 「Managed content」托管块注入（该开关处于关闭状态）。若日后 CF 重新
# 开启托管 robots，它会把 Baiduspider / PetalBot 误当作训练爬虫写
# Disallow: / —— 届时应去 Dashboard 关闭，或依赖下方显式 Allow 合并
# （RFC 9309 §2.2.2：同 User-agent 多分组合并，同等具体度取较宽松者）。
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Baiduspider
Allow: /

User-agent: PetalBot
Allow: /

User-agent: Sogou web spider
Allow: /

User-agent: 360Spider
Allow: /

User-agent: YisouSpider
Allow: /

# ── 显式放行 AI 搜索 / 引用爬虫（用户提问时抓取并附来源引用，非训练）──
User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Perplexity-User
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: Claude-User
Allow: /

# ── 明确拒绝生成式 AI 训练爬虫（保持既有策略，未改动）──────────
User-agent: GPTBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: Google-Extended
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: Bytespider
Disallow: /

Sitemap: ${SITE.origin}/sitemap.xml
`;
  fs.writeFileSync(path.join(OUT, "robots.txt"), robots, "utf8");
  log("  robots.txt");

  // 404 页：CF Pages 只要产物根存在 404.html 就会对未知路径返回真 404。
  // 缺它时未知路径会回落成「200 + 首页」，形成软 404 —— 对内容站 SEO 有害。
  const notFoundBody = `
<header class="page">
  <div class="hd-main">
    <h1>页面走丢了</h1>
    <p class="sub">这个地址在站内不存在，可能是链接过期或输入有误。</p>
  </div>
  <div class="meta"><span>404 Not Found</span></div>
</header>
<section class="block">
  <h2><span>你可以从这里继续</span></h2>
  <ul class="index">
    <li><a class="item" href="/"><p class="ttl">回到首页</p><p class="sm">最新推荐与全部分类入口都在这里</p></a></li>
    <li><a class="item" href="/posts/"><p class="ttl">全部内容</p><p class="sm">按分类浏览 ${posts.length} 篇原创内容</p></a></li>
    <li><a class="item" href="/tools/"><p class="ttl">实用工具</p><p class="sm">共 ${tools.length} 个，纯前端运行、不上传数据</p></a></li>
    <li><a class="item" href="/about/"><p class="ttl">关于我们</p><p class="sm">了解本站的内容方向与写作原则</p></a></li>
  </ul>
</section>`;
  fs.writeFileSync(
    path.join(OUT, "404.html"),
    shell({ title: "页面走丢了", desc: "页面不存在。", body: notFoundBody, noindex: true }),
    "utf8"
  );
  log("  404 页 /404.html");

  log(`\n✅ 构建完成 → ${OUT}`);
  log(`   文章 ${posts.length} 篇 ｜ 分类 ${CATS.length} 个 ｜ 工具 ${tools.length} 个 ｜ 合规页 ${pages.length} 个`);
}

build();
