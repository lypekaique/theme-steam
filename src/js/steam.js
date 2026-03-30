// steam.js — Entry point for Steam main window
// Handles: nav bar positioning, dropdown theming
// Loaded on: ^Steam$ (before sidebar-profile.js)

(function() {
    'use strict';

    const LOG = (...args) => console.log('[Steam]', ...args);

    // ══════════════════════════════════════════
    // NAV BAR: move navigation into the top bar
    // ══════════════════════════════════════════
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
        } catch (e) {
            LOG('Nav move failed:', e);
            return false;
        }
    }

    (function keepNavInTopBar() {
        let okOnce = false;

        const tick = () => {
            const ok = moveNavIntoTopBarOnce();
            if (ok) okOnce = true;
        };

        tick();

        const intervalId = setInterval(() => {
            tick();
        }, 250);

        setTimeout(() => {
            clearInterval(intervalId);
        }, 30000);

        const mo = new MutationObserver(() => {
            tick();
        });
        mo.observe(document.documentElement, { childList: true, subtree: true });

        setTimeout(() => {
            if (okOnce) mo.disconnect();
        }, 45000);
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
            LOG('Dropdown themed:', el.id || el.className?.substring?.(0, 40));
        }

        function scanDropdowns() {
            // ID-based (dropdownmenu_N)
            document.querySelectorAll('[id^="dropdownmenu"]').forEach(styleDropdown);
            // role-based
            document.querySelectorAll('[role="listbox"], [role="menu"]').forEach(styleDropdown);
            // class-based fallbacks
            document.querySelectorAll('[class*="contextMenu"], [class*="ContextMenu"], [class*="popup_menu"], [class*="PopupMenu"]').forEach(styleDropdown);
        }

        const dmo = new MutationObserver(() => scanDropdowns());
        dmo.observe(document.documentElement, { childList: true, subtree: true });
        scanDropdowns();
    })();

    LOG('Initialized');
})();
