// Interactive "regenerative history" framework (after Varholick 2025, Dev Dyn, Fig. 4).
// Hover, focus or tap a circle, an arrow, or a project to see what the lab asks there.
// All wording lives in NODES / EDGES / LOOPS / PROJECTS below: edit text there.
(function () {
    'use strict';
    var root = document.getElementById('framework');
    if (!root) return;
    var svg = root.querySelector('svg');
    var panel = root.querySelector('.fw-panel');
    var NS = 'http://www.w3.org/2000/svg';

    // ---- Content -----------------------------------------------------------
    var NODES = {
        anatomy: {
            label: ['Anatomy'], x: 320, y: 100, r: 78,
            kicker: 'Structural regeneration',
            title: 'How well does the tissue rebuild?',
            body: 'While regeneration often recovers anatomy, the quality of anatomical regeneration is often variable. We measure this variability and how different parts of the system alter this variability.',
            q: 'What factors affect the quality of structural recovery, independent of scarring?'
        },
        behavior: {
            label: ['Behavior'], x: 320, y: 300, r: 64,
            kicker: 'Behavioral recovery',
            title: 'Do animal behaviors return?',
            body: 'An injury instantly changes sensorimotor behaviors. We follow the recovery of these behaviors throughout regeneration. We also see behavior as an active agent in the regenerative process; how an animal uses the regenerating tissue may change how it rebuilds.',
            q: 'Which behaviors help or hinder regeneration, and when?'
        },
        environment: {
            label: ['Environment'], x: 128, y: 448, r: 62,
            time: true, // also light up the "time to regenerate" arrow
            kicker: 'Physical, social, developmental',
            title: 'What\u2019s the environment of the regenerating animal?',
            body: 'Temperature, housing, social groups, stress, etc. can all interact with the process of healing. But their specific role in regeneration is currently understudied.',
            q: 'Can enriched environments increase neuroplasticity and improve structural and behavioral recovery?'
        },
        neuro: {
            label: ['Neuro-', 'plasticity'], x: 512, y: 448, r: 72,
            kicker: 'Nerves and brain',
            title: 'How does the nervous system rewire?',
            body: 'After tissue injury, transected peripheral nerves have to find their targets and the brain must reconnect with the regenerated tissue and likely compensate while it is regenerating. We study how nerves regenerate and how the brain responds to peripheral nerve injury and recovery.',
            q: 'Does the brain compensate for the loss of tissue while the tissue is regenerating?'
        }
    };

    // Two-way arrows between circles: the "vertical coactions" across levels.
    var EDGES = [
        { a: 'anatomy', b: 'behavior',
          title: 'Anatomy ⇄ Behavior',
          body: 'Regrown tissue makes behavior possible again, and behavior loads and stimulates the tissue while it regrows. In newts, forced walking after limb amputation delayed regeneration.',
          q: 'Does using an injured part help or hurt what regrows?' },
        { a: 'anatomy', b: 'neuro',
          title: 'Anatomy ⇄ Neuroplasticity',
          body: 'Nerves are part of the regenerating tissue and also instruct it. Their return connects the new tissue to the brain.',
          q: 'Do regenerating nerves find their original targets, and does the brain’s map of the body rebuild with them?' },
        { a: 'anatomy', b: 'environment',
          title: 'Anatomy ⇄ Environment',
          body: 'Stress, age and housing change how fast and how completely tissue regenerates. Older spiny mice regenerate ear wounds more slowly and less evenly than young ones.',
          q: 'Which features of an animal’s world decide between regeneration and scar?' },
        { a: 'behavior', b: 'neuro',
          title: 'Behavior ⇄ Neuroplasticity',
          body: 'Recovered behavior can mean restored circuits, or a brain that has learned to work around the injury. Those are very different outcomes that can look alike.',
          q: 'Is recovery true restoration or learned compensation?' },
        { a: 'behavior', b: 'environment',
          title: 'Behavior ⇄ Environment',
          body: 'Developmental psychobiology sorts experiences into those that induce, facilitate or maintain a behavior. The same logic can guide rehabilitation during regeneration.',
          q: 'Can rehabilitation be timed to the stages of regeneration?' },
        { a: 'neuro', b: 'environment',
          title: 'Neuroplasticity ⇄ Environment',
          body: 'Experience shapes the developing brain. Healing may reopen some of that sensitivity.',
          q: 'Does experience during healing change how the brain rewires?' }
    ];

    // Self-loops: interactions within one level (cell ⇄ cell, tissue ⇄ tissue).
    var LOOPS = {
        anatomy: { angle: -40, title: 'Tissue ⇄ tissue',
            body: 'Skin, nerve, muscle and hair follicle rebuild together. Repair in one tissue may instruct repair in its neighbors.',
            q: 'Is there a shared, cross-tissue program for healing without scar?' },
        behavior: { angle: 90, title: 'Behavior ⇄ behavior',
            body: 'One recovered behavior can scaffold the next, the way crawling scaffolds walking in infants.',
            q: 'Does recovery follow a developmental sequence?' },
        environment: { angle: 200, title: 'Environment ⇄ environment',
            body: 'Social groups, housing and season interact: the effect of one depends on the others.',
            q: 'Which combinations of conditions matter most?' },
        neuro: { angle: -20, title: 'Circuit ⇄ circuit',
            body: 'Changes in one sensory circuit ripple into connected circuits and brain regions.',
            q: 'How far does rewiring spread from the injured pathway?' }
    };

    var PROJECTS = [
        { id: 'p-sensory', name: 'Sensory nerve repair',
          body: 'After injury to the whisker pad or limb, do sensory nerves regrow to the correct targets, does the brain reconnect and adapt, and does touch sensation return?',
          nodes: ['anatomy', 'neuro', 'behavior'], edges: ['anatomy-neuro', 'behavior-neuro'] },
        { id: 'p-cross', name: 'Cross-tissue mechanisms of regeneration',
          body: 'Is there a shared mechanism across tissues that triggers skin, nerve, muscle, and follicles to regenerate without fibrosis?',
          nodes: ['anatomy', 'environment'], edges: ['anatomy-environment'], loops: ['anatomy'] },
        { id: 'p-function', name: 'Functional recovery and neuroplasticity',
          body: 'When behavior returns after injury, is it restoration or compensation, and how does experience during healing shape the outcome?',
          nodes: ['behavior', 'neuro', 'environment'], edges: ['behavior-neuro', 'behavior-environment', 'neuro-environment'] }
    ];

    var TIME = { title: 'Time to regenerate',
        body: 'The role of each circle may grow or shrink across healing. We study how these changes over time shape regeneration.',
        q: 'When are the critical periods where an intervention has the most impact?' };

    // ---- Drawing -----------------------------------------------------------
    function el(name, attrs, parent) {
        var e = document.createElementNS(NS, name);
        for (var k in attrs) e.setAttribute(k, attrs[k]);
        if (parent) parent.appendChild(e);
        return e;
    }
    function rad(d) { return d * Math.PI / 180; }

    var gEdges = el('g', { 'class': 'fw-edges' }, svg);
    var gLoops = el('g', { 'class': 'fw-loops' }, svg);
    var gNodes = el('g', { 'class': 'fw-nodes' }, svg);

    EDGES.forEach(function (e) {
        var A = NODES[e.a], B = NODES[e.b];
        var dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), ux = dx / d, uy = dy / d;
        var x1 = A.x + ux * (A.r + 10), y1 = A.y + uy * (A.r + 10);
        var x2 = B.x - ux * (B.r + 10), y2 = B.y - uy * (B.r + 10);
        e.id = e.a + '-' + e.b;
        var g = el('g', { 'class': 'fw-edge', 'data-key': 'edge:' + e.id, tabindex: 0, role: 'button', 'aria-label': e.title }, gEdges);
        el('line', { x1: x1, y1: y1, x2: x2, y2: y2, 'class': 'fw-hit' }, g);
        el('line', { x1: x1, y1: y1, x2: x2, y2: y2, 'class': 'fw-line', 'marker-start': 'url(#fw-arrow)', 'marker-end': 'url(#fw-arrow)' }, g);
    });

    Object.keys(LOOPS).forEach(function (k) {
        var n = NODES[k], L = LOOPS[k], t = rad(L.angle), s = 0.42;
        var p1 = [n.x + n.r * Math.cos(t - s), n.y + n.r * Math.sin(t - s)];
        var p2 = [n.x + (n.r + 6) * Math.cos(t + s), n.y + (n.r + 6) * Math.sin(t + s)];
        var R = n.r + 58;
        var c1 = [n.x + R * Math.cos(t - s * 1.6), n.y + R * Math.sin(t - s * 1.6)];
        var c2 = [n.x + R * Math.cos(t + s * 1.6), n.y + R * Math.sin(t + s * 1.6)];
        var d = 'M' + p1 + ' C' + c1 + ' ' + c2 + ' ' + p2;
        var g = el('g', { 'class': 'fw-loop', 'data-key': 'loop:' + k, tabindex: 0, role: 'button', 'aria-label': L.title }, gLoops);
        el('path', { d: d, 'class': 'fw-hit' }, g);
        el('path', { d: d, 'class': 'fw-line', 'marker-end': 'url(#fw-arrow)' }, g);
    });

    Object.keys(NODES).forEach(function (k) {
        var n = NODES[k];
        var g = el('g', { 'class': 'fw-node fw-' + k, 'data-key': 'node:' + k, tabindex: 0, role: 'button', 'aria-label': n.label.join('') }, gNodes);
        el('circle', { cx: n.x, cy: n.y, r: n.r }, g);
        var t = el('text', { x: n.x, y: n.y - (n.label.length - 1) * 11 + 6, 'text-anchor': 'middle' }, g);
        n.label.forEach(function (line, i) {
            var ts = el('tspan', { x: n.x, dy: i ? 22 : 0 }, t);
            ts.textContent = line;
        });
    });

    // Time arrow
    var gt = el('g', { 'class': 'fw-time', 'data-key': 'time', tabindex: 0, role: 'button', 'aria-label': 'Time to regenerate' }, svg);
    el('rect', { x: 120, y: 548, width: 400, height: 46, 'class': 'fw-hit-rect' }, gt);
    el('line', { x1: 160, y1: 562, x2: 480, y2: 562, 'class': 'fw-line', 'marker-end': 'url(#fw-arrow)' }, gt);
    var tt = el('text', { x: 320, y: 588, 'text-anchor': 'middle' }, gt);
    tt.textContent = 'time to regenerate';

    // ---- Speech bubble -----------------------------------------------------
    var bubble = document.createElement('div');
    bubble.className = 'fw-bubble';
    bubble.setAttribute('role', 'status');
    bubble.setAttribute('aria-live', 'polite');
    root.appendChild(bubble);
    var projDesc = panel.querySelector('.fw-proj-desc');

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function projectsFor(key) {
        return PROJECTS.filter(function (p) {
            var parts = key.split(':');
            if (parts[0] === 'node') return p.nodes.indexOf(parts[1]) > -1;
            if (parts[0] === 'edge') return (p.edges || []).indexOf(parts[1]) > -1;
            if (parts[0] === 'loop') return (p.loops || []).indexOf(parts[1]) > -1;
            return false;
        });
    }

    // Where the bubble points: [right side, left side, below, above] in SVG units.
    function anchors(key) {
        var p = key.split(':');
        if (p[0] === 'node') { var n = NODES[p[1]]; return [[n.x + n.r, n.y], [n.x - n.r, n.y], [n.x, n.y + n.r], [n.x, n.y - n.r]]; }
        if (p[0] === 'edge') {
            var e = EDGES.filter(function (x) { return x.id === p[1]; })[0], A = NODES[e.a], B = NODES[e.b];
            var m = [(A.x + B.x) / 2, (A.y + B.y) / 2];
            return [[m[0] + 8, m[1]], [m[0] - 8, m[1]], [m[0], m[1] + 8], [m[0], m[1] - 8]];
        }
        if (p[0] === 'loop') {
            var nn = NODES[p[1]], t = rad(LOOPS[p[1]].angle), R = nn.r + 44;
            var c = [nn.x + R * Math.cos(t), nn.y + R * Math.sin(t)];
            return [[c[0] + 6, c[1]], [c[0] - 6, c[1]], [c[0], c[1] + 6], [c[0], c[1] - 6]];
        }
        return [[488, 562], [152, 562], [320, 594], [320, 552]]; // time arrow
    }
    function toPx(pt) {
        var m = svg.getScreenCTM(), r = root.getBoundingClientRect();
        return [m.a * pt[0] + m.c * pt[1] + m.e - r.left, m.b * pt[0] + m.d * pt[1] + m.f - r.top];
    }


    // Points (in px, relative to the section) covering everything lit up,
    // so the bubble can be placed where it covers none of them.
    function litPoints() {
        var pts = [];
        svg.querySelectorAll('[data-key].on').forEach(function (g) {
            var c = g.querySelector('circle');
            if (c) {
                var cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy'), r = +c.getAttribute('r') * 1.06;
                for (var gx = cx - r; gx <= cx + r; gx += 12)
                    for (var gy = cy - r; gy <= cy + r; gy += 12)
                        if ((gx - cx) * (gx - cx) + (gy - cy) * (gy - cy) <= r * r) pts.push(toPx([gx, gy]));
                for (var k = 0; k < 36; k++) pts.push(toPx([cx + r * Math.cos(k / 36 * 2 * Math.PI), cy + r * Math.sin(k / 36 * 2 * Math.PI)]));
            }
            g.querySelectorAll('.fw-line').forEach(function (ln) {
                var L = ln.getTotalLength();
                for (var t = 0; t <= L; t += 8) { var q = ln.getPointAtLength(t); pts.push(toPx([q.x, q.y])); }
            });
            var tx = g.querySelector('text');
            if (tx && !c) {
                var b = tx.getBBox();
                for (var bx = b.x; bx <= b.x + b.width; bx += 10) { pts.push(toPx([bx, b.y])); pts.push(toPx([bx, b.y + b.height])); }
            }
        });
        return pts;
    }
    function hits(pts, x, y, w, h) {
        var pad = 10, n = 0;
        for (var i = 0; i < pts.length; i++) {
            var q = pts[i];
            if (q[0] > x - pad && q[0] < x + w + pad && q[1] > y - pad && q[1] < y + h + pad) n++;
        }
        return n;
    }

    function render(key) {
        if (!key) { bubble.classList.remove('is-open'); return; }
        var parts = key.split(':'), d, kicker;
        if (parts[0] === 'node') { d = NODES[parts[1]]; kicker = d.kicker; }
        else if (parts[0] === 'edge') { d = EDGES.filter(function (e) { return e.id === parts[1]; })[0]; kicker = 'Interaction'; }
        else if (parts[0] === 'loop') { d = LOOPS[parts[1]]; kicker = 'Within one level'; }
        else { d = TIME; kicker = 'Across healing'; }
        var projs = projectsFor(key);
        bubble.innerHTML =
            '<p class="kicker">' + esc(kicker) + '</p>' +
            '<h3>' + esc(d.title) + '</h3>' +
            '<p>' + esc(d.body) + '</p>' +
            (d.q ? '<p class="fw-q"><span>Open question</span>' + esc(d.q) + '</p>' : '') +
            (projs.length ? '<p class="fw-tag">Projects here: ' + projs.map(function (p) { return esc(p.name); }).join(' · ') + '</p>' : '');

        // Place it: try spots right, left, below and above the anchor, and pick
        // the first one that covers nothing lit up. If every nearby spot covers
        // something, park it just above or below the diagram instead.
        var W = root.clientWidth, gap = 16, a = anchors(key).map(toPx);
        bubble.classList.remove('to-right', 'to-left', 'below', 'above');
        bubble.style.width = Math.min(330, W - 24) + 'px';
        bubble.classList.add('is-open');
        var bw = bubble.offsetWidth, bh = bubble.offsetHeight;
        var sv = svg.getBoundingClientRect(), rr = root.getBoundingClientRect();
        var svTop = sv.top - rr.top, svBottom = sv.bottom - rr.top;
        var pts = litPoints(), cands = [], minY = -rr.top - window.scrollY + 8;

        var vpTop = -rr.top, vpBottom = window.innerHeight - rr.top;
        function add(side, x, y, tail, rank) {
            if (x < 8 || x + bw > W - 8 || y < minY) return;
            var off = (y < vpTop + 8 || y + bh > vpBottom - 8) ? 5000 : 0; // keep it on screen
            cands.push({ side: side, x: x, y: y, tail: tail, score: hits(pts, x, y, bw, bh) * 1000 + off + rank });
        }
        var vOff = [34, 60, bh / 2, bh - 60, bh - 34, 20, bh - 20];
        var hOff = [bw / 2, bw * 0.3, bw * 0.7, 40, bw - 40];
        // Slide sideways into open space if the spot right next to it is taken.
        [0, 50, 100, 150, 200, 260].forEach(function (dx) {
            vOff.forEach(function (t, i) {
                add('to-right', a[0][0] + gap + dx, a[0][1] - t, t, i + dx / 5);
                add('to-left', a[1][0] - gap - dx - bw, a[1][1] - t, t, 10 + i + dx / 5);
            });
        });
        hOff.forEach(function (t, i) {
            add('below', a[2][0] - t, a[2][1] + gap, t, 20 + i);
            add('below', a[2][0] - t, a[2][1] + gap + 40, t, 45 + i);
            add('above', a[3][0] - t, a[3][1] - gap - bh, t, 30 + i);
            add('above', a[3][0] - t, a[3][1] - gap - bh - 40, t, 55 + i);
        });
        // Fallbacks, clear of the drawing entirely.
        var fx = Math.max(8, Math.min(W - bw - 8, a[2][0] - bw / 2));
        add('below', fx, svBottom + 6, a[2][0] - fx, 90);
        fx = Math.max(8, Math.min(W - bw - 8, a[3][0] - bw / 2));
        add('above', fx, svTop - bh - 6, a[3][0] - fx, 91);
        if (!cands.length) cands.push({ side: 'below', x: fx, y: a[2][1] + gap, tail: a[2][0] - fx, score: 1e9 });
        cands.sort(function (p, q) { return p.score - q.score; });
        var best = cands[0];

        bubble.classList.add(best.side);
        if (best.side === 'to-right' || best.side === 'to-left') {
            bubble.style.setProperty('--tail-y', Math.max(14, Math.min(bh - 22, best.tail - 7)) + 'px');
        } else {
            bubble.style.setProperty('--tail-x', Math.max(16, Math.min(bw - 16, best.tail)) + 'px');
        }
        bubble.style.left = best.x + 'px';
        bubble.style.top = best.y + 'px';
    }

    function highlight(key) {
        var on = {};
        if (key) {
            on[key] = 1;
            var p = key.split(':');
            if (p[0] === 'edge') { var e = p[1].split('-'); on['node:' + e[0]] = on['node:' + e[1]] = 1; }
            if (p[0] === 'loop') on['node:' + p[1]] = 1;
            if (p[0] === 'node') {
                EDGES.forEach(function (e) { if (e.a === p[1] || e.b === p[1]) on['edge:' + e.id] = 1; });
                on['loop:' + p[1]] = 1;
                if (NODES[p[1]].time) on.time = 1;
            }
            if (p[0] === 'proj') {
                var pr = PROJECTS.filter(function (x) { return x.id === p[1]; })[0];
                pr.nodes.forEach(function (n) { on['node:' + n] = 1; });
                (pr.edges || []).forEach(function (n) { on['edge:' + n] = 1; });
                (pr.loops || []).forEach(function (n) { on['loop:' + n] = 1; });
            }
        }
        svg.classList.toggle('is-focus', !!key);
        svg.querySelectorAll('[data-key]').forEach(function (g) {
            g.classList.toggle('on', !!on[g.getAttribute('data-key')]);
        });
    }

    var pinned = null;
    function show(key) {
        highlight(key);
        if (!key || key.indexOf('proj:') !== 0) render(key);
        var proj = key && key.indexOf('proj:') === 0 ? PROJECTS.filter(function (p) { return 'proj:' + p.id === key; })[0] : null;
        if (projDesc) projDesc.textContent = proj ? proj.body : '';
        panel.querySelectorAll('[data-proj]').forEach(function (b) {
            b.classList.toggle('on', !!proj && b.getAttribute('data-proj') === proj.id);
        });
    }
    function toggle(key) { pinned = pinned === key ? null : key; show(pinned || key); }

    svg.querySelectorAll('[data-key]').forEach(function (g) {
        var key = g.getAttribute('data-key');
        g.addEventListener('mouseenter', function () { if (!pinned) show(key); });
        g.addEventListener('mouseleave', function () { if (!pinned) show(null); });
        g.addEventListener('focus', function () { if (!pinned) show(key); });
        g.addEventListener('blur', function () { if (!pinned) show(null); });
        g.addEventListener('click', function (ev) { ev.stopPropagation(); toggle(key); });
        g.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(key); }
            if (ev.key === 'Escape') { pinned = null; show(null); }
        });
    });
    document.addEventListener('click', function (ev) {
        if (pinned && !bubble.contains(ev.target) && !ev.target.closest('[data-proj]')) { pinned = null; show(null); }
    });
    window.addEventListener('resize', function () { if (pinned && pinned.indexOf('proj:') !== 0) render(pinned); });

    panel.querySelectorAll('[data-proj]').forEach(function (b) {
        var key = 'proj:' + b.getAttribute('data-proj');
        b.addEventListener('mouseenter', function () { if (!pinned) show(key); });
        b.addEventListener('mouseleave', function () { if (!pinned) show(null); });
        b.addEventListener('focus', function () { if (!pinned) show(key); });
        b.addEventListener('blur', function () { if (!pinned) show(null); });
        b.addEventListener('click', function () { toggle(key); });
    });
})();
