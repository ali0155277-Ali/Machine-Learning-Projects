// ═══════════════════════════════════════════════════════════
//  Antgravrity — Dynamic Animated Canvas Background
//  Features:
//    • 5-Color palette cycling every 5s (Blue→Purple→Green→Orange→Cyan)
//    • Floating data particles drifting across canvas
//    • Pulsing network data-flow lines
//    • CSS variable injection for live color updates on all UI elements
// ═══════════════════════════════════════════════════════════

(function () {
    'use strict';

    // ── Color Palette ──────────────────────────────────────
    const PALETTE = [
        { name: 'Cyber Blue',      hex: '#00c8ff', rgb: [0,   200, 255], hex2: '#0055ff', rgb2: [0,  85, 255]  },
        { name: 'Electric Purple', hex: '#bf5fff', rgb: [191,  95, 255], hex2: '#7700ff', rgb2: [119, 0, 255]  },
        { name: 'Data Green',      hex: '#00ff88', rgb: [0,   255, 136], hex2: '#00cc44', rgb2: [0,  204, 68]   },
        { name: 'Energy Orange',   hex: '#ff8c00', rgb: [255, 140,   0], hex2: '#ff4400', rgb2: [255, 68, 0]   },
        { name: 'Aqua Cyan',       hex: '#00ffe0', rgb: [0,   255, 224], hex2: '#00aacc', rgb2: [0,  170, 204] },
    ];

    const CYCLE_DURATION = 5000; // ms per color
    const TRANSITION_MS  = 2200; // overlap for smooth blend

    // ── Canvas Setup ───────────────────────────────────────
    const canvas = document.getElementById('bgCanvas');
    const ctx    = canvas.getContext('2d');

    function resize() {
        canvas.width  = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', () => { resize(); initParticles(); });

    // ── Color State ────────────────────────────────────────
    let colorIndex  = 0;
    let cycleStart  = performance.now();
    let transiting  = false;

    function lerp(a, b, t) { return a + (b - a) * t; }
    function lerpRGB(c1, c2, t) {
        return [
            Math.round(lerp(c1[0], c2[0], t)),
            Math.round(lerp(c1[1], c2[1], t)),
            Math.round(lerp(c1[2], c2[2], t)),
        ];
    }
    function toHex(rgb) {
        return '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
    }
    function toRGBStr(rgb) { return rgb.join(','); }

    // ── CSS Variable Injector ──────────────────────────────
    const root = document.documentElement;

    function applyCSSColors(col1, col2, t) {
        const accent    = lerpRGB(col1.rgb,  col2.rgb,  t);
        const accent2   = lerpRGB(col1.rgb2, col2.rgb2, t);
        const accentHex = toHex(accent);
        const a2Hex     = toHex(accent2);
        const aStr      = toRGBStr(accent);
        const a2Str     = toRGBStr(accent2);

        root.style.setProperty('--accent',       accentHex);
        root.style.setProperty('--accent-rgb',   aStr);
        root.style.setProperty('--accent-glow',  `rgba(${aStr}, 0.38)`);
        root.style.setProperty('--accent-bright', toHex(lerpRGB(accent, [255,255,255], 0.2)));
        root.style.setProperty('--accent2',       a2Hex);
        root.style.setProperty('--accent2-glow',  `rgba(${a2Str}, 0.28)`);
        root.style.setProperty('--border',        `rgba(${aStr}, 0.20)`);
        root.style.setProperty('--border-hover',  `rgba(${aStr}, 0.55)`);
    }

    // ── Color Glow Overlay ────────────────────────────────
    const glowEl = document.getElementById('colorGlow');

    function updateGlow(col1, col2, t) {
        const accent  = lerpRGB(col1.rgb, col2.rgb, t);
        const accent2 = lerpRGB(col1.rgb2, col2.rgb2, t);
        const a  = toRGBStr(accent);
        const a2 = toRGBStr(accent2);
        if (glowEl) {
            glowEl.style.background = `
                radial-gradient(ellipse at 25% 35%, rgba(${a}, 0.12) 0%, transparent 55%),
                radial-gradient(ellipse at 75% 65%, rgba(${a2}, 0.09) 0%, transparent 52%),
                radial-gradient(ellipse at 50% 10%, rgba(${a}, 0.07) 0%, transparent 45%)
            `;
        }
    }

    // ── Particles ─────────────────────────────────────────
    const PARTICLE_COUNT = 90;
    const particles = [];

    function randBetween(a, b) { return a + Math.random() * (b - a); }

    function createParticle(forced) {
        return {
            x:     forced ? randBetween(0, canvas.width) : Math.random() < 0.5 ? -10 : canvas.width + 10,
            y:     randBetween(0, canvas.height),
            vx:    randBetween(-0.55, 0.55),
            vy:    randBetween(-0.40, 0.40),
            size:  randBetween(1.2, 3.2),
            alpha: randBetween(0.35, 0.85),
            pulse: randBetween(0, Math.PI * 2),
            speed: randBetween(0.01, 0.025),
            life:  1,
        };
    }

    function initParticles() {
        particles.length = 0;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
            particles.push(createParticle(true));
        }
    }
    initParticles();

    // ── Data Lines (network connections) ─────────────────
    const LINE_NODES = 28;
    const nodes = [];

    function createNode() {
        return {
            x:   randBetween(0, canvas.width),
            y:   randBetween(0, canvas.height),
            vx:  randBetween(-0.30, 0.30),
            vy:  randBetween(-0.25, 0.25),
            size: randBetween(2, 5),
            pulse: randBetween(0, Math.PI * 2),
        };
    }

    function initNodes() {
        nodes.length = 0;
        for (let i = 0; i < LINE_NODES; i++) {
            nodes.push(createNode());
        }
    }
    initNodes();

    const MAX_DIST = 200;

    // ── Data Pulse Packets (moving dots along lines) ──────
    const pulsePackets = [];
    const MAX_PACKETS  = 25;

    function spawnPacket(n1, n2) {
        if (pulsePackets.length >= MAX_PACKETS) return;
        pulsePackets.push({ n1, n2, t: 0, speed: randBetween(0.004, 0.012) });
    }

    // ── Main Animation Loop ───────────────────────────────
    let lastSpawn = 0;

    function tick(now) {
        requestAnimationFrame(tick);

        const elapsed = now - cycleStart;
        const phase   = (elapsed % CYCLE_DURATION) / CYCLE_DURATION; // 0→1
        const nextIdx = (colorIndex + 1) % PALETTE.length;

        // Start transition in last 40% of cycle
        const transPhase = phase > 0.60 ? (phase - 0.60) / 0.40 : 0;
        const eased = transPhase < 0.5
            ? 2 * transPhase * transPhase
            : 1 - Math.pow(-2 * transPhase + 2, 2) / 2;

        applyCSSColors(PALETTE[colorIndex], PALETTE[nextIdx], eased);
        updateGlow(PALETTE[colorIndex], PALETTE[nextIdx], eased);

        // Advance color index
        if (phase >= 1 - 0.001) {
            colorIndex = nextIdx;
            cycleStart = now;
        }

        // Current interpolated color for canvas drawing
        const cRGB  = lerpRGB(PALETTE[colorIndex].rgb,  PALETTE[nextIdx].rgb,  eased);
        const c2RGB = lerpRGB(PALETTE[colorIndex].rgb2, PALETTE[nextIdx].rgb2, eased);

        // ── Clear Canvas ──
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // ── Draw Network Lines ──
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const dx = nodes[j].x - nodes[i].x;
                const dy = nodes[j].y - nodes[i].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < MAX_DIST) {
                    const alpha = (1 - dist / MAX_DIST) * 0.32;
                    const pulse = Math.sin(now * 0.0015 + nodes[i].pulse) * 0.5 + 0.5;
                    const a     = alpha * (0.6 + 0.4 * pulse);

                    const grad = ctx.createLinearGradient(nodes[i].x, nodes[i].y, nodes[j].x, nodes[j].y);
                    grad.addColorStop(0,   `rgba(${cRGB.join(',')}, ${a})`);
                    grad.addColorStop(0.5, `rgba(${c2RGB.join(',')}, ${a * 0.7})`);
                    grad.addColorStop(1,   `rgba(${cRGB.join(',')}, ${a})`);

                    ctx.beginPath();
                    ctx.moveTo(nodes[i].x, nodes[i].y);
                    ctx.lineTo(nodes[j].x, nodes[j].y);
                    ctx.strokeStyle = grad;
                    ctx.lineWidth   = 0.9 + pulse * 0.7;
                    ctx.stroke();

                    // Occasionally spawn a data packet
                    if (now - lastSpawn > 600 && Math.random() < 0.004) {
                        spawnPacket(i, j);
                        lastSpawn = now;
                    }
                }
            }
        }

        // ── Draw Node Dots ──
        for (const n of nodes) {
            n.x += n.vx; n.y += n.vy;
            if (n.x < -20) n.x = canvas.width + 20;
            if (n.x > canvas.width + 20) n.x = -20;
            if (n.y < -20) n.y = canvas.height + 20;
            if (n.y > canvas.height + 20) n.y = -20;
            n.pulse += 0.02;

            const pv  = Math.sin(n.pulse) * 0.5 + 0.5;
            const r   = n.size * (0.8 + 0.4 * pv);
            const grd = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 4);
            grd.addColorStop(0,   `rgba(${cRGB.join(',')}, ${0.55 + 0.3 * pv})`);
            grd.addColorStop(0.5, `rgba(${cRGB.join(',')}, ${0.20 * pv})`);
            grd.addColorStop(1,   `rgba(${cRGB.join(',')}, 0)`);

            ctx.beginPath();
            ctx.arc(n.x, n.y, r * 4, 0, Math.PI * 2);
            ctx.fillStyle = grd;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${cRGB.join(',')}, ${0.7 + 0.3 * pv})`;
            ctx.fill();
        }

        // ── Draw Pulse Packets ──
        for (let k = pulsePackets.length - 1; k >= 0; k--) {
            const pk = pulsePackets[k];
            pk.t += pk.speed;
            if (pk.t > 1) { pulsePackets.splice(k, 1); continue; }

            const n1 = nodes[pk.n1], n2 = nodes[pk.n2];
            const px = n1.x + (n2.x - n1.x) * pk.t;
            const py = n1.y + (n2.y - n1.y) * pk.t;

            const pg = ctx.createRadialGradient(px, py, 0, px, py, 8);
            pg.addColorStop(0,   `rgba(255, 255, 255, 0.90)`);
            pg.addColorStop(0.3, `rgba(${cRGB.join(',')}, 0.75)`);
            pg.addColorStop(1,   `rgba(${cRGB.join(',')}, 0)`);
            ctx.beginPath();
            ctx.arc(px, py, 8, 0, Math.PI * 2);
            ctx.fillStyle = pg;
            ctx.fill();
        }

        // ── Draw Floating Data Particles ──
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x     += p.vx;
            p.y     += p.vy;
            p.pulse += p.speed;

            const pv    = Math.sin(p.pulse) * 0.5 + 0.5;
            const alpha = p.alpha * (0.65 + 0.35 * pv);

            // Respawn if out of bounds
            if (p.x < -20 || p.x > canvas.width + 20 || p.y < -20 || p.y > canvas.height + 20) {
                particles[i] = createParticle(false);
                continue;
            }

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (0.8 + 0.4 * pv), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${cRGB.join(',')}, ${alpha})`;
            ctx.shadowBlur  = 8;
            ctx.shadowColor = `rgba(${cRGB.join(',')}, ${alpha * 0.6})`;
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }

    requestAnimationFrame(tick);

    // ── Apply initial colors immediately ─────────────────
    applyCSSColors(PALETTE[0], PALETTE[1], 0);
    updateGlow(PALETTE[0], PALETTE[1], 0);

})();
