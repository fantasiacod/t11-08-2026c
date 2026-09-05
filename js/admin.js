// Shared between the settings auto-save (inside DOMContentLoaded) and
// saveCards() (defined at top level). It used to be declared only inside
// the DOMContentLoaded block, so saveCards() threw a ReferenceError on
// clearTimeout — which aborted the function before it could close the
// card dialog, leaving the dialog stuck open after every save.
var autoSaveHideTimer = null;

document.addEventListener('DOMContentLoaded', () => {
    // Writes are authorised by the server-side session cookie set at
    // login (see api/auth.php); nothing secret is kept in the browser.

    // -----------------------------------------------------
    // Keep the admin panel readable no matter what decoration
    // the client picks. A dark pattern at full opacity (which is
    // a valid choice for the public site) makes the control panel
    // itself unusable, so cap it here only. The public site still
    // renders the client's exact chosen values.
    // -----------------------------------------------------
    function clampAdminDecoration() {
        const root = document.documentElement;
        const raw = getComputedStyle(root).getPropertyValue('--decoration-opacity').trim();
        const val = parseFloat(raw);
        if (!isNaN(val) && val > 0.3) {
            root.style.setProperty('--decoration-opacity', '0.3');
            root.style.setProperty('--hf-decoration-opacity', '0.3');
        }
    }
    clampAdminDecoration();
    // Re-apply after config loads from the server/cloud
    setTimeout(clampAdminDecoration, 800);
    setTimeout(clampAdminDecoration, 2500);

    // Main Navigation Logic
    const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
    const viewSections = document.querySelectorAll('.view-section');
    const breadcrumbCurrent = document.getElementById('breadcrumb-current');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Remove active from all main nav items
            navItems.forEach(n => n.classList.remove('active'));
            // Add active to clicked
            item.classList.add('active');

            // Update breadcrumb text
            const text = item.innerText.trim();
            breadcrumbCurrent.innerHTML = `<i class="fas fa-chevron-left"></i> ${text}`;

            // Switch view
            const targetId = item.getAttribute('data-target');
            if(targetId) {
                viewSections.forEach(v => v.classList.remove('active'));
                const targetView = document.getElementById(targetId);
                if (targetView) {
                    targetView.classList.add('active');
                }
            }
        });
    });

    // Settings Sidebar Logic
    const settingsItems = document.querySelectorAll('.settings-item');
    const settingsSections = document.querySelectorAll('.settings-section');

    settingsItems.forEach(item => {
        item.addEventListener('click', () => {
            settingsItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');

            settingsSections.forEach(s => s.style.display = 'none');
            settingsSections.forEach(s => s.classList.remove('active'));

            const targetId = item.getAttribute('data-settings-target');
            if (targetId) {
                const targetSection = document.getElementById(targetId);
                if (targetSection) {
                    targetSection.style.display = 'block';
                    targetSection.classList.add('active');
                }
            }
        });
    });

    // Sidebar Toggle
    const toggleSidebar = document.getElementById('toggle-sidebar');
    const sidebar = document.getElementById('sidebar');
    
    toggleSidebar.addEventListener('click', () => {
        if (sidebar.style.display === 'none' || sidebar.style.display === '') {
            // if we are hiding it
            if (window.getComputedStyle(sidebar).display === 'flex') {
                sidebar.style.display = 'none';
            } else {
                sidebar.style.display = 'flex';
            }
        } else {
            sidebar.style.display = 'none';
        }
    });

    // Fullscreen Toggle
    // User Dropdown Toggle
    const userDropdownBtn = document.getElementById('user-dropdown-btn');
    const userDropdownMenu = document.getElementById('user-dropdown-menu');
    if (userDropdownBtn && userDropdownMenu) {
        // The menu is position:fixed, so place it under the button using
        // the button's real on-screen coordinates. This keeps it visible
        // no matter what any ancestor does with overflow or stacking.
        function positionUserMenu() {
            const r = userDropdownBtn.getBoundingClientRect();
            userDropdownMenu.style.top = (r.bottom + 8) + 'px';
            // Align the menu's right edge with the button's (RTL layout),
            // and keep it inside the viewport on small screens.
            const width = userDropdownMenu.offsetWidth || 200;
            let left = r.right - width;
            if (left < 8) left = 8;
            if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
            userDropdownMenu.style.left = left + 'px';
        }

        userDropdownBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const opening = !userDropdownMenu.classList.contains('show');
            userDropdownMenu.classList.toggle('show');
            if (opening) positionUserMenu();
        });

        window.addEventListener('resize', () => {
            if (userDropdownMenu.classList.contains('show')) positionUserMenu();
        });
        window.addEventListener('scroll', () => {
            if (userDropdownMenu.classList.contains('show')) positionUserMenu();
        }, true);

        // Close only when the click really landed outside the menu.
        // Relying on stopPropagation alone was fragile: any other handler
        // re-dispatching or a stray listener could close the menu in the
        // same tick it opened, making the button look completely dead.
        document.addEventListener('click', (e) => {
            if (!userDropdownMenu.classList.contains('show')) return;
            if (userDropdownBtn.contains(e.target) || userDropdownMenu.contains(e.target)) return;
            userDropdownMenu.classList.remove('show');
        });

        // Escape closes it too.
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') userDropdownMenu.classList.remove('show');
        });
    }

    // Auth Logic
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (typeof logout === 'function') logout();
        });
    }

    // Warn loudly while the site is still on the shipped admin/admin
    // credentials — this is the single biggest risk for a new client.
    (async () => {
        if (typeof AUTH === 'undefined') return;
        const status = await AUTH.check(true);
        if (status && status.using_defaults) {
            const bar = document.createElement('div');
            bar.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:3000;background:#b91c1c;color:#fff;padding:12px 18px;font-weight:bold;text-align:center;box-shadow:0 -4px 12px rgba(0,0,0,.35);cursor:pointer;';
            bar.innerHTML = '<i class="fas fa-exclamation-triangle"></i> تحذير أمني: ما زلت تستخدم بيانات الدخول الافتراضية (admin / admin). اضغط هنا لتغييرها الآن.';
            bar.addEventListener('click', () => {
                bar.remove();
                const btn = document.getElementById('change-password-btn');
                if (btn) btn.click();
            });
            document.body.appendChild(bar);
        }
    })();

    // Change Password Modal
    const changePasswordBtn = document.getElementById('change-password-btn');
    const changePasswordModal = document.getElementById('change-password-modal');
    const cancelPasswordBtn = document.getElementById('cancel-password-btn');
    const savePasswordBtn = document.getElementById('save-password-btn');

    if (changePasswordBtn && changePasswordModal) {
        changePasswordBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            changePasswordModal.style.display = 'flex';
            document.getElementById('old-password').value = '';
            document.getElementById('new-password').value = '';
            const userField = document.getElementById('new-username');
            if (userField) userField.value = '';
            document.getElementById('password-error').style.display = 'none';
            document.getElementById('password-success').style.display = 'none';

            // Prefill the current username so the client sees what it is
            if (userField && typeof AUTH !== 'undefined') {
                const status = await AUTH.check(true);
                if (status && status.username) userField.placeholder = 'الحالي: ' + status.username;
            }
        });

        cancelPasswordBtn.addEventListener('click', () => {
            changePasswordModal.style.display = 'none';
        });

        savePasswordBtn.addEventListener('click', async () => {
            const oldPass = document.getElementById('old-password').value;
            const newPass = document.getElementById('new-password').value;
            const newUserEl = document.getElementById('new-username');
            const newUser = newUserEl ? newUserEl.value.trim() : '';

            const errEl = document.getElementById('password-error');
            const okEl = document.getElementById('password-success');
            errEl.style.display = 'none';
            okEl.style.display = 'none';

            if (!oldPass) {
                errEl.innerText = 'يرجى إدخال كلمة المرور الحالية.';
                errEl.style.display = 'block';
                return;
            }
            if (!newUser && !newPass) {
                errEl.innerText = 'أدخل اسم مستخدم جديد أو كلمة مرور جديدة.';
                errEl.style.display = 'block';
                return;
            }

            savePasswordBtn.disabled = true;
            savePasswordBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ...';

            const result = await AUTH.changeCredentials(oldPass, newUser, newPass);

            savePasswordBtn.disabled = false;
            savePasswordBtn.innerHTML = 'حفظ';

            if (result.success) {
                okEl.innerText = result.message;
                okEl.style.display = 'block';
                // The server ends the session on change, so send them
                // back to log in with the new credentials.
                setTimeout(() => { window.location.href = '/login/'; }, 1800);
            } else {
                errEl.innerText = result.message || 'تعذر تغيير البيانات.';
                errEl.style.display = 'block';
            }
        });
    }

    // Fullscreen Toggle
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    fullscreenBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.log(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
            });
        } else {
            document.exitFullscreen();
        }
    });

    const logoUpload = document.getElementById('logo-upload');
    const logoFileName = document.getElementById('logo-file-name');
    const logoPreview = document.getElementById('logo-preview-container');
    const logoUrlInput = document.getElementById('setting-logo-url');

    function updateLogoPreview(src) {
        if (!logoPreview) return;
        if (src && src.trim() !== '') {
            logoPreview.innerHTML = `<img src="${src}" style="max-width: 100%; max-height: 100%; object-fit: contain;">`;
        } else {
            logoPreview.innerHTML = `<div class="logo-badge" id="logo-placeholder"><div class="logo-inner">SCHOOL LOGO</div></div>`;
        }
    }

    if (logoUpload) {
        logoUpload.addEventListener('change', async function() {
            if (this.files && this.files[0]) {
                const file = this.files[0];
                logoFileName.textContent = file.name;
                if (typeof BACKEND_SYNC !== 'undefined') {
                    const res = await BACKEND_SYNC.uploadImage(file, 'logo');
                    if (res && res.url) {
                        updateLogoPreview(res.url);
                        if (logoUrlInput) logoUrlInput.value = '';
                        if (typeof triggerAutoSave === 'function') triggerAutoSave();
                        return;
                    }
                }
                const reader = new FileReader();
                reader.onload = function(e) {
                    updateLogoPreview(e.target.result);
                    if(logoUrlInput) logoUrlInput.value = ''; // clear url if file uploaded
                    if (typeof triggerAutoSave === 'function') triggerAutoSave();
                }
                reader.readAsDataURL(file);
            } else {
                logoFileName.textContent = 'لم يتم اختيار ملف';
                if (!logoUrlInput || logoUrlInput.value.trim() === '') {
                    updateLogoPreview('');
                    if (typeof triggerAutoSave === 'function') triggerAutoSave();
                }
            }
        });
    }

    if (logoUrlInput) {
        logoUrlInput.addEventListener('input', function() {
            if (this.value.trim() !== '') {
                updateLogoPreview(this.value.trim());
                if (logoUpload) {
                    logoUpload.value = ''; // clear file input
                    if(logoFileName) logoFileName.textContent = 'لم يتم اختيار ملف';
                }
            } else {
                // If they cleared the URL, and there is no file, clear preview
                if (!logoUpload || !logoUpload.files || logoUpload.files.length === 0) {
                    updateLogoPreview('');
                }
            }
            if (typeof triggerAutoSave === 'function') triggerAutoSave();
        });
    }

    // Site Decoration Preview Logic (Unified - applies to header, footer, body)
    const decorationSelect = document.getElementById('setting-decoration');
    const decorationPreview = document.getElementById('decoration-preview-container');
    const decorationMask = document.getElementById('decoration-preview-mask');
    const decorationText = document.getElementById('decoration-preview-text');
    const decorationColor = document.getElementById('setting-decoration-color');
    const decorationOpacity = document.getElementById('setting-decoration-opacity');
    const decorationOpacityVal = document.getElementById('decoration-opacity-val');
    const decorationColor1 = document.getElementById('setting-hf-color1');
    const decorationColor2 = document.getElementById('setting-hf-color2');
    
    const decorationPatterns = {
        'none': 'none',
        'arabic': `url("assets/pattern_arabic.png")`,
        'islamic-1': `url("assets/pattern_islamic.png")`,
        'islamic-2': `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='1' fill-rule='evenodd'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40'/%3E%3C/g%3E%3C/svg%3E")`,
        'modern-dots': `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='1' fill-rule='evenodd'%3E%3Ccircle cx='3' cy='3' r='3'/%3E%3Ccircle cx='13' cy='13' r='3'/%3E%3C/g%3E%3C/svg%3E")`
    };

    function updateDecorationPreview() {
        if (!decorationMask) return;
        const val = decorationSelect ? decorationSelect.value : 'none';
        const color = decorationColor ? decorationColor.value : '#ffffff';
        const opacity = decorationOpacity ? decorationOpacity.value : '0.15';
        const c1 = decorationColor1 ? decorationColor1.value : '#202940';
        const c2 = decorationColor2 ? decorationColor2.value : '#4b4038';

        if (decorationPreview) {
            decorationPreview.style.background = `linear-gradient(90deg, ${c1}, ${c2})`;
        }

        decorationMask.style.webkitMaskImage = decorationPatterns[val] || 'none';
        decorationMask.style.maskImage = decorationPatterns[val] || 'none';
        
        if (val === 'modern-dots') {
            decorationMask.style.webkitMaskSize = '50px';
            decorationMask.style.maskSize = '50px';
        } else if (val === 'islamic-1') {
            decorationMask.style.webkitMaskSize = '250px';
            decorationMask.style.maskSize = '250px';
        } else if (val === 'arabic') {
            decorationMask.style.webkitMaskSize = '300px';
            decorationMask.style.maskSize = '300px';
        } else {
            decorationMask.style.webkitMaskSize = '100px';
            decorationMask.style.maskSize = '100px';
        }

        decorationMask.style.webkitMaskRepeat = 'repeat';
        decorationMask.style.maskRepeat = 'repeat';
        decorationMask.style.backgroundColor = color;
        decorationMask.style.opacity = opacity;

        if(decorationOpacityVal) decorationOpacityVal.textContent = opacity;
        if(decorationText) decorationText.textContent = decorationSelect.options[decorationSelect.selectedIndex].text;
    }

    if (decorationSelect) decorationSelect.addEventListener('change', updateDecorationPreview);
    if (decorationColor) decorationColor.addEventListener('input', updateDecorationPreview);
    if (decorationOpacity) decorationOpacity.addEventListener('input', updateDecorationPreview);
    if (decorationColor1) decorationColor1.addEventListener('input', updateDecorationPreview);
    if (decorationColor2) decorationColor2.addEventListener('input', updateDecorationPreview);

    // Font & Text Color Live Preview Logic
    function updateFontPreview() {
        const fontVal = document.getElementById('setting-font') ? document.getElementById('setting-font').value : "'Tajawal', sans-serif";
        const textColorVal = document.getElementById('setting-text-color') ? document.getElementById('setting-text-color').value : (document.getElementById('setting-text-color-app') ? document.getElementById('setting-text-color-app').value : '#ffffff');
        const primaryVal = document.getElementById('setting-color-primary') ? document.getElementById('setting-color-primary').value : (document.getElementById('setting-color-primary-font') ? document.getElementById('setting-color-primary-font').value : '#caaa98');
        const btnTextColorVal = document.getElementById('setting-btn-text-color') ? document.getElementById('setting-btn-text-color').value : (document.getElementById('setting-btn-text-color-font') ? document.getElementById('setting-btn-text-color-font').value : '#202940');
        
        const previewBox = document.getElementById('font-preview-box');
        const previewTitle = document.getElementById('font-preview-title');
        const previewDesc = document.getElementById('font-preview-desc');
        const previewName = document.getElementById('font-preview-name');
        const previewBtn = document.getElementById('font-preview-btn');
        const previewFooter = document.getElementById('font-preview-footer');

        if (previewBox) previewBox.style.fontFamily = fontVal;
        if (previewTitle) {
            previewTitle.style.fontFamily = fontVal;
            previewTitle.style.color = textColorVal;
        }
        if (previewDesc) {
            previewDesc.style.fontFamily = fontVal;
            previewDesc.style.color = textColorVal;
        }
        if (previewName) {
            previewName.style.fontFamily = fontVal;
            previewName.style.color = textColorVal;
        }
        if (previewBtn) {
            previewBtn.style.fontFamily = fontVal;
            previewBtn.style.background = primaryVal;
            previewBtn.style.color = btnTextColorVal;
        }
        if (previewFooter) {
            previewFooter.style.fontFamily = fontVal;
            previewFooter.style.color = textColorVal;
        }
    }

    // Bind dual inputs synchronization
    function syncDual(id1, id2) {
        const el1 = document.getElementById(id1);
        const el2 = document.getElementById(id2);
        if (el1 && el2) {
            el1.addEventListener('input', () => { el2.value = el1.value; updateFontPreview(); });
            el2.addEventListener('input', () => { el1.value = el2.value; updateFontPreview(); });
        }
    }
    syncDual('setting-color-primary', 'setting-color-primary-font');
    syncDual('setting-btn-text-color', 'setting-btn-text-color-font');
    syncDual('setting-text-color', 'setting-text-color-app');

    if (document.getElementById('setting-font')) document.getElementById('setting-font').addEventListener('change', updateFontPreview);
    if (document.getElementById('setting-text-color')) document.getElementById('setting-text-color').addEventListener('input', updateFontPreview);
    if (document.getElementById('setting-color-primary')) document.getElementById('setting-color-primary').addEventListener('input', updateFontPreview);
    if (document.getElementById('setting-btn-text-color')) document.getElementById('setting-btn-text-color').addEventListener('input', updateFontPreview);
    if (document.getElementById('setting-color-primary-font')) document.getElementById('setting-color-primary-font').addEventListener('input', updateFontPreview);
    if (document.getElementById('setting-btn-text-color-font')) document.getElementById('setting-btn-text-color-font').addEventListener('input', updateFontPreview);
    if (document.getElementById('setting-text-color-app')) document.getElementById('setting-text-color-app').addEventListener('input', updateFontPreview);

    // Auto-Save Engine (Instant & Non-Blocking)
    let autoSaveTimer = null;

    function saveSettingsNow() {
        try {
            const decVal = document.getElementById('setting-decoration') ? document.getElementById('setting-decoration').value : 'islamic-1';
            const c1Val = document.getElementById('setting-hf-color1') ? document.getElementById('setting-hf-color1').value : '#202940';
            const c2Val = document.getElementById('setting-hf-color2') ? document.getElementById('setting-hf-color2').value : '#4b4038';
            const decColorVal = document.getElementById('setting-decoration-color') ? document.getElementById('setting-decoration-color').value : '#ffffff';
            const decOpacityVal = document.getElementById('setting-decoration-opacity') ? document.getElementById('setting-decoration-opacity').value : '0.15';

            let config = {
                companyName: document.getElementById('setting-company-name') ? document.getElementById('setting-company-name').value : '',
                mainSiteUrl: document.getElementById('setting-main-link') ? document.getElementById('setting-main-link').value : '',
                whatsapp: document.getElementById('setting-whatsapp') ? document.getElementById('setting-whatsapp').value : '',
                twitter: document.getElementById('setting-twitter') ? document.getElementById('setting-twitter').value : '',
                instagram: document.getElementById('setting-instagram') ? document.getElementById('setting-instagram').value : '',
                youtube: document.getElementById('setting-youtube') ? document.getElementById('setting-youtube').value : '',
                salla: document.getElementById('setting-salla') ? document.getElementById('setting-salla').value : '',
                blog: document.getElementById('setting-blog') ? document.getElementById('setting-blog').value : '',
                
                // Unified decoration system
                decoration: decVal,
                decorationColor: decColorVal,
                decorationOpacity: decOpacityVal,
                hfDecoration: decVal,
                hfColor1: c1Val,
                hfColor2: c2Val,
                hfDecorationColor: decColorVal,
                hfOpacity: decOpacityVal,

                fontFamily: document.getElementById('setting-font') ? document.getElementById('setting-font').value : "'Tajawal', sans-serif",
                textColor: document.getElementById('setting-text-color') ? document.getElementById('setting-text-color').value : (document.getElementById('setting-text-color-app') ? document.getElementById('setting-text-color-app').value : '#ffffff'),
                cardTextColor: document.getElementById('setting-text-color') ? document.getElementById('setting-text-color').value : (document.getElementById('setting-text-color-app') ? document.getElementById('setting-text-color-app').value : '#ffffff'),
                colorPrimary: document.getElementById('setting-color-primary') ? document.getElementById('setting-color-primary').value : (document.getElementById('setting-color-primary-font') ? document.getElementById('setting-color-primary-font').value : '#caaa98'),
                btnTextColor: document.getElementById('setting-btn-text-color') ? document.getElementById('setting-btn-text-color').value : (document.getElementById('setting-btn-text-color-font') ? document.getElementById('setting-btn-text-color-font').value : '#202940'),
                colorBg: document.getElementById('setting-color-bg') ? document.getElementById('setting-color-bg').value : '#4b4038',
                adminCardBg: document.getElementById('setting-admin-card-bg') ? document.getElementById('setting-admin-card-bg').value : '#9a8678',
                logoPosition: document.getElementById('setting-logo-position') ? document.getElementById('setting-logo-position').value : 'right',
                buttonsPosition: document.getElementById('setting-buttons-position') ? document.getElementById('setting-buttons-position').value : 'left',
            };
            
            const logoImg = document.querySelector('#logo-preview-container img');
            if (logoImg) {
                config.logoDataUrl = logoImg.getAttribute('src');
            } else {
                config.logoDataUrl = '';
            }

            localStorage.setItem('siteConfig_v2', JSON.stringify(config));
            localStorage.setItem('siteConfig', JSON.stringify(config));
            applyConfig(config);

            const indicator = document.getElementById('auto-save-indicator');
            if (indicator) {
                clearTimeout(autoSaveHideTimer);
                indicator.style.display = 'flex';
                indicator.style.opacity = '1';
                indicator.style.color = '#10b981';
                indicator.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                indicator.style.background = 'rgba(16, 185, 129, 0.15)';
                indicator.innerHTML = '<i class="fas fa-check-circle"></i> تم الحفظ بنجاح';
                
                autoSaveHideTimer = setTimeout(() => {
                    indicator.style.opacity = '0';
                    setTimeout(() => {
                        indicator.style.display = 'none';
                    }, 300);
                }, 1800);
            }

            if (typeof BACKEND_SYNC !== 'undefined') {
                BACKEND_SYNC.saveData({ config: config }).catch(err => console.warn('[BACKEND_SYNC] Auto-save error:', err));
            }

            if (typeof CLOUD_SYNC !== 'undefined') {
                CLOUD_SYNC.saveConfig(config).catch(err => console.warn('[CLOUD_SYNC] Auto-save error:', err));
            }
        } catch (err) {
            console.error('Save error:', err);
        }
    }

    function triggerAutoSave() {
        clearTimeout(autoSaveTimer);
        autoSaveTimer = setTimeout(() => {
            saveSettingsNow();
        }, 200);
    }


    // Attach auto-save to all setting form fields
    const settingInputs = [
        'setting-company-name', 'setting-main-link', 'setting-whatsapp', 'setting-twitter',
        'setting-instagram', 'setting-youtube', 'setting-salla', 'setting-blog',
        'setting-decoration', 'setting-hf-color1', 'setting-hf-color2',
        'setting-decoration-color', 'setting-decoration-opacity',
        'setting-font', 'setting-text-color', 'setting-text-color-app',
        'setting-color-primary', 'setting-color-primary-font',
        'setting-btn-text-color', 'setting-btn-text-color-font',
        'setting-color-bg',
        'setting-admin-card-bg', 'setting-logo-position', 'setting-buttons-position',
        'setting-logo-url'
    ];



    settingInputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', triggerAutoSave);
            el.addEventListener('change', triggerAutoSave);
        }
    });

    document.querySelectorAll('.btn-save-settings').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            saveSettingsNow();
        });
    });

    // Load Settings
    function loadSettings() {
        const configStr = localStorage.getItem('siteConfig_v2');
        let config = {
            decoration: 'islamic-1',
            hfDecoration: 'islamic-1',
            hfColor1: '#202940',
            hfColor2: '#4b4038',
            hfDecorationColor: '#ffffff',
            hfOpacity: '0.15',
            decorationColor: '#ffffff',
            decorationOpacity: '0.15',
            colorPrimary: '#caaa98',
            btnTextColor: '#202940',
            colorBg: '#4b4038',
            logoDataUrl: 'img/logo.jpg',
            companyName: 'بطاقات التهنئة',
            logoPosition: 'right',
            buttonsPosition: 'left',
            fontFamily: "'Tajawal', sans-serif",
            textColor: '#ffffff',
            cardTextColor: '#ffffff'
        };
        if (configStr) {
            config = JSON.parse(configStr);
        }
        if (config) {
            if(document.getElementById('setting-company-name')) document.getElementById('setting-company-name').value = config.companyName || '';
            if(document.getElementById('setting-main-link')) document.getElementById('setting-main-link').value = config.mainSiteUrl || '';
            if(document.getElementById('setting-whatsapp')) document.getElementById('setting-whatsapp').value = config.whatsapp || '';
            if(document.getElementById('setting-twitter')) document.getElementById('setting-twitter').value = config.twitter || '';
            if(document.getElementById('setting-instagram')) document.getElementById('setting-instagram').value = config.instagram || '';
            if(document.getElementById('setting-youtube')) document.getElementById('setting-youtube').value = config.youtube || '';
            if(document.getElementById('setting-salla')) document.getElementById('setting-salla').value = config.salla || '';
            if(document.getElementById('setting-blog')) document.getElementById('setting-blog').value = config.blog || '';
            if(document.getElementById('setting-hf-color1')) document.getElementById('setting-hf-color1').value = config.hfColor1 || '#202940';
            if(document.getElementById('setting-hf-color2')) document.getElementById('setting-hf-color2').value = config.hfColor2 || '#4b4038';
            if(document.getElementById('setting-decoration')) {
                const decVal = config.decoration || config.hfDecoration || 'islamic-1';
                document.getElementById('setting-decoration').value = decVal;
                if(document.getElementById('setting-decoration-color')) document.getElementById('setting-decoration-color').value = config.decorationColor || config.hfDecorationColor || '#ffffff';
                if(document.getElementById('setting-decoration-opacity')) document.getElementById('setting-decoration-opacity').value = config.decorationOpacity || config.hfOpacity || '0.15';
                updateDecorationPreview();
            }

            const primaryVal = config.colorPrimary || '#caaa98';
            const btnTextVal = config.btnTextColor || '#202940';
            const textVal = config.textColor || '#ffffff';

            if(document.getElementById('setting-font')) document.getElementById('setting-font').value = config.fontFamily || "'Tajawal', sans-serif";
            if(document.getElementById('setting-text-color')) document.getElementById('setting-text-color').value = textVal;
            if(document.getElementById('setting-text-color-app')) document.getElementById('setting-text-color-app').value = textVal;
            if(document.getElementById('setting-card-text-color')) document.getElementById('setting-card-text-color').value = textVal;
            if(document.getElementById('setting-color-primary')) document.getElementById('setting-color-primary').value = primaryVal;
            if(document.getElementById('setting-color-primary-font')) document.getElementById('setting-color-primary-font').value = primaryVal;
            if(document.getElementById('setting-btn-text-color')) document.getElementById('setting-btn-text-color').value = btnTextVal;
            if(document.getElementById('setting-btn-text-color-font')) document.getElementById('setting-btn-text-color-font').value = btnTextVal;
            if(document.getElementById('setting-color-bg')) document.getElementById('setting-color-bg').value = config.colorBg || '#4b4038';
            if(document.getElementById('setting-admin-card-bg')) document.getElementById('setting-admin-card-bg').value = config.adminCardBg || '#9a8678';
            if(document.getElementById('setting-logo-position')) document.getElementById('setting-logo-position').value = config.logoPosition || 'right';
            if(document.getElementById('setting-buttons-position')) document.getElementById('setting-buttons-position').value = config.buttonsPosition || 'left';

            updateFontPreview();

            if (config.logoDataUrl && document.getElementById('logo-preview-container')) {
                document.getElementById('logo-preview-container').innerHTML = `<img src="${config.logoDataUrl}" style="max-width: 100%; max-height: 100%; object-fit: contain;">`;
                if (config.logoDataUrl.startsWith('data:image')) {
                    if(document.getElementById('logo-file-name')) document.getElementById('logo-file-name').textContent = 'logo_image';
                } else {
                    if(document.getElementById('setting-logo-url')) document.getElementById('setting-logo-url').value = config.logoDataUrl;
                }
            }

            applyConfig(config);
        }
    }

    // Apply config
    function applyConfig(config) {
        if (config.colorPrimary) {
            document.documentElement.style.setProperty('--primary', config.colorPrimary);
        }
        if (config.btnTextColor) {
            document.documentElement.style.setProperty('--btn-text-color', config.btnTextColor);
        }
        if (config.colorBg) {
            document.documentElement.style.setProperty('--bg-color', config.colorBg);
        }
        if (config.adminCardBg) {
            document.documentElement.style.setProperty('--card-bg', config.adminCardBg);
        }
        if (config.fontFamily) {
            document.body.style.fontFamily = config.fontFamily;
        }
        if (config.textColor) {
            document.documentElement.style.setProperty('--text-color', config.textColor);
            document.documentElement.style.setProperty('--card-text-color', config.textColor);
            document.documentElement.style.setProperty('--text-main', config.textColor);
            document.documentElement.style.setProperty('--text-muted', config.textColor);
        }




        // Apply unified decoration & colors to Admin
        const mainDeco = document.getElementById('admin-main-decoration');
        const sidebarDeco = document.getElementById('admin-sidebar-decoration');
        const topbarDeco = document.getElementById('admin-topbar-decoration');
        const footerDeco = document.getElementById('admin-footer-decoration');

        const dec = config.decoration || config.hfDecoration || 'none';
        const decColor = config.decorationColor || config.hfDecorationColor || '#ffffff';
        const decOpacity = config.decorationOpacity || config.hfOpacity || '0.15';

        document.documentElement.style.setProperty('--decoration-color', decColor);
        document.documentElement.style.setProperty('--decoration-opacity', decOpacity);
        document.documentElement.style.setProperty('--hf-decoration-color', decColor);
        document.documentElement.style.setProperty('--hf-decoration-opacity', decOpacity);
        document.documentElement.style.setProperty('--hf-bg-color1', config.hfColor1 || '#202940');
        document.documentElement.style.setProperty('--hf-bg-color2', config.hfColor2 || '#4b4038');

        if (dec && dec !== 'none') {
            if (mainDeco) mainDeco.className = `decoration-overlay pattern-${dec} active`;
            if (sidebarDeco) sidebarDeco.className = `hf-decoration-overlay pattern-${dec} active`;
            if (topbarDeco) topbarDeco.className = `hf-decoration-overlay pattern-${dec} active`;
            if (footerDeco) footerDeco.className = `hf-decoration-overlay pattern-${dec} active`;
        } else {
            if (mainDeco) mainDeco.className = 'decoration-overlay';
            if (sidebarDeco) sidebarDeco.className = 'hf-decoration-overlay';
            if (topbarDeco) topbarDeco.className = 'hf-decoration-overlay';
            if (footerDeco) footerDeco.className = 'hf-decoration-overlay';
        }


        
        const companyNameVal = config.companyName && config.companyName.trim() !== '' ? config.companyName : 'اسم الشركة';
        const topbarCompany = document.querySelector('.header-company-name');
        if (topbarCompany) {
            topbarCompany.innerHTML = `<i class="fas fa-building"></i> <span>${companyNameVal}</span>`;
        }
        document.title = 'لوحة التحكم | ' + companyNameVal;
        
        const adminFooterLinks = document.querySelector('.footer-social-links');
        if (adminFooterLinks) {
            adminFooterLinks.innerHTML = '';
            const linkStyle = 'color: var(--text-color, var(--text-muted)); font-size: 1.2rem; transition: color 0.3s;';
            if (config.whatsapp) adminFooterLinks.innerHTML += `<a href="${config.whatsapp}" target="_blank" title="واتساب" style="${linkStyle}"><i class="fab fa-whatsapp"></i></a>`;
            if (config.twitter) adminFooterLinks.innerHTML += `<a href="${config.twitter}" target="_blank" title="تويتر (X)" style="${linkStyle}"><i class="fa-brands fa-x-twitter"></i></a>`;
            if (config.instagram) adminFooterLinks.innerHTML += `<a href="${config.instagram}" target="_blank" title="انستجرام" style="${linkStyle}"><i class="fab fa-instagram"></i></a>`;
            if (config.youtube) adminFooterLinks.innerHTML += `<a href="${config.youtube}" target="_blank" title="يوتيوب" style="${linkStyle}"><i class="fab fa-youtube"></i></a>`;
            if (config.salla) adminFooterLinks.innerHTML += `<a href="${config.salla}" target="_blank" title="رابط المتجر" style="${linkStyle}"><i class="fas fa-store"></i></a>`;
            if (config.blog) adminFooterLinks.innerHTML += `<a href="${config.blog}" target="_blank" title="المدونة" style="${linkStyle}"><i class="fas fa-blog"></i></a>`;
        }
    }

    const companyInput = document.getElementById('setting-company-name');
    if (companyInput) {
        companyInput.addEventListener('input', () => {
            const val = companyInput.value.trim() || 'اسم الشركة';
            const topbarCompany = document.querySelector('.header-company-name');
            if (topbarCompany) {
                topbarCompany.innerHTML = `<i class="fas fa-building"></i> <span>${val}</span>`;
            }
            document.title = 'لوحة التحكم | ' + val;
        });
    }

    // Initialize
    loadSettings();

    if (typeof BACKEND_SYNC !== 'undefined') {
        BACKEND_SYNC.getData().then(serverData => {
            if (serverData) {
                if (serverData.config && Object.keys(serverData.config).length > 0) {
                    localStorage.setItem('siteConfig_v2', JSON.stringify(serverData.config));
                    loadSettings();
                }
                if (serverData.cards && serverData.cards.length > 0) {
                    localStorage.setItem('siteCards', JSON.stringify(serverData.cards));
                    loadCards();
                }
            }
        }).catch(err => {
            console.warn('[BACKEND_SYNC] Admin startup fetch error:', err);
        });
    }

    if (typeof CLOUD_SYNC !== 'undefined') {
        CLOUD_SYNC.fetchAll().then(cloudData => {
            if (cloudData) {
                if (cloudData.main_config) {
                    localStorage.setItem('siteConfig_v2', JSON.stringify(cloudData.main_config));
                    loadSettings();
                }
                if (cloudData.site_cards && cloudData.site_cards.length > 0) {
                    localStorage.setItem('siteCards', JSON.stringify(cloudData.site_cards));
                    loadCards();
                }
            }
        }).catch(err => {
            console.warn('Admin cloud sync load error:', err);
        });
    }

    // Cloud Sync View Actions & Client Configuration
    const cloudUrlInput = document.getElementById('cloud-project-url');
    const cloudKeyInput = document.getElementById('cloud-anon-key');
    const btnSaveCloud = document.getElementById('btn-save-cloud-creds');
    const btnForceSync = document.getElementById('btn-force-cloud-sync');
    const btnTestConn = document.getElementById('btn-test-cloud-connection');
    const btnDownloadConfigJson = document.getElementById('btn-download-config-json');
    const btnDownloadCloud = document.getElementById('btn-download-cloud-file');
    const syncResult = document.getElementById('cloud-sync-result');
    const statusBadge = document.getElementById('cloud-status-badge');

    async function updateCloudStatusUI() {
        if (typeof CLOUD_SYNC !== 'undefined') {
            const creds = await CLOUD_SYNC.getCredentials();
            if (cloudUrlInput) {
                // Show clean base url
                let displayUrl = creds.url || '';
                displayUrl = displayUrl.replace(/\/rest\/v1\/site_configs\/?$/, '');
                cloudUrlInput.value = displayUrl;
            }
            if (cloudKeyInput) {
                cloudKeyInput.value = creds.apiKey || '';
            }

            if (statusBadge) {
                if (creds.url && creds.apiKey) {
                    statusBadge.style.background = 'rgba(16, 185, 129, 0.2)';
                    statusBadge.style.color = '#10b981';
                    statusBadge.style.borderColor = '#10b981';
                    statusBadge.innerHTML = '<i class="fas fa-circle" style="font-size: 8px; vertical-align: middle;"></i> متصل بسحابتك الخاصة (نشط)';
                } else {
                    statusBadge.style.background = 'rgba(148, 163, 184, 0.2)';
                    statusBadge.style.color = 'var(--text-muted)';
                    statusBadge.style.borderColor = 'var(--border)';
                    statusBadge.innerHTML = '<i class="fas fa-circle" style="font-size: 8px; vertical-align: middle;"></i> في انتظار إدخال البيانات';
                }
            }
        }
    }

    updateCloudStatusUI();

    // -----------------------------------------------------
    // System health check
    // -----------------------------------------------------
    async function runHealthCheck() {
        const box = document.getElementById('health-results');
        if (!box) return;
        box.innerHTML = '<span style="color: var(--text-muted);"><i class="fas fa-spinner fa-spin"></i> جاري الفحص...</span>';

        try {
            const res = await fetch('api/health.php?t=' + Date.now());
            const ct = res.headers.get('content-type') || '';
            if (!ct.includes('application/json')) {
                box.innerHTML = '<div style="padding:14px;background:rgba(239,68,68,.12);border:1px solid #ef4444;border-radius:8px;color:#fecaca;">' +
                    '<b>الاستضافة لا تشغّل PHP.</b> لن يعمل تسجيل الدخول ولا حفظ البيانات. استخدم استضافة تدعم PHP.</div>';
                return;
            }
            const data = await res.json();

            let head = '';
            if (data.errors > 0) {
                head = `<div style="padding:12px;margin-bottom:14px;background:rgba(239,68,68,.12);border:1px solid #ef4444;border-radius:8px;color:#fecaca;"><b>${data.errors} مشكلة تحتاج إصلاحاً</b></div>`;
            } else {
                head = `<div style="padding:12px;margin-bottom:14px;background:rgba(16,185,129,.12);border:1px solid #10b981;border-radius:8px;color:#a7f3d0;"><b>النظام يعمل بشكل سليم</b>${data.warnings ? ` — مع ${data.warnings} ملاحظة اختيارية` : ''}</div>`;
            }

            const rows = data.checks.map(c => {
                const icon = c.severity === 'ok' ? '<i class="fas fa-check-circle" style="color:#10b981"></i>'
                    : c.severity === 'warning' ? '<i class="fas fa-exclamation-triangle" style="color:#f59e0b"></i>'
                    : '<i class="fas fa-times-circle" style="color:#ef4444"></i>';
                const fix = (!c.ok && c.fix)
                    ? `<div style="font-size:.82rem;color:var(--text-muted);margin-top:4px;padding-right:26px;"><b>الحل:</b> ${c.fix}</div>`
                    : '';
                return `<div style="padding:10px 0;border-bottom:1px solid var(--border);">
                          <div style="display:flex;gap:10px;align-items:flex-start;">
                            <span>${icon}</span>
                            <div><b>${c.label}</b>
                              <div style="font-size:.85rem;color:var(--text-muted);">${c.detail}</div>
                            </div>
                          </div>${fix}
                        </div>`;
            }).join('');

            box.innerHTML = head + rows;
        } catch (e) {
            box.innerHTML = '<span style="color:#ef4444;">تعذر تشغيل الفحص: ' + e.message + '</span>';
        }
    }

    const btnHealth = document.getElementById('btn-run-health');
    if (btnHealth) btnHealth.addEventListener('click', runHealthCheck);
    runHealthCheck();

    // -----------------------------------------------------
    // Database driver settings (JSON / SQLite / MySQL)
    // -----------------------------------------------------
    const dbResult = document.getElementById('db-result');
    const mysqlFields = document.getElementById('mysql-fields');
    const btnSaveDb = document.getElementById('btn-save-db');

    function showDbResult(ok, msg, pending) {
        if (!dbResult) return;
        dbResult.style.display = 'block';
        if (pending) {
            dbResult.style.background = 'rgba(148, 163, 184, 0.15)';
            dbResult.style.border = '1px solid var(--border)';
            dbResult.style.color = 'var(--text-muted)';
        } else if (ok) {
            dbResult.style.background = 'rgba(16, 185, 129, 0.15)';
            dbResult.style.border = '1px solid #10b981';
            dbResult.style.color = '#10b981';
        } else {
            dbResult.style.background = 'rgba(239, 68, 68, 0.15)';
            dbResult.style.border = '1px solid #ef4444';
            dbResult.style.color = '#ef4444';
        }
        dbResult.innerHTML = msg;
    }

    const CLOUD_DRIVERS = ['supabase', 'firebase'];
    // pgsql isn't offered as a card, but a pasted connection string can
    // still resolve to it — that's how Supabase direct-connect works.
    const SERVER_DB_DRIVERS = ['mysql', 'pgsql'];

    // Per-provider labels, placeholders and setup hints.
    const CLOUD_META = {
        supabase: {
            urlLabel: 'رابط مشروع Supabase',
            urlPlaceholder: 'https://xxxxxxxx.supabase.co',
            keyLabel: 'المفتاح العام (anon public key)',
            help: 'من لوحة Supabase: Project Settings ← API. انسخ الـ Project URL و anon public key.<br>' +
                  '<b>ملاحظة:</b> واجهة Supabase العامة لا تسمح بإنشاء الجداول تلقائياً، لذا يلزم تشغيل كود SQL مرة واحدة. ' +
                  '<b>للتلقائية الكاملة</b> اختر <b>PostgreSQL</b> بالأعلى والصق نص الاتصال من Supabase — عندها يُنشأ الجدول تلقائياً.'
        },
        firebase: {
            urlLabel: 'رابط Realtime Database',
            urlPlaceholder: 'https://xxxx-default-rtdb.firebaseio.com',
            keyLabel: 'سر قاعدة البيانات (Database Secret) — اختياري',
            help: 'من Firebase Console: Realtime Database ← انسخ رابط القاعدة. ' +
                  'السر من Project Settings ← Service accounts ← Database secrets. ' +
                  'إن تركت قواعد الأمان مفتوحة يمكن ترك السر فارغاً (غير آمن للإنتاج).'
        }
    };

    function highlightActiveDriver(driver) {
        document.querySelectorAll('.db-driver-card').forEach(card => {
            const isActive = card.getAttribute('data-driver') === driver;
            card.style.borderColor = isActive ? 'var(--primary)' : 'var(--border)';
            card.style.background = isActive ? 'rgba(202, 170, 152, 0.08)' : 'transparent';
        });

        const isServerDb = SERVER_DB_DRIVERS.includes(driver);
        const isCloud = CLOUD_DRIVERS.includes(driver);

        if (mysqlFields) mysqlFields.style.display = isServerDb ? 'block' : 'none';
        const cloudFields = document.getElementById('cloud-fields');
        if (cloudFields) cloudFields.style.display = isCloud ? 'block' : 'none';

        if (isServerDb) {
            const portEl = document.getElementById('db-port');
            if (portEl && !portEl.value) portEl.value = (driver === 'mysql') ? '3306' : '5432';
            if (portEl) portEl.placeholder = (driver === 'mysql') ? '3306' : '5432';
        }

        if (isCloud) {
            const meta = CLOUD_META[driver];
            document.getElementById('cloud-url-label').innerText = meta.urlLabel;
            document.getElementById('cloud-url').placeholder = meta.urlPlaceholder;
            document.getElementById('cloud-key-label').innerText = meta.keyLabel;
            document.getElementById('cloud-help').innerHTML = '<i class="fas fa-info-circle"></i> ' + meta.help;
            const sql = document.getElementById('supabase-sql');
            if (sql) sql.style.display = (driver === 'supabase') ? 'block' : 'none';
        }
    }

    async function loadDbConfig() {
        try {
            const res = await fetch('api/db_config.php?t=' + Date.now());
            if (!res.ok) return;
            const data = await res.json();
            if (!data || !data.success) return;

            const radio = document.querySelector(`input[name="db-driver"][value="${data.driver}"]`);
            if (radio) radio.checked = true;
            highlightActiveDriver(data.driver);

            // Grey out drivers this host can't run
            Object.keys(data.available || {}).forEach(drv => {
                const card = document.querySelector(`.db-driver-card[data-driver="${drv}"]`);
                if (!card) return;
                const warn = card.querySelector('.db-unsupported');
                const input = card.querySelector('input');
                if (!data.available[drv]) {
                    if (warn) warn.style.display = 'block';
                    if (input) input.disabled = true;
                    card.style.opacity = '0.55';
                    card.style.cursor = 'not-allowed';
                }
            });

            if (document.getElementById('db-host')) {
                document.getElementById('db-host').value = data.host || 'localhost';
                document.getElementById('db-port').value = data.port || '';
                document.getElementById('db-name').value = data.database || '';
                document.getElementById('db-user').value = data.username || '';
                if (data.has_password) {
                    document.getElementById('db-pass').placeholder = '•••••••• (محفوظة)';
                }
            }
            const cloudUrlEl = document.getElementById('cloud-url');
            if (cloudUrlEl) {
                cloudUrlEl.value = data.url || '';
                if (data.has_api_key) {
                    document.getElementById('cloud-key').placeholder = '•••••••• (محفوظ)';
                }
            }
        } catch (e) {
            console.warn('[DB] load config error:', e);
        }
    }

    async function saveDbConfig(driver) {
        const payload = { driver: driver, action: 'save' };

        if (SERVER_DB_DRIVERS.includes(driver)) {
            payload.host = document.getElementById('db-host').value.trim();
            payload.port = document.getElementById('db-port').value.trim();
            payload.database = document.getElementById('db-name').value.trim();
            payload.username = document.getElementById('db-user').value.trim();
            payload.password = document.getElementById('db-pass').value;

            if (!payload.database || !payload.username) {
                showDbResult(false, '<i class="fas fa-exclamation-triangle"></i> يرجى إدخال اسم قاعدة البيانات واسم المستخدم.');
                return;
            }
        }

        if (CLOUD_DRIVERS.includes(driver)) {
            payload.url = document.getElementById('cloud-url').value.trim();
            payload.apiKey = document.getElementById('cloud-key').value.trim();

            if (!payload.url) {
                showDbResult(false, '<i class="fas fa-exclamation-triangle"></i> يرجى إدخال رابط الخدمة.');
                return;
            }
        }

        showDbResult(false, '<i class="fas fa-spinner fa-spin"></i> جاري الاتصال والحفظ...', true);

        try {
            const res = await fetch('api/db_config.php', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            showDbResult(!!data.success, (data.success ? '<i class="fas fa-check-circle"></i> ' : '<i class="fas fa-times-circle"></i> ') + (data.message || ''));
            if (data.success) highlightActiveDriver(driver);
        } catch (e) {
            showDbResult(false, '<i class="fas fa-times-circle"></i> تعذر الاتصال بالخادم: ' + e.message);
        }
    }

    document.querySelectorAll('input[name="db-driver"]').forEach(radio => {
        radio.addEventListener('change', () => {
            if (radio.disabled) return;
            const driver = radio.value;
            highlightActiveDriver(driver);
            // json & sqlite need no credentials, so apply immediately.
            // Everything else waits for its details + the connect button.
            const needsCreds = SERVER_DB_DRIVERS.includes(driver) || CLOUD_DRIVERS.includes(driver);
            if (!needsCreds) saveDbConfig(driver);
        });
    });

    // Copy the Supabase setup SQL. execCommand is kept as a fallback because
    // the async clipboard API is unavailable on plain-http pages.
    const btnCopySql = document.getElementById('btn-copy-sql');
    if (btnCopySql) {
        btnCopySql.addEventListener('click', async () => {
            const ta = document.getElementById('supabase-sql-text');
            if (!ta) return;
            const done = () => {
                btnCopySql.innerHTML = '<i class="fas fa-check"></i> تم النسخ';
                setTimeout(() => { btnCopySql.innerHTML = '<i class="fas fa-copy"></i> نسخ الكود'; }, 1800);
            };
            try {
                await navigator.clipboard.writeText(ta.value);
                done();
            } catch (e) {
                ta.removeAttribute('readonly');
                ta.select();
                ta.setSelectionRange(0, 99999);
                const ok = document.execCommand('copy');
                ta.setAttribute('readonly', 'readonly');
                if (ok) { done(); }
                else {
                    btnCopySql.innerHTML = '<i class="fas fa-exclamation-triangle"></i> انسخه يدوياً';
                    setTimeout(() => { btnCopySql.innerHTML = '<i class="fas fa-copy"></i> نسخ الكود'; }, 2500);
                }
            }
        });
    }

    const btnSaveConnStr = document.getElementById('btn-save-connstr');
    if (btnSaveConnStr) {
        btnSaveConnStr.addEventListener('click', async () => {
            const connStr = document.getElementById('db-connstr').value.trim();
            if (!connStr) {
                showDbResult(false, '<i class="fas fa-exclamation-triangle"></i> الصق نص الاتصال أولاً.');
                return;
            }
            showDbResult(false, '<i class="fas fa-spinner fa-spin"></i> جاري الاتصال وإنشاء الجداول تلقائياً...', true);
            try {
                const res = await fetch('api/db_config.php', {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'save', connectionString: connStr })
                });
                const data = await res.json();
                showDbResult(!!data.success,
                    (data.success ? '<i class="fas fa-check-circle"></i> ' : '<i class="fas fa-times-circle"></i> ') +
                    (data.message || ''));
                if (data.success) {
                    const radio = document.querySelector(`input[name="db-driver"][value="${data.driver}"]`);
                    if (radio) radio.checked = true;
                    highlightActiveDriver(data.driver);
                    document.getElementById('db-connstr').value = '';
                }
            } catch (e) {
                showDbResult(false, '<i class="fas fa-times-circle"></i> تعذر الاتصال بالخادم: ' + e.message);
            }
        });
    }

    function currentDriver() {
        const el = document.querySelector('input[name="db-driver"]:checked');
        return el ? el.value : 'json';
    }
    if (btnSaveDb) {
        btnSaveDb.addEventListener('click', () => saveDbConfig(currentDriver()));
    }
    const btnSaveCloudDb = document.getElementById('btn-save-cloud-db');
    if (btnSaveCloudDb) {
        btnSaveCloudDb.addEventListener('click', () => saveDbConfig(currentDriver()));
    }

    loadDbConfig();

    let cloudAutoConnectTimer = null;

    async function autoConnectCloud() {
        const urlVal = cloudUrlInput ? cloudUrlInput.value.trim() : '';
        const keyVal = cloudKeyInput ? cloudKeyInput.value.trim() : '';

        if (!urlVal || !keyVal) return; // wait until both fields are filled

        CLOUD_SYNC.saveCredentials(urlVal, keyVal);
        updateCloudStatusUI();

        if (syncResult) {
            syncResult.style.display = 'block';
            syncResult.style.background = 'rgba(148, 163, 184, 0.15)';
            syncResult.style.border = '1px solid var(--border)';
            syncResult.style.color = 'var(--text-muted)';
            syncResult.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الربط التلقائي بسحابتك...';
        }

        const testRes = await CLOUD_SYNC.testConnection();
        if (testRes.success) {
            const config = JSON.parse(localStorage.getItem('siteConfig_v2') || '{}');
            const cards = JSON.parse(localStorage.getItem('siteCards') || '[]');
            await CLOUD_SYNC.saveConfig(config);
            await CLOUD_SYNC.saveCards(cards);

            if (syncResult) {
                syncResult.style.background = 'rgba(16, 185, 129, 0.15)';
                syncResult.style.border = '1px solid #10b981';
                syncResult.style.color = '#10b981';
                syncResult.innerHTML = '<i class="fas fa-check-circle"></i> ' + testRes.message + ' تم الربط تلقائياً ورفع إعداداتك وبطاقاتك!';
            }
        } else {
            if (syncResult) {
                syncResult.style.background = 'rgba(245, 158, 11, 0.15)';
                syncResult.style.border = '1px solid #f59e0b';
                syncResult.style.color = '#f59e0b';
                syncResult.innerHTML = '<i class="fas fa-exclamation-circle"></i> ' + testRes.message;
            }
        }
    }

    function autoSaveCloudCreds() {
        const urlVal = cloudUrlInput ? cloudUrlInput.value.trim() : '';
        const keyVal = cloudKeyInput ? cloudKeyInput.value.trim() : '';
        if (urlVal && keyVal) {
            CLOUD_SYNC.saveCredentials(urlVal, keyVal);
            updateCloudStatusUI();
        }
        // Debounce: wait 900ms after the user stops typing in either field,
        // then automatically test the connection and push data — no button needed.
        clearTimeout(cloudAutoConnectTimer);
        cloudAutoConnectTimer = setTimeout(autoConnectCloud, 900);
    }

    if (cloudUrlInput) {
        cloudUrlInput.addEventListener('input', autoSaveCloudCreds);
        cloudUrlInput.addEventListener('change', autoSaveCloudCreds);
    }
    if (cloudKeyInput) {
        cloudKeyInput.addEventListener('input', autoSaveCloudCreds);
        cloudKeyInput.addEventListener('change', autoSaveCloudCreds);
    }

    if (btnSaveCloud) {
        btnSaveCloud.addEventListener('click', async () => {
            const urlVal = cloudUrlInput ? cloudUrlInput.value.trim() : '';
            const keyVal = cloudKeyInput ? cloudKeyInput.value.trim() : '';

            if (!urlVal || !keyVal) {
                if (syncResult) {
                    syncResult.style.display = 'block';
                    syncResult.style.background = 'rgba(239, 68, 68, 0.15)';
                    syncResult.style.border = '1px solid #ef4444';
                    syncResult.style.color = '#ef4444';
                    syncResult.innerHTML = '<i class="fas fa-exclamation-triangle"></i> يرجى إدخال رابط المشروع والمفتاح العام أولاً.';
                }
                return;
            }

            btnSaveCloud.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الحفظ والتحقق...';
            CLOUD_SYNC.saveCredentials(urlVal, keyVal);
            updateCloudStatusUI();

            const testRes = await CLOUD_SYNC.testConnection();
            if (testRes.success) {
                const config = JSON.parse(localStorage.getItem('siteConfig_v2') || '{}');
                const cards = JSON.parse(localStorage.getItem('siteCards') || '[]');
                await CLOUD_SYNC.saveConfig(config);
                await CLOUD_SYNC.saveCards(cards);

                if (syncResult) {
                    syncResult.style.display = 'block';
                    syncResult.style.background = 'rgba(16, 185, 129, 0.15)';
                    syncResult.style.border = '1px solid #10b981';
                    syncResult.style.color = '#10b981';
                    syncResult.innerHTML = '<i class="fas fa-check-circle"></i> ' + testRes.message + ' وتم رفع إعداداتك وبطاقاتك إليها تلقائياً!';
                }
            } else {
                if (syncResult) {
                    syncResult.style.display = 'block';
                    syncResult.style.background = 'rgba(245, 158, 11, 0.15)';
                    syncResult.style.border = '1px solid #f59e0b';
                    syncResult.style.color = '#f59e0b';
                    syncResult.innerHTML = '<i class="fas fa-exclamation-circle"></i> ' + testRes.message;
                }
            }

            setTimeout(() => {
                btnSaveCloud.innerHTML = '<i class="fas fa-save"></i> حفظ والربط بسحابتي الخاصة';
            }, 2000);
        });
    }

    if (btnForceSync) {
        btnForceSync.addEventListener('click', async () => {
            if (!CLOUD_SYNC.isConfigured()) {
                if (syncResult) {
                    syncResult.style.display = 'block';
                    syncResult.style.background = 'rgba(239, 68, 68, 0.15)';
                    syncResult.style.border = '1px solid #ef4444';
                    syncResult.style.color = '#ef4444';
                    syncResult.innerHTML = '<i class="fas fa-exclamation-triangle"></i> يرجى إدخال بيانات السحابة وحفظها أولاً.';
                }
                return;
            }
            btnForceSync.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري المزامنة السحابية...';
            try {
                const config = JSON.parse(localStorage.getItem('siteConfig_v2') || '{}');
                const cards = JSON.parse(localStorage.getItem('siteCards') || '[]');
                
                await CLOUD_SYNC.saveConfig(config);
                await CLOUD_SYNC.saveCards(cards);
                
                if (syncResult) {
                    syncResult.style.display = 'block';
                    syncResult.style.background = 'rgba(16, 185, 129, 0.15)';
                    syncResult.style.border = '1px solid #10b981';
                    syncResult.style.color = '#10b981';
                    syncResult.innerHTML = '<i class="fas fa-check-circle"></i> تم مزامنة كافة الإعدادات والبطاقات بنجاح مع سحابتك الخاصة!';
                }
            } catch(e) {
                if (syncResult) {
                    syncResult.style.display = 'block';
                    syncResult.style.background = 'rgba(239, 68, 68, 0.15)';
                    syncResult.style.border = '1px solid #ef4444';
                    syncResult.style.color = '#ef4444';
                    syncResult.innerHTML = '<i class="fas fa-exclamation-circle"></i> حدث خطأ أثناء المزامنة: ' + e.message;
                }
            } finally {
                setTimeout(() => {
                    btnForceSync.innerHTML = '<i class="fas fa-sync-alt"></i> مزامنة كافة الإعدادات والبطاقات الآن';
                }, 2000);
            }
        });
    }

    if (btnTestConn) {
        btnTestConn.addEventListener('click', async () => {
            const urlVal = cloudUrlInput ? cloudUrlInput.value.trim() : '';
            const keyVal = cloudKeyInput ? cloudKeyInput.value.trim() : '';
            if (urlVal && keyVal) {
                CLOUD_SYNC.saveCredentials(urlVal, keyVal);
                updateCloudStatusUI();
            }

            if (!CLOUD_SYNC.isConfigured()) {
                if (syncResult) {
                    syncResult.style.display = 'block';
                    syncResult.style.background = 'rgba(239, 68, 68, 0.15)';
                    syncResult.style.border = '1px solid #ef4444';
                    syncResult.style.color = '#ef4444';
                    syncResult.innerHTML = '<i class="fas fa-exclamation-triangle"></i> يرجى إدخال رابط المشروع والمفتاح العام أولاً.';
                }
                return;
            }

            btnTestConn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري فحص الاتصال...';
            const testRes = await CLOUD_SYNC.testConnection();

            if (syncResult) {
                syncResult.style.display = 'block';
                if (testRes.success) {
                    syncResult.style.background = 'rgba(16, 185, 129, 0.15)';
                    syncResult.style.border = '1px solid #10b981';
                    syncResult.style.color = '#10b981';
                    syncResult.innerHTML = '<i class="fas fa-wifi"></i> ' + testRes.message;
                } else {
                    syncResult.style.background = 'rgba(245, 158, 11, 0.15)';
                    syncResult.style.border = '1px solid #f59e0b';
                    syncResult.style.color = '#f59e0b';
                    syncResult.innerHTML = '<i class="fas fa-exclamation-circle"></i> ' + testRes.message;
                }
            }

            setTimeout(() => {
                btnTestConn.innerHTML = '<i class="fas fa-plug"></i> فحص الاتصال بالسحابة';
            }, 2000);
        });
    }

    if (btnDownloadCloud) {
        btnDownloadCloud.addEventListener('click', () => {
            const urlVal = cloudUrlInput ? cloudUrlInput.value.trim() : '';
            const keyVal = cloudKeyInput ? cloudKeyInput.value.trim() : '';
            
            let cleanUrl = urlVal.replace(/\/+$/, '');
            if (cleanUrl) {
                if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) cleanUrl = 'https://' + cleanUrl;
                if (!cleanUrl.includes('/rest/v1')) cleanUrl = `${cleanUrl}/rest/v1/site_configs`;
            }

            const fileContent = `// =====================================================
// Multi-Tenant Realtime Cloud Sync Engine
// =====================================================
const CLOUD_SYNC = {
    // Client Supabase credentials
    defaultUrl: '${cleanUrl}',
    defaultKey: '${keyVal}',

    getCredentials() {
        try {
            const saved = localStorage.getItem('site_cloud_creds');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && parsed.url && parsed.apiKey) {
                    return parsed;
                }
            }
        } catch(e) {}
        return {
            url: this.defaultUrl,
            apiKey: this.defaultKey
        };
    },

    saveCredentials(rawUrl, rawKey) {
        let cUrl = (rawUrl || '').trim().replace(/\\/+$/, '');
        if (cUrl) {
            if (!cUrl.startsWith('http://') && !cUrl.startsWith('https://')) cUrl = 'https://' + cUrl;
            if (!cUrl.includes('/rest/v1')) cUrl = \`\${cUrl}/rest/v1/site_configs\`;
            else if (cUrl.endsWith('/rest/v1')) cUrl = \`\${cUrl}/site_configs\`;
        }
        const creds = {
            url: cUrl || this.defaultUrl,
            apiKey: (rawKey || '').trim() || this.defaultKey
        };
        localStorage.setItem('site_cloud_creds', JSON.stringify(creds));
        return creds;
    },

    isConfigured() {
        const creds = this.getCredentials();
        return Boolean(creds.url && creds.apiKey);
    },

    async testConnection() {
        const creds = this.getCredentials();
        if (!creds.url || !creds.apiKey) {
            return { success: false, message: 'يرجى إدخال رابط المشروع والمفتاح العام أولاً.' };
        }
        try {
            const res = await fetch(\`\${creds.url}?select=*\`, {
                headers: {
                    'apikey': creds.apiKey,
                    'Authorization': \`Bearer \${creds.apiKey}\`
                }
            });
            if (res.status === 200) {
                return { success: true, message: 'الاتصال بالسحابة ممتاز ومستقر 100%! قاعدة البيانات جاهزة.' };
            } else if (res.status === 404) {
                return { 
                    success: false, 
                    message: 'تم الوصول لمشروعك، لكن جدول site_configs غير موجود بعد! يرجى نسخ كود SQL بالأسفل وتشغيله في SQL Editor في حسابك بـ Supabase.' 
                };
            } else if (res.status === 401 || res.status === 403) {
                return { 
                    success: false, 
                    message: 'مفتاح الـ API العام (Anon Key) غير صحيح أو منتهي. يرجى نسخه بدقة من لوحة Supabase.' 
                };
            } else {
                const errText = await res.text();
                return { success: false, message: \`استجابة السيرفر (\${res.status}): \${errText || 'خطأ'}\` };
            }
        } catch(e) {
            return { success: false, message: 'تعذر الاتصال بالرابط: تأكد من كتابة رابط المشروع بشكل صحيح ومن وجود اتصال بالإنترنت.' };
        }
    },

    async fetchAll() {
        const creds = this.getCredentials();
        if (!creds.url || !creds.apiKey) return null;
        try {
            const res = await fetch(\`\${creds.url}?select=*\`, {
                headers: {
                    'apikey': creds.apiKey,
                    'Authorization': \`Bearer \${creds.apiKey}\`
                }
            });
            if (!res.ok) throw new Error(\`Cloud fetch status: \${res.status}\`);
            const list = await res.json();
            const result = {};
            if (Array.isArray(list)) {
                list.forEach(item => {
                    result[item.key] = item.data;
                });
            }
            return result;
        } catch (e) {
            console.warn('CloudSync fetch warning:', e);
            return null;
        }
    },

    async saveConfig(config) {
        const creds = this.getCredentials();
        if (!creds.url || !creds.apiKey) return false;
        try {
            const res = await fetch(creds.url, {
                method: 'POST',
                headers: {
                    'apikey': creds.apiKey,
                    'Authorization': \`Bearer \${creds.apiKey}\`,
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=merge-duplicates'
                },
                body: JSON.stringify({
                    key: 'main_config',
                    data: config,
                    updated_at: new Date().toISOString()
                })
            });
            return res.ok;
        } catch (e) {
            console.error('CloudSync saveConfig:', e);
            return false;
        }
    },

    async saveCards(cards) {
        const creds = this.getCredentials();
        if (!creds.url || !creds.apiKey) return false;
        try {
            const res = await fetch(creds.url, {
                method: 'POST',
                headers: {
                    'apikey': creds.apiKey,
                    'Authorization': \`Bearer \${creds.apiKey}\`,
                    'Content-Type': 'application/json',
                    'Prefer': 'resolution=merge-duplicates'
                },
                body: JSON.stringify({
                    key: 'site_cards',
                    data: cards,
                    updated_at: new Date().toISOString()
                })
            });
            return res.ok;
        } catch (e) {
            console.error('CloudSync saveCards:', e);
            return false;
        }
    }
};
`;

            const blob = new Blob([fileContent], { type: 'text/javascript;charset=utf-8' });
            const downloadUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = 'cloud-sync.js';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(downloadUrl);

            if (syncResult) {
                syncResult.style.display = 'block';
                syncResult.style.background = 'rgba(2, 132, 199, 0.15)';
                syncResult.style.border = '1px solid #0284c7';
                syncResult.style.color = '#38bdf8';
                syncResult.innerHTML = '<i class="fas fa-check-circle"></i> تم تنزيل ملف <b>cloud-sync.js</b> بنجاح! ضعه داخل مجلد <code>js</code> في مشروعك لكي تراه كل الهواتف والمتصفحات على الاستضافة.';
            }
        });
    }

    if (btnDownloadConfigJson) {
        btnDownloadConfigJson.addEventListener('click', () => {
            const urlVal = cloudUrlInput ? cloudUrlInput.value.trim() : '';
            const keyVal = cloudKeyInput ? cloudKeyInput.value.trim() : '';
            
            let cleanBaseUrl = urlVal.replace(/\/rest\/v1\/site_configs\/?$/, '').replace(/\/+$/, '');
            if (cleanBaseUrl && !cleanBaseUrl.startsWith('http://') && !cleanBaseUrl.startsWith('https://')) {
                cleanBaseUrl = 'https://' + cleanBaseUrl;
            }

            const jsonContent = JSON.stringify({
                supabaseUrl: cleanBaseUrl,
                supabaseKey: keyVal
            }, null, 2);

            const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
            const downloadUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = 'config.json';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(downloadUrl);

            if (syncResult) {
                syncResult.style.display = 'block';
                syncResult.style.background = 'rgba(16, 185, 129, 0.15)';
                syncResult.style.border = '1px solid #10b981';
                syncResult.style.color = '#10b981';
                syncResult.innerHTML = '<i class="fas fa-check-circle"></i> تم تنزيل <b>config.json</b> بنجاح! ضعه في المجلد الرئيسي للمشروع لربط الاستضافة بسحابتك 100%.';
            }
        });
    }

    // Initialize Charts
    initCharts();
});

function initCharts() {
    // Colors dynamically retrieved from CSS variables
    const primary = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '#caaa98';
    const textColor = getComputedStyle(document.documentElement).getPropertyValue('--text-color').trim() || '#ffffff';
    const warning = '#f59e0b';
    const success = '#10b981';
    const textMuted = textColor;

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
                labels: { font: { family: 'inherit', weight: '700' }, color: textColor }
            }
        },
        scales: {
            x: { ticks: { color: textColor }, grid: { color: 'rgba(255,255,255,0.08)' } },
            y: {
                beginAtZero: true,
                max: 5,
                ticks: { stepSize: 1, color: textColor },
                grid: { color: 'rgba(255,255,255,0.08)' }
            }
        }
    };

    // Read Stats from localStorage
    let statsStr = localStorage.getItem('siteStats');
    let siteStats = statsStr ? JSON.parse(statsStr) : {views: 0, previews: 0, downloads: 0};
    
    // Update summary cards
    const viewsEl = document.getElementById('stat-views');
    const previewsEl = document.getElementById('stat-previews');
    const downloadsEl = document.getElementById('stat-downloads');
    const completionEl = document.getElementById('stat-completion');
    
    if (viewsEl) viewsEl.innerText = siteStats.views || 0;
    if (previewsEl) previewsEl.innerText = siteStats.previews || 0;
    if (downloadsEl) downloadsEl.innerText = siteStats.downloads || 0;
    
    let completionRate = 0;
    if ((siteStats.views || 0) > 0) {
        completionRate = Math.round(((siteStats.downloads || 0) / siteStats.views) * 100);
    }
    if (completionEl) completionEl.innerText = completionRate + '%';

    // Update Progress Bars
    const progViewsVal = document.getElementById('prog-views-val');
    const progViewsBar = document.getElementById('prog-views-bar');
    const progPreviewsVal = document.getElementById('prog-previews-val');
    const progPreviewsBar = document.getElementById('prog-previews-bar');
    const progDownloadsVal = document.getElementById('prog-downloads-val');
    const progDownloadsBar = document.getElementById('prog-downloads-bar');
    const progCompletionVal = document.getElementById('prog-completion-val');

    if (progViewsVal) {
        let v = siteStats.views || 0;
        let p = siteStats.previews || 0;
        let d = siteStats.downloads || 0;
        
        progViewsVal.innerText = v;
        progPreviewsVal.innerText = p;
        progDownloadsVal.innerText = d;
        progCompletionVal.innerText = completionRate + '%';

        progViewsBar.style.width = v > 0 ? '100%' : '0%';
        progPreviewsBar.style.width = v > 0 ? Math.round((p / v) * 100) + '%' : '0%';
        progDownloadsBar.style.width = v > 0 ? Math.round((d / v) * 100) + '%' : '0%';
    }

    // 1. Traffic Line Chart
    let trafficChart;
    const ctxTraffic = document.getElementById('trafficChart');
    if (ctxTraffic) {
        // Just show a flat line for the past days and current stats for today
        const v = siteStats.views || 0;
        const p = siteStats.previews || 0;
        const d = siteStats.downloads || 0;
        
        trafficChart = new Chart(ctxTraffic.getContext('2d'), {
            type: 'line',
            data: {
                labels: ['2026-05-10', '2026-05-14', '2026-05-18', '2026-05-22', '2026-05-26', '2026-05-30', '2026-06-03', 'اليوم'],
                datasets: [
                    {
                        label: 'المشاهدات',
                        data: [0, 0, 0, 0, 0, 0, 0, v],
                        borderColor: primary,
                        backgroundColor: 'transparent',
                        tension: 0.4,
                        borderWidth: 2
                    },
                    {
                        label: 'المعاينات',
                        data: [0, 0, 0, 0, 0, 0, 0, p],
                        borderColor: warning,
                        backgroundColor: 'transparent',
                        tension: 0.4,
                        borderWidth: 2
                    },
                    {
                        label: 'التحميلات',
                        data: [0, 0, 0, 0, 0, 0, 0, d],
                        borderColor: success,
                        backgroundColor: 'transparent',
                        tension: 0.4,
                        borderWidth: 2
                    }
                ]
            },
            options: chartOptions
        });
    }

    

    // Reset Stats Logic
    const resetStatsBtn = document.getElementById('reset-stats-btn');
    if (resetStatsBtn) {
        resetStatsBtn.addEventListener('click', () => {
            if (confirm('هل أنت متأكد من تصفير الإحصائيات بالكامل؟')) {
                localStorage.setItem('siteStats', JSON.stringify({views: 0, previews: 0, downloads: 0}));
                localStorage.setItem('cardStats', JSON.stringify({}));

                if (typeof BACKEND_SYNC !== 'undefined') {
                    BACKEND_SYNC.resetStats().catch(err => console.warn('[BACKEND_SYNC] resetStats error:', err));
                }
                
                // Update UI immediately
                if (viewsEl) viewsEl.innerText = 0;
                if (previewsEl) previewsEl.innerText = 0;
                if (downloadsEl) downloadsEl.innerText = 0;
                if (completionEl) completionEl.innerText = '0%';

                if (progViewsVal) {
                    progViewsVal.innerText = 0;
                    progPreviewsVal.innerText = 0;
                    progDownloadsVal.innerText = 0;
                    progCompletionVal.innerText = '0%';
                    progViewsBar.style.width = '0%';
                    progPreviewsBar.style.width = '0%';
                    progDownloadsBar.style.width = '0%';
                }
                
                // Update Chart
                if (trafficChart) {
                    trafficChart.data.datasets[0].data[7] = 0;
                    trafficChart.data.datasets[1].data[7] = 0;
                    trafficChart.data.datasets[2].data[7] = 0;
                    trafficChart.update();
                }

                if (window.sourceChartInstance) {
                    window.sourceChartInstance.data.datasets[0].data = [0, 0];
                    window.sourceChartInstance.update();
                }

                renderTable();
            }
        });
    }

    // 2. Sources Donut Chart
    const ctxSource = document.getElementById('sourceChart');
    if (ctxSource) {
        window.sourceChartInstance = new Chart(ctxSource.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: ['مباشر (Direct)', 'مشاركة (Share)'],
                datasets: [{
                    data: [(siteStats.views || 0), (siteStats.downloads || 0)],
                    backgroundColor: [primary, 'rgba(255, 255, 255, 0.35)'],
                    borderWidth: 0,
                    cutout: '75%'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { font: { family: 'inherit', weight: '700' }, padding: 20, color: textColor }
                    }
                }
            },
            plugins: [{
                id: 'textCenter',
                beforeDraw: function(chart) {
                    var width = chart.width,
                        height = chart.height,
                        ctx = chart.ctx;

                    ctx.restore();
                    var fontSize = (height / 114).toFixed(2);
                    ctx.font = "bold " + fontSize + "em inherit";
                    ctx.textBaseline = "middle";
                    ctx.textAlign = "center";
                    ctx.fillStyle = textColor;

                    var total = (chart.data.datasets[0].data[0] || 0) + (chart.data.datasets[0].data[1] || 0);
                    var text = total.toString(),
                        textX = Math.round(width / 2),
                        textY = Math.round(height / 2) - 10;

                    ctx.fillText(text, textX, textY);
                    
                    ctx.font = (fontSize * 0.4) + "em Cairo";
                    ctx.fillStyle = "#94a3b8"; // Muted text for dark theme
                    ctx.fillText("الإجمالي", textX, textY + 25);
                    ctx.save();
                }
            }]
        });
    }
}

// -----------------------------------------------------
// Cards Management Logic
// -----------------------------------------------------
let adminCardsData = [];
const defaultCards = [
    { src: "https://i.postimg.cc/Y92P6tjw/image.png", bottom: "10%", right: "0%" },
    { src: "https://i.postimg.cc/D0hPcv4D/image.png", bottom: "10%", right: "0%" },
    { src: "https://i.postimg.cc/SNPRCZ9K/image.png", bottom: "25%", right: "0%" }
];

function loadCards() {
    let saved = localStorage.getItem('siteCards');
    if (saved) {
        try {
            adminCardsData = JSON.parse(saved);
        } catch(e) {
            adminCardsData = [...defaultCards];
        }
    } else {
        adminCardsData = [...defaultCards];
    }
    renderAdminCards();
}

function saveCards() {
    localStorage.setItem('siteCards', JSON.stringify(adminCardsData));
    renderAdminCards();

    const indicator = document.getElementById('auto-save-indicator');
    if (indicator) {
        indicator.style.display = 'flex';
        indicator.style.opacity = '1';
        indicator.style.color = '#10b981';
        indicator.style.borderColor = 'rgba(16, 185, 129, 0.3)';
        indicator.style.background = 'rgba(16, 185, 129, 0.15)';
        indicator.innerHTML = '<i class="fas fa-check-circle"></i> تم حفظ وتحديث البطاقات بنجاح';
        clearTimeout(autoSaveHideTimer);
        autoSaveHideTimer = setTimeout(() => {
            indicator.style.opacity = '0';
            setTimeout(() => {
                indicator.style.display = 'none';
            }, 300);
        }, 1800);
    }

    if (typeof BACKEND_SYNC !== 'undefined') {
        BACKEND_SYNC.saveData({ cards: adminCardsData }).catch(err => console.warn('[BACKEND_SYNC] Save cards error:', err));
    }
    if (typeof CLOUD_SYNC !== 'undefined') {
        CLOUD_SYNC.saveCards(adminCardsData).catch(err => console.warn('[CLOUD_SYNC] Save cards error:', err));
    }
}

function renderAdminCards() {
    const grid = document.getElementById('admin-cards-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    adminCardsData.forEach((card, index) => {
        const div = document.createElement('div');
        div.style.background = 'rgba(255, 255, 255, 0.08)';
        div.style.backdropFilter = 'blur(16px)';
        div.style.webkitBackdropFilter = 'blur(16px)';
        div.style.padding = '14px';
        div.style.borderRadius = '14px';
        div.style.border = '1px solid var(--border)';
        div.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.15)';
        div.style.textAlign = 'center';
        div.style.transition = 'transform 0.25s ease, box-shadow 0.25s ease';
        
        div.innerHTML = `
            <img src="${card.src}" style="width: 100%; height: 210px; object-fit: cover; border-radius: 10px; margin-bottom: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.25);">
            <div style="font-size: 0.88rem; font-weight: 700; color: var(--text-color, #ffffff); margin-bottom: 12px; display: flex; justify-content: center; align-items: center; gap: 8px; flex-wrap: wrap;">
                <span>أسفل: ${card.bottom} | يمين: ${card.right}</span>
                ${card.color ? `<span style="display:flex; align-items:center; gap:4px;"> | لون: <span style="display:inline-block; width:14px; height:14px; border-radius:50%; border:1px solid rgba(255,255,255,0.4); background-color:${card.color};"></span></span>` : `<span style="display:flex; align-items:center; gap:4px;"> | لون: الموحد</span>`}
            </div>
            <div style="display: flex; gap: 8px; justify-content: center;">
                <button class="btn btn-edit-card" data-index="${index}" style="padding: 7px 16px; font-size: 0.85rem; font-weight: 700; background: var(--primary); color: var(--btn-text-color); border: none; border-radius: 6px; box-shadow: 0 2px 8px rgba(0,0,0,0.2); cursor: pointer;"><i class="fas fa-edit"></i> تعديل</button>
                <button class="btn btn-delete-card" data-index="${index}" style="padding: 7px 16px; font-size: 0.85rem; font-weight: 700; background: #ef4444; color: #ffffff; border: none; border-radius: 6px; box-shadow: 0 2px 8px rgba(0,0,0,0.2); cursor: pointer;"><i class="fas fa-trash"></i> حذف</button>
            </div>
        `;
        grid.appendChild(div);
    });

    document.querySelectorAll('.btn-edit-card').forEach(btn => {
        btn.addEventListener('click', (e) => {
            let idx = e.currentTarget.getAttribute('data-index');
            openCardModal(idx);
        });
    });

    document.querySelectorAll('.btn-delete-card').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if(confirm('هل أنت متأكد من حذف هذه البطاقة؟')) {
                let idx = e.currentTarget.getAttribute('data-index');
                adminCardsData.splice(idx, 1);
                saveCards();
            }
        });
    });
}

// Modal Logic
const cardModal = document.getElementById('card-modal');
const addCardBtn = document.getElementById('add-card-btn');
const cancelCardBtn = document.getElementById('cancel-card-btn');
const saveCardBtn = document.getElementById('save-card-btn');

const srcInput = document.getElementById('card-src-input');
const fileInput = document.getElementById('card-file-input');
const bottomInput = document.getElementById('card-bottom-input');
const rightInput = document.getElementById('card-right-input');
const colorInput = document.getElementById('card-color-input');
const colorCheckbox = document.getElementById('card-color-unified-checkbox');
const idxInput = document.getElementById('card-index-input');
const modalTitle = document.getElementById('card-modal-title');

if (fileInput) {
    fileInput.addEventListener('change', async function() {
        if (this.files && this.files[0]) {
            const file = this.files[0];
            if (typeof BACKEND_SYNC !== 'undefined') {
                const res = await BACKEND_SYNC.uploadImage(file, 'card');
                if (res && res.url) {
                    if (srcInput) srcInput.value = res.url;
                    return;
                }
            }
            const reader = new FileReader();
            reader.onload = function(e) {
                if(srcInput) srcInput.value = e.target.result;
            }
            reader.readAsDataURL(file);
        }
    });
}

function openCardModal(index = null) {
    if (index !== null) {
        let card = adminCardsData[index];
        srcInput.value = card.src;
        bottomInput.value = card.bottom;
        rightInput.value = card.right;
        if (card.color) {
            if (colorInput) colorInput.value = card.color;
            if (colorCheckbox) colorCheckbox.checked = false;
        } else {
            if (colorInput) colorInput.value = '#000000';
            if (colorCheckbox) colorCheckbox.checked = true;
        }
        idxInput.value = index;
        if(fileInput) fileInput.value = '';
        modalTitle.innerText = '\u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0628\u0637\u0627\u0642\u0629'; // "تعديل البطاقة"
    } else {
        srcInput.value = '';
        if(fileInput) fileInput.value = '';
        bottomInput.value = '10%';
        rightInput.value = '0%';
        if (colorInput) colorInput.value = '#000000';
        if (colorCheckbox) colorCheckbox.checked = true;
        idxInput.value = '';
        modalTitle.innerText = '\u0625\u0636\u0627\u0641\u0629 \u0628\u0637\u0627\u0642\u0629 \u062c\u062f\u064a\u062f\u0629'; // "إضافة بطاقة جديدة"
    }
    cardModal.style.display = 'flex';
}

function closeCardModal() {
    cardModal.style.display = 'none';
}

if (addCardBtn) {
    addCardBtn.addEventListener('click', () => openCardModal(null));
}
if (cancelCardBtn) {
    cancelCardBtn.addEventListener('click', closeCardModal);
}
if (saveCardBtn) {
    saveCardBtn.addEventListener('click', () => {
        let src = srcInput.value.trim();
        let bottom = bottomInput.value.trim();
        let right = rightInput.value.trim();
        
        if (!src) {
            alert('يرجى إدخال رابط الصورة');
            return;
        }

        let newCard = { src, bottom, right };
        if (colorCheckbox && !colorCheckbox.checked && colorInput) {
            newCard.color = colorInput.value;
        }
        let idx = idxInput.value;
        
        if (idx !== '') {
            adminCardsData[idx] = newCard;
        } else {
            adminCardsData.push(newCard);
        }
        
        try {
            saveCards();
        } catch (err) {
            console.error('[cards] save error:', err);
            alert('تعذر حفظ البطاقة: ' + err.message);
        } finally {
            // Always close, so a failure in saving can never leave the
            // dialog stuck open with no way to tell what happened.
            closeCardModal();
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    // Other DOMContentLoaded logic...
    loadCards();
});
