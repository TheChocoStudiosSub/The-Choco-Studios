
import { gsap } from "gsap";

const boot = () => {
  const root = document.querySelector("#home");
  if (!root) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hero = root.querySelector(':scope > [data-panel="home"]');
  if (!hero) return;
  const panels = [...root.querySelectorAll(":scope > [data-panel]")];
  const lines = [...hero.querySelectorAll(".hero-title-line > span")];
  const loader = document.querySelector("#tcs-intro-loader");
  if (!reduced.matches) installLiquidSurface(hero);

  const revealPanel = (panel) => {
    const targets = panel.querySelectorAll(".statement-mask > span,.statement-detail > p,.statement-actions > a,.services-heading > *, .service-card,.founder-copy > *, .work-heading > *, .work-index-row,.ecosystem-card,.principles-editorial > *, .footer-editorial > *");
    if (!targets.length) return;
    gsap.killTweensOf(targets);
    gsap.fromTo(targets,{autoAlpha:0,y:28,filter:"blur(7px)"},{autoAlpha:1,y:0,filter:"blur(0px)",duration:1.1,stagger:.075,ease:"power3.out",delay:.25,clearProps:"opacity,visibility,transform,filter"});
  };

  if (reduced.matches) {
    root.classList.add("tcs-motion-ready");
    loader?.remove();
  } else {
    const tl = gsap.timeline();
    if (loader) {
      const word = loader.querySelector(".tcs-intro-loader__wordmark");
      tl.fromTo(word,{autoAlpha:0,y:12,letterSpacing:".42em"},{autoAlpha:1,y:0,letterSpacing:".24em",duration:1.05},0);
      tl.to(loader.querySelectorAll(".tcs-intro-loader__curtain"),{scaleY:0,duration:1.15,stagger:.06,ease:"power4.inOut"},1.15);
      tl.to(loader,{autoAlpha:0,duration:.45,onComplete:()=>loader.remove()},1.95);
    }
    if(lines.length) tl.fromTo(lines,{yPercent:110,autoAlpha:0,filter:"blur(9px)"},{yPercent:0,autoAlpha:1,filter:"blur(0px)",duration:1.3,stagger:.16,clearProps:"transform,opacity,visibility,filter"},.95);
    const rule=hero.querySelector(".hero-double-rule");
    if(rule) tl.fromTo(rule,{scaleX:0,autoAlpha:0},{scaleX:1,autoAlpha:1,duration:1},1.35);
    const lead=hero.querySelector(".hero-lead");
    if(lead) tl.fromTo(lead,{y:18,autoAlpha:0,filter:"blur(5px)"},{y:0,autoAlpha:1,filter:"blur(0px)",duration:.9,clearProps:"all"},1.55);
    const actions=hero.querySelectorAll(".hero-actions .hero-cta");
    if(actions.length) tl.fromTo(actions,{y:18,autoAlpha:0},{y:0,autoAlpha:1,duration:.8,stagger:.12,clearProps:"all"},1.72);
    const path=hero.querySelector(".hero-guilloche path");
    if(path) gsap.fromTo(path,{strokeDasharray:1000,strokeDashoffset:1000},{strokeDashoffset:0,duration:3.2,delay:.5,ease:"power2.out"});
    const ornament=hero.querySelector(".hero-guilloche");
    if(ornament) gsap.to(ornament,{rotation:360,duration:100,repeat:-1,ease:"none"});
    root.classList.add("tcs-motion-ready");
  }

  const transition=document.createElement("div");
  transition.className="tcs-cinema-transition";
  hero.appendChild(transition);
  let previous=hero;
  const observer=new MutationObserver(records=>{
    for(const record of records){
      const panel=record.target;
      if(!panel.classList.contains("is-active")||panel===previous) continue;
      previous=panel;
      if(reduced.matches) continue;
      gsap.fromTo(transition,{scaleY:0,transformOrigin:"bottom center"},{scaleY:1,duration:.38,ease:"power3.inOut",onComplete:()=>{
        gsap.set(transition,{transformOrigin:"top center"});
        gsap.to(transition,{scaleY:0,duration:.62,ease:"power4.inOut"});
        revealPanel(panel);
      }});
    }
  });
  panels.forEach(panel=>observer.observe(panel,{attributes:true,attributeFilter:["class"]}));

  if(fine){
    hero.addEventListener("pointermove",event=>{
      const r=hero.getBoundingClientRect(),x=(event.clientX-r.left)/r.width-.5,y=(event.clientY-r.top)/r.height-.5;
      gsap.to(hero,{"--tcs-motion-x":(x*-17)+"px","--tcs-motion-y":(y*-13)+"px",duration:1.1,ease:"power2.out",overwrite:"auto"});
    },{passive:true});
    hero.addEventListener("pointerleave",()=>gsap.to(hero,{"--tcs-motion-x":"0px","--tcs-motion-y":"0px",duration:1.4,ease:"power3.out"}));
    root.querySelectorAll(".service-card,.ecosystem-card").forEach(card=>{
      const x=gsap.quickTo(card,"rotationY",{duration:.65,ease:"power3.out"});
      const y=gsap.quickTo(card,"rotationX",{duration:.65,ease:"power3.out"});
      card.addEventListener("pointermove",event=>{
        const r=card.getBoundingClientRect();
        x(((event.clientX-r.left)/r.width-.5)*2.2);
        y(((event.clientY-r.top)/r.height-.5)*-2.2);
      },{passive:true});
      card.addEventListener("pointerleave",()=>{x(0);y(0)});
    });
  }
};
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",boot,{once:true}); else boot();


function installLiquidSurface(hero) {
  if (hero.querySelector(".tcs-liquid-canvas")) return;
  const canvas = document.createElement("canvas");
  canvas.className = "tcs-liquid-canvas";
  canvas.setAttribute("aria-hidden", "true");
  hero.appendChild(canvas);
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: "low-power" });
  if (!gl) { canvas.remove(); return; }

  const vertexSource = "attribute vec2 a_position; varying vec2 v_uv; void main(){v_uv=a_position*0.5+0.5;gl_Position=vec4(a_position,0.0,1.0);}";
  const fragmentSource = "precision mediump float; varying vec2 v_uv; uniform vec2 u_resolution; uniform vec2 u_pointer; uniform float u_time; uniform float u_age; uniform float u_force; uniform float u_active; void main(){vec2 d=v_uv-u_pointer;d.x*=u_resolution.x/u_resolution.y;float r=length(d);float a=atan(d.y,d.x);float fade=exp(-r*5.8)*exp(-u_age*0.58)*u_active;float w=sin(r*112.0-u_age*9.0+sin(a*3.0)*0.7);float w2=sin(r*68.0-u_age*6.2+a*1.8);float crest=pow(max(0.0,w),5.0);float trough=pow(max(0.0,-w),4.0);float caustic=sin(a*7.0+r*34.0-u_time*0.8)*0.5+0.5;float edge=smoothstep(0.0,0.10,r)*(1.0-smoothstep(0.34,0.56,r));float alpha=fade*edge*(0.12+crest*0.62+trough*0.20+caustic*0.10)*(0.45+u_force*0.65);vec3 deep=vec3(0.30,0.32,0.31);vec3 light=vec3(1.0,0.985,0.94);vec3 color=mix(deep,light,clamp(0.55+w*0.8+w2*0.15+crest*0.5,0.0,1.0));color+=vec3(0.12,0.105,0.075)*trough;gl_FragColor=vec4(color,clamp(alpha,0.0,0.76));}";
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; }
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertex || !fragment) { canvas.remove(); return; }
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a_position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, "u_resolution");
  const pointer = gl.getUniformLocation(program, "u_pointer");
  const time = gl.getUniformLocation(program, "u_time");
  const age = gl.getUniformLocation(program, "u_age");
  const force = gl.getUniformLocation(program, "u_force");
  const active = gl.getUniformLocation(program, "u_active");
  let px=-2, py=-2, impulseAge=9, intensity=0, lastX=0, lastY=0, lastAt=0, frame=0, started=performance.now();
  const resize = () => {
    const rect=hero.getBoundingClientRect(), dpr=Math.min(window.devicePixelRatio||1,1.5);
    canvas.width=Math.max(1,Math.round(rect.width*dpr)); canvas.height=Math.max(1,Math.round(rect.height*dpr));
    gl.viewport(0,0,canvas.width,canvas.height); gl.uniform2f(resolution,canvas.width,canvas.height);
  };
  resize();
  const observer=new ResizeObserver(resize); observer.observe(hero);
  const draw = now => {
    const elapsed=(now-started)/1000, live=Math.max(0,1-Math.max(0,impulseAge-1.6)/1.4);
    gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(pointer,px,py); gl.uniform1f(time,elapsed); gl.uniform1f(age,impulseAge);
    gl.uniform1f(force,intensity); gl.uniform1f(active,live); gl.drawArrays(gl.TRIANGLES,0,6);
    impulseAge+=0.016; intensity*=0.986;
    if(impulseAge<5.5&&live>0.01) frame=requestAnimationFrame(draw); else frame=0;
  };
  const disturb = (event, amount) => {
    const rect=hero.getBoundingClientRect();
    px=(event.clientX-rect.left)/rect.width; py=1-(event.clientY-rect.top)/rect.height;
    impulseAge=0; intensity=Math.min(1.8,Math.max(intensity*0.55,amount));
    if(!frame) frame=requestAnimationFrame(draw);
  };
  hero.addEventListener("pointermove",event=>{
    const now=performance.now(), distance=Math.hypot(event.clientX-lastX,event.clientY-lastY);
    const speed=lastAt?Math.min(1.8,distance/Math.max(8,now-lastAt)*0.16):0.35;
    if(distance>2) disturb(event,0.65+speed);
    lastX=event.clientX; lastY=event.clientY; lastAt=now;
  },{passive:true});
  hero.addEventListener("pointerdown",event=>disturb(event,1.8),{passive:true});
  hero.addEventListener("pointerleave",()=>{lastAt=0;},{passive:true});
  window.addEventListener("pagehide",()=>{if(frame)cancelAnimationFrame(frame);observer.disconnect();},{once:true});
}
