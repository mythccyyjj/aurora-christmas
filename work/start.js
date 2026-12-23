// Welcome gate form state, Logo upload, validation and scene launch.
const gate = one('.welcome'), form = one('.invitation'), input = one('#wish-text'), edit = one('[data-edit]');
const imageFile = one('[data-image]'), attach = one('.attach'), submit = one('.ignite'), warning = one('#wish-warning');
let stopSky = null, entering = false, file = null, oldName = input.value;

function chooseFile(value) {
  if (value && !file) oldName = input.value;
  if (!value && file) input.value = oldName;
  file = value;
  if (file) input.value = file.name;
  else imageFile.value = '';
  input.readOnly = !!file;
  one('.customize').classList.toggle('file-selected', !!file);
  const message = file ? '移除 Logo 图片' : '选择 Logo 图片';
  attach.setAttribute('aria-label', message);
  if (!inline) attach.title = message;
  warning.textContent = '';
}

if (!inline) attach.title = '选择 Logo 图片';
attach.addEventListener('click', () => {
  if (file) { chooseFile(null); input.focus(); input.select(); }
  else imageFile.click();
});
imageFile.addEventListener('change', () => {
  if (imageFile.files.length) chooseFile(imageFile.files[0]);
});
input.addEventListener('focus', () => { if (!file) input.select(); });
input.addEventListener('input', () => { warning.textContent = ''; });

function editName() {
  if (entering) return;
  playing = false;
  if (animation) cancelAnimationFrame(animation);
  animation = 0; previous = 0; hasFrame = false;
  canvas.removeEventListener('webglcontextlost', lost);
  renderer?.dispose?.(); renderer = null; scene = null;
  stage.hidden = true; gate.hidden = false;
  root.classList.remove('playing', 'awake', 'touched', 'still');
  if (musicOn) soundToggle();
  if (!stopSky) stopSky = auroraSky(one('canvas.night'));
  if (!file) input.focus({ preventScroll: true });
}
edit.addEventListener('click', editName);

input.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
    e.preventDefault(); submit.click();
  }
});

submit.addEventListener('click', async e => {
  e.preventDefault();
  if (entering || playing) return;
  const name = input.value.trim();
  if (!file && !name) {
    warning.textContent = '请填写名字或选择一张 Logo 图片';
    input.focus(); return;
  }
  entering = true;
  warning.textContent = '';
  attach.disabled = true; submit.disabled = true;
  submit.querySelector('span').textContent = '正在点亮…';
  input.blur();
  try {
    const mark = await traceLogo(name, file);
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    scene = auroraScene(mark);
    phase = 0.01; position = 0; target = 0; tilt = 0; time = 0;
    hold = null; velocity = 0;
    visit = reducedMotion ? 12 : -2.55;
    repeatVisit = reducedMotion;
    wishAge = -1;
    low = false; quality = 0; slow = 0; ready = false; inView = true;
    canvas.setAttribute('aria-label',
      '极光星海 3D 粒子冰晶圣诞树，极光冰凤凰飞过极夜，树下的签名为' + (file ? '自选图片' : name) + '。拖动旋转，轻触许愿绽放雪花。');
    stopSky?.(); stopSky = null;
    gate.hidden = true; stage.hidden = false; playing = true;
    root.classList.add('playing');
    startRenderer();
    play(reducedMotion);
    if (reducedMotion) schedule();
    reveal();
  } catch (err) {
    playing = false; gate.hidden = false; stage.hidden = true;
    root.classList.remove('playing', 'awake');
    warning.textContent = err.message || '请换一个名字或图片再试';
    if (!stopSky) stopSky = auroraSky(one('canvas.night'));
  } finally {
    entering = false; attach.disabled = false; submit.disabled = false;
    submit.querySelector('span').textContent = '点亮圣诞树';
  }
});

stopSky = auroraSky(one('canvas.night'));
