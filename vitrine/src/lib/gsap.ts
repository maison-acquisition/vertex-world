/**
 * Point d'entrée unique pour GSAP dans l'app (règle du projet).
 * Toujours importer `gsap`, `useGSAP` et les plugins depuis "@/lib/gsap",
 * jamais depuis "gsap" directement : l'enregistrement des plugins se fait
 * ici, une seule fois, à l'identique sur toutes les pages.
 *
 * Ce module touche le navigateur : ne l'importer que depuis des composants
 * "use client" (ou via `import("@/lib/gsap")` dans un effet).
 */
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";

gsap.registerPlugin(useGSAP, MotionPathPlugin, ScrollTrigger, DrawSVGPlugin);

export { gsap, useGSAP, MotionPathPlugin, ScrollTrigger, DrawSVGPlugin };
