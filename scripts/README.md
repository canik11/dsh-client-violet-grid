# scripts/ 分工说明

本目录只放**平时会用到**的脚本，开发过程中的临时脚本已清理。

| 脚本 | 作用 | 依赖 |
| --- | --- | --- |
| `market-preflight.mjs` | 上架前自检：查仓库年龄（awesome-dsh-plugin CI 要求 ≥ 1 天）、`dsh-plugin` topic、`dsh.bundle.patch`、条目是否已被收录，并打印要提交的 `data/plugins/canik11__dsh-client-violet-grid.yml` 内容。只读，不改仓库 | Node 18+（用到全局 fetch），联网访问 GitHub 公开 API |

用法（在插件仓库根目录，也就是本目录的上一级）：

```powershell
node scripts/market-preflight.mjs
```

`dshmarkt` 市场读取的是 [awesome-dsh-plugin/awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 里的 `data/plugins/*.yml`，所以「上架」= 把自检输出里的那一个文件提一个 PR 过去，并在 GitHub 仓库页面加上 `dsh-plugin` topic。
