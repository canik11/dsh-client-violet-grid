# 上架 dshmarkt：提交到 awesome-dsh-plugin

`dshmarkt` 市场每次打开时读取 [awesome-dsh-plugin/awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 里 `data/plugins/*.yml` 生成的 `plugins.json`，
所以「上架」= 向那个仓库提一个 PR，只新增 **一个** 文件：`data/plugins/canik11__dsh-client-violet-grid.yml`。

## 0. 先做两件事（本仓库之外，一次性）

1. 打开 https://github.com/canik11/dsh-client-violet-grid → 右侧 About ⚙️ → Topics 里加 `dsh-plugin`（硬性要求）。
2. 记住仓库创建时间是 **2026-12-04 15:12 UTC**。awesome-dsh-plugin 的 CI 要求仓库建立满 1 天，
   也就是 **2026-12-05 15:12 UTC（北京时间 12-05 23:12）之后** 这个 PR 才能过 CI；
   提前提也没关系，CI 会不通过，等满一天它自动重跑。

## 1. 提 PR 的两条路

### 路线 A：网页直接提交（最简单）

1. 打开 [`data/plugins`](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/tree/main/data/plugins)，点 **Add file → Create new file**。
2. 文件名填 `canik11__dsh-client-violet-grid.yml`，内容粘下面第 3 节那段 YAML。
3. 页面底部 Commit changes 里选 **Create a new branch for this commit and start a pull request**，分支名用 `add-dsh-client-violet-grid`，
   然后 **Propose changes → Create pull request**。
4. PR 标题和正文用第 4 节的内容。

> 网页直接提交要求 GitHub 先把你 fork 一份；没看到相应选项时用路线 B。

### 路线 B：git 命令

```bash
gh repo fork awesome-dsh-plugin/awesome-dsh-plugin --clone   # 或网页上点 Fork 后 git clone 自己的 fork
cd awesome-dsh-plugin
git remote add upstream https://github.com/awesome-dsh-plugin/awesome-dsh-plugin.git
git fetch upstream && git checkout -b add-dsh-client-violet-grid upstream/main
# 把下面第 3 节的 YAML 保存成 data/plugins/canik11__dsh-client-violet-grid.yml
git add data/plugins/canik11__dsh-client-violet-grid.yml
git commit -m "Add plugin: canik11/dsh-client-violet-grid"
git push -u origin add-dsh-client-violet-grid
```

然后打开自己 fork 的页面，点 **Compare & pull request**，正文用第 4 节。

## 2. 规则速查（来自 awesome-dsh-plugin 的 contributing.md 与 CI）

- 一个 PR 最多新增 3 条，这里只有 1 条；**只加文件，不要动别人的条目和生成的 README**。
- 文件必须叫 `<owner>__<repo>.yml`，`url` 与仓库完全一致。
- `category` 用 `theme`（主题会出现在 dshmarket 的「主题」Tab）。
- `description.en` 必填、一句话、**必须是代码真做到的事**；以句号结尾，含 `: ` 时要加引号。
- 不建议自己写 `icon`（本仓库只有 SVG 图标，条目里的 icon 只收 GitHub 托管的 png/jpg/webp）；
  截图走仓库根的 `screenshots.json`，以后有真实截图再加。
- 合并不等于立刻生效：目录定时重建，看 [`plugins.json`](https://awesome-dsh-plugin.com/plugins.json) 的 `updated` 字段确认。

## 3. 要提交的文件

```yaml
url: https://github.com/canik11/dsh-client-violet-grid
name: canik11/dsh-client-violet-grid
category: theme
description:
  en: 'Deep-violet DSH theme: a canvas backdrop mixes small squares with hex glyphs, the mix ratio and flow speed have sliders, the backdrop speeds up while a session runs, and a draggable pixel whale desk pet sits at the top-right of the composer card.'
  zh: '暗紫数码方格主题：画布背景把小方格与十六进制字符按比例混合，比例和流速有滑杆，会话执行任务时背景加快，输入框卡片右上角还有一只可拖动的像素小鲸鱼。'
```

## 4. PR 标题与正文

标题：

```text
Add plugin: canik11/dsh-client-violet-grid (theme)
```

正文：

```markdown
## What

Adds one entry: `data/plugins/canik11__dsh-client-violet-grid.yml`.

- **Repo:** https://github.com/canik11/dsh-client-violet-grid
- **Category:** theme (deep-violet backdrop; a draggable pixel whale desk pet)
- **Bundle:** `package.json` declares `dsh.bundle.patch: ./cordis.patch.yml`, and the file is in the repo
  (plus `dsh.client.platform: web` for the browser UI)
- **Topic:** `dsh-plugin` is set on the repo
- **Detail page:** `locale/en.json` → `meta.detail: docs/DETAIL.md`, which is the single-line image `docs/preview.svg`
- **Screenshots:** not declared yet; the repo currently only ships the pixel sprites, real captures will be added later
- **Age:** the repo was created 2026-12-04T15:12Z, so this PR may need CI to re-run after the 1-day age threshold

## Checklist

- [x] One file added, nothing else touched
- [x] `url` matches the repository exactly, filename is `<owner>__<repo>.yml`
- [x] `dsh.bundle.patch` present in the repo
- [x] Description states only what the code does (sliders for square/glyph ratio and flow speed, faster backdrop while a session runs, draggable whale pet at the composer card's top-right)
- [x] Category picked from the allowed list
- [x] `dsh-plugin` topic added

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
```

## 5. 提交后

- CI 会依次检查：文件数 → `dsh.bundle` → 仓库年龄 → awesome-lint / 站点构建。红了就按它说的改，往同一分支再推一次即可。
- 维护者给你打 `held: author` 标签不是拒绝，推完修复后留一条评论说明改了什么就行。
- 合并后市场定时重建，`plugins.json` 的 `updated` 变成当天就能在 dshmarket 里搜到。
