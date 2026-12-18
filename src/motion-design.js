import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const boot = () => {
  const root = document.querySelector("#home");
  const hero = root?.querySelector(':scope > [data-panel="home"]');
  if (!root || !hero) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (reducedMotion.matches) {
    root.classList.add("tcs-motion-ready");
    return;
  }

  const heroLines = [...hero.querySelectorAll(".hero-title-line > span")];
  const heroRule = hero.querySelector(".hero-double-rule");
  const heroLead = hero.querySelector(".hero-lead");
  const heroActions = [...hero.querySelectorAll(".hero-actions .hero-cta")];
  const guilloche = hero.querySelector(".hero-guilloche");
  const guillochePath = guilloche?.querySelector("path");

  const intro = gsap.timeline({ defaults: { ease: "power3.out" }, delay: .12 });
  if (heroLines.length) {
    intro.to(heroLines, {
      clipPath: "inset(0 0 -4% 0)",
      y: 0,
      duration: 1.05,
      stagger: .14
    }, 0);
  }
  if (heroRule) {
    intro.fromTo(heroRule, { scaleX: .15, autoAlpha: .35 }, {
      scaleX: 1, autoAlpha: 1, duration: .8
    }, .38);
    intro.fromTo(heroRule, { "--tcs-rule-sweep": 0 }, {
      "--tcs-rule-sweep": 1, duration: .9, ease: "power2.inOut"
    }, .48);
  }
  if (heroLead) {
    intro.fromTo(heroLead, { y: 18, autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, duration: .8, clearProps: "transform,opacity,visibility"
    }, .56);
  }
  if (heroActions.length) {
    intro.fromTo(heroActions, { y: 16, autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, duration: .65, stagger: .1,
      clearProps: "transform,opacity,visibility"
    }, .72);
  }
  if (guillochePath) {
    gsap.to(guillochePath, {
      strokeDashoffset: 0, duration: 2.2, delay: .25, ease: "power2.out"
    });
  }
  if (guilloche) {
    gsap.to(guilloche, {
      rotation: 360, duration: 78, ease: "none", repeat: -1,
      transformOrigin: "50% 50%"
    });
  }

  root.classList.add("tcs-motion-ready");

  if (finePointer.matches) {
    hero.addEventListener("pointermove", (event) => {
      const bounds = hero.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - .5;
      const y = (event.clientY - bounds.top) / bounds.height - .5;
      gsap.to(hero, {
        "--tcs-motion-x": (x * -13) + "px",
        "--tcs-motion-y": (y * -11) + "px",
        duration: .65, ease: "power2.out", overwrite: "auto"
      });
    }, { passive: true });
    hero.addEventListener("pointerleave", () => {
      gsap.to(hero, {
        "--tcs-motion-x": "0px", "--tcs-motion-y": "0px",
        duration: .8, ease: "power3.out", overwrite: "auto"
      });
    });
  }

  const tiltCards = [...root.querySelectorAll(".service-card, .ecosystem-card")];
  if (finePointer.matches) {
    tiltCards.forEach((card) => {
      const moveX = gsap.quickTo(card, "rotationY", { duration: .38, ease: "power3.out" });
      const moveY = gsap.quickTo(card, "rotationX", { duration: .38, ease: "power3.out" });
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        moveX(x * 3.2);
        moveY(y * -3.2);
      }, { passive: true });
      card.addEventListener("pointerleave", () => {
        moveX(0);
        moveY(0);
      });
    });
  }

  const magneticTargets = [...root.querySelectorAll(".hero-cta, .statement-action, .service-card-link, .ecosystem-link, .footer-contact-cta")];
  if (finePointer.matches) {
    magneticTargets.forEach((target) => {
      const xTo = gsap.quickTo(target, "x", { duration: .36, ease: "power3.out" });
      const yTo = gsap.quickTo(target, "y", { duration: .36, ease: "power3.out" });
      target.addEventListener("pointermove", (event) => {
        const rect = target.getBoundingClientRect();
        xTo(((event.clientX - rect.left) / rect.width - .5) * 5);
        yTo(((event.clientY - rect.top) / rect.height - .5) * 4);
      }, { passive: true });
      target.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
      target.addEventListener("blur", () => { xTo(0); yTo(0); });
    });
  }

  const panelObserver = new MutationObserver((entries) => {
    entries.forEach((entry) => {
      const panel = entry.target;
      if (!panel.classList.contains("is-active")) return;
      const animatedTargets = panel.querySelectorAll(
        ".service-card-link, .ecosystem-link, .ecosystem-note, .founder-profile-link, .principles-list article, .footer-contact-cta"
      );
      gsap.fromTo(animatedTargets,
        { y: 13, autoAlpha: 0 },
        {
          y: 0, autoAlpha: 1, duration: .62, stagger: .065,
          ease: "power3.out", delay: .12,
          clearProps: "transform,opacity,visibility",
          overwrite: "auto"
        }
      );
    });
  });

  root.querySelectorAll(":scope > [data-panel]").forEach((panel) => {
    panelObserver.observe(panel, { attributes: true, attributeFilter: ["class"] });
  });

  const nav = document.querySelector(".side-nav");
  nav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("focus", () => link.classList.add("is-motion-focused"));
    link.addEventListener("blur", () => link.classList.remove("is-motion-focused"));
  });

  if (typeof finePointer.addEventListener === "function") {
    finePointer.addEventListener("change", () => {
      if (!finePointer.matches) {
        gsap.set(tiltCards, { rotationX: 0, rotationY: 0 });
        gsap.set(magneticTargets, { x: 0, y: 0 });
      }
    });
  }
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
