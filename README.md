# 小乖乖 · 家庭与成长实用内容站（xiaoguaiguai.cn）

不劝你忍的**家庭实用内容站**：原创文章 + 本站自研实用工具。

- 唯一访问域名：**https://xiaoguaiguai.cn**
- 后台入口：**https://xiaoguaiguai.cn/admin**
- 数据源：`posts/*.md`（文章）+ `tools/tools.json`（工具索引），文章由 Sveltia CMS 读写
- 图片存储：Cloudflare R2（桶 `xiaoguaiguai-media`），经 Worker 反代到 **`/media/*`**，**不上传 Git 仓库**

> **品牌定位（2026-10-25 确立）**
>
> 品牌主张：**「小乖乖，不是要你听话」**（导航副标「不必事事都乖」）
>
> 立意来源：**「乖」本义为「相背、背离」**（《说文》「乖，戾也」），元明以后才反过来变成「听话、顺从」。
> 全站 125 篇里「乖」只出现 2 次，且两次都在反对它（反对用「你真乖」换孩子顺从、反对被「要懂事」绑架）。
> **站名取的是本义——允许你不乖。** 定位不是「教你做个更好的妈妈」，而是「你可以不委屈自己」。
> 详见 `_deliverables/站点定位与Slogan建议.md`、`pages/about.md` 首节「为什么叫『小乖乖』」。
>
> **文案分工**：`<title>` 保留搜索词（「小乖乖 · 家庭与成长实用内容站」）；
> `og:title` 用品牌主张（「小乖乖 · 不是要你听话」）——搜索要关键词，分享要传播力，两者不塞进同一句。


> **站点定位（2026-10-24 调整）**：由「资源导航站」转为**纯内容站**，**已彻底删除外部资源导航**
> （原 `nav.json` 的 40 条第三方链接与后台 nav 集合均已下线）。
>
> **版式改版（2026-10-24 第二轮）**：列表呈现方式由「大图卡片」改为**门户式纯文字索引**
> —— 首页与全部栏目列表页统一按 CMS 索引方式排版（左侧分类色条 + 标题 + 摘要 + 元信息），
> 宽屏双栏、窄屏单栏。**大图只保留在首页焦点区（全站唯一）与文章详情页**。
>
> 同时补齐 **Google AdSense 审核 / Google 搜索收录**所需页面：
> 关于我们、隐私政策（含第三方广告 Cookie 与个性化广告退出说明）、免责声明、使用条款、联系我们（含 FAQ），
> 并在根目录输出 **`sitemap.xml`** 与 **`robots.txt`**。
>
> 首期**不启用任何子域名**，全部配置收敛于主域名。
> 配图公开地址形如 `https://xiaoguaiguai.cn/media/covers/<分类拼音>-<content|tool>.webp`，
> 清单见 `_deliverables/R2配图清单.md`。
>
> **工具扩容 + 双向互链（2026-10-25）**：小工具由 10 个扩到 **20 个**（每分类 4 个，女性分类含生理期记录与周期推算），
> 并为全部 20 个工具各配一篇**引导文章**——科普切入 → 过渡到工具 → 文末工具跳转卡片（第四轮起为 30 个）；
> 工具页顶部反向挂「配套阅读」入口。文章总数 40 → **60 篇**，sitemap 35 → **93 条 URL**。
>
> **品牌定位 + 首页改版（2026-10-25 第二轮）**：
> ① 确立品牌立场「**小乖乖，不是要你听话**」（语源：乖本义为「相背、背离」，站名取本义），
> 首页新增品牌区，关于页补「为什么叫小乖乖」首节。
> ② **文案按用途分工**：`<title>` 兼顾主张与搜索词（`小乖乖，不是要你听话｜家庭与成长实用内容站`）、
> `og:title` 只放主张（分享卡片要传播力，不要关键词）、非首页 `<title>` 用「页面名 ｜ 小乖乖」。
> ③ **首页「最新内容」与「按分类浏览」合并**为按分类分组的两列布局（5 组 × 3 条，共 15 条）——
> 分组标题本身就是分类入口，因此不再单列一排分类卡片；焦点文章从分组中排除，避免同屏重复。
>
> **首页精简 + 分享卡 + 术语统一（2026-10-25 第三轮）**：
> ① **补齐 `og:image`**：自绘 1200×630 品牌分享卡（`_gen_og.py` → R2 `covers/og-brand.png`），
> `twitter:card` 同步升为 `summary_large_image`；内页按语境取图（文章用本分类配图、
> 工具页用本分类工具图），不再全站一张。
> ② **首页品牌区移除**：原区块与焦点图合占整个首屏、压缩阅读空间；焦点区升为首页第一块，
> 站点主标题改为视觉隐藏的 `h1.sr-only` 保留 SEO 与无障碍语义。
> ③ **末组「两性亲密成长」取 4 条**：该组跨满整行、内部两列，3 条会排成「2+1」留半格空位。
> ④ **首页实用工具固定 12 个**（全站 30 个），取法为按分类轮流取 —— 直接截取前 12 只会拿到
> 前 3 个分类。
> ⑤ **术语统一**：全站「小工具」→「**实用工具**」（导航、页脚、面包屑、工具列表页标题、
> 合规页正文、CMS 配置、CI 文案）。
>
> **工具扩容至 30 个 + 「3 的倍数」数量规则（2026-10-25 第四轮）**：
> ① 参考 `aichaxun.com/jiankang/` 筛选适配工具，采用 5 组（预产期+孕周、BMI+体脂、
> 基础代谢+热量、产假津贴、亲戚称呼，前 3 组为同源输入合并成单页）；剔除排卵期/安全期（与站内
> `nvxing-period-tracker` 重合且涉避孕合规风险）、胎儿体重（属医学评估）、周岁年龄（与
> `baby-age-calculator` 重合）。
> ② 按各分类内容主线**自行补充 5 个**（奶量与冲调、识字量对照、兴趣班时间费用、低成本约会方案、
> 两人目标对齐），使每分类 **4 → 6 个**、全站 **20 → 30 个**。
> ③ **确立数量规则**：每分类工具数**必须为 3 的倍数**（6/9/12…），各分类不必相同。
> 规则落到 4 处：`tools.json` 的 `_readme` 文档、`build.mjs` 网格**固定 3 列**
> （`repeat(3, minmax(0,1fr))`，替代会在 2/3 列间漂移的 `auto-fill`）、
> `deploy.yml` 的 `% 3` 硬门禁、`_selfcheck.py` 的配额判据。
> ④ 配套 **10 篇引导文章**，文章总数 60 → **70 篇**，sitemap 93 → **113 条 URL**。
>
> **文章页侧边栏 + 广告位（2026-10-25 第五轮）**：
> ① **消除右侧留白**：1440px 下正文 720px、容器内宽 1076px，右侧实际空 **378px**。
> 但 720px ≈ 中文 38 字/行是**阅读舒适区**，收窄正文反而伤阅读 —— 因此**正文一行不改**，
> 改为把留白填成侧栏（`720px + 288px + 36px`）。
> ② **侧栏三块**（上→下）：**方形广告位**（先默认 1 张自绘图，`_gen_sidebar_ad.py` 生成 576×576 WebP 2 倍图）、
> **本分类工具**（列该文章所属分类的全部 6 个工具 + 「查看全部 →」）、**本页目录**（h2 锚点，少于 3 个 h2 自动隐藏）。
> **刻意不放「相关阅读」** —— 页面底部已有「同类内容」，再放会让同屏出现两组相似链接。
> ③ **后台可配**：`admin/config.yml` 新增 singleton「侧边栏与广告位」（写 `data/sidebar.json`），
> 三块可各自开关；**广告优先级 = 自定义代码 > 图片 > 不渲染**，方便后期换成 AdSense / 联盟广告代码。
> ④ **三级容错**：文件缺失 / JSON 语法错误 / 字段类型错误，均逐级回落内置默认值，
> 三种异常实测**构建全部成功**；三块全关时侧栏整体不渲染，文章页自动退回单栏、不留空白。
> ⑤ **响应式**：≥1121px 两栏（720+288）｜1033~1120px（720+240+28）｜≤1032px 侧栏下移、整块限宽 720
> ｜≤640px 侧栏内单列。断点数值由「容器内宽 = 视口 − 44px」反推，不是拍的。
> ⑥ 侧栏 `position: sticky`，**内容已压进常见视口可用高**（总高 695~792px ≤ 900px 视口的 803px），
> 因此正常桌面屏不会出现侧栏内部滚动条；`max-height: calc(100vh - 97px)` 仅作极端窄高屏兜底，
> 且滚动条全局隐藏（`scrollbar-width: none`），视觉上始终只有页面一条滚动条。
> ⑦ **目录高亮用 `scroll` + `requestAnimationFrame`**，不用 `IntersectionObserver` ——
> IO 只在交叉状态变化时回调，窄高屏下观察带内可能长时间没有标题（h2 间距常超 280px），
> 高亮会冻结在上一个标题，观感上像「侧栏与正文不同步」。

## 一、一级分类（固定 5 个，不可新增/删减）

| 分类 | 分类页 | 原创文章 | 自研实用工具 |
|---|---|---|---|
| 🧸 婴幼儿养育 | `/category/yuer/` | 25 | 6 |
| 📖 儿童教育 | `/category/jiaoyu/` | 25 | 6 |
| 🌷 女性成长 | `/category/nvxing/` | 25 | 6 |
| 🏠 家庭关系 | `/category/jiating/` | 25 | 6 |
| 💞 两性亲密成长 | `/category/qinmi/` | 25 | 6 |
| **合计** | **5 个分类页** | **125** | **30** |

每分类配额为「文章 ≥4 篇、实用工具 ≥6 个且为 3 的倍数」的硬下限（文章当前每类 25 篇）。该配额由
`.github/workflows/deploy.yml` 的 Verify 步骤逐分类校验，不达标直接 fail，不会发到线上。

> **为什么工具数要凑 3 的倍数**：工具列表页与首页工具网格按三列排布，数量为 3 的倍数时末行
> 才能排满、不留空缺。为保证列数稳定，`build.mjs` 把网格写死为 `repeat(3, minmax(0,1fr))`，
> 860px 断点只收窄间距而不降列数；560px 以下回落 1 列（1 列时任何数量都整除）。

> 每篇文章与每个工具之间还有一层**双向互链**约束（见「七之二」）：30 个工具各自绑定 1 篇引导文章，
> CI 会逐个校验「引导文章产物存在 + 文章页渲染出工具卡片 + 工具页渲染出配套阅读入口」。
> 因此 125 篇文章里，有 30 篇是「工具引导文」（`guide-*.md`），其余 95 篇为常规科普文。

## 二、内容体系（三套）

| 体系 | 目录 | 数量要求 | 发布方式 |
|---|---|---|---|
| **原创文章** | `posts/*.md` | 每分类 ≥4 篇（当前每类 25 篇，共 125 篇） | 后台「内容文章」新建/编辑/删除 |
| **工具引导文** | `posts/guide-*.md` | 每个工具 1 篇（当前 30 篇） | 同文章，frontmatter 多一个 `tool:` 字段 |
| **自研实用工具** | `tools/` | 每分类 ≥6 个且为 3 的倍数（当前每类 6 个，共 30 个） | 加 json + 片段 html，构建部署 |
| **站点页面** | `pages/*.md` | 5 个合规页（固定） | 后台「站点页面」编辑 |

文章是本站原创正文，实用工具是本站自研交互页面（**不跳转任何外部网站**）。
`pages/*.md` 承载 AdSense / 搜索审核必需的信息页：关于我们、隐私政策、免责声明、使用条款、联系我们。

**工具引导文**的定位：以科普知识切入（如「月龄到底怎么算」「专注时长随年龄怎么变」），
中段平滑过渡到工具能解决的具体动作，文末给出工具跳转卡片。写这类文的目的是让工具被搜索到、
也被看懂——用户从搜索进来先读到知识，再自然用上工具，而不是看到一个光秃秃的计算器。

## 三、目录结构

```
.
├─ build.mjs           # 零依赖静态构建脚本（生成 _dist/）
├─ posts/              # 原创文章，每篇一个 .md（Sveltia CMS 读写）
│  └─ <slug>.md
├─ pages/              # 站点页面（合规页），每页一个 .md（Sveltia CMS 读写）
│  ├─ about.md  privacy.md  disclaimer.md  terms.md  contact.md
├─ tools/
│  ├─ tools.json       # 工具索引
│  └─ <slug>.html      # 各工具页「片段」，外壳由 build.mjs 注入
├─ data/
│  └─ sidebar.json     # 文章页侧边栏与广告位配置（Sveltia CMS singleton 读写）
├─ assets/
│  └─ sidebar-ad.webp  # 侧栏默认方形广告图（576×576，2 倍图）
├─ favicon.svg         # 站点图标
├─ ads.txt             # AdSense 授权声明（根路径纯文本，内容逐字）
├─ baidu_verify_*.html # 百度站长验证文件（按原名落产物根，另需 _redirects 200 改写）
├─ _headers            # 安全头与缓存策略（含 CSP）
├─ README.md           # 本文件
├─ .github/workflows/
│  └─ deploy.yml       # 推 main 自动构建 + 部署 CF Pages
├─ admin/
│  ├─ index.html       # Sveltia CMS 后台入口
│  └─ config.yml       # Sveltia CMS 配置（posts + pages 两个集合 + sidebar 单例）
├─ oauth-proxy/        # GitHub OAuth 回调代理 Worker
├─ media-proxy/        # R2 配图反代 Worker（主域名 /media/*）
└─ _dist/              # 构建产物（不入库）
```

> 首页**不再有源文件**：`_dist/index.html` 由 `build.mjs` 在构建时静态生成。

## 四、构建与产物

```bash
node build.mjs
```

零依赖（只用 Node 内置模块，无需 npm install），输出到 `_dist/`：

| 产物 | 说明 |
|---|---|
| `index.html` | **【生成】** 首页：焦点区(1 张大图，首屏第一块) + 「最新内容」按分类分组（4 组 × 3 条 + 末组 4 条，两列纯文字）+ 「实用工具」12 个 |
| `favicon.svg` / `_headers` / `admin/` | 原样拷贝 |
| `baidu_verify_*.html` | 原样拷贝（百度站长验证；**另需 `_redirects` 里的 200 改写**，见「十一之三」） |
| `posts.json` | 文章索引，按日期倒序（供站内检索/降级） |
| `posts/index.html` | 全部内容页：门户式页头 + 分类快捷锚点 + 5 个分类区块（纯文字索引，共 125 篇） |
| `posts/<slug>/index.html` | 文章详情页（含「同类内容」推荐；引导文另含文末工具卡片；**右侧侧边栏**：广告位 + 本分类工具 + 本页目录） |
| `category/<slug>/index.html` | **【生成】** 分类页 × 5：页头统计 + 双栏纯文字索引 + 其他分类入口 |
| `tools.json` | 工具索引（每条含 `guide` / `guideUrl` 指向引导文章） |
| `tools/index.html` | 工具列表页（共 30 个） |
| `tools/<slug>/index.html` | 工具页（片段 + 统一外壳；顶部含「配套阅读」入口） |
| `about/` `privacy/` `disclaimer/` `terms/` `contact/` | **【生成】** 合规页 × 5（含「相关页面」区块） |
| `sitemap.xml` | **【生成】** 168 条 URL（首页/列表/5 分类/30 工具/125 文章/5 合规页） |
| `robots.txt` | **【生成】** `Allow: /` + `Disallow: /admin/` + Sitemap 声明 |
| `404.html` | **【生成】** 自定义 404 页（`noindex`） |
| `assets/sidebar-ad.webp` | 侧栏默认方形广告图（源文件原样拷贝；换成外链图片时不需要它） |

**设计取舍**：
- 自带最小 markdown 渲染器，不引入 markdown 库 —— 构建链不会因依赖升级而碎
- 页面样式全部内联 —— 本 zone 忽略 query string 且无 purge 权限，外部 CSS 改版必须换路径（铁律 7）；内联则零子资源、零缓存问题
- **首页与全部列表页构建时静态生成**（非运行时 fetch）—— 内容站依赖 SEO，静态 HTML 可被爬虫直接抓取；同时彻底消除 fetch 失败导致的空白页
- **列表用纯文字索引而非大图卡片** —— 本轮改版要求「大气、CMS 索引感」；同时减少图片请求、加快首屏、避免大图与文字比例失衡
- 顶部站头 + 导航栏由 `topbar()` 统一注入，所有页面共用一套，改一次全站生效
- 工具源文件只写「片段」，外壳统一注入
- `shell()` 统一输出 SEO 元信息：非 `noindex` 页面自动带 `robots: index, follow, max-image-preview:large`、canonical、OG 标签、`rel=sitemap`

## 五、文章写法（`posts/<slug>.md`）

```yaml
---
title: 标题（建议 8～18 字）
date: 2026-10-20
category: 🧸 婴幼儿养育
excerpt: 摘要 40～70 字
cover: ""            # 留空则自动用该分类默认配图
tags: [标签一, 标签二]
tool: ""             # 可选：绑定的工具 slug，填了就在文末渲染工具卡片
draft: false         # true 则完全不发布
---

## 一级章节（正文从 ## 起写，页面 h1 由系统生成）

正文支持 **加粗**、*斜体*、`行内代码`、[链接](/posts/)、列表、引用、代码块、分割线。
```

`category` 必须是 5 个固定分类之一（含 emoji 与空格）。构建时按「正文最小标题层级」自动对齐到 `h2`，因此从 `##` 或 `#` 起写都能得到正确层级。

## 五之二、站点页面写法（`pages/<slug>.md`）

合规页（关于/隐私/免责/条款/联系）走同一套 frontmatter，可在后台「站点页面」编辑：

```yaml
---
title: 隐私政策
slug: privacy          # 决定 URL：/privacy/
desc: 页面副标题，会渲染为页头 .sub
updated: 2026-10-24
order: 2               # 页脚与「相关页面」的排序
pri: 0.5               # sitemap 里的 priority
---

## 章节标题（正文从 ## 起写）

正文写法与文章一致。
```

> ⚠️ 隐私政策是 AdSense 审核的核心，改动时务必保留：第三方广告 Cookie 说明、
> 个性化广告退出方式（`adssettings.google.com` / `aboutads.info`）、数据保留与用户权利章节。
> `_selfcheck.py` 与 CI 的 Verify 步骤均会对这些关键词做断言，删掉会直接构建失败。

## 六、顶部导航栏（全站统一，8 项）

| 顺序 | 文字 | 指向 |
|---|---|---|
| 1 | 首页 | `/` |
| 2–6 | 婴幼儿养育 / 儿童教育 / 女性成长 / 家庭关系 / 两性亲密成长 | `/category/<slug>/` |
| 7 | 实用工具 | `/tools/` |
| 8 | 关于 | `/about/` |

页脚另设 7 项导航：关于我们 / 联系我们 / 隐私政策 / 免责声明 / 使用条款 / 全部内容 / 实用工具，并展示联系邮箱 `contact@xiaoguaiguai.cn`。

## 七、数据模型（`tools/tools.json`）

站内唯一的索引型数据源是工具清单（文章索引由 `posts/*.md` 构建时派生）：

```json
{
  "slug": "baby-age-calculator",
  "title": "宝宝月龄计算器",
  "desc": "输入出生日期，算出月龄/周龄与下次疫苗节点，共情调性 30～60 字",
  "category": "🧸 婴幼儿养育",
  "cover": "R2 图片公开地址，无图留空字符串",
  "tags": ["月龄", "疫苗"],
  "guide": "guide-baby-age-calculator"
}
```

`category` 必须是 5 个固定分类之一；`cover` 只接受主域名 `/media/*` 公开地址（或空字符串）；
`guide` 指向该工具的引导文章 slug（**必填**，CI 会校验其存在性，见下节）。

## 七之二、文章 ↔ 工具 双向互链（2026-10-25 新增）

工具不再是「孤岛页面」。每个工具都配一篇引导文章，两侧互链：

| 位置 | 字段 | 渲染结果 |
|---|---|---|
| 文章 frontmatter | `tool: <工具 slug>` | 文末 `aside.tool-link` 卡片（图标 + 名称 + 描述 + 「去用工具 →」） |
| `tools.json` 条目 | `guide: <文章 slug>` | 工具页顶部 `aside.guide-link`（「先看原理，再用工具：<链接>」） |

构建时 `build.mjs` 建立两张索引 `toolBySlug` / `postBySlug` 完成双向解析，
并在 `_dist/posts.json` 与 `_dist/tools.json` 里回填 `toolUrl` / `guideUrl` 便于前端与校验脚本消费。

**为什么两边都要写**：只写文章侧，工具页访客看不到阅读入口；只写工具侧，文章访客走不到工具。
两张索引在构建期解析而非运行时 fetch，因此链接是静态 HTML，爬虫可直接跟进。

> 校验在三个层次都做了：`_selfcheck.py`（源文件 + 产物）、CI Verify（产物）、
> `_trash_e2e.cjs`（浏览器实际渲染的 href）。**判据一律取产物/渲染结果**——
> 源里写了字段但 build 没渲染出来，属于真实上线事故。

## 七之三、侧边栏与广告位（`data/sidebar.json`，2026-10-25 第五轮）

文章页右侧侧栏由 `data/sidebar.json` 单一配置驱动，后台入口为 Sveltia CMS 的 singleton
「侧边栏与广告位」（`admin/config.yml` 的 `singletons:` 顶层键，`format: json`）：

```json
{
  "ad": {
    "enabled": true,
    "tag": "广告",
    "image": "/assets/sidebar-ad.webp",
    "link": "",
    "alt": "小乖乖 · 家庭与成长实用内容站",
    "code": ""
  },
  "tools": { "enabled": true, "title": "本分类工具" },
  "toc":   { "enabled": true, "title": "本页目录" }
}
```

| 字段 | 作用 | 说明 |
|---|---|---|
| `ad.enabled` | 广告位总开关 | `false` 时整张卡片不渲染 |
| `ad.tag` | 左上角小角标文案 | 留空则不显示角标 |
| `ad.image` | 图片地址 | 站内 `/assets/*` 或外链 `https://`；留空则不渲染图片 |
| `ad.link` | 点击跳转地址 | 留空则整张图不可点（只展示） |
| `ad.alt` | 图片 alt | 无障碍与 SEO 用 |
| `ad.code` | **自定义 HTML/JS 代码** | **优先级最高**，填了就用它，`image` 不再渲染 |
| `tools.enabled` / `tools.title` | 本分类工具块的开关与标题 | 列表内容由文章 `category` 自动匹配 |
| `toc.enabled` / `toc.title` | 本页目录块的开关与标题 | 文章 h2 少于 3 个时自动隐藏（不显示空目录） |

**广告位优先级**：`code`（自定义代码）> `image`（图片）> 不渲染。
因此后期接 AdSense 或联盟广告，**只需把广告代码粘进 `ad.code`**，无需改任何模板或构建脚本。

> ⚠️ **贴第三方广告代码前必须先改 `_headers` 的 CSP**（见「十一之二」）——
> 现有 CSP 会拦死 `googlesyndication.com` 等域名，代码贴上去也不会加载。
> 换成外链图片（非 Google 系）时，`img-src` 也要把该图源域名加进白名单。

**容错**（实测三种异常，构建均成功）：
① 文件缺失 → 打日志、整体回落内置默认值；
② JSON 语法错误 → 打日志、整体回落默认值；
③ 字段类型错误（如 `enabled` 给了字符串）→ **逐字段**回落，其余字段照常生效。

**渲染判据**：`_selfcheck.py` 校验「侧栏工具数 = 该文章所属分类工具总数」（逐篇 125 篇）、
广告图已进入产物；CI Verify 做同样的产物级断言；`_trash_e2e.cjs` / `_trash_layout.cjs`
在真实浏览器里量列宽、sticky 位置、锚点跳转与横向溢出。

## 八、前端固定改造

1. **站内链接一律同标签打开**；文章正文若出现外部链接，自动加 `target="_blank" rel="noopener noreferrer"`
2. **cover 空值判断**：为空字符串 / null 时不渲染图片，并对加载失败做移除兜底，杜绝破损图
3. **底部免责声明**：`.disclaimer` 简约样式，文案见下
4. **全站零外链**：首页、分类页、列表页、工具页均只指向站内路径（构建时由自检脚本强制校验）
5. **文章页正文宽度固定 720px**（≈ 中文 38 字/行的阅读舒适区）—— 加侧栏时**不改正文宽度**，
   只把右侧留白填成 288px 侧栏；窄屏时侧栏下移，正文仍限宽 720px 不被拉宽
6. **sticky 元素与站头的配合**：侧栏 `top` 需避开 61px 站头；正文 h2 锚点加 `scroll-margin-top: 80px`，
   否则点击目录跳转后标题会被站头盖住
7. **侧栏不得自成滚动区**：侧栏内容总高必须 ≤ 视口可用高（`100vh − 97px`），
   否则会出现与页面并存的第二条滚动条。现控制在 695~792px，覆盖 900px 视口；
   下限判据由 `_trash_e2e.cjs`「侧栏无内部滚动」与 `_trash_layout.cjs`「侧栏总高不超视口可用高」双重把关

> 本站内容仅为经验分享与知识科普，不提供医疗诊断、诊疗建议。涉及健康、育儿、心理问题时请以专业人士意见为准。所有内容仅供学习参考。

## 九、内容红线

1. 禁止医疗诊断、医嘱、疗效承诺、偏方；育儿与产后内容只做经验科普与知识分享
2. 两性亲密板块只聚焦沟通、边界、婚姻经营；严禁擦边、低俗、PUA、猎奇内容
3. 文案禁用焦虑营销词汇（必须、千万别、再不做就晚了、致命等）
4. 整体调性温和、共情、反焦虑、松弛，避免说教感
5. 涉及健康、育儿、心理的文章，文末须保留免责表述（如「不替代医生判断」「如有持续问题建议寻求专业帮助」）

## 十、部署

### 自动部署（推荐）

推送 `main` 分支即触发 GitHub Actions：`node build.mjs` → 产物校验 → 部署 CF Pages。
**在后台保存文章 = 一次 commit = 自动上线**，无需本地介入。

需先在仓库配置两个 Secret（Settings → Secrets and variables → Actions）—— ✅ **均已配置**：

| Secret | 值 | 权限要求 |
|---|---|---|
| `CLOUDFLARE_API_TOKEN` | CF API Token | Account → Cloudflare Pages → **Edit** |
| `CLOUDFLARE_ACCOUNT_ID` | `99032f2638cd2ead55b4f0f42e462902` | — |

> ⚠️ 现有 `.cf_token`（`cfut_` 前缀）**没有 Pages 权限**（实测 403），不能直接用于 CI，需新建带 Pages:Edit 的 Token。

**判断 CI 失败原因**：workflow 里 Build / Verify 全绿而只有 Deploy 红 ⇒ 逻辑没问题，缺 Secrets。
`node _trash_check_ci.mjs` 可打印本次 commit 的步骤级结论（含每个 step 的 OK/FAIL）。

### 工作流版本基线（2026-10-24）

| 项 | 取值 | 说明 |
|---|---|---|
| `runs-on` | `ubuntu-24.04` | **钉具体 LTS**，不用 `ubuntu-latest`（浮动标签会随 GitHub 迁移产生 notice 注解） |
| `actions/checkout` | `@v7` | `using: node24` |
| `actions/setup-node` | `@v7` | `using: node24`，`node-version: '22'` |
| `cloudflare/wrangler-action` | `@v4` | `using: node24`，配 `wranglerVersion: '4'` |

> 旧版 `@v4 / @v4 / @v3` 声明的是 `node20`，在 Node 24 runner 上会被强制提权并产生
> `Node.js 20 is deprecated` 警告注解。升级前务必核对新版 `action.yml` 的入参名有没有变
> （本轮实测三者入参名全部保留）。验收判据：`check-runs/{id}/annotations` 返回 `[]`，
> 且 `actions/jobs/{id}` 的 `labels` 回显 `["ubuntu-24.04"]`。

### 手动部署（兜底）

```bash
node build.mjs
npx --yes wrangler@4 pages deploy _dist --project-name=xiaoguaiguai-nav --branch=main
```

> 注意：手动部署走 **wrangler OAuth**（含 `pages:write`），与上面的 API Token 是两套凭据。

### OAuth 代理 Worker

```bash
cd oauth-proxy
npx --yes wrangler@4 deploy

# 写入加密环境变量（由人工提供 GitHub OAuth App 的 Client ID / Secret）
npx --yes wrangler@4 secret put GITHUB_CLIENT_ID
npx --yes wrangler@4 secret put GITHUB_CLIENT_SECRET
```

路由：`xiaoguaiguai.cn/oauth/*`（绑定主域名，不使用 Worker 自带域名）。

### 配图反代 Worker（media-proxy）

```bash
cd media-proxy
npx --yes wrangler@4 deploy
```

路由：`xiaoguaiguai.cn/media/*`，R2 绑定 `MEDIA` → 桶 `xiaoguaiguai-media`。

**为什么需要它**：规范要求配图走 R2 公开 URL，又要求禁用子域名，
且 `r2.dev` 域名在国内被 DNS 污染 —— 故用主域名子路径反代，两条约束同时满足。

上传配图（**`--remote` 不能省**，否则只写本地模拟桶）：

```bash
npx --yes wrangler@4 r2 object put "xiaoguaiguai-media/covers/yuer-content.webp" \
  --file "本地路径.webp" --content-type "image/webp" --remote
```

上传后访问 `https://xiaoguaiguai.cn/media/` 可看桶内清单（JSON）。

### R2 CORS

```bash
npx --yes wrangler@4 r2 bucket cors set xiaoguaiguai-media --file cors.json
```

允许来源：`https://xiaoguaiguai.cn`

## 十一、`_headers` 的两个硬约束（踩过坑）

1. **同一路径模式只能出现一次**。曾把 `/posts/*` 写两块（一块给 CSP、一块给 Cache-Control），结果**两条都静默失效**。所有头部必须写在同一个块内。
2. **CSP 只给内容页，绝不能覆盖 `/admin/`**。后台需从 `unpkg.com` 加载 Sveltia CMS 的 CSS/JS 并访问 `api.github.com`，被 CSP 约束后后台会直接打不开。

CSP 的作用是拦掉 CF 边缘自动注入的 RUM 信标（`static.cloudflareinsights.com/beacon.min.js` + `/cdn-cgi/rum`）——
`observability.enabled=false` 与字符串剥离都无效，只有 CSP 能拦住。其中 `script-src` 必须含 `'unsafe-inline'`，
否则首页与工具页的内联 `<script>` 会被全部拦死。

### 2026-11-30 追加：GA4 / GTM 统计代码

容器 `GTM-PBDBR28R` 的加载器由 `build.mjs` 的 `ANALYTICS_SCRIPT` 常量**逐字注入全站 head**
（`shell()` 统一输出，admin 后台壳与站长验证文件除外）。用户提供的是 **GTM 容器加载器**
（`gtm.js?id=...` + `dataLayer` + `gtag('js')`），**不是** GA4 直连写法（`gtag('config', 'G-xxx')`），勿改写法。

CSP 已在 9 个内容页块同步放行：

| 指令 | 追加域名 | 作用 |
|---|---|---|
| `script-src` / `script-src-elem` | `https://www.googletagmanager.com https://www.google-analytics.com` | 让 `gtm.js` 能加载 |
| `connect-src` | `https://www.google-analytics.com https://www.googletagmanager.com https://analytics.google.com` | 让 GA4 `g/collect` 上报发得出去 |

> 🔴 **只放脚本不放上报域 = 脚本能加载但数据发不出去**。`_selfcheck.py` 与 `deploy.yml` 各有门禁：
> 产物页缺容器 ID、或任一 CSP 块缺上述域名即构建失败。
> 容器内的 GA4 标签在 GTM 后台配置，本仓库控制不到；容器内没有标签则脚本加载但没有数据。

## 十一之二、挂 Google AdSense 时需回改 CSP

`_headers` 顶部已留出详细注释块。届时需在当前 CSP 基础上放行：

| 指令 | 需追加 |
|---|---|
| `script-src` / `script-src-elem` | `https://pagead2.googlesyndication.com https://partner.googleadservices.com https://tpc.googlesyndication.com https://adservice.google.com` |
| `frame-src` | `https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://www.google.com` |
| `connect-src` | `https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net` |
| `img-src` | `https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net data:` |

> ⚠️ 放行后 CF RUM 信标拦截不受影响（`script-src-elem` 里仍只列白名单域名，不含 `cloudflareinsights.com`），
> 但 `script-src 'self'` 若被改成通配符就会同时放过 RUM。改完务必用 `_trash_e2e.cjs` 的「RUM 拦截」项复验。

### ads.txt（2026-11-30 已放）

仓库根 `ads.txt` 一行：`google.com, pub-3948558780581083, DIRECT, f08c47fec0942fa0`。
`build.mjs` 按原名拷进产物根，`_headers` 显式给 `text/plain; charset=utf-8` 且不缓存。
🔴 内容必须**逐字**（逗号 + 空格分隔），`_selfcheck.py` 与 `deploy.yml` 均有门禁。
注意：ads.txt 只是授权声明文件，**不代表 AdSense 已审核通过**；换 publisher ID 时才改这一行。

## 十一之三、SEO 与收录

| 产物 | 作用 | 关键点 |
|---|---|---|
| `/sitemap.xml` | 供 Google/Bing 索引 | 条目数随内容变化（2027-01-02 为 168 条），含 `lastmod`/`changefreq`/`priority`；**不含** `/admin`、`404`、`*.json`、分页/搜索页 |
| `/robots.txt` | 抓取指引 | `Allow: /`；`Disallow: /admin/`、`/posts.json`、`/tools.json`、`/404.html`；**显式放行**搜索与 AI 引用爬虫、**明确拒绝**训练爬虫；末尾声明 Sitemap |
| `/llms.txt` | GEO / AI 引用入口 | 定位 → 主要栏目 → 代表页 → 引用规范（引具体页 canonical URL）；全部由站点数据生成 |
| `rel="sitemap"` | HTML 内声明 | `shell()` 自动注入 |
| canonical | 去重 | 每页唯一，`https://xiaoguaiguai.cn<路径>` |
| OG 标签 | 分享卡片 | `og:type/site_name/title/description/url` + `twitter:card` |

**主机名口径**：全站统一**裸域 `https://xiaoguaiguai.cn`**（canonical / sitemap / robots / llms.txt 一致），不出现 `www` 子域。

### robots.txt 与爬虫策略（2027-01-02 复核）

- 放行：Googlebot / Bingbot / Baiduspider / PetalBot / Sogou / 360Spider / YisouSpider；
  AI 引用爬虫 OAI-SearchBot / ChatGPT-User / PerplexityBot / Perplexity-User / Claude-SearchBot / Claude-User。
- 拒绝：训练爬虫 GPTBot / ClaudeBot / Google-Extended / CCBot / Bytespider（**既有策略，未改动**）。
- 2027-01-02 线上实测：`https://xiaoguaiguai.cn/robots.txt` 与构建产物**逐字一致**，无 Cloudflare
  「Managed content」托管块注入；若 CF 托管 robots 被重新开启，会把 Baiduspider/PetalBot 误写成 Disallow，
  需去 Dashboard 关闭（`_selfcheck.py` 与 `deploy.yml` 都会检测 `BEGIN Cloudflare Managed content` 并直接失败）。

### sitemap lastmod 口径

- 文章：frontmatter `updated`（无则 `date`）；工具：`tools/<slug>.html` 的 git 最后提交日期（本地无 .git 时回落 mtime）；
  首页 / 列表 / 分类：该页最新内容日期；合规页：frontmatter `updated`。
- 🔴 CI 的 `actions/checkout` 必须 `fetch-depth: 0`，否则查不到文件历史，lastmod 会退回构建日（2027-01-02 踩过）。
- **不使用构建日** —— 否则每次 build 全站 lastmod 都变今天，搜索引擎会认为 lastmod 不可信。

提交入口：Google Search Console → 添加资源 `xiaoguaiguai.cn` → 提交 `https://xiaoguaiguai.cn/sitemap.xml`。

### 站长验证文件（2026-10-26 新增）

百度搜索资源平台 / Google Search Console 的「文件验证」要求把一个**指定文件名**的文件放到站点根目录。
本项目已接入百度：`baidu_verify_codeva-0jr1ba01AP.html`（内容为 32 字节验证码）。

⚠️ **光把文件放上去是不够的**，必须两处同时改，缺一即验证失败：

| 位置 | 做什么 | 为什么 |
|---|---|---|
| 仓库根目录 | 放 `baidu_verify_*.html` 原件（**文件名一字不改**） | 平台按文件名逐字校验 |
| `_redirects` | 加一条 `200` 改写：`/xxx.html  /xxx  200` | **CF Pages 的 `html_handling` 会把 `/xxx.html` 308 跳到 `/xxx`，而百度不跟随跳转** → 拿到 308 即判定失败 |

- `build.mjs` 会自动把根目录下所有 `baidu_verify_*.html` / `google*.html` 拷进产物根（无需改代码）。
- CI（`deploy.yml`）与 `_selfcheck.py` 各有一道门禁：产物里存在验证文件、但 `_redirects` 没有对应 200 改写时**直接失败**。
- 该 `200` 规则**必须放在 `_redirects` 第一条**，跑在 `html_handling` 之前。
- 新增验证文件（如 Google 的 `googleXXXX.html`）时：放原件 → `_redirects` 加一行 → 提交，其余自动。

## 十二、待人工处理项

1. ~~创建 GitHub OAuth App 并写入 Worker 环境变量~~ —— ✅ 已完成（2026-10-23）
2. ~~上传配图到 R2 并回填 `cover` 字段~~ —— ✅ 已完成（2026-10-24，Agent 代生成上传，10 张）
3. ~~人工核验所有第三方外链~~ —— ✅ 已完成（历史项，外部导航已于 2026-10-24 整体下线）
4. ~~在 Cloudflare 为 `xiaoguaiguai.cn` 绑定 Pages 自定义域~~ —— ✅ 已完成
5. ~~配置 GitHub Actions 部署 Secrets~~ —— ✅ 已完成（2026-10-24，两个 Secret 均已配置，CI 全绿）
   逐步操作留档见 **`_deliverables/CI部署Secrets配置指引.md`**（含 CF 后台点击路径与失败判读）。
6. ~~消除 CI 注解~~ —— ✅ 已完成（2026-10-24，升级 action 至 node24 版本 + `runs-on` 钉 `ubuntu-24.04`，注解数归零）
7. ~~补其余 4 个分类的小工具~~ —— ✅ 已完成（2026-10-24，8 个新工具，全站 10 个、每分类 2 个）
   实际交付：📖 儿童教育（⏱️ 儿童专注计时器 / 📚 亲子阅读打卡本）、🌷 女性成长（🌤️ 情绪记录本 / 🗂️ 四象限待办分类器）、
   🏠 家庭关系（🧹 家务分工与负荷参考表 / 📊 家庭开支分配参考）、💞 两性亲密成长（💬 沟通句式转换器 / 📅 纪念日与相处天数）。
   全部纯前端 + `localStorage` 持久化、零外链、无数据上报。
8. ~~每分类再补 2 个工具（全站 20 个）~~ —— ✅ 已完成（2026-10-25）
9. ~~每分类补到 6 个工具（全站 30 个）+ 确立「3 的倍数」规则~~ —— ✅ 已完成（2026-10-25 第四轮）
   新增：🧸 婴幼儿养育（📏 身高体重记录与对照 / 💉 疫苗接种时间表）、📖 儿童教育（✏️ 作业卡点应对参考 / 🌱 具体表扬生成器）、
   🌷 女性成长（🌸 **生理期记录与周期推算** / 🔋 精力收支梳理表）、🏠 家庭关系（🛡️ 界限沟通话术生成器 / 🧭 家里谁说了算对照表）、
   💞 两性亲密成长（⏸️ 争吵暂停指引 / ⏳ 两人时间与隐形劳动对照）。
   女性分类按要求含生理期计算与记录工具。
10. ~~为全部工具写引导文章并双向互链~~ —— ✅ 已完成（2026-10-25，30 篇 `guide-*.md`，
    科普切入 → 过渡到工具 → 文末工具卡片；工具页顶部反向挂「配套阅读」入口）
11. ~~文章页右侧留白补侧边栏 + 广告位配置~~ —— ✅ 已完成（2026-10-25 第五轮，
    见「七之三」；侧栏含广告位 / 本分类工具 / 本页目录，后台 singleton 可配）
12. **挂 Google AdSense** —— ⏳ 待办（信息页与 sitemap 已就绪；侧栏广告位已预留，
    审核通过后把广告代码粘进后台「侧边栏与广告位 → 广告位 → 自定义代码」，并按「十一之二」放行 CSP）
13. **提交 sitemap 到 Google Search Console / Bing Webmaster** —— ⏳ 待办（需站点所有者在浏览器登录操作）
14. ~~关闭 Cloudflare 托管 robots.txt 开关~~ —— ✅ 已完成（2026-10-25，用户自行在 Dashboard 关闭）

## 十二之二、本地验收脚本

> ⚠️ 这些脚本**不纳入版本控制**（`.gitignore` 的 `_trash_*` 与 `_selfcheck.py`）。
> 它们只存在于本机工作目录，克隆仓库拿不到——本节是**契约文档**：换机器时按此表重建，判据必须一致。

| 脚本 | 覆盖 | 基线 |
|---|---|---|
| `_selfcheck.py` | 产物文件存在性、域名收敛、合规页、sitemap/robots 内容、**每分类工具配额（≥4）**、**工具↔引导文双向互链**、**文章页侧栏覆盖与工具数匹配** | 全部通过 |
| `_trash_e2e.cjs` | 端到端 133 项：导航（文案=实用工具）/首页（无品牌区·sr-only h1·首屏第一块=焦点区·分组 3/3/3/3/4·工具卡 12 个·**og:image 分享卡**）/列表页/分类页/文章页/**文章页侧边栏**（存在·卡片数·工具数与分类匹配·链接格式·广告位·广告图可加载·锚点命中·**无内部滚动**·**目录高亮随滚动推进**·无横向溢出）/工具交互（**全部工具，数量从产物动态读取**）/合规页/SEO 产物/零外链/**双向互链 href**/**全站无「小工具」残留** | **133/133** |
| `_trash_layout.cjs` | 版式 DOM 度量 129 项：索引条目结构、**首页分组两列并排 + 首屏内可见内容区**、字号行高、无横向溢出、图片位置、**全部工具页版式**、**引导文卡片版式**、**侧栏版式**（两栏 720+288 / 正文 720px / 侧栏 240~288px / sticky / 顶对齐 / 间距 20~40px / 卡片内工具项 26~48px / 目录项 20~34px / 广告图正方形 / **侧栏总高不超视口可用高**）+ **7 个断点循环**（1440/1121/1120/1032/900/640/390px）（文章/工具数均从产物动态读取） | **129/129** |

**同一份脚本跑本地与线上**，用 `BASE` 切换（不要再建 `_live` 副本——两份必然漂移，
线上那份曾长期停在「20 篇 / 2 工具」，直接跑会把线上全绿误判成大面积失败）：

```bash
# 本地：需先起静态服务。用 _trash_serve.py 而非 python -m http.server ——
# 前者是多线程且模拟 Pages 的 404 回落，后者会产生连接重置与 404 判据假失败
python _trash_serve.py 8899 _dist              # 终端 A
NODE_PATH=<playwright 所在> node _trash_e2e.cjs      # 终端 B，默认 BASE=127.0.0.1:8899
NODE_PATH=<playwright 所在> node _trash_layout.cjs

# 线上
BASE=https://xiaoguaiguai.cn NODE_PATH=<playwright 所在> node _trash_e2e.cjs
BASE=https://xiaoguaiguai.cn NODE_PATH=<playwright 所在> node _trash_layout.cjs
```

**Playwright 两个坑**：① `alert`/`confirm` 用全局 `page.on("dialog", d => d.accept().catch(()=>{}))`
统一接管，不要在各用例里注册 `page.once("dialog")`——残留监听器会在下一个弹窗上重复 accept，
抛 `already handled` 中断整个脚本。② ESM 不认 `NODE_PATH`，脚本须用 `.cjs`。

## 十三、许可

本站内容与配置为站点自用。
