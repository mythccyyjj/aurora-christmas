# 极光圣诞 · Aurora Christmas ❄️🎄✨

> 🌐 **在线体验（手机 / 电脑直接打开）**：[点击体验极光圣诞（支持自定义祝福 / 名字 / 上传 Logo）](https://mythccyyjj.github.io/aurora-christmas/)
>
> 📦 **国内免翻墙镜像（Gitee）**：https://gitee.com/cheng-yajie/aurora-christmas
>
> 💻 **GitHub 开源仓库**：https://github.com/mythccyyjj/aurora-christmas

一个零依赖、单文件可运行的 **81.9 万级粒子 WebGL2 全景 3D 极光冰晶圣诞树** 交互作品：实时 3 层北极光幕帘、冰晶弯月与斜向银河、远景雪峰群山与双侧发光童话冰晶城堡/教堂、16 层丰满覆霜钻石冰晶圣诞树、6 个 360° 旋转 3D 水晶礼盒与双层六芒星轨阵、极地冰镜湖面双重倒影，配以 48 骨骼驱动的 **极光冰凤凰 + 双四翼晶蝶** 飞越洒下星尘写就 **「圣诞快乐」**（支持自定义任意名字/祝福或上传个人 Logo），轻触屏幕还能绽放 **3D 六瓣冰晶大雪花**，并自带纯代码合成的 24 秒无缝循环钢片琴 + 玻璃竖琴极光配乐。

![极光圣诞桌面预览](assets/preview-desktop.png)

## 亮点特性

- **81.9 万粒子全景 8 层景观 + 丝滑流畅**：采用高速解析 3 层北极光着色器与智能 GPU 帧率自适应引擎，桌面核显与手机竖屏均可稳定流畅运行，同时保留丰满锐利的星钻颗粒质感与清晰冷暖层次。
- **极光冰凤凰与双晶蝶骨骼动画**：48 骨骼驱动双翼自然挥动节奏、5 条独立行波飘荡的极光彩虹尾羽及 2 只四翼晶蝶伴飞，掠过树前洒下星河尾迹在树下凝聚专属签名或 Logo。
- **单文件零依赖即开即用**：直接双击打开 [Aurora-Christmas.html](Aurora-Christmas.html)（或 `index.html`）即可在现代浏览器中运行，手机端 WebGL2 帧缓冲专项加固并自带 Canvas 2D 降级渲染器。
- **自定义祝福 / 名字 & 个人 Logo**：开场圣诞极光定制页默认填入 **「圣诞快乐」**，可改成任意文字（如 `CcYyJj`）或点击右侧图片图标上传透明底 / 纯色底 PNG、JPG、WebP Logo 自动点云化。
- **3D 冰晶雪花许愿 & 原创极光配乐**：轻触画面或按空格/回车，整棵树与 6 个礼盒爆散聚合成自转的 3D 六瓣枝晶雪花；内置 Web Audio API 纯代码合成的 24 秒无缝循环极光配乐。

## 快速使用

1. 直接点击上方 **在线体验** 链接，或克隆仓库后用浏览器打开 [Aurora-Christmas.html](Aurora-Christmas.html)：
   ```bash
   git clone https://github.com/mythccyyjj/aurora-christmas.git
   ```
2. 在欢迎页保留默认 **「圣诞快乐」**、输入你的名字/祝福，或点击右侧图标上传 Logo 图片，点击 **点亮圣诞树**。

### 交互与快捷键

| 操作 | 效果 |
|---|---|
| 鼠标拖动 / 单指滑动 | 360° 旋转圣诞树、6 个水晶礼盒与视角微倾（远景雪峰城堡同步周期视差） |
| 轻触画面 / `Space` / `Enter` | 许愿（整棵树与礼盒绽放聚合成 3D 六瓣冰晶大雪花，背景极光同步提亮） |
| 右下角凤翼按钮 / `D` | 重播极光冰凤凰与双晶蝶飞越动画 |
| 右下角音符按钮 / `M` | 开启 / 关闭原创极光配乐 |
| `P` | 暂停 / 继续动画 |
| `F` | 进入 / 退出全屏 |
| 左上角铅笔按钮 / `E` | 返回修改祝福文字或更换 Logo 图片 |

## 目录结构

```text
Aurora-Christmas/
├── Aurora-Christmas.html          # 打包好的零依赖单文件成品
├── index.html                     # 与成品一致，用于 GitHub Pages 在线体验
├── PROMPT.md                      # 创作与二次定制提示词参考
├── assets/                        # 预览图
└── work/                          # 模块化源码、构建脚本与自动化测试
    ├── build.js                   # 合并源码、校验语法并生成单文件 HTML
    ├── letters.py / signature.js  # 行楷默认签名（圣诞快乐）RLE 生成与数据
    ├── choreo.js / phoenix.js     # 48 骨骼极光冰凤凰、5 条极光尾羽与双晶蝶
    ├── forest.js                  # 81.9 万粒子全景极地童话世界生成器
    ├── crystal.js / night.js      # WebGL2 粒子/色散球/3D 雪花变形/极光与冰湖倒影着色器
    ├── gpu.js / soft.js           # WebGL2 自适应渲染器 & Canvas 2D 降级渲染器
    ├── music.js / make-wav.cjs    # Web Audio API 24 秒无缝循环极光配乐合成
    ├── logo.js / prologue.js      # 文字与上传 Logo 轮廓采样器 & 圣诞极光开场页
    ├── player.js / start.js       # 交互控制、手势旋转、许愿与定制状态管理
    └── test-*.cjs / test-shaders.py / verify.cjs # 单元测试、曝光校验与 Chrome CDP 全链路验证
```

## 二次开发与重新构建

修改 `work/` 下任意模块后运行（需要 Node.js）：

```bash
node work/build.js
```

即可重新打包生成根目录的 `Aurora-Christmas.html` 和 `index.html`。

## License

MIT
