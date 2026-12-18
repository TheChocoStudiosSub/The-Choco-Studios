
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
  if (hero.querySelector(".tcs-liquid-surface")) return;
  const ns = "http://www.w3.org/2000/svg";
  let defs = document.getElementById("tcs-liquid-defs");
  if (!defs) {
    defs = document.createElementNS(ns, "svg");
    defs.id = "tcs-liquid-defs";
    defs.setAttribute("aria-hidden", "true");
    defs.setAttribute("width", "0");
    defs.setAttribute("height", "0");
    defs.style.cssText = "position:absolute;pointer-events:none;overflow:hidden";
    defs.innerHTML = '<filter id="tcs-liquid-filter" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.018" numOctaves="2" seed="8" result="waterNoise"><animate attributeName="baseFrequency" dur="13s" values="0.012 0.018;0.018 0.012;0.012 0.018" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="waterNoise" scale="0" xChannelSelector="R" yChannelSelector="G" /></filter>';
    document.body.appendChild(defs);
  }

  const surface = document.createElement("div");
  surface.className = "tcs-liquid-surface";
  surface.setAttribute("aria-hidden", "true");
  hero.appendChild(surface);
  const displacement = defs.querySelector("feDisplacementMap");
  const rings = [];
  let last = null;
  let lastTime = 0;
  let raf = 0;
  let currentX = -500, currentY = -500, targetX = -500, targetY = -500;
  let velocity = 0;

  const createRipple = (x, y, strength = 1) => {
    const ring = document.createElement("span");
    ring.className = "tcs-liquid-ripple";
    ring.style.left = x + "px";
    ring.style.top = y + "px";
    ring.style.setProperty("--ripple-strength", strength);
    surface.appendChild(ring);
    rings.push(ring);
    ring.addEventListener("animationend", () => {
      ring.remove();
      const index = rings.indexOf(ring);
      if (index !== -1) rings.splice(index, 1);
    }, { once: true });
  };

  const render = () => {
    currentX += (targetX - currentX) * .17;
    currentY += (targetY - currentY) * .17;
    velocity *= .91;
    surface.style.setProperty("--water-x", currentX + "px");
    surface.style.setProperty("--water-y", currentY + "px");
    surface.style.setProperty("--water-strength", Math.min(1, .28 + velocity * .055));
    if (displacement) displacement.setAttribute("scale", String(Math.min(46, 9 + velocity * 2.1)));
    if (Math.abs(targetX-currentX)+Math.abs(targetY-currentY) > .3 || velocity > .12) {
      raf = requestAnimationFrame(render);
    } else {
      raf = 0;
      if (displacement) displacement.setAttribute("scale", "7");
    }
  };

  hero.addEventListener("pointermove", event => {
    const rect = hero.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const now = performance.now();
    if (last && now > lastTime) {
      const dx = x - last.x, dy = y - last.y;
      velocity = Math.min(18, Math.hypot(dx, dy));
      if (velocity > 8 && now - lastTime > 42) createRipple(x, y, Math.min(1.4, velocity / 12));
    }
    last = { x, y };
    lastTime = now;
    targetX = x;
    targetY = y;
    if (!raf) raf = requestAnimationFrame(render);
  }, { passive: true });

  hero.addEventListener("pointerdown", event => {
    const rect = hero.getBoundingClientRect();
    createRipple(event.clientX - rect.left, event.clientY - rect.top, 1.65);
    velocity = 17;
    if (!raf) raf = requestAnimationFrame(render);
  }, { passive: true });

  hero.addEventListener("pointerleave", () => {
    targetX = -500;
    targetY = -500;
    velocity = 0;
    if (!raf) raf = requestAnimationFrame(render);
    last = null;
  });
}
