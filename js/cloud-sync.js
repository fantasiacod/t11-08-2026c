// =====================================================
// Multi-Tenant Dynamic Cloud Sync Engine (White-Label)
// =====================================================
const CLOUD_SYNC = {
    cachedCreds: null,

    async getCredentials() {
        if (this.cachedCreds && this.cachedCreds.url && this.cachedCreds.apiKey) {
            return this.cachedCreds;
        }

        // 1. Check browser storage (admin session)
        try {
            const saved = localStorage.getItem('site_cloud_creds');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && parsed.url && parsed.apiKey) {
                    this.cachedCreds = parsed;
                    return parsed;
                }
            }
        } catch(e) {}

        // 2. Fetch server-level config.json (for visitors, mobile, and other browsers)
        try {
            const res = await fetch('config.json?t=' + Date.now());
            if (res.ok) {
                const cfg = await res.json();
                if (cfg && (cfg.supabaseUrl || cfg.url) && (cfg.supabaseKey || cfg.apiKey)) {
                    const rawUrl = cfg.supabaseUrl || cfg.url;
                    const rawKey = cfg.supabaseKey || cfg.apiKey;
                    let cleanUrl = (rawUrl || '').trim().replace(/\/+$/, '');
                    if (cleanUrl) {
                        if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
                            cleanUrl = 'https://' + cleanUrl;
                        }
                        if (!cleanUrl.includes('/rest/v1')) {
                            cleanUrl = `${cleanUrl}/rest/v1/site_configs`;
                        } else if (cleanUrl.endsWith('/rest/v1')) {
                            cleanUrl = `${cleanUrl}/site_configs`;
                        }
                    }
                    const creds = { url: cleanUrl, apiKey: (rawKey || '').trim() };
                    this.cachedCreds = creds;
                    return creds;
                }
            }
        } catch(e) {}

        return { url: '', apiKey: '' };
    },

    saveCredentials(rawUrl, rawKey) {
        let cleanUrl = (rawUrl || '').trim().replace(/\/+$/, '');
        if (cleanUrl) {
            if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
                cleanUrl = 'https://' + cleanUrl;
            }
            if (!cleanUrl.includes('/rest/v1')) {
                cleanUrl = `${cleanUrl}/rest/v1/site_configs`;
            } else if (cleanUrl.endsWith('/rest/v1')) {
                cleanUrl = `${cleanUrl}/site_configs`;
            }
        }
        const creds = {
            url: cleanUrl,
            apiKey: (rawKey || '').trim()
        };
        this.cachedCreds = creds;
        localStorage.setItem('site_cloud_creds', JSON.stringify(creds));
        return creds;
    },

    async isConfigured() {
        const creds = await this.getCredentials();
        return Boolean(creds.url && creds.apiKey);
    },

    async testConnection() {
        const creds = await this.getCredentials();
        if (!creds.url || !creds.apiKey) {
            return { success: false, message: 'يرجى إدخال رابط المشروع والمفتاح العام أولاً.' };
        }
        try {
            const res = await fetch(`${creds.url}?select=*`, {
                headers: {
                    'apikey': creds.apiKey,
                    'Authorization': `Bearer ${creds.apiKey}`
                }
            });
            if (res.status === 200) {
                return { success: true, message: 'الاتصال بسحابتك الخاصة ممتاز ومستقر 100%! قاعدة البيانات جاهزة.' };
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
                return { success: false, message: `استجابة السيرفر (${res.status}): ${errText || 'خطأ'}` };
            }
        } catch(e) {
            return { success: false, message: 'تعذر الاتصال بالرابط: تأكد من كتابة رابط المشروع بشكل صحيح ومن وجود اتصال بالإنترنت.' };
        }
    },

    async fetchAll() {
        const creds = await this.getCredentials();
        if (!creds.url || !creds.apiKey) return null;
        try {
            const res = await fetch(`${creds.url}?select=*`, {
                headers: {
                    'apikey': creds.apiKey,
                    'Authorization': `Bearer ${creds.apiKey}`
                }
            });
            if (!res.ok) throw new Error(`Cloud fetch status: ${res.status}`);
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
        const creds = await this.getCredentials();
        if (!creds.url || !creds.apiKey) return false;
        try {
            const res = await fetch(creds.url, {
                method: 'POST',
                headers: {
                    'apikey': creds.apiKey,
                    'Authorization': `Bearer ${creds.apiKey}`,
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
        const creds = await this.getCredentials();
        if (!creds.url || !creds.apiKey) return false;
        try {
            const res = await fetch(creds.url, {
                method: 'POST',
                headers: {
                    'apikey': creds.apiKey,
                    'Authorization': `Bearer ${creds.apiKey}`,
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
