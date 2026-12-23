# 极光星海 · Aurora Crystal Wonderland ❄️🎄✨

一个零依赖、单文件可运行的 **81 万级粒子 WebGL2 全景 3D 极光冰晶圣诞世界**：实时程序化 3 层北极光幕帘、冰晶弯月与斜向银河、远景雪峰与发光童话冰晶城堡、16 层覆霜钻石冰晶圣诞树、6 个 360° 旋转 3D 水晶礼盒与双层六芒星轨阵、前景极地冰镜双重倒影，配以骨骼驱动的 **极光冰凤凰 + 双伴飞四翼晶蝶** 飞越洒下星尘签名，轻触屏幕还能绽放 **3D 六瓣冰晶大雪花**，并自带纯代码合成的 24 秒无缝循环钢片琴 + 玻璃竖琴极光配乐。

![极光星海桌面预览](assets/preview-desktop.png)

## 亮点特性

- **81.6 万粒子全景 8 层景观 + 真 16-bit 浮点 HDR**：总粒子数约为前作《圣诞星愿》的 2 倍，WebGL2 与离线 ModernGL 管线均启用 **16-bit 浮点 HDR 泛光（`RGBA16F`）** 与高分 Retina 渲染，零色带、星钻高光通透锐利；涵盖深空银河弯月、3 层实时北极光幕帘与极光微尘、远景雪峰群山与双侧发光冰晶城堡/教堂（周期微视差全程入画且 24 秒无缝循环）、8 棵远景霜雪松、极地冰镜湖面双重倒影、双层六芒星轨魔法阵、6 个 3D 发光水晶礼盒、16 层钻石色散冰晶圣诞树与双股反向螺旋星河灯带。
- **极光冰凤凰与双晶蝶骨骼动画**：48 骨骼实时驱动双翼优雅振翅、5 条独立行波飘荡的极光彩虹尾羽，以及 2 只四翼晶蝶伴飞，掠过树前洒下星河尾迹并在树下凝结专属签名或上传 Logo。
- **单文件零依赖即开即用**：直接双击打开 [Aurora-Christmas.html](Aurora-Christmas.html)（或 `index.html`）即可在现代浏览器中流畅运行，内置三级帧率自适应抽稀引擎与 Canvas 2D 降级渲染器。
- **自定义名字 & 个人 Logo**：开场极光定制页支持输入任意名字（默认 `承序员阿杰`），或点击右侧图片图标上传透明底 / 纯色底 PNG、JPG、WebP Logo，自动提取轮廓点云。
- **3D 冰晶雪花许愿 & 原创极光配乐**：点击画面或按空格/回车键，整棵树与 6 个礼盒爆散重组为自转的 3D 六瓣枝晶雪花；内置 Web Audio API 纯代码合成的 24 秒无缝循环极光配乐（钢片琴 + 玻璃竖琴 + 弦乐 + 风铃）。

![竖屏全流程预览](assets/preview-douyin.png)

## 快速使用

1. 直接用 Chrome / Edge / Safari 打开根目录的 `Aurora-Christmas.html`（或部署 `index.html` 到静态站点）。
2. 在极光欢迎页输入你的名字，或点击右侧图标上传个人 Logo 图片，点击 **点亮极光树**。

### 交互与快捷键

| 操作 | 效果 |
|---|---|
| 鼠标拖动 / 单指滑动 | 360° 旋转圣诞树、6 个水晶礼盒与视角微倾（远景雪峰城堡同步微视差） |
| 轻触画面 / `Space` / `Enter` | 许愿（整棵树与礼盒绽放聚合成 3D 六瓣冰晶大雪花，背景极光提亮） |
| 右下角凤翼按钮 / `D` | 重播极光冰凤凰与双晶蝶飞越动画 |
| 右下角音符按钮 / `M` | 开启 / 关闭原创极光配乐 |
| `P` | 暂停 / 继续动画 |
| `F` | 进入 / 退出全屏 |
| 左上角铅笔按钮 / `E` | 返回修改名字或更换 Logo 图片 |

## 目录结构

```text
Aurora-Christmas/
├── Aurora-Christmas.html          # 打包好的单文件成品（直接浏览器打开，支持 RGBA16F 真 HDR）
├── index.html                     # 与成品一致，可直接用于静态页面部署
├── Aurora-Christmas-Douyin.mp4    # 1080×1920 @ 60fps 抖音高画质上传版（2K60 HDR 超采样，~19 Mbps）
├── Aurora-Christmas-Douyin-2K60.mp4 # 1440×2560 @ 60fps 2K 16-bit HDR 影院母版（~96 Mbps）
├── PROMPT.md                      # 创作与二次定制提示词参考
├── assets/                        # 桌面与竖屏全流程预览图
└── work/                          # 模块化源码、测试与离线渲染管线
    ├── build.js                   # 合并源码、校验语法并生成单文件 HTML
    ├── choreo.js / phoenix.js     # 48 骨骼极光冰凤凰、5 条极光尾羽与双晶蝶
    ├── forest.js                  # 81.6 万粒子全景极地童话世界生成器
    ├── crystal.js / night.js      # WebGL2 粒子/色散球/3D 雪花变形/3 层北极光与冰湖倒影着色器
    ├── gpu.js / soft.js           # WebGL2 三级自适应抽稀渲染器 & Canvas 2D 降级渲染器
    ├── music.js / make-wav.cjs    # Web Audio API 24 秒无缝循环极光配乐合成与 WAV 导出
    ├── logo.js / prologue.js      # 文字与上传 Logo 轮廓采样器 & 极光开场页动画
    ├── player.js / start.js       # 交互控制、手势旋转、许愿与定制状态管理
    ├── prepare.js / render.py     # ModernGL + FFmpeg 离线 81.6 万粒子高清视频渲染
    ├── capture-intro.cjs / make-douyin.py # 竖屏开场动画录制与抖音成片合成脚本
    └── test-*.cjs / test-shaders.py / verify.cjs # 单元测试、曝光检验与 Chrome CDP 全链路测试
```

## 二次开发与重新构建

修改 `work/` 下任意模块后，在根目录或 `work/` 目录运行（需要 Node.js）：

```bash
node work/build.js
```

即可重新打包生成 `Aurora-Christmas.html` 和 `index.html`。如需导出 1080×1920 抖音竖屏视频（需 Python 3.11 + ModernGL + FFmpeg），运行：

```bash
python work/make-douyin.py
```

## License

MIT
