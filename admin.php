<?php
/**
 * admin.php — server-rendered control panel (never cached).
 * Serving the panel through PHP guarantees the admin always loads the
 * current build, instead of a cached copy that silently fails to save.
 */
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Content-Type: text/html; charset=UTF-8');
?>
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
    <meta http-equiv="Pragma" content="no-cache">
    <meta http-equiv="Expires" content="0">
    <title>لوحة التحكم</title>
    <!-- Prevent FOUC -->
    <script src="js/theme.js?v=48"></script>
    <!-- Google Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Alexandria:wght@400;600;700;800&family=Almarai:wght@400;700;800&family=Amiri:wght@400;700&family=Cairo:wght@400;600;700;800&family=Readex+Pro:wght@400;600;700&family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">

    
    <!-- CSS -->
    <link rel="stylesheet" href="css/admin.css?v=48">
    
    <!-- FontAwesome for Icons -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
    
    <!-- Chart.js -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <!-- Auth Script -->
    <script src="js/auth.js?v=48"></script>
    <script>
        // Protect this page from unauthorized access
        protectPage();
    </script>
</head>
<body>
    <div class="admin-layout">
        <!-- Sidebar -->
        <aside class="admin-sidebar" id="sidebar">
            <div class="hf-decoration-overlay" id="admin-sidebar-decoration"></div>
            <div class="sidebar-menu-title">القائمة</div>
            <ul class="sidebar-nav">
                <li class="nav-item active" data-target="dashboard-view">
                    <i class="fas fa-tachometer-alt"></i> الصفحة الرئيسية
                </li>
                <li class="nav-item" data-target="cards-view">
                    <i class="fas fa-images"></i> إدارة البطاقات
                </li>
                <li class="nav-item" data-target="fonts-view">
                    <i class="fas fa-font"></i> قسم الخطوط
                </li>
                <li class="nav-item" data-target="cloud-sync-view">
                    <i class="fas fa-cloud-upload-alt"></i> الربط السحابي
                </li>
                <li class="nav-item" data-target="settings-view">
                    <i class="fas fa-cog"></i> الإعدادات
                </li>
            </ul>
        </aside>

        <!-- Main Content Wrapper -->
        <div class="admin-main">
            <div class="decoration-overlay" id="admin-main-decoration"></div>
            <!-- Topbar -->
            <header class="admin-topbar">
                <div class="hf-decoration-overlay" id="admin-topbar-decoration"></div>
                <div class="topbar-right">
                    <div class="header-company-name">
                        <i class="fas fa-building"></i> اسم الشركة
                    </div>
                    <div class="breadcrumbs">
                        <span>الصفحة الرئيسية</span>
                        <span id="breadcrumb-current"> <i class="fas fa-chevron-left"></i> الإحصائيات</span>
                    </div>
                </div>
                <div class="topbar-left">
                    <div id="auto-save-indicator" style="display: none; align-items: center; gap: 6px; font-size: 0.85rem; color: #10b981; padding: 6px 14px; border-radius: 20px; background: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.3); font-weight: 700; transition: opacity 0.3s ease; opacity: 0;">
                        <i class="fas fa-check-circle"></i> تم الحفظ بنجاح
                    </div>
                    <a href="index.php" class="topbar-btn" style="margin-left: 10px;"><i class="fas fa-external-link-alt"></i> الموقع الرئيسي</a>

                    <button class="icon-btn" id="toggle-sidebar"><i class="fas fa-bars"></i></button>
                    <button class="icon-btn" title="ملء الشاشة" id="fullscreen-btn"><i class="fas fa-expand"></i></button>
                    <div class="user-dropdown">
                        <button class="user-btn" id="user-dropdown-btn">
                            حسابي <i class="fas fa-user"></i>
                        </button>

                        <div class="user-dropdown-menu" id="user-dropdown-menu">
                            <a href="#" class="dropdown-item" id="change-password-btn"><i class="fas fa-key"></i> تغيير كلمة المرور</a>
                            <a href="#" class="dropdown-item text-danger" id="logout-btn"><i class="fas fa-sign-out-alt"></i> تسجيل خروج</a>
                        </div>
                    </div>
                </div>
            </header>

            <!-- Views Container -->
            <div class="views-container">
                
                <!-- Dashboard View -->
                <div id="dashboard-view" class="view-section active">
                    <div class="page-header" style="display: flex; justify-content: space-between; align-items: center;">
                        <h2>الإحصائيات <span class="header-divider">— آخر 30 يوماً</span></h2>
                        <button class="btn btn-danger" id="reset-stats-btn"><i class="fas fa-trash"></i> تصفير الإحصائيات</button>
                    </div>

                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-info">
                                <h3 id="stat-views">0</h3>
                                <p>المشاهدات</p>
                            </div>
                            <div class="stat-icon-top"><i class="fas fa-eye"></i></div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-info">
                                <h3 id="stat-previews">0</h3>
                                <p>المعاينات</p>
                            </div>
                            <div class="stat-icon-top warning"><i class="fas fa-search"></i></div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-info">
                                <h3 id="stat-downloads">0</h3>
                                <p>التحميلات</p>
                            </div>
                            <div class="stat-icon-top success"><i class="fas fa-download"></i></div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-info">
                                <h3 id="stat-completion">0%</h3>
                                <p>نسبة إتمام التحميل</p>
                            </div>
                            <div class="stat-icon-top primary"><i class="fas fa-chart-pie"></i></div>
                        </div>
                    </div>


                    <div class="dashboard-grid">
                        <!-- Line Chart -->
                        <div class="card chart-card full-width">
                            <div class="card-header">
                                <h3>حركة الزوار — آخر 30 يوماً</h3>
                            </div>
                            <div class="card-body">
                                <canvas id="trafficChart"></canvas>
                            </div>
                        </div>

                        <!-- Progress Bars -->
                        <div class="card progress-card">
                            <div class="card-header">
                                <h3>مسار التحويل</h3>
                            </div>
                            <div class="card-body">
                                <div class="progress-item">
                                    <div class="progress-info">
                                        <span>المشاهدات</span>
                                        <span id="prog-views-val">0</span>
                                    </div>
                                    <div class="progress-bar"><div class="fill" id="prog-views-bar" style="width: 0%;"></div></div>
                                </div>
                                <div class="progress-item">
                                    <div class="progress-info">
                                        <span>المعاينات</span>
                                        <span id="prog-previews-val">0</span>
                                    </div>
                                    <div class="progress-bar"><div class="fill warning" id="prog-previews-bar" style="width: 0%;"></div></div>
                                </div>
                                <div class="progress-item">
                                    <div class="progress-info">
                                        <span>التحميلات</span>
                                        <span id="prog-downloads-val">0</span>
                                    </div>
                                    <div class="progress-bar"><div class="fill success" id="prog-downloads-bar" style="width: 0%;"></div></div>
                                </div>
                                <div class="total-conversion">
                                    <h4>إجمالي إتمام التحميل</h4>
                                    <h2 id="prog-completion-val">0%</h2>
                                </div>
                            </div>
                        </div>

                        <!-- Donut Chart -->
                        <div class="card donut-card">
                            <div class="card-header">
                                <h3>مصادر الزيارات</h3>
                            </div>
                            <div class="card-body">
                                <canvas id="sourceChart"></canvas>
                            </div>
                        </div>

                            </div>
                </div>

                <!-- Settings View -->
                <div id="settings-view" class="view-section">
                    <div class="page-header">
                        <h2>الإعدادات <span class="header-divider">— إعدادات النظام</span></h2>
                    </div>

                    <div class="settings-layout">
                        <!-- Settings Sidebar -->
                        <div class="settings-sidebar">
                            <div class="settings-menu">
                                <div class="settings-item" data-settings-target="site-settings">
                                    <i class="fas fa-cog"></i>
                                    <div>
                                        <h4>إعدادات الموقع</h4>
                                        <p>اسم التطبيق ورابط الفوتر</p>
                                    </div>
                                </div>
                                <div class="settings-item active" data-settings-target="theme-settings">
                                    <i class="fas fa-image"></i>
                                    <div>
                                        <h4>إعدادات ثيم الصفحة الوحدة</h4>
                                        <p>الشعار والزخرفة</p>
                                    </div>
                                </div>
                                <div class="settings-item" data-settings-target="appearance-settings">
                                    <i class="fas fa-palette"></i>
                                    <div>
                                        <h4>الألوان والمظهر</h4>
                                        <p>الألوان والخطوط</p>
                                    </div>
                                </div>

                            </div>
                        </div>

                        <!-- Settings Content -->
                        <div class="settings-content">
                            <!-- Site Settings -->
                            <div class="settings-section" id="site-settings" style="display: none;">
                                <div class="card settings-main-card">
                                    <div class="card-header border-bottom">
                                        <h3>إعدادات الموقع</h3>
                                        <p class="subtitle">تخصيص اسم الموقع وروابط التواصل</p>
                                    </div>
                                    <div class="card-body">
                                        <div class="form-group">
                                            <label class="form-label">اسم الشركة / المؤسسة</label>
                                            <input type="text" id="setting-company-name" class="form-control" placeholder="أدخل اسم الشركة" value="">
                                        </div>
                                        <h4 style="margin: 20px 0 10px;">روابط الفوتر (تواصل معنا)</h4>
                                        <div class="form-group" style="margin-bottom: 15px;">
                                            <label><i class="fab fa-whatsapp" style="color: #25D366;"></i> واتساب</label>
                                            <input type="text" id="setting-whatsapp" class="form-control" placeholder="رابط الواتساب">
                                        </div>
                                        <div class="form-group" style="margin-bottom: 15px;">
                                            <label><i class="fab fa-x-twitter" style="color: #000;"></i> منصة X</label>
                                            <input type="text" id="setting-twitter" class="form-control" placeholder="رابط حساب X">
                                        </div>
                                        <div class="form-group" style="margin-bottom: 20px;">
                                            <label><i class="fas fa-link" style="color: #caaa98;"></i> رابط الموقع الرئيسي (زر زيارة الموقع)</label>
                                            <input type="text" id="setting-main-link" class="form-control" placeholder="اتركه فارغاً لإخفاء الزر">
                                        </div>
                                        <div class="form-group" style="margin-bottom: 20px;">
                                            <label><i class="fab fa-instagram" style="color: #E1306C;"></i> انستجرام</label>
                                            <input type="text" id="setting-instagram" class="form-control" placeholder="رابط الانستجرام">
                                        </div>
                                        <div class="form-group" style="margin-bottom: 15px;">
                                            <label><i class="fab fa-youtube" style="color: #FF0000;"></i> يوتيوب</label>
                                            <input type="text" id="setting-youtube" class="form-control" placeholder="رابط قناة اليوتيوب">
                                        </div>
                                        <div class="form-group" style="margin-bottom: 15px;">
                                            <label><i class="fas fa-shopping-cart" style="color: #4CAF50;"></i> رابط المتجر</label>
                                            <input type="text" id="setting-salla" class="form-control" placeholder="رابط المتجر الإلكتروني">
                                        </div>
                                        <div class="form-group" style="margin-bottom: 20px;">
                                            <label><i class="fas fa-blog" style="color: #FF9800;"></i> المدونة</label>
                                            <input type="text" id="setting-blog" class="form-control" placeholder="رابط  المدونة الخاصة بك">
                                        </div>
                                        <div style="margin-top: 25px; text-align: left;">
                                            <button type="button" class="btn btn-save-settings" style="background: var(--primary); color: var(--btn-text-color); font-weight: 700; padding: 10px 24px; border: none; border-radius: 8px; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.2);"><i class="fas fa-save"></i> حفظ التغييرات</button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Theme Settings (Active by default) -->
                            <div class="settings-section active" id="theme-settings">
                                <div class="card settings-main-card">
                                    <div class="card-header border-bottom">
                                        <h3>إعدادات ثيم الصفحة الوحدة</h3>
                                        <p class="subtitle">الشعار، الخلفية وزخرفة الموقع</p>
                                    </div>
                                    <div class="card-body">
                                        <div class="upload-grid">
                                            <!-- Site Decoration Preview & Select (Unified for all site) -->
                                            <div class="upload-box" style="flex: 1;">
                                                <h4>زخرفة الموقع (Pattern)</h4>
                                                <div class="upload-preview" id="decoration-preview-container" style="position: relative; background: linear-gradient(90deg, var(--hf-bg-color1, #202940), var(--hf-bg-color2, #4b4038));">
                                                    <!-- Background that gets the mask -->
                                                    <div id="decoration-preview-mask" style="position: absolute; top:0; left:0; right:0; bottom:0; background-color: #ffffff; opacity: 0.2;"></div>
                                                    
                                                    <!-- Text Overlay -->
                                                    <div style="position: absolute; top:0; left:0; right:0; bottom:0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; color: white;">
                                                        <span id="decoration-preview-text">بدون زخرفة</span>
                                                    </div>
                                                </div>
                                                <div style="margin-top: 15px;">
                                                    <select id="setting-decoration" class="form-control" style="width: 100%; max-width: 100%; margin-bottom: 15px;">
                                                        <option value="none">بدون زخرفة</option>
                                                        <option value="arabic">زخرفة حروف عربية</option>
                                                        <option value="islamic-1">زخرفة إسلامية (نجمة هندسية)</option>
                                                        <option value="islamic-2">خطوط عرضية</option>
                                                        <option value="modern-dots">نقاط عصرية (Modern Dots)</option>
                                                    </select>

                                                    <div style="display: flex; gap: 15px; margin-bottom: 15px;">
                                                        <div style="flex: 1;">
                                                            <label style="font-size: 0.95rem; font-weight: 700; color: var(--text-color, #ffffff); display: block; margin-bottom: 5px;">لون خلفية 1</label>
                                                            <input type="color" id="setting-hf-color1" class="form-control" style="padding: 2px; height: 40px; width: 100%; cursor: pointer;" value="#202940">
                                                        </div>
                                                        <div style="flex: 1;">
                                                            <label style="font-size: 0.95rem; font-weight: 700; color: var(--text-color, #ffffff); display: block; margin-bottom: 5px;">لون خلفية 2</label>
                                                            <input type="color" id="setting-hf-color2" class="form-control" style="padding: 2px; height: 40px; width: 100%; cursor: pointer;" value="#4b4038">
                                                        </div>
                                                    </div>

                                                    <label style="font-size: 0.95rem; font-weight: 700; color: var(--text-color, #ffffff); display: block; margin-bottom: 5px;">لون الزخرفة</label>
                                                    <input type="color" id="setting-decoration-color" class="form-control" style="padding: 2px; height: 40px; margin-bottom: 15px; cursor: pointer;" value="#ffffff">

                                                    <label style="font-size: 0.95rem; font-weight: 700; color: var(--text-color, #ffffff); display: block; margin-bottom: 5px;">شفافية الزخرفة: <span id="decoration-opacity-val">0.15</span></label>
                                                    <input type="range" id="setting-decoration-opacity" class="form-control" min="0.0" max="1.0" step="0.05" value="0.15" style="padding: 0; height: auto;">
                                                </div>
                                            </div>

                                            <!-- Logo Upload & Settings -->
                                            <div class="upload-box" style="flex: 1;">
                                                <h4>شعار الموقع</h4>
                                                <div class="upload-preview" id="logo-preview-container" style="background: rgba(255, 255, 255, 0.06); border: 1.5px dashed var(--border);">
                                                    <div class="logo-badge" id="logo-placeholder">
                                                        <div class="logo-inner">SCHOOL LOGO</div>
                                                    </div>
                                                </div>
                                                
                                                <div style="margin-top: 15px;">
                                                    <label style="font-size: 0.95rem; font-weight: 700; color: var(--text-color, #ffffff); display: block; margin-bottom: 5px;">رفع صورة للشعار (أو اختر من جهازك)</label>
                                                    <div class="upload-control" style="margin-top: 0;">
                                                        <input type="file" id="logo-upload" class="file-input" accept="image/*">
                                                        <label for="logo-upload" class="btn" style="background: var(--primary); color: var(--btn-text-color); font-weight: 700; padding: 10px 18px; cursor: pointer; border: none; border-radius: 0;">اختر ملف</label>
                                                        <span class="file-name" id="logo-file-name" style="font-size: 0.85rem; color: var(--text-color, #ffffff); font-weight: 600;">لم يتم اختيار ملف</span>
                                                    </div>
                                                </div>

                                                <div style="margin-top: 15px;">
                                                    <h3 style="font-size: 1.1rem; margin-bottom: 15px; color: var(--text-light);">الشعار (Logo)</h3>
                                                    <label style="font-size: 0.9rem; color: var(--text-muted); display: block; margin-bottom: 5px;">أو ضع رابط الشعار (URL)</label>
                                                    <input type="text" id="setting-logo-url" class="form-control" placeholder="https://example.com/logo.png">
                                                </div>

                                                <div style="margin-top: 15px;">
                                                    <label style="font-size: 0.9rem; color: var(--text-muted); display: block; margin-bottom: 5px;">موضع الشعار في الموقع</label>
                                                    <select id="setting-logo-position" class="form-control">
                                                        <option value="right">اليمين (افتراضي)</option>
                                                        <option value="center">المنتصف</option>
                                                        <option value="left">اليسار</option>
                                                    </select>
                                                </div>

                                                <div style="margin-top: 15px;">
                                                    <label style="font-size: 0.9rem; color: var(--text-muted); display: block; margin-bottom: 5px;">موضع أزرار الترويسة</label>
                                                    <select id="setting-buttons-position" class="form-control">
                                                        <option value="left">اليسار (افتراضي)</option>
                                                        <option value="right">اليمين</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>

                                        <div style="margin-top: 25px; text-align: left;">
                                            <button type="button" class="btn btn-save-settings" style="background: var(--primary); color: var(--btn-text-color); font-weight: 700; padding: 10px 24px; border: none; border-radius: 8px; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.2);"><i class="fas fa-save"></i> حفظ التغييرات</button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Appearance Settings -->
                            <div class="settings-section" id="appearance-settings" style="display: none;">
                                <div class="card settings-main-card">
                                    <div class="card-header border-bottom">
                                        <h3>الألوان والمظهر</h3>
                                        <p class="subtitle">تخصيص الألوان الموحدة للهوية</p>
                                    </div>
                                    <div class="card-body">
                                        <div class="form-group" style="margin-bottom: 20px;">
                                            <label>لون الأزرار الموحد (Primary Color)</label>
                                            <div style="display: flex; align-items: center; gap: 14px; background: rgba(0,0,0,0.15); padding: 12px; border-radius: 8px; border: 1px solid var(--border);">
                                                <input type="color" id="setting-color-primary" value="#caaa98" class="form-control" style="width: 60px; height: 44px; padding: 2px; cursor: pointer; flex-shrink: 0;">
                                                <div>
                                                    <div style="font-weight: 700; color: var(--text-color, #ffffff); font-size: 0.95rem;">لون أزرار الموقع ولوحة التحكم والربط السحابي</div>
                                                    <div style="color: var(--text-color, #ffffff); opacity: 0.8; font-size: 0.82rem;">يوحد لون كافة الأزرار في المنصة بنقرة واحدة</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="form-group" style="margin-bottom: 20px;">
                                            <label>لون نص الأزرار</label>
                                            <div style="display: flex; align-items: center; gap: 14px; background: rgba(0,0,0,0.15); padding: 12px; border-radius: 8px; border: 1px solid var(--border);">
                                                <input type="color" id="setting-btn-text-color" value="#202940" class="form-control" style="width: 60px; height: 44px; padding: 2px; cursor: pointer; flex-shrink: 0;">
                                                <div>
                                                    <div style="font-weight: 700; color: var(--text-color, #ffffff); font-size: 0.95rem;">لون الخط والكتابة داخل الأزرار</div>
                                                    <div style="color: var(--text-color, #ffffff); opacity: 0.8; font-size: 0.82rem;">لون النصوص والأيقونات داخل الأزرار</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="form-group" style="margin-bottom: 20px;">
                                            <label>لون الخطوط والنصوص الموحد</label>
                                            <div style="display: flex; align-items: center; gap: 14px; background: rgba(0,0,0,0.15); padding: 12px; border-radius: 8px; border: 1px solid var(--border);">
                                                <input type="color" id="setting-text-color-app" value="#ffffff" class="form-control" style="width: 60px; height: 44px; padding: 2px; cursor: pointer; flex-shrink: 0;">
                                                <div>
                                                    <div style="font-weight: 700; color: var(--text-color, #ffffff); font-size: 0.95rem;">توحيد لون كافة النصوص</div>
                                                    <div style="color: var(--text-color, #ffffff); opacity: 0.8; font-size: 0.82rem;">يطبق تلقائياً على العناوين، الوصف، اسم التهنئة على البطاقة، والفوتر</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div style="margin-top: 25px; text-align: left;">
                                            <button type="button" class="btn btn-save-settings" style="background: var(--primary); color: var(--btn-text-color); font-weight: 700; padding: 10px 24px; border: none; border-radius: 8px; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.2);"><i class="fas fa-save"></i> حفظ التغييرات</button>
                                        </div>
                                    </div>
                                </div>
                            </div>




                        </div>
                    </div>
                </div>

                <!-- Cards View -->
                <div id="cards-view" class="view-section">
                    <div class="page-header" style="display: flex; justify-content: space-between; align-items: center;">
                        <h2>إدارة البطاقات</h2>
                        <button class="btn btn-primary" id="add-card-btn"><i class="fas fa-plus"></i> إضافة بطاقة جديدة</button>
                    </div>
                    <div class="card" style="max-width: 1000px;">
                        <div class="card-header border-bottom">
                            <h3>البطاقات الحالية</h3>
                            <p class="subtitle">قم بإضافة، تعديل أو حذف بطاقات التهنئة</p>
                        </div>
                        <div class="card-body">
                            <div id="admin-cards-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px;">
                                <!-- Cards will be generated here -->
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Fonts & Colors View -->
                <div id="fonts-view" class="view-section">
                    <div class="page-header">
                        <h2>قسم الخطوط والمظهر <span class="header-divider">— تخصيص الخطوط، ألوان النصوص، الأزرار، والفوتر</span></h2>
                    </div>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 20px; max-width: 1100px;">
                        <!-- Controls Card -->
                        <div class="card">
                            <div class="card-header border-bottom">
                                <h3><i class="fas fa-palette" style="color: var(--primary);"></i> إعدادات الخطوط وتوحيد الألوان</h3>
                                <p class="subtitle">تحكم كامل في الخط الأساسي، لون النصوص، الأزرار، والهيدر والفوتر</p>
                            </div>
                            <div class="card-body">
                                <div class="form-group" style="margin-bottom: 20px;">
                                    <label style="font-weight: 700; margin-bottom: 8px; display: block;">خط الموقع الأساسي</label>
                                    <select id="setting-font" class="form-control" style="width: 100%;">
                                        <option value="'Tajawal', sans-serif">Tajawal (عصري - تجوال)</option>
                                        <option value="'Cairo', sans-serif">Cairo (عصري وكلاسيكي - كايرو)</option>
                                        <option value="'Amiri', serif">Amiri (رسمي وفخم - أميري)</option>
                                        <option value="'Almarai', sans-serif">Almarai (رقمي وأنيق - المراعي)</option>
                                        <option value="'Readex Pro', sans-serif">Readex Pro (حديث - ريدكس برو)</option>
                                        <option value="'Alexandria', sans-serif">Alexandria (عصري وجذاب - الإسكندرية)</option>
                                        <option value="'Inter', sans-serif">Inter (إنجليزي)</option>
                                    </select>
                                </div>

                                <div class="form-group" style="margin-bottom: 20px;">
                                    <label style="font-weight: 700; margin-bottom: 8px; display: block;">لون الخطوط والنصوص الموحد (لكافة الموقع والبطاقات والفوتر)</label>
                                    <div style="display: flex; align-items: center; gap: 14px; background: rgba(0,0,0,0.15); padding: 12px; border-radius: 8px; border: 1px solid var(--border);">
                                        <input type="color" id="setting-text-color" value="#ffffff" class="form-control" style="width: 65px; height: 44px; padding: 2px; cursor: pointer; flex-shrink: 0;">
                                        <div>
                                            <div style="font-weight: 700; color: var(--text-color, #ffffff); font-size: 0.95rem;">توحيد لون كافة النصوص</div>
                                            <div style="color: var(--text-color, #ffffff); opacity: 0.8; font-size: 0.82rem;">يطبق تلقائياً على العناوين، الوصف، اسم التهنئة على البطاقة، والفوتر</div>
                                        </div>
                                    </div>
                                </div>

                                <div class="form-group" style="margin-bottom: 20px;">
                                    <label style="font-weight: 700; margin-bottom: 8px; display: block;">لون الأزرار الموحد (لكافة أزرار الموقع ولوحة التحكم والربط السحابي)</label>
                                    <div style="display: flex; gap: 15px;">
                                        <div style="flex: 1; display: flex; align-items: center; gap: 12px; background: rgba(0,0,0,0.15); padding: 10px; border-radius: 8px; border: 1px solid var(--border);">
                                            <input type="color" id="setting-color-primary-font" value="#caaa98" class="form-control" style="width: 50px; height: 40px; padding: 2px; cursor: pointer; flex-shrink: 0;">
                                            <div>
                                                <div style="font-weight: 700; font-size: 0.9rem; color: var(--text-color, #ffffff);">لون الأزرار الموحد</div>
                                                <div style="font-size: 0.8rem; color: var(--text-color, #ffffff); opacity: 0.8;">الربط السحابي، الشريط العلوي، والتحميل</div>
                                            </div>
                                        </div>
                                        <div style="flex: 1; display: flex; align-items: center; gap: 12px; background: rgba(0,0,0,0.15); padding: 10px; border-radius: 8px; border: 1px solid var(--border);">
                                            <input type="color" id="setting-btn-text-color-font" value="#202940" class="form-control" style="width: 50px; height: 40px; padding: 2px; cursor: pointer; flex-shrink: 0;">
                                            <div>
                                                <div style="font-weight: 700; font-size: 0.9rem; color: var(--text-color, #ffffff);">لون نص الأزرار</div>
                                                <div style="font-size: 0.8rem; color: var(--text-color, #ffffff); opacity: 0.8;">لون الخط داخل الأزرار</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>


                        <!-- Live Preview Card -->
                        <div class="card">
                            <div class="card-header border-bottom">
                                <h3><i class="fas fa-eye" style="color: var(--primary);"></i> معاينة حية متكاملة للخط والألوان</h3>
                                <p class="subtitle">شاهد كيف سيظهر الخط، لون النصوص، الأزرار، والفوتر مباشرة</p>
                            </div>
                            <div class="card-body" style="display: flex; flex-direction: column; gap: 15px;">
                                <div id="font-preview-box" style="padding: 24px; border-radius: 12px; background: linear-gradient(135deg, var(--hf-bg-color1, #202940), var(--hf-bg-color2, #4b4038)); border: 1px solid var(--border); text-align: center;">
                                    <h4 id="font-preview-title" style="margin: 0 0 10px; font-size: 1.25rem; color: var(--text-color, #ffffff); font-weight: 800;">منصة بطاقات التهنئة الرسمية</h4>
                                    <p id="font-preview-desc" style="margin: 0 0 16px; font-size: 0.95rem; color: var(--text-color, #ffffff); opacity: 0.85;">تهنئة خاصة بمناسبة عيد الفطر المبارك أعاده الله علينا وعليكم بالخير واليمن والبركات</p>
                                    
                                    <div style="background: rgba(0,0,0,0.35); padding: 14px 18px; border-radius: 8px; border: 1px dashed rgba(255,255,255,0.3); margin-bottom: 18px;">
                                        <span style="font-size: 0.8rem; color: rgba(255,255,255,0.7); display: block; margin-bottom: 4px;">معاينة اسم التهنئة على البطاقة:</span>
                                        <span id="font-preview-name" style="font-size: 1.25rem; font-weight: 800; color: #ffffff;">محمد بن عبدالله السعيد</span>
                                    </div>

                                    <button id="font-preview-btn" style="background: var(--primary, #caaa98); color: var(--btn-text-color, #202940); border: none; padding: 12px 28px; border-radius: 8px; font-weight: 800; font-family: inherit; font-size: 1rem; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.2);">تحميل البطاقة الآن</button>

                                    <div id="font-preview-footer" style="margin-top: 20px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.15); font-size: 0.85rem; color: var(--text-color, #ffffff); opacity: 0.9;">
                                        <i class="fas fa-heart" style="color: var(--primary, #caaa98);"></i> جميع الحقوق محفوظة — معاينة الفوتر
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>



                <!-- Cloud Sync View -->
                <div id="cloud-sync-view" class="view-section">
                    <div class="page-header" style="display: flex; justify-content: space-between; align-items: center;">
                        <h2><i class="fas fa-database"></i> قاعدة البيانات والربط السحابي</h2>
                        <span class="badge" id="cloud-status-badge" style="background: rgba(148, 163, 184, 0.2); color: var(--text-muted); border: 1px solid var(--border); padding: 6px 14px; border-radius: 20px; font-weight: bold;">
                            <i class="fas fa-circle" style="font-size: 8px; vertical-align: middle;"></i> في انتظار إدخال البيانات
                        </span>
                    </div>

                    <!-- System health check -->
                    <div class="card" style="max-width: 900px; margin-bottom: 25px;">
                        <div class="card-header border-bottom" style="display: flex; justify-content: space-between; align-items: center;">
                            <div>
                                <h3><i class="fas fa-stethoscope" style="color: var(--primary);"></i> فحص حالة النظام</h3>
                                <p class="subtitle">يكشف أي مشكلة في الاستضافة ويشرح الحل مباشرة.</p>
                            </div>
                            <button class="btn btn-secondary" id="btn-run-health" style="padding: 10px 18px; white-space: nowrap;">
                                <i class="fas fa-sync-alt"></i> إعادة الفحص
                            </button>
                        </div>
                        <div class="card-body">
                            <div id="health-results" style="line-height: 1.7;">
                                <span style="color: var(--text-muted);"><i class="fas fa-spinner fa-spin"></i> جاري الفحص...</span>
                            </div>
                        </div>
                    </div>

                    <!-- Primary storage: server database -->
                    <div class="card" style="max-width: 900px; margin-bottom: 25px;">
                        <div class="card-header border-bottom">
                            <h3><i class="fas fa-server" style="color: var(--primary);"></i> مكان تخزين بيانات الموقع</h3>
                            <p class="subtitle">اختر نوع قاعدة البيانات التي تريد حفظ إعدادات وبطاقات وإحصائيات موقعك فيها. يتم نقل بياناتك الحالية تلقائياً عند التبديل.</p>
                        </div>
                        <div class="card-body">
                            <h4 style="margin:0 0 12px; color: var(--text-muted); font-size:.9rem;">
                                <i class="fas fa-server"></i> على الخادم (تقليدية)
                            </h4>
                            <div id="db-driver-options" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px;">
                                <label class="db-driver-card" data-driver="json" style="cursor: pointer; border: 2px solid var(--border); border-radius: 10px; padding: 16px; display: block;">
                                    <input type="radio" name="db-driver" value="json" checked style="margin-left: 8px;">
                                    <b><i class="fas fa-file-code"></i> ملف JSON</b>
                                    <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 6px; line-height: 1.6;">
                                        الأسرع والأبسط. يعمل على أي استضافة PHP بدون أي إعداد.
                                    </div>
                                    <div class="db-unsupported" style="display:none;color:#f59e0b;font-size:.78rem;margin-top:8px;"><i class="fas fa-exclamation-triangle"></i> غير مدعوم على استضافتك</div>
                                </label>
                                <label class="db-driver-card" data-driver="sqlite" style="cursor: pointer; border: 2px solid var(--border); border-radius: 10px; padding: 16px; display: block;">
                                    <input type="radio" name="db-driver" value="sqlite" style="margin-left: 8px;">
                                    <b><i class="fas fa-hdd"></i> SQLite</b>
                                    <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 6px; line-height: 1.6;">
                                        قاعدة SQL حقيقية داخل ملف واحد. بدون إعداد ولا كلمات مرور.
                                    </div>
                                    <div class="db-unsupported" style="display:none;color:#f59e0b;font-size:.78rem;margin-top:8px;"><i class="fas fa-exclamation-triangle"></i> غير مدعوم على استضافتك</div>
                                </label>
                                <label class="db-driver-card" data-driver="mysql" style="cursor: pointer; border: 2px solid var(--border); border-radius: 10px; padding: 16px; display: block;">
                                    <input type="radio" name="db-driver" value="mysql" style="margin-left: 8px;">
                                    <b><i class="fas fa-database"></i> MySQL / MariaDB</b>
                                    <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 6px; line-height: 1.6;">
                                        الأشهر في استضافات cPanel. مناسب للمواقع الكبيرة.
                                    </div>
                                    <div class="db-unsupported" style="display:none;color:#f59e0b;font-size:.78rem;margin-top:8px;"><i class="fas fa-exclamation-triangle"></i> غير مدعوم على استضافتك</div>
                                </label>
                                <label class="db-driver-card" data-driver="pgsql" style="cursor: pointer; border: 2px solid var(--border); border-radius: 10px; padding: 16px; display: block;">
                                    <input type="radio" name="db-driver" value="pgsql" style="margin-left: 8px;">
                                    <b><i class="fas fa-elephant"></i> PostgreSQL</b>
                                    <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 6px; line-height: 1.6;">
                                        يدعم أيضاً Neon و Railway و Supabase بالاتصال المباشر.
                                    </div>
                                    <div class="db-unsupported" style="display:none;color:#f59e0b;font-size:.78rem;margin-top:8px;"><i class="fas fa-exclamation-triangle"></i> غير مدعوم على استضافتك</div>
                                </label>
                            </div>

                            <h4 style="margin:24px 0 12px; color: var(--text-muted); font-size:.9rem;">
                                <i class="fas fa-cloud"></i> سحابية (تعمل حتى لو استضافتك بلا قواعد بيانات)
                            </h4>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px;">
                                <label class="db-driver-card" data-driver="supabase" style="cursor: pointer; border: 2px solid var(--border); border-radius: 10px; padding: 16px; display: block;">
                                    <input type="radio" name="db-driver" value="supabase" style="margin-left: 8px;">
                                    <b><i class="fas fa-bolt"></i> Supabase</b>
                                    <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 6px; line-height: 1.6;">
                                        خطة مجانية سخية. يتطلب تشغيل كود SQL مرة واحدة.
                                    </div>
                                    <div class="db-unsupported" style="display:none;color:#f59e0b;font-size:.78rem;margin-top:8px;"><i class="fas fa-exclamation-triangle"></i> غير مدعوم على استضافتك</div>
                                </label>
                                <label class="db-driver-card" data-driver="firebase" style="cursor: pointer; border: 2px solid var(--border); border-radius: 10px; padding: 16px; display: block;">
                                    <input type="radio" name="db-driver" value="firebase" style="margin-left: 8px;">
                                    <b><i class="fas fa-fire"></i> Firebase</b>
                                    <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 6px; line-height: 1.6;">
                                        Realtime Database من Google. إعداد سريع جداً.
                                    </div>
                                    <div class="db-unsupported" style="display:none;color:#f59e0b;font-size:.78rem;margin-top:8px;"><i class="fas fa-exclamation-triangle"></i> غير مدعوم على استضافتك</div>
                                </label>
                                <label class="db-driver-card" data-driver="upstash" style="cursor: pointer; border: 2px solid var(--border); border-radius: 10px; padding: 16px; display: block;">
                                    <input type="radio" name="db-driver" value="upstash" style="margin-left: 8px;">
                                    <b><i class="fas fa-rocket"></i> Upstash Redis</b>
                                    <div style="font-size: 0.82rem; color: var(--text-muted); margin-top: 6px; line-height: 1.6;">
                                        الأسرع في القراءة. خطة مجانية ولا يحتاج أي إعداد جداول.
                                    </div>
                                    <div class="db-unsupported" style="display:none;color:#f59e0b;font-size:.78rem;margin-top:8px;"><i class="fas fa-exclamation-triangle"></i> غير مدعوم على استضافتك</div>
                                </label>
                            </div>

                            <!-- Credentials for server databases -->
                            <div id="mysql-fields" style="display: none; margin-top: 22px; padding-top: 20px; border-top: 1px solid var(--border);">
                                <div style="padding:12px;margin-bottom:16px;background:rgba(16,185,129,.1);border:1px solid rgba(16,185,129,.3);border-radius:8px;font-size:.85rem;color:#a7f3d0;line-height:1.7;">
                                    <i class="fas fa-magic"></i> <b>الطريقة الأسرع:</b> الصق نص الاتصال الكامل الذي تعطيه لك الخدمة (Supabase / Neon / Railway / cPanel) وسيتم استخراج كل البيانات وإنشاء الجداول تلقائياً. لا حاجة لتشغيل أي كود SQL.
                                </div>
                                <div class="form-group" style="margin-bottom:18px;">
                                    <label class="form-label" style="font-weight: bold;">نص الاتصال الكامل (Connection String)</label>
                                    <input type="password" id="db-connstr" class="form-control" style="direction: ltr; text-align: left; font-family: monospace; font-size:.85rem;" placeholder="postgresql://user:pass@host:5432/dbname" autocomplete="new-password">
                                    <small style="color: var(--text-muted); display: block; margin-top: 6px;">Supabase: Project Settings ← Database ← Connection string (URI)</small>
                                </div>
                                <button class="btn btn-primary" id="btn-save-connstr" style="margin-bottom:22px; display: flex; align-items: center; gap: 8px; padding: 10px 20px;">
                                    <i class="fas fa-bolt"></i> اتصال تلقائي
                                </button>

                                <details style="margin-top:10px;">
                                    <summary style="cursor:pointer;color:var(--text-muted);font-size:.88rem;">أو أدخل البيانات يدوياً</summary>
                                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-top:16px;">
                                        <div class="form-group">
                                            <label class="form-label" style="font-weight: bold;">الخادم (Host)</label>
                                            <input type="text" id="db-host" class="form-control" placeholder="localhost" value="localhost" style="direction: ltr; text-align: left;">
                                        </div>
                                        <div class="form-group">
                                            <label class="form-label" style="font-weight: bold;">المنفذ (Port)</label>
                                            <input type="text" id="db-port" class="form-control" placeholder="3306" style="direction: ltr; text-align: left;">
                                        </div>
                                        <div class="form-group">
                                            <label class="form-label" style="font-weight: bold;">اسم قاعدة البيانات</label>
                                            <input type="text" id="db-name" class="form-control" placeholder="my_database" style="direction: ltr; text-align: left;">
                                        </div>
                                        <div class="form-group">
                                            <label class="form-label" style="font-weight: bold;">اسم المستخدم</label>
                                            <input type="text" id="db-user" class="form-control" placeholder="db_user" style="direction: ltr; text-align: left;" autocomplete="off">
                                        </div>
                                        <div class="form-group">
                                            <label class="form-label" style="font-weight: bold;">كلمة المرور</label>
                                            <input type="password" id="db-pass" class="form-control" placeholder="••••••••" style="direction: ltr; text-align: left;" autocomplete="new-password">
                                            <small style="color: var(--text-muted); display: block; margin-top: 6px;">اتركها فارغة للإبقاء على المحفوظة</small>
                                        </div>
                                    </div>
                                    <button class="btn btn-secondary" id="btn-save-db" style="margin-top: 8px; display: flex; align-items: center; gap: 8px; padding: 10px 20px;">
                                        <i class="fas fa-plug"></i> اتصال وحفظ
                                    </button>
                                </details>
                            </div>

                            <!-- Credentials for cloud services -->
                            <div id="cloud-fields" style="display: none; margin-top: 22px; padding-top: 20px; border-top: 1px solid var(--border);">
                                <div id="cloud-help" style="padding:12px;margin-bottom:16px;background:rgba(2,132,199,.08);border:1px solid rgba(2,132,199,.3);border-radius:8px;font-size:.85rem;color:#7dd3fc;line-height:1.7;"></div>
                                <div class="form-group" style="margin-bottom:16px;">
                                    <label class="form-label" style="font-weight: bold;" id="cloud-url-label">رابط الخدمة</label>
                                    <input type="text" id="cloud-url" class="form-control" style="direction: ltr; text-align: left; font-family: monospace;">
                                </div>
                                <div class="form-group" style="margin-bottom:16px;">
                                    <label class="form-label" style="font-weight: bold;" id="cloud-key-label">المفتاح / التوكن</label>
                                    <input type="password" id="cloud-key" class="form-control" style="direction: ltr; text-align: left; font-family: monospace;" autocomplete="new-password">
                                    <small style="color: var(--text-muted); display: block; margin-top: 6px;">اتركه فارغاً للإبقاء على المحفوظ</small>
                                </div>
                                <div id="supabase-sql" style="display:none;margin-bottom:16px;">
                                    <label class="form-label" style="font-weight:bold;">كود SQL (شغّله مرة واحدة في Supabase &gt; SQL Editor)</label>
                                    <textarea readonly class="form-control" style="direction:ltr;text-align:left;font-family:monospace;font-size:.8rem;height:120px;">create table if not exists site_configs (
  key text primary key,
  data jsonb,
  updated_at timestamptz default now()
);
alter table site_configs enable row level security;
create policy "public access" on site_configs
  for all using (true) with check (true);</textarea>
                                </div>
                                <button class="btn btn-primary" id="btn-save-cloud-db" style="display: flex; align-items: center; gap: 8px; padding: 10px 20px;">
                                    <i class="fas fa-plug"></i> اتصال وحفظ
                                </button>
                            </div>

                            <div id="db-result" style="margin-top: 18px; display: none; padding: 14px; border-radius: 8px; line-height: 1.6;"></div>
                        </div>
                    </div>

                </div>



            </div>
        </div>
    </div>

    <!-- Change Credentials Modal -->
    <div id="change-password-modal" class="modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 2000; justify-content: center; align-items: center;">
        <div class="modal-content" style="background: var(--card-bg); padding: 30px; border-radius: 12px; width: 90%; max-width: 430px; border: 1px solid var(--border);">
            <h3 style="margin-top: 0;"><i class="fas fa-user-shield"></i> بيانات الدخول</h3>
            <p style="color: var(--text-muted); font-size: 0.85rem; margin-top: 0;">تُحفظ في قاعدة البيانات على الخادم، وكلمة المرور مشفّرة ولا تُخزن كنص صريح.</p>

            <div class="form-group" style="margin-bottom: 15px;">
                <label class="form-label">كلمة المرور الحالية <span style="color: var(--danger);">*</span></label>
                <input type="password" id="old-password" class="form-control" autocomplete="current-password">
            </div>
            <div class="form-group" style="margin-bottom: 15px;">
                <label class="form-label">اسم المستخدم الجديد</label>
                <input type="text" id="new-username" class="form-control" style="direction: ltr; text-align: left;" autocomplete="username" placeholder="اتركه فارغاً لعدم التغيير">
            </div>
            <div class="form-group" style="margin-bottom: 15px;">
                <label class="form-label">كلمة المرور الجديدة</label>
                <input type="password" id="new-password" class="form-control" autocomplete="new-password" placeholder="اتركها فارغة لعدم التغيير">
                <small style="color: var(--text-muted); display: block; margin-top: 6px;">8 أحرف على الأقل</small>
            </div>
            <div id="password-error" style="color: var(--danger); font-size: 0.85rem; margin-bottom: 15px; display: none;"></div>
            <div id="password-success" style="color: #10b981; font-size: 0.85rem; margin-bottom: 15px; display: none;"></div>
            <div style="display: flex; gap: 10px; justify-content: flex-end;">
                <button class="btn" id="cancel-password-btn" style="background: var(--border); width: auto;">إلغاء</button>
                <button class="btn btn-primary" id="save-password-btn" style="width: auto;">حفظ</button>
            </div>
        </div>
    </div>

    <!-- Card Modal -->
    <div id="card-modal" class="modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 2000; justify-content: center; align-items: center;">
        <div class="modal-content" style="background: var(--card-bg); padding: 30px; border-radius: 12px; width: 90%; max-width: 500px; border: 1px solid var(--border);">
            <h3 style="margin-top: 0;" id="card-modal-title">إضافة بطاقة جديدة</h3>
            <input type="hidden" id="card-index-input" value="">
            <div class="form-group" style="margin-bottom: 15px;">
                <label class="form-label">رفع صورة (أو استخدم الرابط أدناه)</label>
                <input type="file" id="card-file-input" class="form-control" accept="image/*">
            </div>
            <div class="form-group" style="margin-bottom: 15px;">
                <label class="form-label">رابط الصورة (URL)</label>
                <input type="text" id="card-src-input" class="form-control" placeholder="مثال: https://example.com/image.png">
            </div>
            <div class="form-group" style="margin-bottom: 15px;">
                <label class="form-label">موقع النص من الأسفل (مثال: 10% أو 20px)</label>
                <input type="text" id="card-bottom-input" class="form-control" placeholder="10%">
            </div>
            <div class="form-group" style="margin-bottom: 25px;">
                <label class="form-label">موقع النص من اليمين (عادة 0% ليكون بالمنتصف)</label>
                <input type="text" id="card-right-input" class="form-control" placeholder="0%">
            </div>
            <div class="form-group" style="margin-bottom: 25px;">
                <label class="form-label">لون الخط الخاص بهذه البطاقة</label>
                <input type="color" id="card-color-input" class="form-control" style="padding: 2px; height: 40px; margin-bottom: 5px;" value="#000000">
                <label style="font-size: 0.85rem; display: flex; align-items: center; gap: 5px; cursor: pointer;">
                    <input type="checkbox" id="card-color-unified-checkbox" checked>
                    استخدام لون الخط الموحد
                </label>
            </div>
            <div style="display: flex; gap: 10px; justify-content: flex-end;">
                <button class="btn" id="cancel-card-btn" style="background: var(--border); width: auto;">إلغاء</button>
                <button class="btn btn-primary" id="save-card-btn" style="width: auto;">حفظ البطاقة</button>
            </div>
        </div>
    </div>

    <footer class="main-footer" style="position:relative; overflow:hidden;">
        <div class="hf-decoration-overlay" id="admin-footer-decoration"></div>
        <div class="footer-copyright">
            جميع الحقوق محفوظة
        </div>
        <div class="footer-social-links" style="display: flex; gap: 15px; justify-content: center;">
        </div>
    </footer>

    <!-- JS -->
    <script src="js/backend-sync.js?v=48"></script>
    <script src="js/cloud-sync.js?v=48"></script>
    <script src="js/admin.js?v=48"></script>
</body>
</html>
