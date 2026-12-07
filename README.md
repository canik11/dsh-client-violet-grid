# Violet Grid / 暗紫数码方格

DSH 客户端主题插件：暗紫底色 + 「小方格」与「十六进制字符」混合的 Canvas 数字网格背景，附带一只可拖动的像素小鲸鱼桌宠。

A DeepSeek Harness client theme: a deep-violet canvas grid mixing small squares with hex glyphs, plus a draggable pixel-whale desk pet.

## 安装

```text
dsh plugin --profile <你的 profile> add github:canik11/dsh-client-violet-grid
```

也可以从市场安装：`dshmarket` → 主题 Tab / 插件页搜索「暗紫数码方格」。

桌宠贴图由 Host 侧的 HTTP 路由提供，路由会先向宿主的 `connection.requestRejection` 询问准入（Host/Origin 校验 + 浏览器登录凭据）；宿主没有 `connection` 服务时跳过这一步。路由只返回两张贴图，不读写任何会话数据。

## 功能

- **主题背景**：纯 Canvas 绘制，无图片、无网络请求；方格与字符比例、流动速度、帧率（20–60 fps）、执行倍数各有滑杆，默认 50% / 100% / 30 fps / ×1.0，设置存 `localStorage`（`dsh.violet-grid.v1`）。
- **忙闲联动**：会话正在执行任务时背景切到「忙碌模式」，下坠速度按思考强度（off×1 / low×1.5 / high×2 / max×2.5）加速，再乘上「执行倍数」；倍数调到 0 就等于执行任务时不加速，空闲后恢复。
- **性能可调**：帧率滑杆 20–60 fps，调低可以明显降低 CPU / GPU 占用；执行倍数滑杆 0–2 倍决定忙碌时的动画强度。
- **鼠标挤开**：指针附近的单元沿径向被推开，移开后自动回弹。
- **像素小鲸鱼**：停在输入框右上角，空闲趴着睡、agent 工作时换成打字形象，会随机跳动、左右小跑，可按住拖到窗口任意位置；`appearance` 里可以关掉。
- **侧边栏入口**：侧边栏「Violet Grid」面板与插件详情页里都有比例 / 速度 / 帧率 / 执行倍数 / 透明 / 桌宠开关和重置按钮。

## 文件分工

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host 侧入口，注册 `/plugins/dsh-client-violet-grid/assets/*` 静态资源路由（先经宿主 `connection.requestRejection` 准入） |
| `client.js` | 主题的全部逻辑：颜色变量、Canvas 背景、滑杆面板、鲸鱼桌宠 |
| `assets/` | 桌宠贴图（`whale-work.png`、`whale-sleep.png`）与动画图集 |
| `cordis.patch.yml` | 把本 bundle 注册进 DSH 的配置补丁 |
| `locale/*.json` | 插件列表里的标题与描述 |
| `docs/DETAIL.md` | 插件详情页用的一行图片文档 |
| `docs/preview.svg` | 详情页展示图（640×300，内嵌桌宠贴图） |
| `preview/index.html` | 独立预览页（不依赖 DSH） |
| `scripts/` | 上架前自检脚本，见 [`scripts/README.md`](scripts/README.md) |
| `docs/MARKET-SUBMIT.md` | 上架 dshmarkt（awesome-dsh-plugin 条目）的操作手册 |

## 本地预览

用浏览器直接打开 [`preview/index.html`](preview/index.html)，拖动滑杆即可看到与插件一致的绘制效果；鼠标移到画面上能看到「挤开」效果。勾选「模拟 agent 忙碌」并选择思考强度、移动「执行倍数」和「帧率」滑杆可以预览忙碌模式与性能设置；鲸鱼可以用鼠标按住拖到任意位置。

## 设计来源

背景的绘制思路参考了开源项目[ `obsidian-prism`](https://github.com/RMvdesi/obsidian-prism.git) 的字符场，但本插件的绘制方式、配色、方格与字符的混合规则、设置面板和 DSH 主题变量映射都是独立编写的。

## License

MIT
