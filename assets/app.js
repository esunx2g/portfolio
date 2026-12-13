const sectionTargets = [
    { id: 'home-slot', file: 'sections/home.html' },
    { id: 'about-slot', file: 'sections/about.html' },
    { id: 'publications-slot', file: 'sections/publications.html' },
    { id: 'projects-slot', file: 'sections/projects.html' },
    { id: 'study-slot', file: 'sections/study.html' },
    { id: 'contact-slot', file: 'sections/contact.html' },
];

const formatCount = (count) => String(count).padStart(2, '0');

async function loadSections() {
    const loads = sectionTargets.map(async ({ id, file }) => {
        const target = document.getElementById(id);

        if (!target) {
            return;
        }

        try {
            const response = await fetch(file);

            if (!response.ok) {
                throw new Error(`Failed to load ${file}`);
            }

            target.outerHTML = await response.text();
        } catch (error) {
            console.error(error);
            target.innerHTML = `<section class="py-12 text-sm text-red-500">Failed to load ${file}</section>`;
        }
    });

    await Promise.all(loads);
}

function updateCounts() {
    const publicationCountEl = document.getElementById('publication-count');
    const projectCountEl = document.getElementById('project-count');

    if (publicationCountEl) {
        const publicationCount = document.querySelectorAll('#publications .content-card').length;
        publicationCountEl.textContent = `Publication Count: ${formatCount(publicationCount)}`;
    }

    if (projectCountEl) {
        const projectCount = document.querySelectorAll('#projects .content-card').length;
        projectCountEl.textContent = `Project Count: ${formatCount(projectCount)}`;
    }
}

function initializeRepresentationPointer() {
    const svg = document.querySelector('.representation-art svg');
    if (!svg) return;
    const feature = svg.querySelector('.cursor-feature');
    if (!feature) return;
    const vector = svg.querySelector('.cursor-vector');
    const neighbor = svg.querySelector('.cursor-neighbor');
    const tip = svg.querySelector('.cursor-tip');
    const halo = svg.querySelector('.cursor-halo');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const centers = [{ x: 163, y: 105, color: '#1d4ed8' }, { x: 337, y: 123, color: '#0f8f83' }, { x: 285, y: 220, color: '#4f62d8' }];
    const current = { x: 240, y: 150 };
    const target = { ...current };
    let active = false;
    let frame = null;
    let lastTime = null;
    function render(time) {
        frame = null;
        if (!active) return;
        const dt = lastTime === null ? 16 : Math.min(50, Math.max(0, time - lastTime));
        lastTime = time;
        const rate = motion.matches ? 1 : 1 - Math.exp(-dt / 65);
        current.x += (target.x - current.x) * rate;
        current.y += (target.y - current.y) * rate;
        const nearest = centers.reduce((best, center) =>
            Math.hypot(center.x - current.x, center.y - current.y) < Math.hypot(best.x - current.x, best.y - current.y) ? center : best);
        feature.style.color = nearest.color;
        vector.setAttribute('d', `M221 183L${current.x} ${current.y}`);
        neighbor.setAttribute('d', `M${current.x} ${current.y}L${nearest.x} ${nearest.y}`);
        [tip, halo].forEach((element) => { element.setAttribute('cx', current.x); element.setAttribute('cy', current.y); });
        if (Math.hypot(target.x - current.x, target.y - current.y) > 0.1) frame = requestAnimationFrame(render);
        else lastTime = null;
    }
    function reset() {
        active = false;
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        lastTime = null;
        feature.setAttribute('opacity', '0');
    }
    svg.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
        const matrix = svg.getScreenCTM();
        if (!matrix) return;
        const local = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
        if (local.x < 0 || local.x > 480 || local.y < 0 || local.y > 300) return reset();
        Object.assign(target, { x: local.x, y: local.y });
        if (!active) Object.assign(current, target);
        active = true;
        feature.setAttribute('opacity', '1');
        if (frame === null) frame = requestAnimationFrame(render);
    }, { passive: true });
    svg.addEventListener('pointerleave', reset);
    svg.addEventListener('pointercancel', reset);
    window.addEventListener('blur', reset);
    motion.addEventListener('change', reset);
}

async function initializePage() {
    await loadSections();
    updateCounts();
    initializeRepresentationPointer();

    if (window.MathJax?.typesetPromise) {
        window.MathJax.typesetPromise();
    }
}

initializePage();
