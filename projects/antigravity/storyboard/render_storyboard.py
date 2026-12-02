#!/usr/bin/env python3
"""Generate crisp studio-grade visual storyboard sheet (SVG -> 2400x1540 PNG)
for Google Antigravity 60fps Kinetic UI Motion film."""

import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
SVG_PATH = os.path.join(HERE, "antigravity-storyboard.svg")
PNG_PATH = os.path.join(HERE, "antigravity-storyboard.png")

SVG = """<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1540" viewBox="0 0 2400 1540">
  <defs>
    <linearGradient id="prismGrad" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#4285F4"/>
      <stop offset="35%" stop-color="#34A853"/>
      <stop offset="70%" stop-color="#FBBC05"/>
      <stop offset="100%" stop-color="#EA4335"/>
    </linearGradient>
    <linearGradient id="blueGlow" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1A73E8" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#4285F4" stop-opacity="0.03"/>
    </linearGradient>
    <linearGradient id="pillSheen" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="68%" stop-color="#38BDF8" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#1A73E8"/>
    </linearGradient>
    <linearGradient id="snowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#EEF3FB"/>
    </linearGradient>
    <linearGradient id="obsidianGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0D1017"/>
      <stop offset="100%" stop-color="#161C28"/>
    </linearGradient>
  </defs>

  <!-- Studio Drafting Sheet Canvas -->
  <rect width="2400" height="1540" fill="#F2F4F8"/>
  <!-- Subtle architectural dot/line drafting grid -->
  <g stroke="#E2E6EE" stroke-width="1">
    <line x1="0" y1="138" x2="2400" y2="138"/>
    <line x1="0" y1="1330" x2="2400" y2="1330"/>
  </g>

  <!-- HEADER BAR -->
  <rect x="0" y="0" width="2400" height="138" fill="#FFFFFF"/>
  <!-- Antigravity Prism Arch Emblem -->
  <path d="M 64 92 Q 86 28 108 92 L 96 92 Q 86 56 76 92 Z" fill="url(#prismGrad)"/>
  <text x="132" y="60" font-family="DejaVu Sans" font-weight="bold" font-size="30" fill="#121317">GOOGLE ANTIGRAVITY — 60FPS MOTION DESIGN STORYBOARD</text>
  <text x="132" y="96" font-family="DejaVu Sans" font-size="18" fill="#5A6170">Recommended Script #01: "LIFTOFF"  |  Duration: 22.0s (1,320 frames @ 60fps)  |  1920x1080  |  Style: kinetic-ui-motion  |  Audio: -14.2 LUFS</text>

  <!-- Palette & Easing Swatches on Top Right -->
  <g transform="translate(1700, 34)">
    <rect x="0" y="0" width="640" height="72" rx="14" fill="#F8F9FA" stroke="#E2E6EE" stroke-width="2"/>
    <circle cx="34" cy="36" r="14" fill="#F8F9FA" stroke="#CBD5E1" stroke-width="2"/>
    <circle cx="68" cy="36" r="14" fill="#111317"/>
    <circle cx="102" cy="36" r="14" fill="#1A73E8"/>
    <circle cx="136" cy="36" r="14" fill="url(#prismGrad)"/>
    <!-- Mini expoOut Bezier curve icon -->
    <rect x="164" y="16" width="40" height="40" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
    <path d="M 171 49 C 175 23 185 23 197 23" fill="none" stroke="#1A73E8" stroke-width="2.6"/>
    <text x="218" y="31" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="#121317">DUAL-WORLD PALETTE + 60FPS CURVE</text>
    <text x="218" y="53" font-family="DejaVu Sans Mono" font-size="13" fill="#45474D">expoOut (0.16, 1, 0.3, 1)  |  Snow &lt;-&gt; Obsidian</text>
  </g>

  <!-- ==================== ROW 1 (FRAMES 01, 02, 03) ==================== -->

  <!-- FRAME 01: 0.0 - 2.4s WEIGHTLESS HOOK -->
  <g transform="translate(64, 178)">
    <rect x="0" y="0" width="720" height="530" rx="20" fill="#FFFFFF" stroke="#DCE2EC" stroke-width="2"/>
    <!-- 16:9 Viewport (672 x 378) -->
    <rect x="24" y="24" width="672" height="378" rx="14" fill="url(#snowGrad)" stroke="#E2E8F0" stroke-width="2"/>
    <!-- Floating Antigravity blue dashes -->
    <g fill="#4285F4" opacity="0.65">
      <rect x="82" y="70" width="4" height="14" rx="2" transform="rotate(-18 82 70)"/>
      <rect x="148" y="112" width="4" height="12" rx="2" transform="rotate(14 148 112)"/>
      <rect x="590" y="84" width="4" height="14" rx="2" transform="rotate(-12 590 84)"/>
      <rect x="632" y="148" width="4" height="10" rx="2" transform="rotate(20 632 148)"/>
      <rect x="110" y="310" width="4" height="12" rx="2" transform="rotate(-10 110 310)"/>
      <rect x="560" y="295" width="4" height="14" rx="2" transform="rotate(16 560 295)"/>
    </g>
    <!-- Typography Hook -->
    <text x="360" y="182" text-anchor="middle" font-family="DejaVu Sans" font-size="38" fill="#45474D">Coding had</text>
    <text x="360" y="244" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="68" fill="#121317">gravity.</text>
    <!-- Director Motion Annotations (upward lift & morph to caret) -->
    <path d="M 480 236 C 535 210 555 155 540 118" fill="none" stroke="#1A73E8" stroke-width="3" stroke-dasharray="8 6"/>
    <polygon points="540,108 532,126 550,124" fill="#1A73E8"/>
    <rect x="556" y="102" width="112" height="30" rx="8" fill="#1A73E8"/>
    <text x="612" y="122" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#FFFFFF">LIFTS -&gt; | CARET</text>
    <!-- Badge -->
    <rect x="42" y="42" width="128" height="28" rx="14" fill="#121317"/>
    <text x="106" y="61" text-anchor="middle" font-family="DejaVu Sans Mono" font-weight="bold" font-size="13" fill="#FFFFFF">01  0.0-2.4s</text>
    <rect x="576" y="42" width="102" height="28" rx="14" fill="#E8F0FE"/>
    <text x="627" y="61" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#1A73E8">SNOW LIGHT</text>
    <!-- Footer Caption -->
    <text x="28" y="438" font-family="DejaVu Sans" font-weight="bold" font-size="20" fill="#121317">BEAT 1: WEIGHTLESS HOOK</text>
    <text x="28" y="468" font-family="DejaVu Sans" font-size="15" fill="#45474D">Word "gravity." drops with slight weight, then lifts upward with</text>
    <text x="28" y="490" font-family="DejaVu Sans" font-size="15" fill="#45474D">cobalt particles and collapses into a 2px blinking cursor caret.</text>
    <text x="28" y="516" font-family="DejaVu Sans Mono" font-size="13" fill="#1A73E8">SFX: Soft low thud -&gt; airy upward shimmer</text>
  </g>

  <!-- Morph Connector 1 -> 2 -->
  <g transform="translate(788, 360)">
    <line x1="0" y1="0" x2="42" y2="0" stroke="#1A73E8" stroke-width="4"/>
    <polygon points="48,0 34,-9 34,9" fill="#1A73E8"/>
    <text x="22" y="-14" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="11" fill="#1A73E8">MORPH</text>
  </g>

  <!-- FRAME 02: 2.4 - 6.0s CURSOR-TRACKED PROMPT -->
  <g transform="translate(840, 178)">
    <rect x="0" y="0" width="720" height="530" rx="20" fill="#FFFFFF" stroke="#DCE2EC" stroke-width="2"/>
    <rect x="24" y="24" width="672" height="378" rx="14" fill="#F8F9FA" stroke="#E2E8F0" stroke-width="2"/>
    <!-- Official Agent Manager Subtle Left Rail (from antigravity.google reference) -->
    <rect x="26" y="80" width="94" height="320" rx="8" fill="#FFFFFF" opacity="0.72"/>
    <text x="38" y="106" font-family="DejaVu Sans" font-weight="bold" font-size="10" fill="#64748B">Inbox</text>
    <text x="38" y="128" font-family="DejaVu Sans" font-size="10" fill="#94A3B8">Workspaces</text>
    <text x="38" y="150" font-family="DejaVu Sans" font-size="10" fill="#94A3B8">Playground</text>
    <text x="38" y="346" font-family="DejaVu Sans" font-size="10" fill="#94A3B8">Knowledge</text>
    <text x="38" y="368" font-family="DejaVu Sans" font-size="10" fill="#94A3B8">Browser</text>
    <!-- Official Agent Manager Prompt Bar -->
    <text x="405" y="146" text-anchor="middle" font-family="DejaVu Sans" font-size="19" fill="#45474D">Start new mission in  Agent Manager</text>
    <rect x="136" y="170" width="538" height="96" rx="22" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
    <text x="162" y="208" font-family="DejaVu Sans" font-size="20" fill="#121317">Build, test &amp; ship checkout flow</text>
    <rect x="482" y="187" width="3" height="28" fill="#1A73E8"/>
    <!-- Model picker chips -->
    <rect x="160" y="228" width="92" height="24" rx="12" fill="#EEF2F7"/>
    <text x="206" y="244" text-anchor="middle" font-family="DejaVu Sans" font-size="12" fill="#45474D">Planning v</text>
    <rect x="262" y="228" width="144" height="24" rx="12" fill="#E8F0FE"/>
    <text x="334" y="244" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#1A73E8">Gemini 3 Pro (High)</text>
    <!-- Send Button + Crisp Vector Up Arrow -->
    <circle cx="638" cy="218" r="24" fill="#121317"/>
    <line x1="638" y1="229" x2="638" y2="208" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
    <polyline points="630,216 638,207 646,216" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- macOS Arrow Cursor approaching -->
    <polygon points="648,232 648,264 657,256 664,268 670,265 663,252 674,252" fill="#121317" stroke="#FFFFFF" stroke-width="2"/>
    <!-- Camera Pan Tracking Arrow -->
    <line x1="120" y1="316" x2="540" y2="316" stroke="#EA4335" stroke-width="3" stroke-dasharray="10 6"/>
    <polygon points="550,316 534,308 534,324" fill="#EA4335"/>
    <text x="335" y="340" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#EA4335">CAM PAN TRACKS CARET + VELOCITY BLUR  |  CLICK 0.88x SQUASH</text>
    <!-- Badge -->
    <rect x="42" y="42" width="128" height="28" rx="14" fill="#121317"/>
    <text x="106" y="61" text-anchor="middle" font-family="DejaVu Sans Mono" font-weight="bold" font-size="13" fill="#FFFFFF">02  2.4-6.0s</text>
    <rect x="576" y="42" width="102" height="28" rx="14" fill="#E8F0FE"/>
    <text x="627" y="61" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#1A73E8">SNOW LIGHT</text>
    <!-- Footer Caption -->
    <text x="28" y="438" font-family="DejaVu Sans" font-weight="bold" font-size="20" fill="#121317">BEAT 2: CURSOR-TRACKED MISSION PROMPT</text>
    <text x="28" y="468" font-family="DejaVu Sans" font-size="15" fill="#45474D">Caret expands into frosted Agent Manager bar. Camera glides</text>
    <text x="28" y="490" font-family="DejaVu Sans" font-size="15" fill="#45474D">right tracking keystrokes; cursor hovers 3f &amp; presses Send.</text>
    <text x="28" y="516" font-family="DejaVu Sans Mono" font-size="13" fill="#1A73E8">SFX: Crisp mechanical typing + dry tactile click</text>
  </g>

  <!-- Morph Connector 2 -> 3 -->
  <g transform="translate(1564, 360)">
    <line x1="0" y1="0" x2="42" y2="0" stroke="#EA4335" stroke-width="4"/>
    <polygon points="48,0 34,-9 34,9" fill="#EA4335"/>
    <text x="22" y="-14" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="11" fill="#EA4335">FLIP</text>
  </g>

  <!-- FRAME 03: 6.0 - 9.8s 5 PARALLEL AGENTS (OBSIDIAN) -->
  <g transform="translate(1616, 178)">
    <rect x="0" y="0" width="720" height="530" rx="20" fill="#FFFFFF" stroke="#DCE2EC" stroke-width="2"/>
    <rect x="24" y="24" width="672" height="378" rx="14" fill="url(#obsidianGrad)"/>
    <!-- Radial Blue Glow -->
    <circle cx="360" cy="214" r="160" fill="url(#blueGlow)"/>
    <!-- 3-Frame Prism Edge Flash Indicator -->
    <rect x="24" y="24" width="672" height="6" rx="3" fill="url(#prismGrad)"/>
    <!-- Center Mission Control Headline -->
    <text x="360" y="128" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="30" fill="#FFFFFF">5 Agents. <tspan font-weight="normal" fill="#94A3B8">One Mission Control.</tspan></text>
    <!-- 5 Parallel Agent Glass Lanes -->
    <g transform="translate(56, 158)">
      <rect x="0" y="0" width="114" height="172" rx="14" fill="#1A2232" stroke="#38BDF8" stroke-width="2"/>
      <circle cx="24" cy="26" r="6" fill="#4ADE80"/>
      <text x="57" y="76" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="#FFFFFF">UI Agent</text>
      <rect x="16" y="102" width="82" height="8" rx="4" fill="#38BDF8" opacity="0.6"/>
      <rect x="16" y="120" width="60" height="8" rx="4" fill="#64748B" opacity="0.5"/>
      <text x="57" y="156" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="11" fill="#4ADE80">RUNNING</text>

      <rect x="124" y="-12" width="114" height="172" rx="14" fill="#1A2232" stroke="#60A5FA" stroke-width="2"/>
      <circle cx="148" cy="14" r="6" fill="#4ADE80"/>
      <text x="181" y="64" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="#FFFFFF">API Agent</text>
      <rect x="140" y="90" width="82" height="8" rx="4" fill="#60A5FA" opacity="0.6"/>
      <rect x="140" y="108" width="66" height="8" rx="4" fill="#64748B" opacity="0.5"/>
      <text x="181" y="144" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="11" fill="#4ADE80">RUNNING</text>

      <rect x="248" y="0" width="114" height="172" rx="14" fill="#1E293B" stroke="#4285F4" stroke-width="2.5"/>
      <circle cx="272" cy="26" r="6" fill="#FBBC05"/>
      <text x="305" y="76" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="#FFFFFF">Tests QA</text>
      <rect x="264" y="102" width="82" height="8" rx="4" fill="#FBBC05" opacity="0.7"/>
      <rect x="264" y="120" width="74" height="8" rx="4" fill="#64748B" opacity="0.5"/>
      <text x="305" y="156" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="11" fill="#FDE68A">VERIFYING</text>

      <rect x="372" y="-12" width="114" height="172" rx="14" fill="#1A2232" stroke="#34A853" stroke-width="2"/>
      <circle cx="396" cy="14" r="6" fill="#4ADE80"/>
      <text x="429" y="64" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="#FFFFFF">Browser</text>
      <rect x="388" y="90" width="82" height="8" rx="4" fill="#34A853" opacity="0.7"/>
      <rect x="388" y="108" width="54" height="8" rx="4" fill="#64748B" opacity="0.5"/>
      <text x="429" y="144" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="11" fill="#4ADE80">ACTUATING</text>

      <rect x="496" y="0" width="114" height="172" rx="14" fill="#1A2232" stroke="#A855F7" stroke-width="2"/>
      <circle cx="520" cy="26" r="6" fill="#4ADE80"/>
      <text x="553" y="76" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="#FFFFFF">Artifacts</text>
      <rect x="512" y="102" width="82" height="8" rx="4" fill="#A855F7" opacity="0.7"/>
      <rect x="512" y="120" width="68" height="8" rx="4" fill="#64748B" opacity="0.5"/>
      <text x="553" y="156" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="11" fill="#C4B5FD">STREAMING</text>
    </g>
    <!-- Badge -->
    <rect x="42" y="42" width="128" height="28" rx="14" fill="#FFFFFF"/>
    <text x="106" y="61" text-anchor="middle" font-family="DejaVu Sans Mono" font-weight="bold" font-size="13" fill="#121317">03  6.0-9.8s</text>
    <rect x="558" y="42" width="120" height="28" rx="14" fill="#1E293B"/>
    <text x="618" y="61" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#38BDF8">OBSIDIAN FLIP</text>
    <!-- Footer Caption -->
    <text x="28" y="438" font-family="DejaVu Sans" font-weight="bold" font-size="20" fill="#121317">BEAT 3: POLARITY FLIP -&gt; 5 PARALLEL AGENTS</text>
    <text x="28" y="468" font-family="DejaVu Sans" font-size="15" fill="#45474D">3-frame prism flash flips Snow -&gt; Obsidian IDE. Single prompt</text>
    <text x="28" y="490" font-family="DejaVu Sans" font-size="15" fill="#45474D">splits into 5 staggered floating glass agent lanes with spring pop.</text>
    <text x="28" y="516" font-family="DejaVu Sans Mono" font-size="13" fill="#1A73E8">SFX: Deep sub-drop + 5 staggered crystalline pops</text>
  </g>

  <!-- ==================== ROW 2 (FRAMES 04, 05, 06) ==================== -->

  <!-- FRAME 04: 9.8 - 14.4s 3-SURFACE Z-DEPTH DIVE -->
  <g transform="translate(64, 756)">
    <rect x="0" y="0" width="720" height="530" rx="20" fill="#FFFFFF" stroke="#DCE2EC" stroke-width="2"/>
    <rect x="24" y="24" width="672" height="378" rx="14" fill="url(#obsidianGrad)"/>
    <!-- 3 Z-Depth Staggered Frosted Glass Windows -->
    <!-- Pane 1: Editor -->
    <rect x="56" y="96" width="218" height="226" rx="14" fill="#161D2B" stroke="#4285F4" stroke-width="2"/>
    <text x="74" y="124" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="#7DD3FC">01  EDITOR</text>
    <text x="74" y="156" font-family="DejaVu Sans Mono" font-size="12" fill="#93C5FD">export async function</text>
    <text x="74" y="178" font-family="DejaVu Sans Mono" font-size="12" fill="#86EFAC">  checkoutFlow(cart) {</text>
    <text x="74" y="200" font-family="DejaVu Sans Mono" font-size="12" fill="#FDE68A">  await verifyPay();</text>
    <text x="74" y="222" font-family="DejaVu Sans Mono" font-size="12" fill="#E2E8F0">  return status(200);</text>
    <text x="74" y="244" font-family="DejaVu Sans Mono" font-size="12" fill="#86EFAC">}</text>

    <!-- Pane 2: Terminal -->
    <rect x="252" y="126" width="218" height="214" rx="14" fill="#111827" stroke="#34A853" stroke-width="2"/>
    <text x="270" y="154" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="#4ADE80">02  TERMINAL</text>
    <text x="270" y="186" font-family="DejaVu Sans Mono" font-size="12" fill="#94A3B8">$ npm run dev</text>
    <text x="270" y="210" font-family="DejaVu Sans Mono" font-size="12" fill="#4ADE80">OK localhost:3000</text>
    <text x="270" y="234" font-family="DejaVu Sans Mono" font-size="12" fill="#94A3B8">$ vitest run</text>
    <text x="270" y="258" font-family="DejaVu Sans Mono" font-size="12" fill="#4ADE80">PASS 12/12 specs</text>

    <!-- Pane 3: Built-In Chromium Browser -->
    <rect x="448" y="96" width="218" height="236" rx="14" fill="#1E293B" stroke="#FBBC05" stroke-width="2.5"/>
    <text x="466" y="124" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="#FDE68A">03  BROWSER QA</text>
    <rect x="466" y="142" width="182" height="126" rx="10" fill="#F8F9FA"/>
    <rect x="484" y="164" width="146" height="18" rx="6" fill="#CBD5E1"/>
    <rect x="484" y="196" width="104" height="14" rx="5" fill="#E2E8F0"/>
    <rect x="484" y="226" width="110" height="28" rx="14" fill="#1A73E8"/>
    <text x="539" y="245" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="11" fill="#FFFFFF">Pay Now</text>
    <!-- Viewport Capture Reticle -->
    <rect x="462" y="138" width="190" height="134" rx="10" fill="none" stroke="#38BDF8" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="557" y="302" text-anchor="middle" font-family="DejaVu Sans Mono" font-size="11" fill="#38BDF8">SCREENSHOT CAPTURED</text>

    <!-- Camera Z-Dive Arrow -->
    <line x1="90" y1="364" x2="620" y2="364" stroke="#38BDF8" stroke-width="3" stroke-dasharray="10 6"/>
    <polygon points="632,364 614,355 614,373" fill="#38BDF8"/>
    <text x="360" y="388" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#38BDF8">CONTINUOUS 60FPS Z-DEPTH CAMERA GLIDE ACROSS 3 SURFACES</text>

    <!-- Badge -->
    <rect x="42" y="42" width="136" height="28" rx="14" fill="#FFFFFF"/>
    <text x="110" y="61" text-anchor="middle" font-family="DejaVu Sans Mono" font-weight="bold" font-size="13" fill="#121317">04  9.8-14.6s</text>
    <rect x="558" y="42" width="120" height="28" rx="14" fill="#1E293B"/>
    <text x="618" y="61" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#38BDF8">3D Z-DEPTH</text>
    <!-- Footer Caption -->
    <text x="28" y="438" font-family="DejaVu Sans" font-weight="bold" font-size="20" fill="#121317">BEAT 4: THREE-SURFACE DIVE (EDITOR -&gt; BROWSER)</text>
    <text x="28" y="468" font-family="DejaVu Sans" font-size="15" fill="#45474D">Camera glides through glowing Editor code, Terminal test pass,</text>
    <text x="28" y="490" font-family="DejaVu Sans" font-size="15" fill="#45474D">and built-in Chrome clicking live UI + snapping viewport proof.</text>
    <text x="28" y="516" font-family="DejaVu Sans Mono" font-size="13" fill="#1A73E8">SFX: Airy whip -&gt; code ticks -&gt; crisp camera shutter</text>
  </g>

  <!-- Morph Connector 4 -> 5 -->
  <g transform="translate(788, 938)">
    <line x1="0" y1="0" x2="42" y2="0" stroke="#1A73E8" stroke-width="4"/>
    <polygon points="48,0 34,-9 34,9" fill="#1A73E8"/>
    <text x="22" y="-14" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="11" fill="#1A73E8">PULL</text>
  </g>

  <!-- FRAME 05: 14.4 - 18.8s VERIFIABLE ARTIFACTS -->
  <g transform="translate(840, 756)">
    <rect x="0" y="0" width="720" height="530" rx="20" fill="#FFFFFF" stroke="#DCE2EC" stroke-width="2"/>
    <rect x="24" y="24" width="672" height="378" rx="14" fill="#0B0E14"/>
    <circle cx="360" cy="200" r="175" fill="url(#blueGlow)"/>
    <!-- Floating Artifact Proof Card -->
    <rect x="136" y="88" width="448" height="162" rx="18" fill="#151C2A" stroke="#38BDF8" stroke-width="2"/>
    <text x="164" y="122" font-family="DejaVu Sans" font-weight="bold" font-size="17" fill="#FFFFFF">Verified Artifacts</text>
    <rect x="466" y="102" width="98" height="26" rx="13" fill="#064E3B"/>
    <text x="515" y="120" text-anchor="middle" font-family="DejaVu Sans Mono" font-weight="bold" font-size="12" fill="#4ADE80">TRUSTED</text>
    <text x="164" y="156" font-family="DejaVu Sans" font-size="15" fill="#CBD5E1">[x]  Implementation Plan &amp; Diff Review</text>
    <text x="164" y="186" font-family="DejaVu Sans" font-size="15" fill="#CBD5E1">[x]  12 / 12 Automated Tests Passed</text>
    <text x="164" y="216" font-family="DejaVu Sans" font-size="15" fill="#CBD5E1">[x]  Browser Walkthrough &amp; Viewport Proof</text>
    <!-- Brushed Specular Metallic Progress Pill (edita.visuals inspired) -->
    <rect x="108" y="276" width="504" height="68" rx="34" fill="#161D2A" stroke="#475569" stroke-width="2"/>
    <rect x="114" y="282" width="492" height="56" rx="28" fill="url(#pillSheen)"/>
    <text x="330" y="317" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="22" fill="#FFFFFF">Artifacts Verified</text>
    <text x="564" y="318" text-anchor="end" font-family="DejaVu Sans Mono" font-weight="bold" font-size="24" fill="#FFFFFF">100%</text>
    <!-- Badge -->
    <rect x="42" y="42" width="144" height="28" rx="14" fill="#FFFFFF"/>
    <text x="114" y="61" text-anchor="middle" font-family="DejaVu Sans Mono" font-weight="bold" font-size="13" fill="#121317">05  14.6-18.4s</text>
    <rect x="558" y="42" width="120" height="28" rx="14" fill="#1E293B"/>
    <text x="618" y="61" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#38BDF8">DARK GLASS</text>
    <!-- Footer Caption -->
    <text x="28" y="438" font-family="DejaVu Sans" font-weight="bold" font-size="20" fill="#121317">BEAT 5: VERIFIABLE ARTIFACTS &amp; 100% PILL</text>
    <text x="28" y="468" font-family="DejaVu Sans" font-size="15" fill="#45474D">Browser capture pulls back into structured Artifact proof card;</text>
    <text x="28" y="490" font-family="DejaVu Sans" font-size="15" fill="#45474D">metallic dark-glass pill sweeps 0% -&gt; 100% with specular sheen.</text>
    <text x="28" y="516" font-family="DejaVu Sans Mono" font-size="13" fill="#1A73E8">SFX: Glass whoosh + crystalline verification chime</text>
  </g>

  <!-- Morph Connector 5 -> 6 -->
  <g transform="translate(1564, 938)">
    <line x1="0" y1="0" x2="42" y2="0" stroke="#34A853" stroke-width="4"/>
    <polygon points="48,0 34,-9 34,9" fill="#34A853"/>
    <text x="22" y="-14" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="11" fill="#34A853">BLOOM</text>
  </g>

  <!-- FRAME 06: 18.8 - 23.5s LIFTOFF BRAND OUTRO -->
  <g transform="translate(1616, 756)">
    <rect x="0" y="0" width="720" height="530" rx="20" fill="#FFFFFF" stroke="#DCE2EC" stroke-width="2"/>
    <rect x="24" y="24" width="672" height="378" rx="14" fill="url(#snowGrad)" stroke="#E2E8F0" stroke-width="2"/>
    <!-- Upward Antigravity Blue Dashes -->
    <g fill="#4285F4" opacity="0.7">
      <rect x="92" y="96" width="4" height="14" rx="2" transform="rotate(-14 92 96)"/>
      <rect x="164" y="270" width="4" height="14" rx="2" transform="rotate(12 164 270)"/>
      <rect x="576" y="114" width="4" height="14" rx="2" transform="rotate(18 576 114)"/>
      <rect x="614" y="244" width="4" height="12" rx="2" transform="rotate(-15 614 244)"/>
    </g>
    <!-- Iconic Prism A Arch Mark -->
    <path d="M 332 146 Q 360 72 388 146 L 372 146 Q 360 104 348 146 Z" fill="url(#prismGrad)"/>
    <text x="360" y="218" text-anchor="middle" font-family="DejaVu Sans" font-size="44" fill="#121317">Experience <tspan font-weight="bold" fill="#1A73E8">liftoff.</tspan></text>
    <text x="360" y="262" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="22" fill="#45474D">Google Antigravity</text>
    <!-- Surface Pills (App, CLI, IDEs, SDK) -->
    <g transform="translate(184, 294)">
      <rect x="0" y="0" width="76" height="32" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="38" y="21" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#121317">App</text>
      <rect x="92" y="0" width="76" height="32" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="130" y="21" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#121317">CLI</text>
      <rect x="184" y="0" width="76" height="32" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="222" y="21" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#121317">IDEs</text>
      <rect x="276" y="0" width="76" height="32" rx="16" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>
      <text x="314" y="21" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#121317">SDK</text>
    </g>
    <!-- Badge -->
    <rect x="42" y="42" width="144" height="28" rx="14" fill="#121317"/>
    <text x="114" y="61" text-anchor="middle" font-family="DejaVu Sans Mono" font-weight="bold" font-size="13" fill="#FFFFFF">06  18.4-22.0s</text>
    <rect x="576" y="42" width="102" height="28" rx="14" fill="#E8F0FE"/>
    <text x="627" y="61" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#1A73E8">SNOW BLOOM</text>
    <!-- Footer Caption -->
    <text x="28" y="438" font-family="DejaVu Sans" font-weight="bold" font-size="20" fill="#121317">BEAT 6: LIFTOFF BRAND OUTRO</text>
    <text x="28" y="468" font-family="DejaVu Sans" font-size="15" fill="#45474D">Glass pill folds into Google Antigravity prism A arch on Snow</text>
    <text x="28" y="490" font-family="DejaVu Sans" font-size="15" fill="#45474D">canvas with rising particles &amp; official ecosystem pill strip.</text>
    <text x="28" y="516" font-family="DejaVu Sans Mono" font-size="13" fill="#1A73E8">SFX: Warm resonant lift chord -&gt; clean silence tail</text>
  </g>

  <!-- ==================== MASTER 60FPS TIMELINE & AUDIO STRIP ==================== -->
  <rect x="0" y="1330" width="2400" height="210" fill="#FFFFFF"/>
  <text x="64" y="1370" font-family="DejaVu Sans" font-weight="bold" font-size="17" fill="#121317">MASTER 60FPS CONTINUITY &amp; SOUND TIMELINE (22.0s  |  1,320 FRAMES  |  -14.2 LUFS)</text>

  <!-- Polarity & Beat Bars -->
  <g transform="translate(64, 1392)">
    <rect x="0" y="0" width="246" height="44" rx="10" fill="#EEF3FB" stroke="#93C5FD" stroke-width="2"/>
    <text x="123" y="27" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#121317">01 HOOK (2.4s)</text>

    <rect x="256" y="0" width="368" height="44" rx="10" fill="#E8F0FE" stroke="#1A73E8" stroke-width="2"/>
    <text x="440" y="27" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#1A73E8">02 PROMPT + CLICK (3.6s)</text>

    <rect x="634" y="0" width="388" height="44" rx="10" fill="#111827" stroke="#38BDF8" stroke-width="2"/>
    <text x="828" y="27" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#FFFFFF">03 5 PARALLEL AGENTS (3.8s)</text>

    <rect x="1032" y="0" width="490" height="44" rx="10" fill="#0F172A" stroke="#4ADE80" stroke-width="2"/>
    <text x="1277" y="27" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#4ADE80">04 EDITOR -&gt; TERMINAL -&gt; BROWSER (4.8s)</text>

    <rect x="1532" y="0" width="382" height="44" rx="10" fill="#161D2A" stroke="#A855F7" stroke-width="2"/>
    <text x="1723" y="27" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#E2E8F0">05 ARTIFACTS 100% PILL (3.8s)</text>

    <rect x="1924" y="0" width="348" height="44" rx="10" fill="#EEF3FB" stroke="#1A73E8" stroke-width="2"/>
    <text x="2098" y="27" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="13" fill="#1A73E8">06 LIFTOFF OUTRO (3.6s)</text>
  </g>

  <!-- Tactile SFX Timeline Track -->
  <g transform="translate(64, 1456)">
    <rect x="0" y="0" width="2272" height="44" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
    <text x="18" y="27" font-family="DejaVu Sans Mono" font-weight="bold" font-size="13" fill="#475569">SFX TRACK:</text>
    <text x="132" y="27" font-family="DejaVu Sans Mono" font-size="13" fill="#1A73E8">[Thud+Lift]</text>
    <text x="330" y="27" font-family="DejaVu Sans Mono" font-size="13" fill="#1A73E8">[Keys......] [CLICK]</text>
    <text x="625" y="27" font-family="DejaVu Sans Mono" font-size="13" fill="#EA4335">[SUB-DROP] [5x Pops]</text>
    <text x="1030" y="27" font-family="DejaVu Sans Mono" font-size="13" fill="#059669">[Air Whip] [Code Ticks] [SHUTTER]</text>
    <text x="1505" y="27" font-family="DejaVu Sans Mono" font-size="13" fill="#7C3AED">[Glass Whoosh] [100% Chime]</text>
    <text x="1930" y="27" font-family="DejaVu Sans Mono" font-size="13" fill="#1A73E8">[Warm Liftoff Chord]</text>
  </g>
</svg>
"""

import sys
if "/tmp/cloner-py" not in sys.path:
    sys.path.insert(0, "/tmp/cloner-py")
import resvg_py

with open(SVG_PATH, "w") as f:
    f.write(SVG)

png_bytes = resvg_py.svg_to_bytes(
    svg_string=SVG,
    font_dirs=["/usr/share/fonts/truetype/dejavu"],
    width=2400,
    height=1540,
)
with open(PNG_PATH, "wb") as f:
    f.write(png_bytes)
print("Rendered storyboard PNG:", PNG_PATH, os.path.getsize(PNG_PATH), "bytes")
