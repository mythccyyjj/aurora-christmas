// WebGL2 renderer with 5-level bloom pyramid & 3-tier adaptive particle stride.
function lightShow(gl, data) {
  const stages = [], target = [], surfaces = [], units = [];
  function shader(type, src) {
    const h = gl.createShader(type);
    gl.shaderSource(h, src.replace('precision highp float;', 'precision highp float; precision highp int;'));
    gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
    return h;
  }
  function makeProgram(vsrc, fsrc) {
    const program = gl.createProgram();
    const vs = shader(gl.VERTEX_SHADER, vsrc), fs = shader(gl.FRAGMENT_SHADER, fsrc);
    gl.attachShader(program, vs); gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const uniforms = {};
    for (const key of ['viewport', 'zoom', 'clockwork', 'src', 'b1', 'b2', 'b3', 'b4', 'b5', 'skeleton[0]', 'visit', 'encore']) {
      uniforms[key] = gl.getUniformLocation(program, key);
    }
    stages.push(program);
    return { program, ...uniforms };
  }

  const tree = makeProgram(pvert, pfrag), filter = makeProgram(qvert, blur), show = makeProgram(qvert, finish);
  const buffers = gl.createVertexArray(), points = gl.createBuffer();
  gl.bindVertexArray(buffers);
  gl.bindBuffer(gl.ARRAY_BUFFER, points);
  let count = 0;

  // Smart 3-tier stride budget (1=full ~816k, 2=medium ~490k, 4=light ~280k).
  // Uses vertex random seed `a` (index +8) so periodic geometry never aliases, and NEVER drops hero accents (4,9,14,17).
  function budget(stride) {
    let v = data;
    if (stride > 1) {
      let used = 0;
      v = new Float32Array(data.length);
      const half = Math.max(1.5, stride * 0.5);
      for (let i = 0; i < data.length; i += 12) {
        const k = Math.round(data[i + 7]);
        const step = (k === 1 || k === -3 || k === -2)
          ? stride
          : (k === 2 || k === -1 || k === -4 || k === -5 || k === 3 || k === 7 || k === 13 || k === 15 || k === 16)
            ? half
            : 1;
        if (step > 1 && data[i + 8] >= 1 / step) continue;
        for (let j = 0; j < 12; j++) v[used + j] = data[i + j];
        v[used + 3] *= Math.sqrt(step) * 0.92 + 0.08;
        used += 12;
      }
      v = v.subarray(0, used);
    }
    count = v.length / 12;
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  }

  budget(1);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16);
  }
  gl.bindVertexArray(null);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST);
  gl.useProgram(show.program);

  let w = 0, h = 0;
  for (let i = 0; i < 6; i++) {
    gl.uniform1i(show[i ? 'b' + i : 'src'], i);
    const texture = gl.createTexture(), buffer = gl.createFramebuffer();
    target.push(buffer); surfaces.push(texture);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const prop of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, prop, gl.LINEAR);
    for (const prop of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, prop, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    units.push(gl.TEXTURE0 + i);
  }

  // Enable 16-bit float HDR bloom render targets when supported (zero 8-bit banding, true optical HDR sparkle)
  let useHDR = Boolean(gl.getExtension('EXT_color_buffer_float') && gl.getExtension('OES_texture_float_linear'));

  function allocTargets(width, height, hdr) {
    gl.activeTexture(gl.TEXTURE0);
    const iFmt = hdr ? gl.RGBA16F : gl.RGBA8;
    const type = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    for (let i = 0; i < 6; i++) {
      gl.bindTexture(gl.TEXTURE_2D, surfaces[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, iFmt, Math.max(1, width >> i), Math.max(1, height >> i), 0, gl.RGBA, type, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target[i]);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return false;
    }
    return true;
  }

  function resize(width, height) {
    w = width; h = height;
    if (useHDR && !allocTargets(w, h, true)) useHDR = false;
    if (!useHDR && !allocTargets(w, h, false)) throw new Error('Framebuffer unavailable');
  }

  function frame(t, angle, tilt, wish, scale, visit, replay) {
    function use(s) {
      gl.useProgram(s.program);
      gl.uniform2f(s.viewport, w, h);
      gl.uniform4f(s.clockwork, t, angle, tilt, wish);
      gl.uniform1f(s.zoom, scale);
      gl.uniform1f(s.visit, visit);
      gl.uniform1f(s.encore, replay ? 1 : 0);
      if (s === tree) gl.uniform4fv(s['skeleton[0]'], phoenixFlight(visit, 0.5 * w / Math.min(h / 10.48, w / 7.15)));
    }
    gl.viewport(0, 0, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target[0]);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    use(tree);
    gl.bindVertexArray(buffers);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);

    gl.useProgram(filter.program);
    gl.activeTexture(gl.TEXTURE0);
    for (let i = 1; i < 6; i++) {
      gl.viewport(0, 0, Math.max(1, w >> i), Math.max(1, h >> i));
      gl.bindTexture(gl.TEXTURE_2D, surfaces[i - 1]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target[i]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (let i = 0; i < 6; i++) {
      gl.activeTexture(units[i]);
      gl.bindTexture(gl.TEXTURE_2D, surfaces[i]);
    }
    gl.viewport(0, 0, w, h);
    use(show);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function dispose() {
    for (const tex of surfaces) gl.deleteTexture(tex);
    for (const fb of target) gl.deleteFramebuffer(fb);
    gl.deleteVertexArray(buffers); gl.deleteBuffer(points);
    gl.useProgram(null);
    for (const p of stages) gl.deleteProgram(p);
  }
  return { resize, frame, budget, dispose };
}
