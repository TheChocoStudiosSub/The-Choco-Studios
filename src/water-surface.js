const VERTEX = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const FRAGMENT = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_height;
uniform vec2 u_texel;
uniform vec2 u_resolution;
uniform float u_time;

float heightAt(vec2 uv) {
  return (texture2D(u_height, clamp(uv, vec2(0.002), vec2(0.998))).r - 0.5) * 2.0;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

vec3 paper(vec2 uv) {
  vec2 p = uv;
  float cloudA = exp(-dot((p - vec2(0.18, 0.78)) * vec2(1.4, 1.0), (p - vec2(0.18, 0.78)) * vec2(1.4, 1.0)) * 5.0);
  float cloudB = exp(-dot((p - vec2(0.82, 0.24)) * vec2(1.1, 1.4), (p - vec2(0.82, 0.24)) * vec2(1.1, 1.4)) * 5.0);
  float mist = 0.5 + 0.5 * sin(p.x * 5.0 + sin(p.y * 7.0) * 1.4);
  vec3 base = mix(vec3(0.895, 0.898, 0.884), vec3(0.963, 0.960, 0.938), smoothstep(0.0, 1.0, p.y * 0.42 + p.x * 0.28 + 0.18));
  base += vec3(0.028) * cloudA + vec3(0.022) * cloudB;
  base += vec3(0.008) * (mist - 0.5);
  float grain = hash(floor(uv * u_resolution * 0.55)) - 0.5;
  return base + grain * 0.012;
}

void main() {
  vec2 uv = v_uv;
  float hL = heightAt(uv - vec2(u_texel.x, 0.0));
  float hR = heightAt(uv + vec2(u_texel.x, 0.0));
  float hD = heightAt(uv - vec2(0.0, u_texel.y));
  float hU = heightAt(uv + vec2(0.0, u_texel.y));
  float h = heightAt(uv);
  vec2 slope = vec2(hR - hL, hU - hD);
  vec3 normal = normalize(vec3(-slope * 5.2, 1.0));
  vec2 refractedUV = uv + slope * vec2(0.095, 0.115);
  vec3 background = paper(uv);
  vec3 refracted = paper(refractedUV);
  vec3 lightDirection = normalize(vec3(-0.42, 0.62, 0.82));
  float specular = pow(max(dot(normal, lightDirection), 0.0), 52.0);
  float broadSpecular = pow(max(dot(normal, lightDirection), 0.0), 9.0);
  float fresnel = pow(1.0 - max(normal.z, 0.0), 4.0);
  float caustic = smoothstep(0.25, 0.95, sin((uv.x * 34.0 + h * 8.0) * 2.1) * sin((uv.y * 28.0 - h * 7.0) * 2.0));
  vec3 color = mix(background, refracted, 0.92);
  color += vec3(1.0, 0.985, 0.94) * (specular * 0.82 + broadSpecular * 0.045);
  color += vec3(0.22, 0.25, 0.24) * fresnel * 0.12;
  color += vec3(0.12, 0.13, 0.11) * caustic * abs(h) * 0.11;
  color += vec3(0.045, 0.055, 0.05) * abs(h) * 0.035;
  gl_FragColor = vec4(color, 1.0);
}`;

function shader(gl, type, source) {
  const value = gl.createShader(type);
  gl.shaderSource(value, source);
  gl.compileShader(value);
  if (!gl.getShaderParameter(value, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(value);
    gl.deleteShader(value);
    throw new Error(message || "Water shader compilation failed");
  }
  return value;
}

export function installWaterSurface(hero) {
  if (!hero || hero.querySelector(".tcs-water-canvas")) return;
  const canvas = document.createElement("canvas");
  canvas.className = "tcs-water-canvas";
  canvas.setAttribute("aria-hidden", "true");
  hero.prepend(canvas);

  let gl;
  try {
    gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: "low-power"
    });
    if (!gl) throw new Error("WebGL unavailable");

    const program = gl.createProgram();
    gl.attachShader(program, shader(gl, gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl, gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || "Water program link failed");
    }
    gl.useProgram(program);

    const vertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const gridWidth = 192;
    const gridHeight = 108;
    const count = gridWidth * gridHeight;
    let current = new Float32Array(count);
    let previous = new Float32Array(count);
    let next = new Float32Array(count);
    const pixels = new Uint8Array(count * 4);
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gridWidth, gridHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    const resolution = gl.getUniformLocation(program, "u_resolution");
    const texel = gl.getUniformLocation(program, "u_texel");
    const time = gl.getUniformLocation(program, "u_time");
    gl.uniform1i(gl.getUniformLocation(program, "u_height"), 0);
    gl.uniform2f(texel, 1 / gridWidth, 1 / gridHeight);

    let width = 1;
    let height = 1;
    let frame = 0;
    let lastFrame = 0;
    let accumulator = 0;
    let elapsed = 0;
    let dirty = true;
    let lastPointer = null;
    let pointerDown = false;
    let disposed = false;
    const step = 1 / 60;
    const waveSpeed = 0.235;
    const damping = 0.994;

    const resize = () => {
      const rect = hero.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.round(rect.width * dpr));
      height = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      dirty = true;
      if (!frame) frame = requestAnimationFrame(render);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(hero);
    resize();

    function disturb(clientX, clientY, strength, radius = 3.2) {
      const rect = hero.getBoundingClientRect();
      const x = Math.max(1, Math.min(gridWidth - 2, Math.round((clientX - rect.left) / rect.width * (gridWidth - 1))));
      const y = Math.max(1, Math.min(gridHeight - 2, Math.round((clientY - rect.top) / rect.height * (gridHeight - 1))));
      const r = Math.max(1.8, radius);
      const minX = Math.max(1, Math.floor(x - r * 3));
      const maxX = Math.min(gridWidth - 2, Math.ceil(x + r * 3));
      const minY = Math.max(1, Math.floor(y - r * 3));
      const maxY = Math.min(gridHeight - 2, Math.ceil(y + r * 3));
      for (let gy = minY; gy <= maxY; gy++) {
        for (let gx = minX; gx <= maxX; gx++) {
          const dx = gx - x;
          const dy = gy - y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance > r * 3) continue;
          const gaussian = Math.exp(-(distance * distance) / (2 * r * r));
          const ring = Math.exp(-Math.pow((distance - r * 1.15) / (r * 0.42), 2));
          const index = gy * gridWidth + gx;
          current[index] += strength * (gaussian * 0.52 - ring * 0.30);
        }
      }
      dirty = true;
      if (!frame) frame = requestAnimationFrame(render);
    }

    function onPointerMove(event) {
      const point = { x: event.clientX, y: event.clientY };
      if (lastPointer) {
        const dx = point.x - lastPointer.x;
        const dy = point.y - lastPointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 2) {
          const rect = hero.getBoundingClientRect();
          const scale = Math.max(1, Math.min(8, distance / 14));
          const steps = Math.min(10, Math.ceil(distance / 18));
          for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            disturb(lastPointer.x + dx * t, lastPointer.y + dy * t, (pointerDown ? -0.16 : 0.095) * scale, pointerDown ? 2.8 : 2.2);
          }
        }
      }
      lastPointer = point;
    }

    function onPointerDown(event) {
      pointerDown = true;
      lastPointer = { x: event.clientX, y: event.clientY };
      disturb(event.clientX, event.clientY, -0.92, 4.2);
    }
    function onPointerUp() { pointerDown = false; }
    function onPointerLeave() { pointerDown = false; lastPointer = null; }

    hero.addEventListener("pointermove", onPointerMove, { passive: true });
    hero.addEventListener("pointerdown", onPointerDown, { passive: true });
    hero.addEventListener("pointerup", onPointerUp, { passive: true });
    hero.addEventListener("pointercancel", onPointerUp, { passive: true });
    hero.addEventListener("pointerleave", onPointerLeave, { passive: true });

    function simulate() {
      let maxHeight = 0;
      for (let y = 1; y < gridHeight - 1; y++) {
        const row = y * gridWidth;
        for (let x = 1; x < gridWidth - 1; x++) {
          const i = row + x;
          const laplacian = current[i - 1] + current[i + 1] + current[i - gridWidth] + current[i + gridWidth] - 4 * current[i];
          let value = (2 * current[i] - previous[i] + waveSpeed * laplacian) * damping;
          value = Math.max(-1.8, Math.min(1.8, value));
          next[i] = value;
          maxHeight = Math.max(maxHeight, Math.abs(value));
        }
      }
      const swap = previous;
      previous = current;
      current = next;
      next = swap;
      return maxHeight;
    }

    function upload() {
      for (let i = 0; i < count; i++) {
        const encoded = Math.max(0, Math.min(255, Math.round((current[i] / 2.2 + 0.5) * 255)));
        const p = i * 4;
        pixels[p] = encoded;
        pixels[p + 1] = encoded;
        pixels[p + 2] = encoded;
        pixels[p + 3] = 255;
      }
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gridWidth, gridHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    }

    function render(now) {
      frame = 0;
      if (disposed || gl.isContextLost()) return;
      if (!lastFrame) lastFrame = now;
      const delta = Math.min(0.04, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;
      accumulator += delta;
      let active = false;
      while (accumulator >= step) {
        active = simulate() > 0.0008 || active;
        accumulator -= step;
        elapsed += step;
      }
      upload();
      gl.uniform1f(time, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      dirty = false;
      if (active || dirty) frame = requestAnimationFrame(render);
      else lastFrame = 0;
    }

    const contextLost = event => {
      event.preventDefault();
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
    };
    canvas.addEventListener("webglcontextlost", contextLost, { once: true });
    window.addEventListener("pagehide", () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
    }, { once: true });

    // Paint the undisturbed surface immediately, then sleep until touched.
    upload();
    gl.uniform1f(time, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  } catch (error) {
    console.error("[TCS water surface]", error);
    canvas.remove();
  }
}
