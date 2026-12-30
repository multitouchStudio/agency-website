(() => {
  /* Two linked glass rings, drawn as swept elliptical sections. */
  function glassScene(canvas) {
    const gl = canvas.getContext('webgl2', {
      antialias:true, alpha:false, powerPreference:'low-power'
    });
    if (!gl) return null;

    const vertex = `#version 300 es
      precision highp float;
      layout(location=0) in vec2 uv;
      uniform vec3 axis, wing, center, otherWing;
      uniform float spin, side;
      uniform vec2 projection, shift;
      out vec3 normal, position, across;
      out float groove, occlusion;

      void main() {
        float u = uv.x, v = uv.y;
        vec3 radial = axis*cos(u) + wing*sin(u);
        vec3 tangent = wing*cos(u) - axis*sin(u);
        vec3 pole = cross(axis,wing);
        float twist = u*side + spin;
        vec3 wide = cos(twist)*radial + sin(twist)*pole;
        vec3 thin = cross(wide,tangent);
        vec3 spine = center + radial;
        vec3 p = spine + .365*cos(v)*wide + .235*sin(v)*thin;
        normal = normalize(.235*cos(v)*wide + .365*sin(v)*thin);
        across = normalize(cross(normal,tangent));
        position = p;
        groove = v;
        // Occlusion from the closest point on the other ring.
        vec3 offset = p + center;
        vec3 nearDir = normalize(axis*dot(offset,axis)+otherWing*dot(offset,otherWing));
        vec3 delta = nearDir - offset;
        float shade = smoothstep(.1,1.05,dot(normal,normalize(delta))+.26);
        occlusion = shade*(1.-smoothstep(.26,1.,length(delta)));
        gl_Position = vec4((p.xy + shift) * projection, -p.z * .37, 1.);
      }`;

    const fragment = `#version 300 es
      precision highp float;
      in vec3 normal, position, across;
      in float groove, occlusion;
      uniform float side;
      out vec4 pixel;

      float band(float x, float width) {
        return 1. - smoothstep(.0,width,abs(x));
      }

      void main() {
        vec3 N = normalize(normal);
        vec3 V = normalize(vec3(-position.xy*.09,1.));
        float a = groove * 34.;
        float sharp = 1.-smoothstep(1.3,3.8,fwidth(a));
        float flute = sin(a) + .42*sin(2.*a) + .08*sin(13.*groove);
        vec3 n = normalize(N + normalize(across)*flute*.166*sharp);
        float facing = clamp(dot(n,V),0.,1.);
        float rim = 1.-max(0.,dot(N,V));
        vec3 R = reflect(-V,n);
        vec3 T = refract(-V,n,.67);
        vec3 inner = reflect(T,normalize(.45*N+n+.65*V));
        float cut = 2.8*inner.x - 3.5*inner.y + position.x * 2.1 + position.y;
        float ribs = sharp*(.1*sin(a+.15)+.066*sin(2.*a+.75)+.025*sin(groove*53.));
        float glow = .49 - .12*N.y + .14*position.x + .07*position.y
                     + .24*sin(cut) + .15*cos(6.5*R.y+position.x*2.) + ribs
                     + .12*side - .36*occlusion;
        glow += .30*band(facing-.46,.1) + .20*band(facing-.84,.18);
        float reflection = 5.*inner.x + 6.*inner.y + position.x * 2. + position.y;
        glow += .26*band(sin(reflection),.36) - .22*band(cos(reflection),.35);
        glow -= .35*band(facing-.12,.15);
        vec3 red = vec3(.41,.008,.001);
        vec3 orange = vec3(.96,.26,.004);
        vec3 honey = vec3(1.,.70,.094);
        vec3 color = mix(red,orange,smoothstep(-.05,.68,glow));
        color = mix(color,honey,smoothstep(.57,1.28,glow));
        color *= 1.-.33*occlusion;
        // Studio softboxes and narrow highlights along the glass flutes.
        float key = dot(R,normalize(vec3(-.58,.85,.58)));
        float back = dot(R,normalize(vec3(.3,-.4,-.92)));
        float strip = band(R.x*.69 + R.y*.67 - .29,.15)*smoothstep(.5,.8,R.z);
        float spec = 1.*smoothstep(.955,1.,key) + .62*smoothstep(.98,1.,back)
          + .65*strip + .48*band(R.x+.82,.075)*max(R.y,0.);
        spec += .56*pow(rim,7.) + .1*pow(1.-facing,2.) + .58*band(R.y-.85,.07)*max(R.x,0.);
        color = mix(color, vec3(1.,.986,.93), clamp(spec,0.,1.)*(1.-occlusion*.62));
        pixel = vec4(color,1.);
      }`;

    const program = gl.createProgram();
    function attach(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,vertex);
    attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const vars = {};
    for (const name of ['axis','wing','center','otherWing','projection','shift','spin','side']) {
      vars[name] = gl.getUniformLocation(program,name);
    }
    const tau = 2*Math.PI;
    const along = 144, around = 56;
    const mesh = [], triangles = [];
    for (let i=0;i<=along;i++) {
      for (let j=0;j<=around;j++) {
        mesh.push(tau*i/along,tau*j/around);
        if (i===along || j===around) continue;
        const a=i*(around+1)+j, b=a+around+1;
        triangles.push(a,b,a+1,b,b+1,a+1);
      }
    }
    function upload(target,data) {
      gl.bindBuffer(target,gl.createBuffer());
      gl.bufferData(target,data,gl.STATIC_DRAW);
    }
    upload(gl.ARRAY_BUFFER,new Float32Array(mesh));
    upload(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.clearColor(1,1,1,1);
    const {sin,cos} = Math;
    return function draw(seconds) {
      const t = tau * (seconds + 12) / 16;
      const yaw = .68+.21*sin(t+.4);
      const roll = .26+.18*sin(t*2-.45);
      const axis = [cos(yaw)*cos(roll),cos(yaw)*sin(roll),sin(yaw)];
      function wing(a) {
        return [-sin(roll)*cos(a)-cos(roll)*sin(yaw)*sin(a),
          cos(roll)*cos(a)-sin(roll)*sin(yaw)*sin(a),cos(yaw)*sin(a)];
      }
      // Each ring pivots around the line joining the centres. Keep enough
      // clearance for both sections as their flutes roll in opposite directions.
      const left = wing(.76+.35*sin(t));
      const right = wing(-.78+.32*cos(2*t-.95));
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(vars.projection,.553,.553*canvas.width/canvas.height);
      gl.uniform2f(vars.shift,.055+.06*sin(t),.02-.045*sin(t*2));
      gl.uniform3fv(vars.axis,axis);
      for(const side of [-1,1]) {
        gl.uniform3fv(vars.center,axis.map(v=>.51*v*side));
        gl.uniform3fv(vars.wing,side===1?right:left);
        gl.uniform3fv(vars.otherWing,side===1?left:right);
        gl.uniform1f(vars.side,side);
        gl.uniform1f(vars.spin,side===1 ? -t+.72 : t+.3);
        gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0);
      }
    }
  }

  const study = document.querySelector('.glass-study');
  if (!study) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  let draw, frame, lastTime, elapsed = 0;
  let visible = !('IntersectionObserver' in window);

  function resize() {
    const width = Math.min(1080, Math.round(study.clientWidth * Math.min(Math.max(devicePixelRatio, 1.5), 2)));
    if (width && canvas.width !== width) {
      canvas.width = width;
      canvas.height = Math.round(width * 1199 / 1312);
    }
  }

  function tick(now) {
    // Limit GPU work on high refresh rate displays. Preserve the pose across tab changes.
    if (lastTime === undefined || now - lastTime >= 1000 / 60 - 1) {
      if (lastTime !== undefined) elapsed += Math.min(now - lastTime, 100) / 1000;
      lastTime = now;
      draw(elapsed);
      if (!canvas.isConnected) study.append(canvas);
    }
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    cancelAnimationFrame(frame);
    lastTime = undefined;
    canvas.remove();
  }

  function sync() {
    stop();
    if (motion.matches || document.hidden || !visible) return;
    if (!draw) {
      // The responsive first frame stays in place if WebGL is unavailable.
      try {
        draw = glassScene(canvas);
      } catch {
        return;
      }
      if (!draw) return;
    }
    resize();
    frame = requestAnimationFrame(tick);
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    stop();
    draw = null;
  });
  canvas.addEventListener('webglcontextrestored', sync);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(study);
  } else {
    window.addEventListener('resize', resize);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(study);
  }
  sync();
})();
