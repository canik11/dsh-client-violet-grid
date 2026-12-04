# 暗紫数码方格 / Violet Grid

一个独立的 DSH 客户端主题插件。暗紫色底色 + 由「小方格」和「十六进制字符」
混合而成的背景；两者的比例在插件详情页用滑杆调节，默认五五开。

## 效果

- 暗紫渐变底 + 紫色雾光，无图片、无网络请求。
- 网格由 18px 单元组成：每个单元按比例画一个小方块或一个字符。
- 少量高亮块和字符带辉光，整体保持低对比度，不干扰正文。
- 主题同时重映射 DSH 的颜色变量：侧边栏、输入框、菜单、代码块都跟随暗紫。

## 安装与启用

本插件是一个标准 DSH bundle。开发环境里使用：

```text
plugin_manager install_bundle(target: D:\\dsh\\WorkSpace\\dsh-client-violet-grid)
```

安装后，在「插件」页找到「暗紫数码方格」，打开详情页即可调整比例滑杆。
禁用插件会立刻移除背景与主题覆盖，恢复 DSH 原来的主题。

> 本插件不会修改 DSH 的主题设置，也不需要重启应用。

## 调整比例

详情页滑杆：`0%` = 全字符，`100%` = 全方格，默认 `50%`。

设置存放在浏览器 `localStorage` 的 `dsh.violet-grid.v1` 键中。

## 本地预览

直接用浏览器打开 [`preview/index.html`](preview/index.html)，拖动滑杆即可看到与插件
一致的绘制效果（预览页不依赖 DSH，也不读写任何 DSH 数据）。

## 文件分工

| 文件 | 作用 |
| --- | --- |
| `index.js` | Host 侧入口，空实现（主题完全在 Client 侧） |
| `client.js` | 主题的全部逻辑：颜色变量、Canvas 背景、滑杆面板 |
| `cordis.patch.yml` | 把本 bundle 注册进 DSH 的配置补丁 |
| `locale/*.json` | 插件列表里的标题和描述 |
| `docs/DETAIL.md` | 插件详情页说明 |
| `preview/index.html` | 独立预览页 |

## 设计来源

背景的绘制思路参考了开源项目 `obsidian-prism` 的字符场与 `quiz-lab` 里的
2D Canvas 移植实现，但本插件的绘制方式、配色、方格与字符的混合规则、
设置面板和 DSH 主题变量映射都是独立编写的。
