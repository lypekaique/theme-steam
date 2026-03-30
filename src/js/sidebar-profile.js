// steam + sidebar-profile combined
// Handles: nav bar positioning, dropdown theming, profile injection, hero backdrop

// ══════════════════════════════════════════
// HERO BACKDROP: game art ONLY on the content area
// Root keeps its gradient always; hero image goes on
// ._3xRRJfD2xy95i9NhJxLTp0 (sidebar + game page)
// so header & footer stay gradient-only
// ══════════════════════════════════════════
(function() {
    'use strict';
    const LOG = (...args) => console.log('[HeroBackdrop]', ...args);

    let currentSrc = '';
    let isOnLibrary = false;

    function clearHero(content) {
        content.style.removeProperty('background');
        content.style.removeProperty('background-size');
        content.style.removeProperty('background-position');
        content.style.removeProperty('background-repeat');
    }

    // Check if BIBLIOTECA tab is the active one (2nd nav item)
    function isLibraryActive() {
        const navItems = document.querySelectorAll('._7AlhCx3XGzBeIrQaCneUD');
        if (navItems.length >= 2) {
            return navItems[1].classList.contains('_1gqEjB5QsKT_NftD1dEsdZ');
        }
        return false;
    }

    function updateHero() {
        const content = document.querySelector('._3xRRJfD2xy95i9NhJxLTp0');
        if (!content) return;

        // Only show hero image when on BIBLIOTECA tab
        const libActive = isLibraryActive();

        if (!libActive) {
            if (isOnLibrary || currentSrc) {
                clearHero(content);
                currentSrc = '';
                isOnLibrary = false;
                LOG('Not on library — hero cleared');
            }
            return;
        }
        isOnLibrary = true;

        // Find the visible hero image
        const heroImg = document.querySelector('.HNbe3eZf6H7dtJ042x1vM:not(._3_IUVzR9tpG_JKEjhwXEAb):not(.HSQWw9HUAP6jtA2OZjS-u)');
        const src = (heroImg && heroImg.src && heroImg.src.includes('/')) ? heroImg.src : '';

        if (src === currentSrc) return;
        currentSrc = src;

        if (!src) {
            clearHero(content);
            LOG('No hero — cleared');
            return;
        }

        // Preload then apply on content area only
        const img = new Image();
        img.onload = () => {
            if (currentSrc !== src) return;

            // Layer 1: bottom fade (transparent top → dark bottom)
            // Layer 2: hero image (cover, pinned to top)
            content.style.setProperty('background',
                'linear-gradient(to bottom, ' +
                    'transparent 0%, ' +
                    'rgba(12, 16, 24, 0.25) 40%, ' +
                    'rgba(12, 16, 24, 0.8) 65%, ' +
                    'rgb(12, 16, 24) 82%), ' +
                'url("' + src + '")',
                'important'
            );
            content.style.setProperty('background-size', 'auto, cover', 'important');
            content.style.setProperty('background-position', 'center, center top', 'important');
            content.style.setProperty('background-repeat', 'no-repeat, no-repeat', 'important');

            LOG('Hero set on content:', src.substring(src.lastIndexOf('/') + 1));
        };
        img.onerror = () => {
            LOG('Hero load failed:', src);
        };
        img.src = src;
    }

    function init() {
        const root = document.querySelector('._1ENHEsrSLcTRtPQFl1F-wL');
        if (!root) { setTimeout(init, 500); return; }

        // MutationObserver for DOM changes (new hero img added, src changed, etc.)
        const mo = new MutationObserver(() => requestAnimationFrame(updateHero));
        mo.observe(root, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['src', 'class', 'style']
        });

        // Initial check
        updateHero();

        // Fast poll (150ms) — catches game switches & tab changes near-instantly
        setInterval(() => {
            const libActive = isLibraryActive();
            if (!libActive) {
                if (isOnLibrary || currentSrc) {
                    currentSrc = '';
                    updateHero();
                }
                return;
            }
            const heroImg = document.querySelector('.HNbe3eZf6H7dtJ042x1vM:not(._3_IUVzR9tpG_JKEjhwXEAb):not(.HSQWw9HUAP6jtA2OZjS-u)');
            const src = (heroImg && heroImg.src && heroImg.src.includes('/')) ? heroImg.src : '';
            if (src !== currentSrc) {
                LOG('Poll detected change:', currentSrc, '→', src);
                currentSrc = '';
                updateHero();
            }
        }, 150);

        LOG('Observer started');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 100);
    }
})();

// ══════════════════════════════════════════
// NAV BAR: move navigation into the top bar
// ══════════════════════════════════════════
(function() {
    'use strict';
    const LOG = (...args) => console.log('[Steam]', ...args);

    function moveNavIntoTopBarOnce() {
        const topBar = document.querySelector('._39oUCO1OuizVPwcnnv88no')
            || document.querySelector('[class*="_39oUCO1OuizVPwcnnv88no"]');
        const nav = document.querySelector('._3Z3ohQ8-1NKnCZkbS6fvy')
            || document.querySelector('[class*="_3Z3ohQ8-1NKnCZkbS6fvy"]');
        if (!topBar || !nav) return false;
        if (nav.parentElement === topBar) return true;
        const menu = topBar.querySelector('._1Ky59qmywxOUtNcI1cgmkX')
            || topBar.querySelector('[class*="_1Ky59qmywxOUtNcI1cgmkX"]');
        try {
            if (menu && menu.parentElement === topBar) menu.after(nav);
            else topBar.appendChild(nav);
            LOG('Nav moved inside top bar');
            return true;
        } catch (e) { LOG('Nav move failed:', e); return false; }
    }

    (function keepNavInTopBar() {
        let okOnce = false;
        const tick = () => { const ok = moveNavIntoTopBarOnce(); if (ok) okOnce = true; };
        tick();
        const intervalId = setInterval(tick, 250);
        setTimeout(() => clearInterval(intervalId), 30000);
        const mo = new MutationObserver(tick);
        mo.observe(document.documentElement, { childList: true, subtree: true });
        setTimeout(() => { if (okOnce) mo.disconnect(); }, 45000);
    })();

    // ══════════════════════════════════════════
    // DROPDOWN THEME: detect & style all dropdowns
    // ══════════════════════════════════════════
    (function patchDropdowns() {
        const GRADIENT = 'linear-gradient(180deg, rgb(var(--theme-color-5)) 0%, rgb(var(--theme-color-2)) 40%, rgb(var(--theme-color-1)) 100%)';
        function styleDropdown(el) {
            if (el.dataset.themed) return;
            el.dataset.themed = '1';
            el.style.setProperty('background', GRADIENT, 'important');
            el.style.setProperty('background-image', 'none', 'important');
            el.style.setProperty('border', 'none', 'important');
            el.style.setProperty('border-radius', '8px', 'important');
            el.style.setProperty('box-shadow', '0 8px 32px rgba(0,0,0,0.5)', 'important');
            el.style.setProperty('padding', '4px 0', 'important');
        }
        function scanDropdowns() {
            document.querySelectorAll('[id^="dropdownmenu"]').forEach(styleDropdown);
            document.querySelectorAll('[role="listbox"], [role="menu"]').forEach(styleDropdown);
            document.querySelectorAll('[class*="contextMenu"], [class*="ContextMenu"], [class*="popup_menu"], [class*="PopupMenu"]').forEach(styleDropdown);
        }
        const dmo = new MutationObserver(() => scanDropdowns());
        dmo.observe(document.documentElement, { childList: true, subtree: true });
        scanDropdowns();
    })();

    LOG('Initialized');
})();

// ══════════════════════════════════════════
// SIDEBAR PROFILE INJECTION
// ══════════════════════════════════════════
(async function() {
    'use strict';

    const LOG = (...args) => console.log('[SidebarProfile]', ...args);

    function waitForElement(selector, timeout = 20000) {
        return new Promise((resolve, reject) => {
            const el = document.querySelector(selector);
            if (el) return resolve(el);
            const root = document.documentElement || document.body;
            if (!root) {
                // Fallback: poll until ready
                const start = Date.now();
                const poll = setInterval(() => {
                    const el = document.querySelector(selector);
                    if (el) { clearInterval(poll); resolve(el); }
                    else if (Date.now() - start > timeout) { clearInterval(poll); reject('Timeout: ' + selector); }
                }, 200);
                return;
            }
            const observer = new MutationObserver(() => {
                const el = document.querySelector(selector);
                if (el) { observer.disconnect(); resolve(el); }
            });
            observer.observe(root, { childList: true, subtree: true });
            setTimeout(() => { observer.disconnect(); reject('Timeout: ' + selector); }, timeout);
        });
    }

    function getFullAvatarUrl(url) {
        if (!url) return '';
        if (url.includes('_full')) return url;
        return url.replace(/_medium\.jpg/, '_full.jpg')
                   .replace(/\.jpg$/, '_full.jpg')
                   .replace(/_full_full/, '_full');
    }

    const STATES_PT = {
        0: { text: 'Off-line', color: '#898989' },
        1: { text: 'Disponível', color: '#57cbde' },
        2: { text: 'Não perturbe', color: '#e05f5f' },
        3: { text: 'Ausente', color: '#d4a94b' },
        4: { text: 'Invisível', color: '#898989' },
        5: { text: 'Disponível', color: '#57cbde' },
        6: { text: 'Em jogo', color: '#a4d007' },
        7: { text: 'Invisível', color: '#898989' }
    };

    // Dropdown options — state codes match g_FriendsUIApp.FriendStore.SetUserPersonaState()
    const STATUS_OPTIONS = [
        { state: 1, text: 'Disponível', desc: '', color: '#57cbde' },
        { state: 3, text: 'Ausente', desc: '', color: '#d4a94b' },
        { state: 7, text: 'Invisível', desc: 'Aparecer off-line, mas ainda poder conversar', color: '#898989' },
        { state: 0, text: 'Off-line', desc: 'Desconectar-se da lista e conversas', color: '#898989' },
    ];

    // BroadcastChannel for cross-window communication with friends panel
    const statusChannel = new BroadcastChannel('steam-skin-status');

    // SVG icons
    const ICON_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>';
    const ICON_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
    const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8" fill="currentColor" stroke="none"/></svg>';
    const ICON_CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
    const ICON_HOME = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10s3-3 4.5-4c1.7-1.2 3.3-2 5.5-2s3.8.8 5.5 2c1.5 1 4.5 4 4.5 4"/><path d="M4 14c0 3.5 2.5 6 5 6h6c2.5 0 5-2.5 5-6"/><circle cx="9" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1" fill="currentColor" stroke="none"/><rect x="7" y="11" width="4" height="1.5" rx="0.5" fill="currentColor" stroke="none"/><rect x="9" y="10" width="1.5" height="4" rx="0.5" fill="currentColor" stroke="none"/></svg>';
    function deepFind(obj, keys, maxDepth = 4, depth = 0) {
        if (!obj || typeof obj !== 'object' || depth > maxDepth) return null;
        for (const key of keys) {
            if (obj[key] !== undefined && obj[key] !== null && obj[key] !== '') return obj[key];
        }
        for (const k of Object.keys(obj)) {
            try {
                const val = deepFind(obj[k], keys, maxDepth, depth + 1);
                if (val) return val;
            } catch(e) {}
        }
        return null;
    }

    try {
        LOG('Waiting for sidebar element...');
        let sidebar = null;
        const SIDEBAR_SELECTORS = [
            '._3x1HklzyDs4TEjACrRO2tB',
            '[class*="_3x1HklzyDs4TEjACrRO2tB"]',
            '[class*="GameListHomeAndSearch"]',
            '[class*="gamelistbar"]',
        ];
        for (const sel of SIDEBAR_SELECTORS) {
            try {
                sidebar = await waitForElement(sel, 5000);
                LOG('Sidebar found with selector:', sel);
                break;
            } catch(e) {
                LOG('Selector failed:', sel);
            }
        }
        // Last resort: find any large left-side panel
        if (!sidebar) {
            LOG('All selectors failed, trying broad fallback...');
            await new Promise(r => setTimeout(r, 3000));
            sidebar = document.querySelector('._3x1HklzyDs4TEjACrRO2tB')
                || document.querySelector('[class*="GameList"]')?.closest('[class*="Container"]')
                || document.querySelector('[class*="AllApps"]')?.parentElement;
            if (sidebar) LOG('Sidebar found via broad fallback');
        }
        if (!sidebar) throw 'Sidebar not found after all attempts';
        if (document.getElementById('custom-profile-header')) return;

        let username = '';
        let avatarUrl = '';
        let personaState = -1;
        let steamId = '';

        // ══════════════════════════════════════════
        // METHOD 1: SteamClient API
        // ══════════════════════════════════════════
        if (typeof SteamClient !== 'undefined') {
            LOG('SteamClient found. Keys:', Object.keys(SteamClient).join(', '));

            // Get SteamID
            try {
                if (SteamClient.User) {
                    LOG('SteamClient.User keys:', Object.keys(SteamClient.User).join(', '));
                    if (SteamClient.User.GetSteamID) {
                        steamId = await SteamClient.User.GetSteamID();
                        LOG('SteamID:', steamId);
                    }
                }
            } catch(e) { LOG('GetSteamID error:', e); }

            // GetLoginUsers — dump ALL properties
            try {
                if (SteamClient.User && SteamClient.User.GetLoginUsers) {
                    const users = await SteamClient.User.GetLoginUsers();
                    LOG('LoginUsers raw:', JSON.stringify(users));
                    if (users && users.length > 0) {
                        const u = users[0];
                        // Try ANY string property as username (first non-steamid string)
                        for (const [k, v] of Object.entries(u)) {
                            LOG(`  user.${k} = ${JSON.stringify(v)} (${typeof v})`);
                            if (typeof v === 'string' && v.length > 0 && v.length < 50 && !v.startsWith('7656')) {
                                if (!username) {
                                    username = v;
                                    LOG('  → using as username');
                                }
                            }
                            if (!steamId && typeof v === 'string' && v.startsWith('7656') && v.length === 17) {
                                steamId = v;
                            }
                        }
                    }
                }
            } catch(e) { LOG('GetLoginUsers error:', e); }

            // Try Settings store
            try {
                if (SteamClient.Settings) {
                    LOG('SteamClient.Settings keys:', Object.keys(SteamClient.Settings).join(', '));
                }
            } catch(e) {}
        } else {
            LOG('SteamClient NOT found');
        }

        // ══════════════════════════════════════════
        // METHOD 2: Known global stores
        // ══════════════════════════════════════════
        if (!username) {
            const storeNames = [
                'appStore', 'loginStore', 'settingsStore', 'friendStore',
                'g_PopupManager', 'g_FriendsUIApp', 'g_FriendStore',
                'LocalStore', 'UserStore'
            ];
            for (const name of storeNames) {
                try {
                    const obj = window[name];
                    if (!obj) continue;
                    LOG(`window.${name} found, keys:`, Object.keys(obj).slice(0, 20).join(', '));
                    const found = deepFind(obj, ['strPersonaName', 'personaName', 'persona_name', 'm_strPersonaName', 'strAccountName']);
                    if (found) {
                        username = found;
                        LOG(`  → username from ${name}:`, username);
                        break;
                    }
                } catch(e) {}
            }
        }

        // ══════════════════════════════════════════
        // METHOD 3: Scan ALL window properties for persona data
        // ══════════════════════════════════════════
        if (!username) {
            LOG('Scanning window properties...');
            for (const key of Object.keys(window)) {
                try {
                    const obj = window[key];
                    if (!obj || typeof obj !== 'object') continue;
                    const found = deepFind(obj, ['strPersonaName', 'personaName', 'm_strPersonaName'], 3);
                    if (found && typeof found === 'string' && found.length > 0 && found.length < 50) {
                        username = found;
                        LOG(`  → username from window.${key}:`, username);
                        break;
                    }
                } catch(e) {}
            }
        }

        // ══════════════════════════════════════════
        // METHOD 4: React fiber traversal
        // ══════════════════════════════════════════
        if (!username) {
            try {
                const roots = document.querySelectorAll('[id]');
                for (const rootEl of roots) {
                    const fiberKey = Object.keys(rootEl).find(k =>
                        k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')
                    );
                    if (!fiberKey) continue;
                    LOG('React fiber found on #' + rootEl.id);
                    let fiber = rootEl[fiberKey];
                    let depth = 0;
                    while (fiber && depth < 80) {
                        try {
                            const s = fiber.memoizedState;
                            const p = fiber.memoizedProps;
                            for (const obj of [s, p]) {
                                if (obj && typeof obj === 'object') {
                                    for (const k of ['strPersonaName', 'personaName', 'persona_name']) {
                                        if (obj[k] && typeof obj[k] === 'string') {
                                            username = obj[k];
                                            LOG(`  → username from fiber.${k}:`, username);
                                        }
                                    }
                                }
                            }
                        } catch(e) {}
                        if (username) break;
                        fiber = fiber.return;
                        depth++;
                    }
                    if (username) break;
                }
            } catch(e) { LOG('Fiber error:', e); }
        }

        // ══════════════════════════════════════════
        // METHOD 5: Steam Community XML (may be blocked by CORS)
        // ══════════════════════════════════════════
        if (steamId && (!username || !avatarUrl)) {
            try {
                LOG('Trying XML fetch for steamid:', steamId);
                const resp = await fetch(`https://steamcommunity.com/profiles/${steamId}/?xml=1`);
                const text = await resp.text();
                LOG('XML response length:', text.length);
                if (!username) {
                    const m = text.match(/<steamID><!\[CDATA\[(.*?)\]\]><\/steamID>/);
                    if (m) { username = m[1]; LOG('XML username:', username); }
                }
                if (!avatarUrl) {
                    const m = text.match(/<avatarFull><!\[CDATA\[(.*?)\]\]><\/avatarFull>/);
                    if (m) { avatarUrl = m[1]; LOG('XML avatar:', avatarUrl); }
                }
                const stateM = text.match(/<onlineState>(.*?)<\/onlineState>/);
                if (stateM) {
                    const s = stateM[1].toLowerCase();
                    if (s === 'online') personaState = 1;
                    else if (s === 'offline') personaState = 0;
                    else if (s === 'in-game') personaState = 6;
                    else if (s === 'busy') personaState = 2;
                    else if (s === 'away') personaState = 3;
                    LOG('XML state:', s, '→', personaState);
                }
            } catch(e) { LOG('XML fetch failed (CORS?):', e.message); }
        }

        // ══════════════════════════════════════════
        // DOM fallbacks
        // ══════════════════════════════════════════
        if (!avatarUrl) {
            const img = document.querySelector('img[src*="avatars.steamstatic"], img[src*="avatars.akamai"]');
            if (img) { avatarUrl = getFullAvatarUrl(img.src); LOG('DOM avatar:', avatarUrl); }
        }
        if (!username) {
            const el = document.querySelector('.nOdcT-MoOaXGePXLyPe0H');
            if (el) { username = el.textContent.trim(); LOG('DOM username (.nOdcT):', username); }
        }
        if (!username) {
            const el = document.querySelector('[class*="personanameandstatus"] [class*="personaname"]');
            if (el) { username = el.textContent.trim(); LOG('DOM username:', username); }
        }
        if (!username) {
            const el = document.querySelector('[class*="PersonaName"], [class*="personaname"]');
            if (el) { username = el.textContent.trim(); LOG('DOM username fallback:', username); }
        }

        // Try to detect persona state from the user panel area
        if (personaState < 0) {
            const userPanel = document.querySelector('._4ZTzGZ5TTgFyfw1DcXLXS');
            if (userPanel) {
                // Look for sibling/child elements that contain status text
                const allText = userPanel.parentElement ? userPanel.parentElement.textContent.toLowerCase() : '';
                LOG('User panel parent text:', allText);
                if (allText.includes('em jogo') || allText.includes('in-game')) personaState = 6;
                else if (allText.includes('online') || allText.includes('em linha')) personaState = 1;
                else if (allText.includes('ausente') || allText.includes('away')) personaState = 3;
                else if (allText.includes('ocupado') || allText.includes('busy')) personaState = 2;
                else if (allText.includes('invis')) personaState = 4;
                else if (allText.includes('offline')) personaState = 0;
                if (personaState >= 0) LOG('Status from user panel:', personaState);
            }
        }

        // Default persona state to online if not detected
        if (personaState < 0) personaState = 1;
        if (!username) username = 'Steam User';
        const stateInfo = STATES_PT[personaState] || STATES_PT[1];

        LOG('FINAL → name:', username, '| state:', stateInfo.text, '| avatar:', avatarUrl ? 'yes' : 'no', '| steamId:', steamId);

        // ══════════════════════════════════════════
        // BUILD HTML
        // Layout: avatar left | right: username, estado, separator+buttons
        // ══════════════════════════════════════════
        const header = document.createElement('div');
        header.id = 'custom-profile-header';
        header.innerHTML = `
            <div class="profile-avatar-wrapper">
                <div class="profile-avatar">
                    ${avatarUrl ? `<img src="${avatarUrl}" alt="" />` : ''}
                </div>
                <div class="profile-menu-dropdown">
                    <div class="profile-menu-item" data-action="profile">Meu perfil</div>
                    <div class="profile-menu-item" data-action="account">Detalhes da conta</div>
                    <div class="profile-menu-item" data-action="store-prefs">Preferências da loja</div>
                    <div class="profile-menu-item" data-action="wallet">Ver minha Carteira</div>
                    <div class="profile-menu-sep"></div>
                    <div class="profile-menu-item" data-action="switch">Trocar conta...</div>
                    <div class="profile-menu-item" data-action="logout">Finalizar sessão...</div>
                </div>
            </div>
            <div class="profile-right">
                <div class="profile-username">${username}</div>
                <div class="profile-status-wrapper">
                    <span class="profile-status" title="Clique para alterar">STATUS: <span class="profile-status-value" style="color:${stateInfo.color}">${stateInfo.text}</span> <span class="status-arrow">▾</span></span>
                    <div class="profile-status-dropdown">
                        ${STATUS_OPTIONS.map(opt => `
                            <div class="status-option" data-state="${opt.state}">
                                <span class="status-dot" style="background:${opt.color}"></span>
                                <div class="status-option-text">
                                    <span class="status-option-name">${opt.text}</span>
                                    ${opt.desc ? `<span class="status-option-desc">${opt.desc}</span>` : ''}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="profile-separator-row">
                    <div class="profile-separator"></div>
                    <div class="profile-toolbar">
                        <div class="toolbar-icons">
                            <div class="toolbar-btn btn-home" title="Página inicial">${ICON_HOME}</div>
                            <div class="toolbar-btn btn-clock" title="Recentes">${ICON_CLOCK}</div>
                            <div class="toolbar-btn btn-play" title="Prontos para jogar">${ICON_PLAY}</div>
                        </div>
                        <div class="toolbar-btn search-toggle" title="Buscar">${ICON_SEARCH}</div>
                        <div class="toolbar-search">
                            <input type="text" placeholder="Buscar por nome..." spellcheck="false" />
                            <div class="toolbar-btn search-close" title="Fechar">${ICON_CLOSE}</div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        sidebar.insertBefore(header, sidebar.firstChild);

        // ══════════════════════════════════════════
        // AVATAR RETRY: if avatar wasn't found, watch DOM and update when available
        // ══════════════════════════════════════════
        if (!avatarUrl) {
            LOG('Avatar not found yet, watching DOM...');
            const avatarImg = header.querySelector('.profile-avatar');
            let avatarFound = false;
            const tryFindAvatar = () => {
                if (avatarFound) return true;
                const img = document.querySelector('img[src*="avatars.steamstatic"], img[src*="avatars.akamai"]');
                if (img && img.src) {
                    const url = getFullAvatarUrl(img.src);
                    avatarImg.innerHTML = `<img src="${url}" alt="" />`;
                    avatarFound = true;
                    LOG('Avatar found (retry):', url);
                    return true;
                }
                return false;
            };
            const avatarInterval = setInterval(() => {
                if (tryFindAvatar()) clearInterval(avatarInterval);
            }, 500);
            setTimeout(() => clearInterval(avatarInterval), 30000);
        }

        // ══════════════════════════════════════════
        // AVATAR CLICK: toggle custom profile menu dropdown
        // ══════════════════════════════════════════
        const avatarWrapper = header.querySelector('.profile-avatar-wrapper');
        const profileMenuDropdown = header.querySelector('.profile-menu-dropdown');
        if (avatarWrapper && profileMenuDropdown) {
            const avatarEl = avatarWrapper.querySelector('.profile-avatar');
            avatarEl.style.cursor = 'pointer';
            avatarEl.addEventListener('click', (e) => {
                e.stopPropagation();
                profileMenuDropdown.classList.toggle('open');
                LOG('Profile menu toggled');
            });

            document.addEventListener('click', () => profileMenuDropdown.classList.remove('open'));
            profileMenuDropdown.addEventListener('click', (e) => e.stopPropagation());

            profileMenuDropdown.querySelectorAll('.profile-menu-item').forEach(item => {
                item.addEventListener('click', () => {
                    const action = item.dataset.action;
                    profileMenuDropdown.classList.remove('open');
                    LOG('Profile menu action:', action);
                    switch(action) {
                        case 'profile':
                            SteamClient?.URL?.ExecuteSteamURL?.('steam://url/SteamIDMyProfile') ||
                            window.open('https://steamcommunity.com/my', '_blank');
                            break;
                        case 'account':
                            SteamClient?.URL?.ExecuteSteamURL?.('steam://url/StoreAccount') ||
                            window.open('https://store.steampowered.com/account/', '_blank');
                            break;
                        case 'store-prefs':
                            SteamClient?.URL?.ExecuteSteamURL?.('steam://url/StoreAccount/preferences') ||
                            window.open('https://store.steampowered.com/account/preferences/', '_blank');
                            break;
                        case 'wallet':
                            SteamClient?.URL?.ExecuteSteamURL?.('steam://url/StoreAccount/store_transactions') ||
                            window.open('https://store.steampowered.com/account/store_transactions/', '_blank');
                            break;
                        case 'switch':
                            SteamClient?.User?.StartChangeAccountFlow?.();
                            break;
                        case 'logout':
                            SteamClient?.User?.StartShutdown?.(false);
                            break;
                    }
                });
            });
        }

        // ══════════════════════════════════════════
        // STATUS DROPDOWN: click to change persona state
        // ══════════════════════════════════════════
        const statusLine = header.querySelector('.profile-status');
        const statusDropdown = header.querySelector('.profile-status-dropdown');
        const statusValueEl = header.querySelector('.profile-status-value');

        statusLine.addEventListener('click', (e) => {
            e.stopPropagation();
            statusDropdown.classList.toggle('open');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', () => {
            statusDropdown.classList.remove('open');
        });
        statusDropdown.addEventListener('click', (e) => e.stopPropagation());

        // Listen for persona state updates from friends window
        statusChannel.addEventListener('message', (e) => {
            if (e.data && (e.data.type === 'personaStateChanged' || e.data.type === 'currentPersonaState')) {
                const s = e.data.state;
                const info = STATES_PT[s] || STATES_PT[1];
                if (statusValueEl && statusValueEl.textContent !== info.text) {
                    statusValueEl.textContent = info.text;
                    statusValueEl.style.color = info.color;
                    LOG('Status updated from friends window:', info.text, '(state:', s, ')');
                }
            }
        });

        // Handle option clicks — send to friends window via BroadcastChannel
        statusDropdown.querySelectorAll('.status-option').forEach(opt => {
            opt.addEventListener('click', () => {
                const targetState = parseInt(opt.dataset.state);
                const info = STATES_PT[targetState];
                LOG('Status change requested:', info.text, '(state:', targetState, ')');

                // Update our UI immediately
                statusValueEl.textContent = info.text;
                statusValueEl.style.color = info.color;
                statusDropdown.classList.remove('open');

                // Send to friends window via BroadcastChannel
                statusChannel.postMessage({ type: 'setPersonaState', state: targetState });
                LOG('Sent setPersonaState to friends window');
            });
        });

        // ══════════════════════════════════════════
        // HOME LINK: click the original Steam home link
        // ══════════════════════════════════════════
        const homeLink = header.querySelector('.profile-home-link');
        if (homeLink) {
            homeLink.addEventListener('click', (e) => {
                e.preventDefault();
                const originalHome = document.querySelector('a._3pSPluBgf0NeR1kkCLWMhR');
                if (originalHome) {
                    originalHome.click();
                    LOG('Home link clicked → navigated via Steam router');
                } else {
                    LOG('Original home link not found, using href fallback');
                    window.location.href = '/library/home';
                }
            });
        }

        // ══════════════════════════════════════════
        // HOME BUTTON (toolbar): navigate to library home
        // ══════════════════════════════════════════
        const homeBtn = header.querySelector('.btn-home');
        if (homeBtn) {
            homeBtn.addEventListener('click', () => {
                const originalHome = document.querySelector('a._3pSPluBgf0NeR1kkCLWMhR');
                if (originalHome) {
                    originalHome.click();
                    LOG('Home btn clicked → navigated via Steam router');
                } else {
                    window.location.href = '/library/home';
                }
            });
        }

        // ══════════════════════════════════════════
        // SEARCH: type directly into Steam's real search input
        // Our custom input is just a visual proxy; the real work
        // happens on Steam's hidden .DialogInput
        // ══════════════════════════════════════════
        const toolbar = header.querySelector('.profile-toolbar');
        const searchToggle = header.querySelector('.search-toggle');
        const searchClose = header.querySelector('.search-close');
        const toolbarSearch = header.querySelector('.toolbar-search');
        const searchInput = header.querySelector('.toolbar-search input');
        let steamSearchReady = false;

        function getSteamSearchContainer() {
            return sidebar.querySelector('._20QAC4WMXm8qFE8waUT5oo');
        }

        function getSteamSearchInput() {
            return sidebar.querySelector('._20QAC4WMXm8qFE8waUT5oo input');
        }

        function activateSteamSearch() {
            // Click Steam's own search toggle button to activate the search
            const steamSearchBtn = sidebar.querySelector('._1ZS_xta5HMXzR8JgxDH6n7 button[class*="Search"], ._1ZS_xta5HMXzR8JgxDH6n7 [class*="search"]');
            if (steamSearchBtn && !steamSearchReady) {
                steamSearchBtn.click();
                LOG('Clicked Steam search toggle');
            }
            // Make sure the container is visible but offscreen
            const container = getSteamSearchContainer();
            if (container) {
                container.style.cssText = 'display:flex!important;position:absolute!important;left:-9999px!important;opacity:0!important;pointer-events:auto!important;width:300px!important;height:30px!important;';
                steamSearchReady = true;
            }
            return getSteamSearchInput();
        }

        function typeIntoSteamSearch(value) {
            const steamInput = getSteamSearchInput();
            if (!steamInput) {
                LOG('Steam search input not found, activating...');
                activateSteamSearch();
                setTimeout(() => typeIntoSteamSearch(value), 200);
                return;
            }
            // Focus Steam's input, set value via native setter, fire React events
            steamInput.focus();
            const nativeSetter = Object.getOwnPropertyDescriptor(
                window.HTMLInputElement.prototype, 'value'
            ).set;
            nativeSetter.call(steamInput, value);
            steamInput.dispatchEvent(new Event('input', { bubbles: true }));
            steamInput.dispatchEvent(new Event('change', { bubbles: true }));
            // Also fire React's synthetic event via KeyboardEvent
            steamInput.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
            steamInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
            LOG('Typed into Steam search:', value);
            // Return focus to our input
            setTimeout(() => searchInput.focus(), 50);
        }

        // Stop propagation on our input so Steam doesn't interfere
        ['mousedown', 'mouseup', 'click', 'focus', 'focusin'].forEach(evt => {
            searchInput.addEventListener(evt, (e) => e.stopPropagation(), true);
        });

        let syncTimer = null;
        searchInput.addEventListener('input', () => {
            if (syncTimer) clearTimeout(syncTimer);
            syncTimer = setTimeout(() => typeIntoSteamSearch(searchInput.value), 150);
        });

        searchInput.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Escape') searchClose.click();
        });

        searchToggle.addEventListener('click', () => {
            toolbar.classList.add('searching');
            toolbarSearch.classList.add('active');
            searchToggle.style.display = 'none';
            activateSteamSearch();
            setTimeout(() => searchInput.focus(), 350);
        });

        searchClose.addEventListener('click', () => {
            toolbar.classList.remove('searching');
            toolbarSearch.classList.remove('active');
            searchToggle.style.display = '';
            searchInput.value = '';
            typeIntoSteamSearch('');
        });

        // ── Clock / Play buttons: click Steam's original sort buttons (both can be active) ──
        const btnClock = header.querySelector('.btn-clock');
        const btnPlay = header.querySelector('.btn-play');

        btnClock.addEventListener('click', () => {
            const btns = sidebar.querySelectorAll('._1ZS_xta5HMXzR8JgxDH6n7 ._3mzKdQXht__YHo6PX1LmB6');
            if (btns[0]) btns[0].click();
            btnClock.classList.toggle('active');
        });
        btnPlay.addEventListener('click', () => {
            const btns = sidebar.querySelectorAll('._1ZS_xta5HMXzR8JgxDH6n7 ._3mzKdQXht__YHo6PX1LmB6');
            if (btns[1]) btns[1].click();
            btnPlay.classList.toggle('active');
        });

        // ── Periodically update avatar, username, AND live status ──
        let pollAttempts = 0;
        const statusEl = header.querySelector('.profile-status-value');

        // Try to register for persona state changes via SteamClient
        async function getPersonaState() {
            // Method 1: SteamClient.User — most reliable
            try {
                if (typeof SteamClient !== 'undefined' && SteamClient.User) {
                    // Try various known API methods
                    if (SteamClient.User.GetPersonaState) {
                        const s = await SteamClient.User.GetPersonaState();
                        if (typeof s === 'number' && s >= 0 && s <= 6) return s;
                    }
                    if (SteamClient.User.GetUserPersonaState) {
                        const s = await SteamClient.User.GetUserPersonaState();
                        if (typeof s === 'number' && s >= 0 && s <= 6) return s;
                    }
                }
            } catch(e) { LOG('SteamClient persona error:', e); }

            // Method 2: Check the user panel area (._4ZTzGZ5TTgFyfw1DcXLXS parent)
            try {
                const userPanel = document.querySelector('._4ZTzGZ5TTgFyfw1DcXLXS');
                if (userPanel && userPanel.parentElement) {
                    // Scan all siblings and children for status text
                    const parent = userPanel.parentElement;
                    const children = parent.querySelectorAll('*');
                    for (const child of children) {
                        if (child.children.length > 0) continue; // only leaf nodes
                        const t = child.textContent.toLowerCase().trim();
                        if (!t || t.length > 30) continue;
                        if (t === username?.toLowerCase()) continue; // skip username
                        if (t.includes('em jogo') || t.includes('in-game') || t.includes('jogando')) return 6;
                        if (t === 'online' || t === 'em linha') return 1;
                        if (t === 'ausente' || t === 'away') return 3;
                        if (t === 'ocupado' || t === 'busy') return 2;
                        if (t.includes('invis')) return 4;
                        if (t === 'offline') return 0;
                    }
                }
            } catch(e) { LOG('User panel status error:', e); }

            // Method 3: Check any element with status-like classes
            try {
                const statusIndicators = document.querySelectorAll('[class*="online"], [class*="Online"], [class*="offline"], [class*="Offline"], [class*="away"], [class*="Away"], [class*="ingame"], [class*="InGame"]');
                for (const el of statusIndicators) {
                    const cls = el.className.toLowerCase();
                    if (cls.includes('ingame')) return 6;
                    if (cls.includes('online') && !cls.includes('offline')) return 1;
                    if (cls.includes('away')) return 3;
                    if (cls.includes('busy')) return 2;
                    if (cls.includes('offline')) return 0;
                }
            } catch(e) {}

            return -1;
        }

        const poll = setInterval(async () => {
            pollAttempts++;

            // Avatar
            if (!header.querySelector('.profile-avatar img')) {
                const img = document.querySelector('img[src*="avatars.steamstatic"], img[src*="avatars.akamai"]');
                if (img && img.src) {
                    header.querySelector('.profile-avatar').innerHTML = `<img src="${getFullAvatarUrl(img.src)}" alt="" />`;
                    LOG('Avatar found on poll #' + pollAttempts);
                }
            }

            // Username
            if (header.querySelector('.profile-username').textContent === 'Steam User') {
                const el = document.querySelector('.nOdcT-MoOaXGePXLyPe0H')
                        || document.querySelector('[class*="personanameandstatus"] [class*="personaname"]')
                        || document.querySelector('[class*="PersonaName"]');
                if (el && el.textContent.trim() && el.textContent.trim() !== 'Steam User') {
                    const name = el.textContent.trim();
                    header.querySelector('.profile-username').textContent = name;
                    LOG('Username found on poll #' + pollAttempts + ':', name);
                }
            }

            // Live persona state
            try {
                const liveState = await getPersonaState();
                if (liveState >= 0 && statusEl) {
                    const info = STATES_PT[liveState] || STATES_PT[1];
                    if (statusEl.textContent !== info.text) {
                        statusEl.textContent = info.text;
                        statusEl.style.color = info.color;
                        LOG('Live status updated to:', info.text, '(state:', liveState, ')');
                    }
                }
            } catch(e) { LOG('Status poll error:', e); }

            if (pollAttempts > 120) clearInterval(poll);
        }, 3000);

        // Also try to get status immediately
        getPersonaState().then(s => {
            if (s >= 0 && statusEl) {
                const info = STATES_PT[s] || STATES_PT[1];
                statusEl.textContent = info.text;
                statusEl.style.color = info.color;
                LOG('Initial status:', info.text);
            }
        });

        LOG('Injected OK');

    } catch(e) {
        LOG('Error:', e);
    }
})();

// ══════════════════════════════════════════
// GAME HEADER: show 600x900 portrait via CSS ::before pseudo-element
// Strategy: inject a <style> tag into <head> that sets background-image
// on ._9EHg918wH6CQCQlD5PWOO::before. React cannot remove:
//   - <style> elements in <head> (outside React's tree)
//   - CSS pseudo-elements (::before/::after)
// ══════════════════════════════════════════
(function() {
    'use strict';
    const LOG = (...args) => console.log('[GameHeader]', ...args);
    const STYLE_ID = 'cgh-portrait-style';
    let currentAppId = '';

    function getAppId() {
        // Method 1: data-appid attribute
        var el = document.querySelector('[data-appid]');
        if (el) {
            var id = el.getAttribute('data-appid');
            if (id && /^\d+$/.test(id)) return id;
        }
        // Method 2: hero image URL
        var heroEl = document.querySelector('.HNbe3eZf6H7dtJ042x1vM');
        if (heroEl && heroEl.src) {
            var m = heroEl.src.match(/\/(\d+)\//);
            if (m) return m[1];
        }
        // Method 3: capsule image URL in game info bar
        var capsule = document.querySelector('._2MBVRXpsw6DUjs7937DWZW img');
        if (capsule && capsule.src) {
            var m2 = capsule.src.match(/\/assets\/(\d+)\//);
            if (m2) return m2[1];
        }
        // Method 4: any image with /assets/ path
        var imgs = document.querySelectorAll('img[src*="/assets/"]');
        for (var i = 0; i < imgs.length; i++) {
            var m3 = imgs[i].src.match(/\/assets\/(\d+)\//);
            if (m3) return m3[1];
        }
        return '';
    }

    function getOrCreateStyle() {
        var el = document.getElementById(STYLE_ID);
        if (!el) {
            el = document.createElement('style');
            el.id = STYLE_ID;
            document.head.appendChild(el);
            LOG('Style element created in <head>');
        }
        return el;
    }

    function findLocalSubfolderImages(appId) {
        // Some games store images in /assets/{appId}/{hash}/library_capsule.jpg
        // We need to discover the hash subfolder from multiple sources
        var results = [];
        var found = {};
        var hashRegex = new RegExp(appId + '/([a-f0-9]{20,})/', 'g');

        function addHash(hash, source) {
            if (found[hash]) return;
            found[hash] = true;
            var basePath = '/assets/' + appId + '/' + hash + '/';
            results.push(basePath + 'library_600x900.jpg');
            results.push(basePath + 'library_capsule.jpg');
            LOG('Found subfolder from ' + source + ':', basePath);
        }

        // Method 1: performance entries — catches ALL resources loaded for this appId
        try {
            if (window.performance && performance.getEntriesByType) {
                var entries = performance.getEntriesByType('resource');
                for (var i = 0; i < entries.length; i++) {
                    var name = entries[i].name;
                    if (name.indexOf(appId) === -1) continue;
                    var m;
                    hashRegex.lastIndex = 0;
                    while ((m = hashRegex.exec(name)) !== null) {
                        addHash(m[1], 'perf');
                    }
                }
            }
        } catch(e) { /* ignore */ }

        // Method 2: all <img> elements — check resolved .src property
        var imgs = document.querySelectorAll('img');
        for (var j = 0; j < imgs.length; j++) {
            var src = imgs[j].src || '';
            if (src.indexOf(appId) === -1) continue;
            var m2;
            hashRegex.lastIndex = 0;
            while ((m2 = hashRegex.exec(src)) !== null) {
                addHash(m2[1], 'img');
            }
        }

        // Method 3: elements with inline style referencing this appId
        try {
            var styledEls = document.querySelectorAll('[style*="' + appId + '"]');
            for (var k = 0; k < styledEls.length; k++) {
                var style = styledEls[k].getAttribute('style') || '';
                var m3;
                hashRegex.lastIndex = 0;
                while ((m3 = hashRegex.exec(style)) !== null) {
                    addHash(m3[1], 'style');
                }
            }
        } catch(e) { /* ignore */ }

        LOG('Subfolder search for', appId, '→ found', results.length, 'candidates');
        return results;
    }

    function setPortrait(appId) {
        var styleEl = getOrCreateStyle();
        var cdn = 'https://cdn.cloudflare.steamstatic.com/steam/apps/' + appId + '/';

        function tryList(urls, label, onAllFail) {
            var idx = 0;
            function next() {
                if (idx >= urls.length) { onAllFail(); return; }
                var url = urls[idx];
                idx++;
                var img = new Image();
                img.onload = function() {
                    LOG(label + ' loaded:', url);
                    applyCSS(styleEl, url);
                };
                img.onerror = function() {
                    LOG(label + ' failed:', url);
                    next();
                };
                img.src = url;
            }
            next();
        }

        // Phase 1: direct local path
        var directLocal = ['/assets/' + appId + '/library_600x900.jpg'];
        // Immediate subfolder scan
        var subNow = findLocalSubfolderImages(appId);
        var localAll = directLocal.concat(subNow);

        tryList(localAll, 'Local', function() {
            // Phase 2: deferred retry — wait 1.5s for Steam to load more assets
            LOG('Local failed, waiting 1.5s for deferred subfolder scan...');
            setTimeout(function() {
                var subDeferred = findLocalSubfolderImages(appId);
                // Filter out URLs already tried
                var newSubs = subDeferred.filter(function(u) {
                    return localAll.indexOf(u) === -1;
                });

                if (newSubs.length > 0) {
                    LOG('Deferred scan found', newSubs.length, 'new candidates');
                    tryList(newSubs, 'Deferred', function() {
                        // Phase 3: CDN fallbacks
                        tryCDN();
                    });
                } else {
                    tryCDN();
                }
            }, 1500);
        });

        function tryCDN() {
            var cdnUrls = [
                cdn + 'library_600x900_2x.jpg',
                cdn + 'library_600x900.jpg',
                cdn + 'capsule_616x353.jpg',
                cdn + 'header.jpg'
            ];
            tryList(cdnUrls, 'CDN', function() {
                LOG('All image fallbacks failed for appId:', appId);
            });
        }
    }

    function applyCSS(styleEl, imageUrl) {
        styleEl.textContent =
            '._9EHg918wH6CQCQlD5PWOO:not(.z8GYwNt_nbBZrf7OVjs-s)::before {' +
            '  content: "" !important;' +
            '  background-image: url("' + imageUrl + '") !important;' +
            '}';
        LOG('CSS applied with image:', imageUrl);
    }

    function findAchievementsSection() {
        // .vzLedtsu3TtTlKLEKzIhH is a generic wrapper — find only the one
        // whose heading or content mentions achievements
        var sections = document.querySelectorAll('.vzLedtsu3TtTlKLEKzIhH');
        for (var i = 0; i < sections.length; i++) {
            var el = sections[i];
            // Check any heading text inside
            var headings = el.querySelectorAll('h2, [class*="Heading"], ._3i0kopAostOz2IDi9HqmeN');
            for (var j = 0; j < headings.length; j++) {
                if (/conquistas|achievements|logros/i.test(headings[j].textContent)) {
                    return el;
                }
            }
            // Also check if it contains the achievements panel class
            if (el.querySelector('._31ptFGGMZrSQc5BCX1e5lm .UAhWiMg9Q2VPsQQBj_ikT')) {
                return el;
            }
        }
        return null;
    }

    // ── Sticky observer (portrait is position:absolute so no layout shift flicker) ──
    var _stickyObserverStarted = false;

    function startStickyObserver() {
        if (_stickyObserverStarted) return;
        var wrapper = document.querySelector('._3Yf8b2v5oOD8Wqsxu04ar._1U7LKpx70kEsz3jJwAFOi-');
        if (!wrapper) return;
        _stickyObserverStarted = true;
        LOG('Sticky observer started (portrait is absolute — no layout shift)');
    }

    // ── Force stat items visible (applied every cycle — React may re-render) ──
    function forceStatsVisible() {
        // Target ALL info bars (full view + sticky view)
        var containers = document.querySelectorAll('._9EHg918wH6CQCQlD5PWOO');
        if (!containers.length) return;

        containers.forEach(function(container) {
            // Skip the family sharing container
            if (container.classList.contains('z8GYwNt_nbBZrf7OVjs-s')) return;
            var isSticky = !!container.closest('._39RheXihcN6H2k2muQTjkI');

            // Force the stats container visible (no flex-direction — let CSS handle it)
            var sc = container.querySelector('._1mDAVT4sTzFRwJtlKCw2Ws');
            if (sc) {
                if (sc.style.getPropertyValue('opacity') !== '1') {
                    sc.style.setProperty('display', 'flex', 'important');
                    sc.style.setProperty('gap', '6px', 'important');
                    sc.style.setProperty('height', 'auto', 'important');
                    sc.style.setProperty('max-height', 'none', 'important');
                    sc.style.setProperty('overflow', 'visible', 'important');
                    sc.style.setProperty('opacity', '1', 'important');
                    sc.style.setProperty('visibility', 'visible', 'important');
                    sc.style.setProperty('transform', 'none', 'important');
                    sc.style.setProperty('position', 'relative', 'important');
                    LOG('Stats container forced visible on', isSticky ? 'STICKY' : 'FULL');
                }

                // Force each stat item visible
                var items = sc.querySelectorAll('._1kiZKVbDe-9Ikootk57kpA');
                items.forEach(function(item) {
                    if (item.classList.contains('_3pS8kMrtScuY1Qf-W8tmRV')) return;
                    // Compact achievements: HIDE in full, SHOW in sticky
                    if (item.classList.contains('UAhWiMg9Q2VPsQQBj_ikT')) {
                        if (!isSticky) {
                            if (item.style.getPropertyValue('display') !== 'none') {
                                item.style.setProperty('display', 'none', 'important');
                            }
                        } else {
                            if (item.style.getPropertyValue('display') !== 'flex') {
                                item.style.setProperty('display', 'flex', 'important');
                                item.style.setProperty('opacity', '1', 'important');
                                item.style.setProperty('visibility', 'visible', 'important');
                            }
                        }
                        return;
                    }
                    if (item.style.getPropertyValue('opacity') === '1') return;
                    item.style.setProperty('display', 'flex', 'important');
                    item.style.setProperty('align-items', 'center', 'important');
                    item.style.setProperty('gap', '8px', 'important');
                    item.style.setProperty('opacity', '1', 'important');
                    item.style.setProperty('visibility', 'visible', 'important');
                    item.style.setProperty('height', 'auto', 'important');
                    item.style.setProperty('max-height', 'none', 'important');
                    item.style.setProperty('overflow', 'visible', 'important');
                    item.style.setProperty('transform', 'none', 'important');
                    item.style.setProperty('position', 'relative', 'important');
                    item.style.setProperty('clip-path', 'none', 'important');
                });
            }

            // Also force the info section and stats wrapper visible
            var infoSec = container.querySelector('._1YbtIWcfkQJOysLXQbwzRf');
            if (infoSec && infoSec.style.getPropertyValue('overflow') !== 'visible') {
                infoSec.style.setProperty('overflow', 'visible', 'important');
                infoSec.style.setProperty('height', 'auto', 'important');
                infoSec.style.setProperty('max-height', 'none', 'important');
            }
            var sw = container.querySelector('.zjtAIAWI6HE0oCtJzw6Qt');
            if (sw && sw.style.getPropertyValue('overflow') !== 'visible') {
                sw.style.setProperty('overflow', 'visible', 'important');
                sw.style.setProperty('height', 'auto', 'important');
                sw.style.setProperty('max-height', 'none', 'important');
            }
        });
    }

    function rearrangeInfoBar() {
        // Start sticky observer if not yet running
        startStickyObserver();

        // Find ALL info bars — need the FULL (non-sticky) one for cloning
        var allContainers = document.querySelectorAll('._9EHg918wH6CQCQlD5PWOO');
        if (!allContainers.length) return;

        var fullContainer = null;
        allContainers.forEach(function(c) {
            if (!c.closest('._39RheXihcN6H2k2muQTjkI') && !c.classList.contains('z8GYwNt_nbBZrf7OVjs-s')) fullContainer = c;
        });

        // ── 1) Force stat items visible on ALL info bars ──
        forceStatsVisible();

        // ── 2) Operate on the FULL container (game name + achievements clone) ──
        if (!fullContainer) return;

        var statsWrapper = fullContainer.querySelector('.zjtAIAWI6HE0oCtJzw6Qt');
        if (!statsWrapper) return;

        var statsContainer = statsWrapper.querySelector('._1mDAVT4sTzFRwJtlKCw2Ws');
        if (!statsContainer) return;

        // Move game name INSIDE _1mDAVT4sTzFRwJtlKCw2Ws as first child
        var gameName = fullContainer.querySelector('._2MBVRXpsw6DUjs7937DWZW');
        if (gameName && gameName.parentElement !== statsContainer) {
            statsContainer.insertBefore(gameName, statsContainer.firstElementChild);
            LOG('Game name moved INSIDE stats container');
        } else if (gameName && statsContainer.firstElementChild !== gameName) {
            statsContainer.insertBefore(gameName, statsContainer.firstElementChild);
        }

        // ── 3) MOVE original family sharing elements into game name container ──
        var familySection = document.querySelector('._9EHg918wH6CQCQlD5PWOO.z8GYwNt_nbBZrf7OVjs-s');
        if (familySection && gameName && !gameName.querySelector('.cgh-family-info')) {
            var familyInfo = document.createElement('div');
            familyInfo.className = 'cgh-family-info';

            // MOVE the original avatar+name (preserves React handlers)
            var avatarBlock = familySection.querySelector('._2JDxKAxAyMq_yK9Epo_hB3');
            if (avatarBlock) {
                familyInfo.appendChild(avatarBlock);
            }

            // MOVE the original link (preserves React handlers)
            var prefLink = familySection.querySelector('._2g3Gley034M1ZGhcq005s');
            if (prefLink) {
                prefLink.style.setProperty('pointer-events', 'auto', 'important');
                prefLink.style.setProperty('visibility', 'visible', 'important');
                prefLink.style.setProperty('opacity', '1', 'important');
                familyInfo.appendChild(prefLink);
            }

            gameName.appendChild(familyInfo);
            LOG('Family originals MOVED into game name container');
        }

        // ── 4) MOVE original achievements section into stats container ──
        var achSection = findAchievementsSection();
        if (achSection) {
            var source = achSection.querySelector('._31ptFGGMZrSQc5BCX1e5lm');
            if (source && source.parentElement !== statsContainer) {
                // MOVE the original panel (preserves React handlers for links/buttons)
                source.classList.add('cgh-achievements-panel');
                source.style.setProperty('visibility', 'visible', 'important');
                source.style.setProperty('position', 'relative', 'important');
                source.style.setProperty('height', 'auto', 'important');
                source.style.setProperty('overflow', 'visible', 'important');
                source.style.setProperty('pointer-events', 'auto', 'important');
                source.style.setProperty('opacity', '1', 'important');
                statsContainer.appendChild(source);
                // Hide the now-empty achievements wrapper
                achSection.style.setProperty('display', 'none', 'important');
                LOG('Achievements panel MOVED into stats container (React handlers preserved)');
            }
        }
    }

    function update() {
        try {
            var container = document.querySelector('._9EHg918wH6CQCQlD5PWOO');
            if (!container) {
                if (currentAppId) {
                    // Game page closed, clear the style
                    var styleEl = document.getElementById(STYLE_ID);
                    if (styleEl) styleEl.textContent = '';
                    currentAppId = '';
                }
                return;
            }

            // DOM reorder + clone achievements
            rearrangeInfoBar();

            var appId = getAppId();
            if (!appId) return;
            if (appId === currentAppId) return;

            currentAppId = appId;
            setPortrait(appId);

            // Remove old achievements clone when game changes
            var oldClone = document.querySelector('.cgh-achievements-panel');
            if (oldClone) oldClone.remove();
        } catch(e) {
            LOG('Error:', e);
        }
    }

    function init() {
        setInterval(update, 500);
        update();
        LOG('Initialized');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        setTimeout(init, 200);
    }
})();

// ══════════════════════════════════════════
// THEMED SVG CLEANUP: strip unwanted inline styles from data-themed SVGs
// Steam's theming engine applies box-shadow/padding as inline !important
// ══════════════════════════════════════════
(function() {
    'use strict';
    function cleanThemedSvgs() {
        document.querySelectorAll('svg[data-themed="1"]').forEach(function(svg) {
            if (svg.style.boxShadow) svg.style.removeProperty('box-shadow');
            if (svg.style.padding) svg.style.removeProperty('padding');
            if (svg.style.borderRadius) svg.style.removeProperty('border-radius');
        });
    }
    setInterval(cleanThemedSvgs, 500);
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', cleanThemedSvgs);
    } else {
        setTimeout(cleanThemedSvgs, 200);
    }
})();
