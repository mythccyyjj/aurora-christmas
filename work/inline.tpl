<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>极光星海 · 内嵌预览</title>
  <style>
    html,body,#aurora-wish{margin:0;width:100%;height:100%;overflow:hidden;background:#03081a;font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif}
    .sky{position:absolute;inset:0;touch-action:none;cursor:grab}
    .sky.turning{cursor:grabbing}
    canvas{display:block;width:100%;height:100%}
    .controls{position:absolute;bottom:14px;right:14px;display:flex;gap:4px;z-index:2}
    button{display:grid;place-items:center;width:40px;height:40px;padding:0;border:none;border-radius:50%;color:#d8eef8;background:#06142ba0;cursor:pointer}
    button .on,button[aria-pressed="true"] .off{display:none}
    button[aria-pressed="true"] .on{display:inline}
    button svg{width:20px;height:20px;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;fill:none}
    /*GATE*/
  </style>
</head>
<body>
  <main id="aurora-wish">
    <!--ENTRY-->
    <div class="sky" hidden><canvas role="img" aria-label="极光星海 3D 粒子冰晶圣诞树"></canvas></div>
    <div class="controls" role="group" aria-label="极光星夜互动">
      <button type="button" data-edit aria-label="修改"><svg viewBox="0 0 24 24"><path d="m14.5 5.5 4 4M5 15 16 4a2.83 2.83 0 0 1 4 4L9 19l-5 1 1-5ZM12 20h8"/></svg></button>
      <button type="button" data-cast aria-label="许愿"><svg viewBox="0 0 24 24"><path d="M12 2v20M3.34 7l17.32 10M20.66 7L3.34 17"/></svg></button>
      <button type="button" data-deer aria-label="重播"><svg viewBox="0 0 28 28"><path d="M14 14.5C11 10 6.5 6.8 2.5 7.2c1.2 3.2 4.2 5.4 7.6 6.4M14 14.5C17 10 21.5 6.8 25.5 7.2c-1.2 3.2-4.2 5.4-7.6 6.4M14 15.8v7.7"/></svg></button>
      <button type="button" data-sound aria-pressed="false" aria-label="开启音乐"><svg viewBox="0 0 24 24"><path class="off" d="M3 3L21 21M9.5 5.1L20 3V14"/><path class="on" d="M8 17.6V5.4L20 3V15.4"/></svg></button>
      <button type="button" data-run aria-pressed="false" aria-label="暂停"><svg viewBox="0 0 24 24"><path class="off" d="M8 5V19M16 5V19" stroke-width="2.2"/><path class="on" d="M7 4L20 12L7 20Z"/></svg></button>
    </div>
  </main>
  <!--BUNDLE-->
</body>
</html>
