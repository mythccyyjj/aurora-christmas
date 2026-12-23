<div class="welcome">
  <canvas class="night" aria-hidden="true"></canvas>
  <div class="invitation" role="group" aria-label="定制极光圣诞签名">
    <div class="seal" aria-hidden="true"></div>
    <div class="carol" lang="en" aria-hidden="true">MERRY CHRISTMAS</div>
    <h1>极光圣诞</h1>
    <label class="caption" for="wish-text">定制专属祝福或 Logo</label>
    <div class="customize">
      <input class="form-control" id="wish-text" name="logo" type="text" value="圣诞快乐" placeholder="输入名字、祝福或 Logo 文字" maxlength="20" autocomplete="off" spellcheck="false" aria-describedby="wish-warning">
      <input hidden type="file" data-image accept="image/png,image/jpeg,image/webp">
      <button type="button" class="attach btn" aria-label="选择 Logo 图片">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <g class="picture"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m4 17 4-4 3 3 5-6 5 6"/></g>
          <path class="remove" d="M5 5l14 14M19 5 5 19"/>
        </svg>
      </button>
    </div>
    <div id="wish-warning" role="alert"></div>
    <button type="button" class="ignite btn btn-primary btn-block">
      <span>点亮圣诞树</span>
      <svg width="20" height="16" viewBox="0 0 24 18" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 9h19M14 2l7 7-7 7"/></svg>
    </button>
  </div>
</div>
