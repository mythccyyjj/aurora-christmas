<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="theme-color" content="#03081a">
  <title>极光星海 · 承序员阿杰</title>
  <style>
    :root { color-scheme:dark; background:#03081a; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif; }
    html,body,#aurora-wish { width:100%; height:100%; overflow:hidden; overscroll-behavior:none; }
    #aurora-wish {
      --edge:clamp(12px,2.4vmin,34px);
      --base:calc(env(safe-area-inset-bottom,0px) + var(--edge));
      position:relative; isolation:isolate; background:#03081a;
      user-select:none; -webkit-user-select:none; -webkit-tap-highlight-color:transparent;
    }
    .sky { position:absolute; inset:0; touch-action:none; cursor:grab; }
    .sky.turning { cursor:grabbing; }
    canvas { display:block; width:100%; height:100%; }
    .hint {
      position:absolute; inset:auto 0 var(--base); display:flex; align-items:center;
      justify-content:center; gap:15px; height:44px; margin:0; pointer-events:none;
      font-size:12px; font-weight:400; letter-spacing:.16em; line-height:1;
      color:#def6ff; text-shadow:0 1px 6px #02081c,0 0 12px #02081c;
      opacity:0; transition:opacity .45s;
    }
    .hint svg { width:11px; height:14px; fill:#8eeaff; }
    .awake:not(.touched) .hint { animation:welcome 3.6s both; }
    @keyframes welcome { 0%,100% { opacity:0 } 16%,74% { opacity:.84 } }
    .controls {
      position:absolute; bottom:var(--base); right:calc(env(safe-area-inset-right,0px) + var(--edge));
      display:flex; gap:2px; align-items:center; pointer-events:none;
      transition:opacity .22s ease-out;
    }
    button {
      display:grid; place-items:center; width:44px; height:44px; padding:0;
      border:none; border-radius:50%; color:#d8eef8; background:transparent;
      cursor:pointer; pointer-events:auto; touch-action:manipulation;
      transition:color .2s,background-color .2s;
    }
    button[hidden],button .on,button[aria-pressed="true"] .off { display:none; }
    button[aria-pressed="true"] .on { display:inline; }
    button svg {
      display:block; width:21px; height:21px; stroke:currentColor; stroke-width:1.5;
      stroke-linecap:round; stroke-linejoin:round; fill:none;
      filter:drop-shadow(0 1px 3px #000e);
    }
    [data-deer] svg { width:25px; height:25px; stroke-width:1.5; }
    [data-sound][aria-pressed="true"] { color:#7ceaff; }
    button:focus-visible { outline:1px solid #9aefff; outline-offset:-2px; }
    button:active,button:focus-visible { color:#9ef2ff; background:#7ceaff1e; }
    .still .controls { opacity:.53; transition:opacity 1.15s ease; }
    @media (hover:hover) and (pointer:fine) {
      .still .controls { opacity:.20; }
      .still .controls:hover { opacity:1; transition-duration:.2s; }
      button:hover { color:#9ef2ff; background:#7ceaff1e; }
    }
    .still .controls:has(:focus-visible) { opacity:1; transition-duration:.2s; }
    @media (max-width:760px), (orientation:portrait) {
      #aurora-wish { --edge:9px; }
      .controls { left:calc(env(safe-area-inset-left,0px) + var(--edge)); gap:0; }
      [data-sound] { margin-left:auto; }
    }
    @media (max-width:530px) {
      .controls { top:calc(env(safe-area-inset-top,0px) + var(--edge)); align-items:flex-end; }
      [data-full] { position:absolute; top:0; right:0; }
      .hint { gap:8px; font-size:11px; letter-spacing:.08em; }
    }
    @media (max-width:360px) {
      #aurora-wish { --edge:4px; }
      .hint { gap:5px; font-size:11px; letter-spacing:0; }
    }
    @media (prefers-reduced-motion:reduce) {
      .awake:not(.touched) .hint { animation:none; opacity:0; }
      .still .controls { opacity:.85; }
    }
    /*GATE*/
  </style>
</head>
<body>
  <main id="aurora-wish">
    <!--ENTRY-->
    <div class="sky" hidden>
      <canvas role="img" aria-label="极光星海 3D 粒子冰晶圣诞树。轻触许愿绽放雪花，拖动旋转。"></canvas>
    </div>
    <p class="hint" aria-hidden="true">轻触许愿<svg viewBox="0 0 10 14"><path d="M5 0Q5.6 6.4 10 7Q5.6 7.6 5 14Q4.4 7.6 0 7Q4.4 6.4 5 0Z"/></svg>拖动旋转</p>
    <div class="controls" role="group" aria-label="极光星夜互动">
      <button type="button" data-edit title="修改名字或 Logo" aria-label="修改名字或 Logo" aria-keyshortcuts="E">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5.5 4 4M5 15 16 4a2.83 2.83 0 0 1 4 4L9 19l-5 1 1-5ZM12 20h8"/></svg>
      </button>
      <button type="button" data-cast aria-label="许愿雪花" title="许愿雪花" aria-keyshortcuts="Space Enter">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2v20M3.34 7l17.32 10M20.66 7L3.34 17"/>
          <path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5M4.5 10.2 7.8 9.6 7 6.3M19.5 13.8l-3.3.6.8 3.3M17 6.3l-.8 3.3 3.3.6M7 17.7l.8-3.3-3.3-.6"/>
        </svg>
      </button>
      <button type="button" data-deer aria-label="重播冰凤凰" title="重播冰凤凰" aria-keyshortcuts="D">
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M14 14.5C11 10 6.5 6.8 2.5 7.2c1.2 3.2 4.2 5.4 7.6 6.4-2.8.8-5.2 2.4-6.4 4.8 3.6.2 6.8-.9 9.2-2.6"/>
          <path d="M14 14.5C17 10 21.5 6.8 25.5 7.2c-1.2 3.2-4.2 5.4-7.6 6.4 2.8.8 5.2 2.4 6.4 4.8-3.6.2-6.8-.9-9.2-2.6"/>
          <path d="M14 6.5c1 2.2 1.2 5 0 8-1.2-3-1-5.8 0-8ZM14 15.8v7.7M11.6 21.2 14 18.4l2.4 2.8"/>
        </svg>
      </button>
      <button type="button" data-sound aria-pressed="false" aria-label="开启音乐" title="开启音乐" aria-keyshortcuts="M">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path class="off" d="M3 3L21 21M9.5 5.1L20 3V14M8 11V17.6M14.2 16.8C13.7 19.3 17.8 19.7 19.4 17.7"/>
          <path class="on" d="M8 17.6V5.4L20 3V15.4M8 8.7L20 6.3"/>
          <ellipse cx="5.2" cy="18" rx="2.85" ry="2.35" transform="rotate(-18 5.2 18)"/>
          <ellipse class="on" cx="17.2" cy="15.8" rx="2.85" ry="2.35" transform="rotate(-18 17.2 15.8)"/>
        </svg>
      </button>
      <button type="button" data-run aria-pressed="false" aria-label="暂停动画" title="暂停动画" aria-keyshortcuts="P">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path class="off" d="M8 5V19M16 5V19" stroke-width="2.2"/>
          <path class="on" d="M7 4L20 12L7 20Z"/>
        </svg>
      </button>
      <button type="button" data-full aria-pressed="false" aria-label="进入全屏" title="进入全屏" aria-keyshortcuts="F">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path class="off" d="M9 4H4V9M15 4H20V9M4 15V20H9M20 15V20H15"/>
          <path class="on" d="M4 9H9V4M20 9H15V4M9 20V15H4M15 20V15H20"/>
        </svg>
      </button>
    </div>
  </main>
  <!--BUNDLE-->
</body>
</html>
