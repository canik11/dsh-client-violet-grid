violet-grid 主题插件的辅助脚本说明

脚本都用 Node 运行，工作目录是 dsh-client-violet-grid 根目录。
注意：client.js 是 CRLF + UTF-8，不要用 PowerShell 的 Get-Content/Set-Content 去改它，
会破坏编码；这些脚本都用 readFileSync/writeFileSync(..., 'utf8')。

1. expand-glyphs-fonts.mjs
   一次性补丁脚本：把 GLYPH_SETS 从 5 套扩充到 17 套、把 FONT_STYLES 换成 16 种花哨字体，
   同步补上中英文案（panel.glyph* / panel.font*），并给字形精灵加空心描边支持
   （makeGlyphSprite / buildGlyphAtlas 增加 outline 参数，Renderer 增加 this.outline）。
   每个替换都是「必须命中且只命中一次」，找不到锚点会直接抛错，不会写坏文件。
   已经执行过一次；client.js 后续如果被手工改动，再运行会因锚点缺失报错，属正常。

2. swap-glyph-sets.mjs
   一次性补丁脚本：把字符集里的「星芒 / 扑克花色 / 乐谱记号」三套换掉，
   改为「韩文字母 / 希伯来字母 / 泰文字母」，同时改掉中英文案键名与文字
   （panel.glyphHangul / panel.glyphHebrew / panel.glyphThai）。已执行过一次。

3. add-glyph-size.mjs
   一次性补丁脚本：新增「字符大小」设置。把 FONT_STYLES 改成 family 栈 + 字号分开的结构
   （fontCssOf(id, size) 生成实际 font 字符串），状态里加 size（16~40，默认 24），
   渲染器把格子间距和字形精灵一起放大（spriteBox()），面板里加大小滑块并接入重置按钮。

4. reorder-panel.mjs
   一次性补丁脚本：把「韩文汉字」换成「稀有字母」、「简体常用字」换成「生僻字」，
   并按用途重排设置面板的行顺序（字符集 / 字体样式 / 大小 / 方格比例 / 速度 / 加速 /
   帧率 / 颜色 / 鲸鱼 / 底部）。重排是解析出的行块重新拼接，不靠大段文本锚点。

5. _diag.mjs
   只读自检：打印当前字符集 id、字体 id，检查下拉选项有没有缺失的中英文案、
   字符集 id 或字符有没有重复、空心描边相关代码有没有接上。改完 client.js 后跑一下即可。

6. _smoke-index.mjs
   只读自检：用假的 ctx（假的 webServer / connection / effect）加载 index.js，
   验证两条贴图路由的路径、GET 返回 200 + image/png、被 requestRejection 拒绝时返回 401、
   非 GET/HEAD 返回 405、HEAD 无正文。改完 index.js 后跑一下即可。

7. _tint.mjs
   只读自检：复刻 client.js 里 leapTintOf() 的算法，打印每个预设背景色对应的虎鲸颜色，
   确认点击跃出的虎鲸跟着主题色变（紫/蓝/粉/绿/棕/灰各不同），而不是固定紫色。

8. _asar-scan.mjs / _asar-read.mjs
   只读排查工具：分别在 DSH 的 app.asar 里按内容搜关键词、把某个文件导出到
   %TEMP%\vg-asar\ 方便查看。用来确认宿主 API（如 connection.requestRejection）的签名。

常用命令：
   node scripts/expand-glyphs-fonts.mjs
   node --check client.js
   node scripts/_diag.mjs
   node scripts/_smoke-index.mjs
