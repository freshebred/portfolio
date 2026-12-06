// Global State
let contentData = null;
let activeSection = 0;
const navbar = document.getElementById('navbar');
const navList = document.getElementById('nav-list');
const navBlob = document.getElementById('nav-blob');
const miniText = document.getElementById('nav-mini-text');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let navItems;
let swipeTimer = null;
let miniTextAnimation;

// Fetch Content
async function loadContent() {
    try {
        const response = await fetch('content.json', { cache: 'no-cache' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        contentData = await response.json();
        renderApp();
    } catch (error) {
        console.error("Failed to load content:", error);
    }
}

// Render Application
function renderApp() {
    if (!contentData.navbar.length) navbar.classList.add('hidden');
    renderNavbar();
    renderHero();
    renderProjects();
    renderAbout();
    renderContact();
    renderFooter();
    initInteractions();
    initBlobInteraction();
    initArrowAnimation();
    initSectionObserver();

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
            updateNavBlob(activeSection);
            syncNavbarSize();
            resizeWordArt();
        });
    }
    window.addEventListener('resize', () => {
        updateNavBlob(activeSection);
        syncNavbarSize();
    });
}

// --- Render Functions ---

function renderNavbar() {
    miniText.classList.remove('hidden');
    miniText.textContent = contentData.navbar[0]?.sectionTitle ?? '';

    navItems = contentData.navbar.map((item) => {
        const li = document.createElement('li');
        li.className = 'nav-item';
        li.textContent = item.sectionTitle;
        navList.appendChild(li);
        return li;
    });

    updateNavBlob(0);
    syncNavbarSize();
}

function renderHero() {
    const hero = document.getElementById('hero');
    const data = contentData.hero;

    hero.innerHTML = `
        <div class="section-content" style="display: flex; height: 100%; gap: 40px; align-items: center; justify-content: center; flex-direction: inherit;">
            <div class="hero-left">
                <h1 class="hero-greeting">${data.greeting}</h1>
                <p class="hero-bio">${data.bio}</p>
            </div>
            <div class="hero-right">
                <img src="${data.image}" alt="Profile" class="hero-image">
            </div>
        </div>
    `;
}

function renderProjects() {
    const section = document.getElementById('projects');
    const data = contentData.projects;
    const assets = contentData.assets.techIcons;
    const totalCount = String(data.length).padStart(2, '0');

    // Add a wrapper for animation
    const wrapper = document.createElement('div');
    wrapper.className = 'section-content projects-wrapper';
    wrapper.style.width = '100%';

    data.forEach((project, idx) => {
        const indexNum = String(idx + 1).padStart(2, '0');
        const stackHtml = project.techStack.map(key => {
            const iconUrl = assets[key];
            return iconUrl ? `<img src="${iconUrl}" alt="${key}" class="tech-icon" title="${key}" loading="lazy" decoding="async">` : '';
        }).join('');

        let hostname = project.link;
        try {
            hostname = new URL(project.link).hostname.replace(/^www\./, '');
        } catch (e) {
            // fallback to raw link
        }

        const card = document.createElement('div');
        card.className = 'project-card';
        const titleClass = project.fontStyle === '8-bit' ? 'font-8bit' : 'font-stretched';

        const feedbackHtml = project.customer_feedback && project.customer_name ? `
            <div class="customer-feedback">
                <p class="feedback-quote">"${project.customer_feedback}"</p>
                <p class="feedback-name">— ${project.customer_name}</p>
            </div>
        ` : '';

        const maintainedHtml = project.maintained !== undefined 
            ? `<div class="project-maintained ${project.maintained ? 'active' : 'inactive'}">
                 <span class="status-dot"></span> ${project.maintained ? 'Actively Maintained' : 'No Longer Maintained'}
               </div>`
            : '';

        card.innerHTML = `
            <div class="project-bg" aria-hidden="true">
                <img src="${project.image}" alt="" loading="lazy" decoding="async">
            </div>
            <div class="project-watermark" aria-hidden="true">${indexNum}</div>
            <div class="project-content">
                <div class="project-header-top">
                    <div class="project-meta-left">
                        <div class="project-pretext">Featured Project</div>
                    </div>
                    ${maintainedHtml}
                </div>

                <div class="project-main-grid">
                <div class="project-footer-bar">
                    <div class="tech-stack">${stackHtml}</div>

                </div>
                <div class="project-cta">
                        <span>Explore    now</span>
                        <span class="project-cta-arrow">↗</span>
                    </div>
                    <div class="project-info-col">

                        <h2 class="project-title ${titleClass}">${project.title}</h2>
                        <div class="project-divider"></div>
                        <p class="project-desc">${project.description}</p>
                        ${feedbackHtml}
                    </div>

                    <div class="project-visual-col">
                        <div class="project-showcase-frame">
                            <div class="showcase-browser-bar">
                                <div class="showcase-dots">
                                    <span></span><span></span><span></span>
                                </div>
                                <div class="showcase-domain">${hostname}</div>
                            </div>
                            <div class="showcase-img-wrap">
                                <img src="${project.image}" alt="${project.title}" class="showcase-img" loading="lazy" decoding="async">
                            </div>
                        </div>
                    </div>

                </div>


            </div>
        `;

        card.addEventListener('click', () => window.open(project.link, '_blank'));
        wrapper.appendChild(card);
    });

    section.appendChild(wrapper);
}

function renderAbout() {
    const section = document.getElementById('about');
    const data = contentData.about;

    const skillsHtml = data.skills.map(skill => `<div class="skill-pill">${skill}</div>`).join('');

    const startYear = 2019;
    const now = new Date();
    const yearsPassed = now.getFullYear() - startYear;

    const timelineData = data.timeline.map(item => {
        if (item.date === 'dynamic') {
            return {
                ...item,
                date: `${now.toLocaleString('default', { month: 'long' })} ${now.getFullYear()}`,
                description: item.description.replace('{{YEARS_SINCE_START}}', yearsPassed)
            };
        }
        return item;
    });

    const timelineHtml = timelineData.map((item, index) => `
        <div class="timeline-item">
            <div class="t-date-marker">${item.date}</div>
            <div class="timeline-card" onclick="toggleTimeline(this)">
                <div class="t-image">
                    <img src="${item.image}" alt="" loading="lazy" decoding="async">
                </div>
                <div class="t-content">
                    <h4 class="t-title">${item.title}</h4>
                    <p class="t-desc hidden">${item.description}</p>
                </div>
            </div>
        </div>
    `).join('');

    section.innerHTML = `
        <div class="section-content" style="width: 100%; display: flex; flex-direction: column; align-items: center;">
            <div class="about-header">
                <h2 class="about-title">${data.heading || 'About Me'}</h2>
                <p class="about-description">${data.description || ''}</p>
            </div>
            <div class="skills-container">${skillsHtml}</div>
            <div class="timeline">
                <div class="timeline-line"></div>
                ${timelineHtml}
            </div>
        </div>
    `;
}

function renderContact() {
    const section = document.getElementById('contact');
    const data = contentData.contact;

    section.innerHTML = `
        <div class="contact-left">
            <img src="${data.image}" alt="" loading="lazy" decoding="async">
        </div>
        <div class="contact-right">
            <div class="word-art">
                <div class="wa-row-1">
                    <div class="wa-con">CON</div>
                    <div class="wa-col-right">
                        <div class="wa-tact">TACT</div>
                        <div class="wa-me">ME</div>
                    </div>
                </div>
            </div>
            <div class="contact-actions">
                <div data-heyform-id="SOwfZoW3"
                    data-heyform-type="modal"
                    data-heyform-custom-url="https://form.services.hgphnm.com/form/SOwfZoW3"
                    data-heyform-size="large"
                    data-heyform-open-trigger="click">
                    <button class="contact-questionnaire-btn" type="button" aria-haspopup="dialog"
                        aria-controls="questionnaire-dialog">Open Project Questionnaire</button>
                </div>
                <a href="https://myclientportal.top" target="_blank" rel="noopener noreferrer" class="contact-portal-btn">
                    <span>Go to MyClientPortal</span>
                    <span class="portal-btn-arrow">↗</span>
                </a>
            </div>
            <div class="arrow-container">
                <canvas id="arrow-canvas"></canvas>
            </div>
        </div>
    `;

    initQuestionnaire(section.querySelector('[data-heyform-id]'));
    setTimeout(resizeWordArt, 100);
    window.addEventListener('resize', resizeWordArt);
}

function initQuestionnaire(embed) {
    const { heyformId, heyformCustomUrl } = embed.dataset;
    const trigger = embed.querySelector('button');
    const dialog = document.getElementById('questionnaire-dialog');

    trigger.addEventListener('click', () => {
        window.HeyForm?.openModal(heyformId);
        const modal = document.getElementById(`heyform__modal-${heyformId}`);
        if (!modal) {
            window.location.assign(heyformCustomUrl);
            return;
        }

        const closeButton = modal.querySelector('.heyform__close-button');
        closeButton.setAttribute('aria-label', 'Close questionnaire');
        closeButton.onclick = () => dialog.close();
        modal.querySelector('iframe').title = dialog.getAttribute('aria-label');
        if (dialog.moveBefore) {
            dialog.moveBefore(modal, null);
        } else {
            dialog.append(modal);
        }
        dialog.showModal();
        closeButton.focus();
    });

    dialog.addEventListener('close', () => {
        window.HeyForm.closeModal(heyformId);
        trigger.focus({ preventScroll: true });
    });

    // HeyForm scans for embeds when the library runs, so load it after rendering Contact.
    // Embed library source and licenses: https://form.services.hgphnm.com/static/source.tar.gz
    const script = document.createElement('script');
    script.src = 'https://form.services.hgphnm.com/static/embed/0.0.8/index.umd.js';
    document.body.append(script);
}

function resizeWordArt() {
    const con = document.querySelector('.wa-con');
    const tact = document.querySelector('.wa-tact');
    const me = document.querySelector('.wa-me');
    const row1 = document.querySelector('.wa-row-1');

    if (!con || !tact || !me || !row1?.clientWidth) return;

    const availableWidth = row1.clientWidth;
    const gap = 10;

    // Heuristic starting point
    const baseScale = availableWidth / 12;

    con.style.fontSize = `${baseScale * 3.5}px`;
    tact.style.fontSize = `${baseScale * 1.5}px`;
    me.style.fontSize = `${baseScale * 1.7}px`;
    row1.style.gap = `${gap}px`;

    const textWidth = con.getBoundingClientRect().width + tact.parentElement.getBoundingClientRect().width;

    if (textWidth + gap > availableWidth) {
        const ratio = (availableWidth - gap) / textWidth;
        con.style.fontSize = `${parseFloat(con.style.fontSize) * ratio}px`;
        tact.style.fontSize = `${parseFloat(tact.style.fontSize) * ratio}px`;
        me.style.fontSize = `${parseFloat(me.style.fontSize) * ratio}px`;
    }
}

function renderFooter() {
    const footer = document.getElementById('footer');
    const data = contentData.footer;
    const columns = data.columns;

    // Clear existing content just in case
    footer.innerHTML = '';

    // Create a container for the columns to center them
    const container = document.createElement('div');
    container.className = 'footer-content';

    // Iterate over columns object keys (0, 1, 2)
    Object.keys(columns).forEach(key => {
        const columnData = columns[key];
        const colDiv = document.createElement('div');
        colDiv.className = 'footer-column';

        columnData.forEach(itemConfig => {
            // itemConfig is an array of properties like [{tag: 'h1'}, {style: 'bigtext'}, ...]
            // Transform array to object for easier access
            const config = itemConfig.reduce((acc, curr) => ({ ...acc, ...curr }), {});

            const el = document.createElement(config.tag || 'div');
            el.textContent = config.content || '';

            // Handle styles
            if (config.style) {
                if (Array.isArray(config.style)) {
                    config.style.forEach(s => el.classList.add(s));
                } else {
                    el.classList.add(config.style);
                }
            }

            // Handle actions
            if (config.action) {
                el.style.cursor = 'pointer';
                if (config.action.type === 'popup') {
                    if (config.action.content === 'social') {
                        // Restore ID for arrow animation
                        el.id = 'footer-handle';
                        el.addEventListener('click', () => {
                            console.log('Social popup clicked');
                            showPlatformPopup(data.platforms);
                        });
                    } else if (config.action.content === 'email') {
                        el.addEventListener('click', () => {
                            console.log('Email popup clicked');
                            showEmailPopup();
                        });
                    }
                } else if (config.action.type === 'url') {
                    el.addEventListener('click', () => window.open(config.action.content, '_blank'));
                }
            }

            colDiv.appendChild(el);
        });

        container.appendChild(colDiv);
    });

    footer.appendChild(container);
}

// --- Interactions ---

function initBlobInteraction() {
    const blobs = document.querySelectorAll('.blob');
    let pendingFrame;
    let x;
    let y;

    window.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse' || !finePointer.matches || reducedMotion.matches) return;

        x = event.clientX / window.innerWidth - 0.5;
        y = event.clientY / window.innerHeight - 0.5;
        if (pendingFrame) return;

        pendingFrame = requestAnimationFrame(() => {
            pendingFrame = null;
            blobs.forEach((blob, index) => {
                const factor = (index + 1) * 20;
                blob.style.translate = `${x * factor}px ${y * factor}px`;
            });
        });
    }, { passive: true });
}

function isNavbarCollapsed() {
    return navbar.classList.contains('mini') && !navbar.classList.contains('expanded-hover');
}

function syncNavbarSize() {
    if (!navItems.length) return;

    const collapsed = isNavbarCollapsed();
    const label = collapsed ? miniText : navList;
    const width = label.offsetWidth + (collapsed ? 32 : 22);
    const height = label.offsetHeight + (collapsed ? 12 : 22);
    navbar.style.width = `${width}px`;
    navbar.style.height = `${height}px`;
}

function setMiniText(text) {
    clearTimeout(swipeTimer);
    miniTextAnimation?.cancel();
    miniText.textContent = text;
}

function updateNavBlob(index) {
    const target = navItems[index];
    if (!target) return;

    navItems[activeSection]?.classList.remove('active');
    target.classList.add('active');

    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = target;
    navBlob.style.width = `${offsetWidth}px`;
    navBlob.style.height = `${offsetHeight}px`;
    navBlob.style.translate = `${offsetLeft}px ${offsetTop}px`;
    activeSection = index;
}

function initInteractions() {
    const sections = contentData.navbar.map(({ id }) => document.getElementById(id));
    const projects = document.getElementById('projects');
    const cards = Array.from(projects.querySelectorAll('.project-card'));
    const stickyProjects = window.matchMedia('(min-width: 1024px)');
    let pendingFrame;
    let pinnedCount = 0;
    let scrollTimer;
    let leaveHoverTimer;
    let clickAnimationTimer;

    const setExpanded = (expanded) => {
        clearTimeout(leaveHoverTimer);
        if (!navbar.classList.contains('mini') || navbar.classList.contains('expanded-hover') === expanded) return;

        navbar.classList.toggle('expanded-hover', expanded);
        setMiniText(contentData.navbar[activeSection].sectionTitle);
        syncNavbarSize();
    };

    function updateScroll() {
        pendingFrame = null;
        const center = window.innerHeight / 2;
        const nextSection = !scrollTimer ? sections.findIndex((section) => {
            if (!section) return false;
            const { top, bottom } = section.getBoundingClientRect();
            return top <= center && bottom > center;
        }) : -1;

        let nextPinnedCount = 0;
        if (stickyProjects.matches) {
            const { top, bottom } = projects.getBoundingClientRect();
            if (bottom <= 21) {
                nextPinnedCount = cards.length;
            } else if (top <= 21) {
                nextPinnedCount = cards.findIndex((card) => card.getBoundingClientRect().top > 21);
                if (nextPinnedCount === -1) nextPinnedCount = cards.length;
            }
        }

        // Read scroll geometry before changing classes or sizing the navbar.
        for (let index = Math.min(pinnedCount, nextPinnedCount); index < Math.max(pinnedCount, nextPinnedCount); index++) {
            cards[index].classList.toggle('pinned', index < nextPinnedCount);
        }
        pinnedCount = nextPinnedCount;

        if (!navItems.length) return;
        const mini = window.scrollY > 100;
        const modeChanged = navbar.classList.contains('mini') !== mini;
        if (modeChanged) {
            clearTimeout(leaveHoverTimer);
            navbar.classList.toggle('mini', mini);
            navbar.classList.toggle('expanded-hover', mini && finePointer.matches && navbar.matches(':hover'));
        }

        const sectionChanged = nextSection !== -1 && nextSection !== activeSection;
        if (sectionChanged) updateNavBlob(nextSection);
        if (sectionChanged || modeChanged) {
            const label = contentData.navbar[activeSection].sectionTitle;
            if (sectionChanged && !modeChanged && isNavbarCollapsed() && !reducedMotion.matches) {
                swipeMiniText(label);
            } else {
                setMiniText(label);
                syncNavbarSize();
            }
        }
    }

    function scheduleScrollUpdate() {
        if (!pendingFrame) pendingFrame = requestAnimationFrame(updateScroll);
    }

    function finishScroll() {
        scrollTimer = null;
        scheduleScrollUpdate();
    }

    window.addEventListener('scroll', () => {
        if (scrollTimer) {
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(finishScroll, 150);
        }
        scheduleScrollUpdate();
    }, { passive: true });
    window.addEventListener('resize', scheduleScrollUpdate);
    updateScroll();

    navItems.forEach((item, index) => {
        item.addEventListener('click', (event) => {
            event.stopPropagation();
            const section = sections[index];
            if (!section) return;

            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(finishScroll, 250);

            updateNavBlob(index);
            setMiniText(contentData.navbar[index].sectionTitle);
            if (!finePointer.matches) navbar.classList.remove('expanded-hover');
            syncNavbarSize();

            if (!reducedMotion.matches) {
                navbar.classList.add('scaled');
                clearTimeout(clickAnimationTimer);
                clickAnimationTimer = setTimeout(() => navbar.classList.remove('scaled'), 400);
            }
            section.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' });
        });
    });

    navbar.addEventListener('mouseenter', () => {
        if (finePointer.matches) setExpanded(true);
    });
    navbar.addEventListener('mouseleave', () => {
        if (!finePointer.matches) return;
        clearTimeout(leaveHoverTimer);
        leaveHoverTimer = setTimeout(() => setExpanded(false), 80);
    });
    navbar.addEventListener('click', () => setExpanded(true));
    document.addEventListener('click', (event) => {
        if (!navbar.contains(event.target)) setExpanded(false);
    });
}

function initSectionObserver() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active-view');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.02 });

    document.querySelectorAll('#hero, #about').forEach(section => observer.observe(section));
}

function swipeMiniText(text) {
    clearTimeout(swipeTimer);
    miniTextAnimation?.cancel();
    miniTextAnimation = miniText.animate(
        [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(-20px)', opacity: 0 }],
        { duration: 180, easing: 'ease-in', fill: 'forwards' }
    );

    swipeTimer = setTimeout(() => {
        setMiniText(text);
        syncNavbarSize();
        miniTextAnimation = miniText.animate(
            [{ transform: 'translateX(20px)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }],
            { duration: 280, easing: 'cubic-bezier(.44,-0.08,0,1.38)' }
        );
    }, 180);
}

// Popups
function showPlatformPopup(platforms) {
    const overlay = document.getElementById('popup-overlay');
    const content = document.getElementById('popup-content');

    content.innerHTML = `<h3>Select Platform</h3>`;
    platforms.forEach(p => {
        const a = document.createElement('a');
        a.className = 'popup-item';
        a.href = p.url;
        a.target = '_blank';

        // Icon
        if (p.icon) {
            const img = document.createElement('img');
            img.src = p.icon;
            img.alt = p.name;
            img.className = 'popup-icon';
            a.appendChild(img);
        }

        const span = document.createElement('span');
        span.textContent = p.name;
        a.appendChild(span);

        content.appendChild(a);
    });

    const emailBtn = document.createElement('div');
    emailBtn.className = 'popup-item';
    emailBtn.textContent = 'Contact via Email';
    emailBtn.onclick = (e) => {
        e.preventDefault();
        showEmailPopup();
    };
    content.appendChild(emailBtn);

    overlay.classList.add('active');
    overlay.onclick = (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
    };
}

function showEmailPopup() {
    const overlay = document.getElementById('popup-overlay');
    const content = document.getElementById('popup-content');
    const emails = contentData.footer.emails;

    content.innerHTML = `<h3>Select Email</h3>`;
    emails.forEach(email => {
        const div = document.createElement('div');
        div.className = 'popup-item';

        const span = document.createElement('span');
        span.textContent = email.length > 30 ? email.substring(0, 27) + '...' : email;
        span.style.overflow = 'hidden';

        // Copy Button (Icon)
        const copyBtn = document.createElement('div');
        copyBtn.className = 'copy-icon-btn';
        // Simple clipboard SVG
        copyBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
        `;

        copyBtn.title = "Copy to clipboard";

        copyBtn.onclick = (e) => {
            e.stopPropagation();
            navigator.clipboard.writeText(email);

            // Feedback
            copyBtn.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            `;

            setTimeout(() => {
                copyBtn.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>
                `;
            }, 1000);
        };

        div.appendChild(span);
        div.appendChild(copyBtn);
        div.onclick = () => window.location.href = `mailto:${email}`;

        content.appendChild(div);
    });

    overlay.classList.add('active');
    overlay.onclick = (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
    };
}

function toggleTimeline(card) {
    const content = card.querySelector('.t-content');
    const desc = card.querySelector('.t-desc');

    // Check if already expanded
    const isExpanded = card.classList.contains('expanded');

    // Close all other cards (accordion style behavior, optional but nice)
    document.querySelectorAll('.timeline-card.expanded').forEach(other => {
        if (other !== card) {
            other.classList.remove('expanded');
            const otherDesc = other.querySelector('.t-desc');
            if (otherDesc) otherDesc.classList.add('hidden');
        }
    });

    if (isExpanded) {
        // Collapse
        card.classList.remove('expanded');
        // Small timeout to allow transition to start before hiding text if needed
        // But for smoothness relying on CSS classes is best, but we want to ensure height animates
        if (desc) desc.classList.add('hidden');
    } else {
        // Expand
        card.classList.add('expanded');
        if (desc) desc.classList.remove('hidden');
    }
}

// Arrow Animation (Curved arrow from cursor to @Freshebred when in Contact section)
function initArrowAnimation() {
    const canvas = document.getElementById('arrow-canvas');
    const contact = document.getElementById('contact');
    const target = document.getElementById('footer-handle');
    const container = document.querySelector('.arrow-container');
    const popup = document.getElementById('popup-overlay');
    if (!canvas || !target) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let pendingFrame;
    let geometryChanged = true;
    let targetRect;
    let inContact = false;
    let width;
    let height;
    let pixelRatio;
    let mouseX;
    let mouseY;
    let currX;
    let currY;
    let usingPointer = false;
    let touchReleaseTimer;

    function scheduleDraw() {
        if (!pendingFrame) pendingFrame = requestAnimationFrame(drawArrow);
    }

    function updateGeometry() {
        geometryChanged = true;
        scheduleDraw();
    }

    window.addEventListener('scroll', updateGeometry, { passive: true });
    window.addEventListener('resize', updateGeometry);
    reducedMotion.addEventListener('change', updateGeometry);
    new MutationObserver(updateGeometry).observe(popup, { attributes: true, attributeFilter: ['class'] });
    const resizeObserver = new ResizeObserver(updateGeometry);
    resizeObserver.observe(document.getElementById('app'));
    resizeObserver.observe(contact);
    resizeObserver.observe(document.getElementById('footer'));

    window.addEventListener('pointermove', (event) => {
        if (!inContact || (event.pointerType !== 'mouse' && event.pointerType !== 'touch')) return;

        usingPointer = true;
        mouseX = event.clientX;
        mouseY = event.clientY;
        clearTimeout(touchReleaseTimer);
        if (event.pointerType === 'touch') {
            touchReleaseTimer = setTimeout(() => {
                usingPointer = false;
                updateGeometry();
            }, 1200);
        }
        scheduleDraw();
    }, { passive: true });

    function drawArrow() {
        pendingFrame = null;

        if (geometryChanged) {
            geometryChanged = false;
            inContact = !reducedMotion.matches && !popup.classList.contains('active')
                && contact.getBoundingClientRect().top <= window.innerHeight * 0.65;

            if (!inContact) {
                canvas.classList.remove('active');
                clearTimeout(touchReleaseTimer);
                usingPointer = false;
                currX = currY = undefined;
                return;
            }

            targetRect = target.getBoundingClientRect();
            if (!usingPointer) {
                const rect = container.getBoundingClientRect();
                mouseX = rect.left + rect.width / 2;
                mouseY = rect.top + rect.height / 2;
            }

            const nextRatio = Math.min(window.devicePixelRatio || 1, 1.5);
            if (width !== window.innerWidth || height !== window.innerHeight || pixelRatio !== nextRatio) {
                width = window.innerWidth;
                height = window.innerHeight;
                pixelRatio = nextRatio;
                canvas.width = Math.round(width * pixelRatio);
                canvas.height = Math.round(height * pixelRatio);
                ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
            }
        }

        const moving = Math.hypot(mouseX - (currX ?? mouseX), mouseY - (currY ?? mouseY)) > 0.5;
        currX = moving ? currX + (mouseX - currX) * 0.22 : mouseX;
        currY = moving ? currY + (mouseY - currY) * 0.22 : mouseY;

        // Target center (@Freshebred link in footer)
        const rawTargetX = targetRect.left + targetRect.width / 2;
        const rawTargetY = targetRect.top + targetRect.height / 2;

        const rawDist = Math.hypot(rawTargetX - currX, rawTargetY - currY);

        canvas.classList.toggle('active', rawDist > 40);

        if (moving) scheduleDraw();
        if (rawDist <= 40) return;

        ctx.clearRect(0, 0, width, height);

        // Determine visible endpoint (clamp to bottom of viewport if footer isn't scrolled into view yet)
        let ex = rawTargetX;
        let ey = rawTargetY;
        const bottomMargin = 22;

        if (rawTargetY > height - bottomMargin && currY < height - bottomMargin) {
            const t = (height - bottomMargin - currY) / (rawTargetY - currY);
            ex = currX + (rawTargetX - currX) * Math.max(0.1, Math.min(1, t));
            ey = height - bottomMargin;
        } else {
            // Stop just outside the @Freshebred element box so the arrowhead doesn't cover the text
            const angleToTarget = Math.atan2(rawTargetY - currY, rawTargetX - currX);
            const padX = (targetRect.width / 2) + 12;
            const padY = (targetRect.height / 2) + 10;
            const stopDist = Math.min(
                rawDist * 0.35,
                Math.hypot(Math.cos(angleToTarget) * padX, Math.sin(angleToTarget) * padY)
            );
            ex = rawTargetX - Math.cos(angleToTarget) * stopDist;
            ey = rawTargetY - Math.sin(angleToTarget) * stopDist;
        }

        const fullDx = ex - currX;
        const fullDy = ey - currY;
        const fullDist = Math.hypot(fullDx, fullDy);

        if (fullDist > 20) {
            // Quadratic Bezier control point with smooth perpendicular curve
            const mx = (currX + ex) / 2;
            const my = (currY + ey) / 2;
            const nx = -fullDy / fullDist;
            const ny = fullDx / fullDist;
            const curveOffset = Math.min(fullDist * 0.22, 130);

            const cx = mx + nx * curveOffset;
            const cy = my + ny * curveOffset;

            // Offset start slightly away from the cursor tip along initial tangent
            const startAngle = Math.atan2(cy - currY, cx - currX);
            const startOffset = Math.min(18, fullDist * 0.2);
            const sx = currX + Math.cos(startAngle) * startOffset;
            const sy = currY + Math.sin(startAngle) * startOffset;

            // Tangent angle at the end of quadratic Bezier (from control point to end point)
            const endAngle = Math.atan2(ey - cy, ex - cx);
            const headLength = 14;
            const headSpread = Math.PI / 6.5;

            ctx.save();
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            // Curved shaft
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(cx, cy, ex, ey);
            ctx.stroke();

            // Arrowhead aligned with curve arrival tangent
            ctx.beginPath();
            ctx.moveTo(
                ex - headLength * Math.cos(endAngle - headSpread),
                ey - headLength * Math.sin(endAngle - headSpread)
            );
            ctx.lineTo(ex, ey);
            ctx.lineTo(
                ex - headLength * Math.cos(endAngle + headSpread),
                ey - headLength * Math.sin(endAngle + headSpread)
            );
            ctx.stroke();
            ctx.restore();
        }
    }

    updateGeometry();
}

// Start
loadContent();
