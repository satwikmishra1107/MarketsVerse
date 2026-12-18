// Money tree: still picture first, then a wind video drawn with WebGL (top half = colour, bottom half = see-through mask). Returns stop().

const PHONE_QUERY = '(max-width: 760px), (max-aspect-ratio: 1/1)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

// How fast the tree follows the mouse (lower = softer)
const MOUSE_EASE = 0.06;

// Small delay so the video doesn't slow the page load
const VIDEO_START_DELAY_MS = 200;

const VERTEX_SHADER = `#version 300 es
out vec2 uv;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0;
  uv = vec2(corner.x, 1.0 - corner.y);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

// Colour from the top half, see-through mask from the bottom half
const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 colour;
uniform sampler2D frame;
void main() {
  vec2 onePixel = 1.0 / vec2(textureSize(frame, 0));
  vec3 rgb = texture(frame, vec2(uv.x, min(uv.y * 0.5, 0.5 - onePixel.y))).rgb;
  float mask = texture(frame, vec2(uv.x, max(0.5 + uv.y * 0.5, 0.5 + onePixel.y))).r;
  float alpha = smoothstep(0.03, 0.97, mask);
  colour = vec4(rgb * alpha, alpha);
}`;

export function mountTree(
  box,
  { base = '/tree/', depth = 7.5, speed = 1, alt = 'A large tree with notes hanging from its branches, moving in the wind' } = {},
) {
  const folder = base.endsWith('/') ? base : base + '/';
  const phoneQuery = matchMedia(PHONE_QUERY);
  const motionQuery = matchMedia(REDUCED_MOTION_QUERY);

  const root = document.createElement('div');
  root.style.cssText = 'position:relative;width:100%;aspect-ratio:1248/972;will-change:transform';

  const picture = new Image();
  picture.alt = alt;
  picture.fetchPriority = 'high';

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');

  for (const element of [picture, canvas]) {
    element.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  }
  canvas.style.visibility = 'hidden';

  root.append(picture, canvas);
  box.append(root);

  let stopped = false;
  let onScreen = true;
  let film = null;
  let startTimer = 0;
  let mouseTarget = 0; // -1 (left) to 1 (right)
  let mouseNow = 0;
  let mouseFrame = 0;

  const fileName = () => (phoneQuery.matches ? 'tree-phone' : 'tree');
  const motionAllowed = () => !motionQuery.matches;
  const mouseAllowed = () => depth > 0 && motionAllowed() && !phoneQuery.matches;

  picture.src = folder + fileName() + '.webp';

  function onPointerMove(event) {
    if (event.pointerType !== 'mouse' || !mouseAllowed()) return;
    mouseTarget = (event.clientX / innerWidth) * 2 - 1;
    requestMouseStep();
  }

  function requestMouseStep() {
    if (!mouseFrame && !stopped) {
      mouseFrame = requestAnimationFrame(stepMouse);
    }
  }

  function stepMouse() {
    mouseFrame = 0;
    mouseNow += (mouseTarget - mouseNow) * MOUSE_EASE;
    root.style.transform = `translate3d(${-mouseNow * depth}px, 0, 0)`;

    if (Math.abs(mouseTarget - mouseNow) > 0.001) {
      requestMouseStep();
    }
  }

  function resetMouse() {
    cancelAnimationFrame(mouseFrame);
    mouseFrame = 0;
    mouseTarget = 0;
    mouseNow = 0;
    root.style.transform = '';
  }

  function createRenderer() {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
    if (!gl) return null;

    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX_SHADER],
      [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return gl;
  }

  function createVideo() {
    const video = document.createElement('video');
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('muted', ''); // iOS needs the attributes to autoplay
    video.setAttribute('playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;
    video.preload = 'auto';
    // Tiny instead of display:none, or some browsers stop decoding it
    video.style.cssText = 'position:absolute;width:2px;height:2px;opacity:.01;pointer-events:none';

    const name = folder + fileName();
    video.innerHTML =
      `<source src="${name}.av1.mp4" type='video/mp4; codecs="av01.0.12M.08"'>` +
      `<source src="${name}.h264.mp4" type="video/mp4">`;

    // Loading resets the speed, so set it again
    const setSpeed = () => {
      video.defaultPlaybackRate = speed;
      video.playbackRate = speed;
    };
    setSpeed();
    video.addEventListener('loadeddata', setSpeed);
    return video;
  }

  function startFilm() {
    if (film || stopped || !motionAllowed()) return;
    if (navigator.connection && navigator.connection.saveData) return;

    const gl = createRenderer();
    if (!gl) return;

    const video = createVideo();
    root.prepend(video);
    film = { gl, video, frameRequest: 0, lastTime: -1 };

    if (onScreen) playVideo();
    requestDraw();
  }

  function stopFilm() {
    if (!film) return;
    cancelDraw();
    film.video.pause();
    film.video.innerHTML = '';
    film.video.load();
    film.video.remove();
    film = null;
    canvas.style.visibility = 'hidden';
    picture.style.visibility = '';
  }

  function playVideo() {
    // Autoplay can be blocked; the still picture stays
    film.video.play().catch(() => {});
  }

  // Draw only when the video has a new frame (older browsers check every screen frame)
  function requestDraw() {
    if (!film) return;
    const { video } = film;

    if (video.requestVideoFrameCallback) {
      film.frameRequest = video.requestVideoFrameCallback(() => {
        drawFrame();
        requestDraw();
      });
    } else {
      film.frameRequest = requestAnimationFrame(() => {
        if (video.currentTime !== film.lastTime) {
          film.lastTime = video.currentTime;
          drawFrame();
        }
        requestDraw();
      });
    }
  }

  function cancelDraw() {
    const { video, frameRequest } = film;
    if (video.cancelVideoFrameCallback) {
      video.cancelVideoFrameCallback(frameRequest);
    } else {
      cancelAnimationFrame(frameRequest);
    }
  }

  function drawFrame() {
    const { gl, video } = film;
    if (video.readyState < 2) return;

    const width = video.videoWidth;
    const height = video.videoHeight / 2;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }

    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (canvas.style.visibility === 'hidden') {
      canvas.style.visibility = '';
      picture.style.visibility = 'hidden';
    }
  }

  // If WebGL resets, fall back to the picture and restart when it recovers
  function onContextLost(event) {
    event.preventDefault();
    stopFilm();
  }
  function onContextRestored() {
    startFilm();
  }

  function startFilmSoon() {
    startTimer = setTimeout(startFilm, VIDEO_START_DELAY_MS);
  }

  // Resizing can switch between phone and desktop versions
  function onScreenTypeChange() {
    picture.src = folder + fileName() + '.webp';
    if (!mouseAllowed()) resetMouse();
    if (film) {
      stopFilm();
      startFilm();
    }
  }

  function onMotionSettingChange() {
    if (motionAllowed()) {
      startFilm();
    } else {
      stopFilm();
      resetMouse();
    }
  }

  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (!film) return;
    if (onScreen) {
      playVideo();
    } else {
      film.video.pause();
    }
  });

  visibility.observe(root);
  addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  phoneQuery.addEventListener('change', onScreenTypeChange);
  motionQuery.addEventListener('change', onMotionSettingChange);

  if (motionAllowed()) {
    if (document.readyState === 'complete') {
      startFilmSoon();
    } else {
      addEventListener('load', startFilmSoon, { once: true });
    }
  }

  return function stop() {
    stopped = true;
    clearTimeout(startTimer);
    cancelAnimationFrame(mouseFrame);
    visibility.disconnect();
    removeEventListener('pointermove', onPointerMove);
    removeEventListener('load', startFilmSoon);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    phoneQuery.removeEventListener('change', onScreenTypeChange);
    motionQuery.removeEventListener('change', onMotionSettingChange);
    stopFilm();
    root.remove();
  };
}
