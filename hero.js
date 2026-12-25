    (function () {
        // navbar scrolled state
        const nav = document.getElementById('nav');
        const onScroll = () => { if (nav) nav.classList.toggle('scrolled', window.scrollY > 24); };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();

        // drawer
        const toggle  = document.getElementById('navToggle');
        const drawer  = document.getElementById('drawer');
        const overlay = document.getElementById('drawerOverlay');
        const closeBtn = document.getElementById('drawerClose');
        function openDrawer() {
            drawer.classList.add('open'); overlay.classList.add('open');
            toggle.classList.add('active'); toggle.setAttribute('aria-expanded', 'true');
            drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
        }
        function closeDrawer() {
            drawer.classList.remove('open'); overlay.classList.remove('open');
            toggle.classList.remove('active'); toggle.setAttribute('aria-expanded', 'false');
            drawer.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
        }
        if (toggle) toggle.addEventListener('click', () =>
            drawer.classList.contains('open') ? closeDrawer() : openDrawer());
        if (overlay) overlay.addEventListener('click', closeDrawer);
        if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
        document.querySelectorAll('.drawer-link').forEach(l =>
            l.addEventListener('click', () => setTimeout(closeDrawer, 120)));
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

        // tag-button filters bridge to hidden <select>s
        const selectMap = { player: 'playerFilter', type: 'typeFilter', diff: 'difficultyFilter', price: 'priceFilter' };
        document.querySelectorAll('.ftag').forEach(btn => {
            btn.addEventListener('click', () => {
                const f = btn.dataset.filter, v = btn.dataset.value;
                document.querySelectorAll('.ftag[data-filter="' + f + '"]')
                    .forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const sel = document.getElementById(selectMap[f]);
                if (sel) { sel.value = v; sel.dispatchEvent(new Event('change')); }
            });
        });
        // keep tag buttons in sync when filters reset
        const origReset = window.resetFilters;
        if (typeof origReset === 'function') {
            window.resetFilters = function () {
                origReset();
                document.querySelectorAll('.ftag').forEach(b =>
                    b.classList.toggle('active', b.dataset.value === ''));
            };
        }

        // reveal on scroll
        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver((entries) => {
                entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
            }, { threshold: 0.12 });
            document.querySelectorAll('.reveal').forEach(el => io.observe(el));
        } else {
            document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
        }
    })();

    (function () {
        // 首頁循環背景影片（無聲）：等頁面載完才下載，不拖慢首屏；播不動就停在靜態圖
        const video = document.getElementById('hero-video');
        if (!video) return;
        const net = navigator.connection || {};
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches
            || net.saveData || /2g$/.test(net.effectiveType || '')) return;

        const portrait = window.matchMedia('(orientation: portrait)');
        let onScreen = true;
        // iPhone 低耗電模式會拒絕自動播放，忽略即可（畫面留在靜態圖）
        const sync = () => {
            if (onScreen && !document.hidden) { const p = video.play(); if (p) p.catch(() => {}); }
            else video.pause();
        };
        const load = () => {
            const src = portrait.matches ? video.dataset.tall : video.dataset.wide;
            if (video.getAttribute('src') === src) return;
            video.classList.remove('on');
            video.src = src;
            sync();
        };
        video.addEventListener('playing', () => video.classList.add('on'));
        const start = () => {
            load();
            if (portrait.addEventListener) portrait.addEventListener('change', load);
            document.addEventListener('visibilitychange', sync);
            // 捲離首屏就暫停，省電
            if ('IntersectionObserver' in window) {
                new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(video.parentElement);
            }
        };
        if (document.readyState === 'complete') start();
        else window.addEventListener('load', start, { once: true });
    })();

    (function () {
        // 只留漂浮的金色／暗紅粒子疊在循環背景上
        const canvas = document.getElementById('three-canvas');
        if (!canvas || typeof THREE === 'undefined') return;
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const isMobile = window.matchMedia('(max-width: 768px)').matches;
        const host = canvas.parentElement;
        let W = host.offsetWidth, H = host.offsetHeight;

        const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
        renderer.setSize(W, H);

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x090705, 0.05);

        const camera = new THREE.PerspectiveCamera(52, W / H, 0.1, 100);
        camera.position.set(0, 0, 9);

        // particles
        const pCount = isMobile ? 90 : 220;
        const pGeo = new THREE.BufferGeometry();
        const pos = new Float32Array(pCount * 3);
        const col = new Float32Array(pCount * 3);
        const vel = new Float32Array(pCount);
        const cGold = new THREE.Color(0xc8a056), cCrim = new THREE.Color(0xc93030);
        for (let i = 0; i < pCount; i++) {
            pos[i * 3] = (Math.random() - 0.5) * 20;
            pos[i * 3 + 1] = (Math.random() - 0.5) * 14;
            pos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2;
            const c = Math.random() > 0.4 ? cGold : cCrim;
            col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
            vel[i] = 0.006 + Math.random() * 0.014;
        }
        pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const pMat = new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
        const particles = new THREE.Points(pGeo, pMat);
        scene.add(particles);

        // parallax target
        let tx = 0, ty = 0, cx = 0, cy = 0;
        function pointer(x, y) {
            tx = (x / W - 0.5) * 2; ty = (y / H - 0.5) * 2;
        }
        window.addEventListener('mousemove', e => pointer(e.clientX, e.clientY), { passive: true });
        window.addEventListener('touchmove', e => {
            if (e.touches[0]) pointer(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });

        const clock = new THREE.Clock();
        let running = true;
        document.addEventListener('visibilitychange', () => {
            running = !document.hidden;
            if (running) { clock.start(); animate(); }
        });

        function animate() {
            if (!running) return;
            requestAnimationFrame(animate);
            const t = clock.getElapsedTime();
            // particles rise
            const p = pGeo.attributes.position.array;
            for (let i = 0; i < pCount; i++) {
                p[i * 3 + 1] += vel[i];
                if (p[i * 3 + 1] > 7.5) { p[i * 3 + 1] = -7.5; p[i * 3] = (Math.random() - 0.5) * 20; }
            }
            pGeo.attributes.position.needsUpdate = true;
            particles.rotation.y = t * 0.02;
            // camera parallax ease
            cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05;
            camera.position.x = cx * 1.1;
            camera.position.y = -cy * 0.7;
            camera.lookAt(0, 0, 0);
            renderer.render(scene, camera);
        }
        if (reduce) { renderer.render(scene, camera); } else { animate(); }

        window.addEventListener('resize', () => {
            W = host.offsetWidth; H = host.offsetHeight;
            camera.aspect = W / H; camera.updateProjectionMatrix();
            renderer.setSize(W, H);
        });
    })();
