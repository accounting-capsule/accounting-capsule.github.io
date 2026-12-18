/* ============================================
   كبسولة المحاسب - Accounting in a Capsule
   Main JavaScript Application
   Version: 1.0.0
   ============================================ */

(function() {
    'use strict';

    // ===== Application State =====
    const AppState = {
        sidebarCollapsed: false,
        currentLang: localStorage.getItem('lang') || 'ar',
        user: JSON.parse(localStorage.getItem('user')) || null,
        notifications: [],
        chatOpen: false,
        commandPaletteOpen: false,
        theme: localStorage.getItem('theme') || 'light'
    };

    // ===== DOM Ready Handler =====
    document.addEventListener('DOMContentLoaded', function() {
        initApp();
    });

    function initStartNavigation() {
        const home = document.querySelector('.sidebar-nav a[href$="index.html"]');
        if (!home) return;
        const href = home.getAttribute('href').replace(/index\.html$/, 'start-here.html');
        if (!document.querySelector('.sidebar-nav a[href$="start-here.html"]')) {
            const a = document.createElement('a'); a.className = 'nav-item'; a.href = href;
            const icon = document.createElement('i'); icon.className = 'fas fa-route';
            const label = document.createElement('span'); label.textContent = 'ابدأ من هنا';
            a.append(icon, label); home.parentNode.prepend(a);
        }
        const section = document.querySelector('.command-section');
        if (section && !document.querySelector('.command-item[data-href$="start-here.html"]')) {
            const item = document.createElement('div'); item.className = 'command-item'; item.dataset.href = href;
            const info = document.createElement('div'); info.className = 'command-item-info';
            const title = document.createElement('h4'); title.textContent = 'ابدأ من هنا';
            const desc = document.createElement('p'); desc.textContent = 'مسار للتعلم أو لفهم أرقام مشروعك';
            info.append(title, desc); item.append(info); section.prepend(item);
        }
    }

    function initShortsNavigation() {
        const home = document.querySelector('.sidebar-nav a[href$="index.html"]');
        if (!home) return;
        const href = home.getAttribute('href').replace(/index\.html$/, 'shorts-tool.html');
        if (!document.querySelector('.sidebar-nav a[href$="shorts-tool.html"]')) {
            const a = document.createElement('a'); a.className = 'nav-item'; a.href = href;
            const icon = document.createElement('i'); icon.className = 'fas fa-video';
            const label = document.createElement('span'); label.textContent = 'أداة الشورتس';
            a.append(icon, label);
            const tools = document.querySelector('.sidebar-nav a[href$="calculators.html"]');
            (tools ? tools.parentNode : home.parentNode).append(a);
        }
        const section = document.querySelector('.command-section');
        if (section && !document.querySelector('.command-item[data-href$="shorts-tool.html"]')) {
            const item = document.createElement('div'); item.className = 'command-item'; item.dataset.href = href;
            const info = document.createElement('div'); info.className = 'command-item-info';
            const title = document.createElement('h4'); title.textContent = 'أداة الشورتس';
            const desc = document.createElement('p'); desc.textContent = 'الكلمات والمدة والنهاية الدائرية';
            info.append(title, desc); item.append(info); section.append(item);
        }
    }

    function initGlossaryNavigation() {
        const dl = document.querySelector('.sidebar-nav a[href$="downloads.html"]');
        if (!dl) return;
        const href = dl.getAttribute('href').replace(/downloads\.html$/, 'ifrs-glossary.html');
        if (!document.querySelector('.sidebar-nav a[href$="ifrs-glossary.html"]')) {
            const a = document.createElement('a'); a.className = 'nav-item'; a.href = href;
            const icon = document.createElement('i'); icon.className = 'fas fa-book';
            const label = document.createElement('span'); label.textContent = 'قاموس IFRS';
            a.append(icon, label); dl.parentNode.insertBefore(a, dl.nextSibling);
        }
        const section = document.querySelector('.command-section');
        if (section && !document.querySelector('.command-item[data-href$="ifrs-glossary.html"]')) {
            const item = document.createElement('div'); item.className = 'command-item'; item.dataset.href = href;
            const info = document.createElement('div'); info.className = 'command-item-info';
            const title = document.createElement('h4'); title.textContent = 'قاموس مصطلحات IFRS';
            const desc = document.createElement('p'); desc.textContent = '164 مصطلحًا معرَّفًا مع الترجمة العربية';
            info.append(title, desc); item.append(info); section.append(item);
        }
    }

    function initApp() {
        initShortsNavigation();
        initStartNavigation();
        initGlossaryNavigation();
        initSidebar();
        initCommandPalette();
        initChatbot();
        initNotifications();
        initLanguageSwitcher();
        initMobileMenu();
        initAnimations();
        initCookieConsent();
        initCharts();
        initSearch();
        initFormValidation();
        initTooltips();
    }

    // ===== Sidebar Management =====
    function initSidebar() {
        const sidebar = document.querySelector('.sidebar');
        const toggleBtn = document.querySelector('.sidebar-toggle');
        const main = document.querySelector('.main');

        if (!sidebar || !toggleBtn) return;

        // Restore state
        const savedState = localStorage.getItem('sidebarCollapsed');
        if (savedState === 'true') {
            sidebar.classList.add('collapsed');
            AppState.sidebarCollapsed = true;
        }

        toggleBtn.addEventListener('click', function() {
            sidebar.classList.toggle('collapsed');
            AppState.sidebarCollapsed = sidebar.classList.contains('collapsed');
            localStorage.setItem('sidebarCollapsed', AppState.sidebarCollapsed);

            // Trigger resize event for charts
            window.dispatchEvent(new Event('resize'));
        });

        // Mobile sidebar
        const mobileToggle = document.querySelector('.mobile-menu-btn');
        const mobileOverlay = document.querySelector('.mobile-overlay');

        if (mobileToggle) {
            mobileToggle.addEventListener('click', function() {
                sidebar.classList.add('mobile-open');
                if (mobileOverlay) mobileOverlay.classList.add('active');
                document.body.style.overflow = 'hidden';
            });
        }

        if (mobileOverlay) {
            mobileOverlay.addEventListener('click', function() {
                sidebar.classList.remove('mobile-open');
                mobileOverlay.classList.remove('active');
                document.body.style.overflow = '';
            });
        }

        // Active nav item based on current page
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        document.querySelectorAll('.nav-item').forEach(item => {
            const href = item.getAttribute('href');
            if (href && href.includes(currentPage)) {
                item.classList.add('active');
            }
        });
    }

    // ===== Command Palette (Ctrl+K) =====
    function initCommandPalette() {
        const overlay = document.querySelector('.command-palette-overlay');
        const input = document.querySelector('.command-input');
        const searchTrigger = document.querySelector('.search-trigger');

        if (!overlay) return;

        // Open with keyboard shortcut
        document.addEventListener('keydown', function(e) {
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                toggleCommandPalette();
            }
            if (e.key === 'Escape' && AppState.commandPaletteOpen) {
                toggleCommandPalette();
            }
        });

        // Open with click
        if (searchTrigger) {
            searchTrigger.addEventListener('click', toggleCommandPalette);
        }

        // Close on overlay click
        overlay.addEventListener('click', function(e) {
            if (e.target === overlay) {
                toggleCommandPalette();
            }
        });

        // Search functionality
        if (input) {
            input.addEventListener('input', debounce(function() {
                filterCommandResults(this.value);
            }, 150));

            input.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    const selected = document.querySelector('.command-item.selected');
                    if (selected) {
                        executeCommand(selected);
                    }
                }
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    navigateResults(e.key === 'ArrowDown' ? 1 : -1);
                }
            });
        }

        function toggleCommandPalette() {
            AppState.commandPaletteOpen = !AppState.commandPaletteOpen;
            overlay.classList.toggle('active', AppState.commandPaletteOpen);

            if (AppState.commandPaletteOpen && input) {
                setTimeout(() => input.focus(), 100);
                input.value = '';
                filterCommandResults('');
            }
        }

        function filterCommandResults(query) {
            const items = document.querySelectorAll('.command-item');
            const sections = document.querySelectorAll('.command-section');
            query = query.toLowerCase().trim();

            items.forEach(item => {
                const text = item.textContent.toLowerCase();
                const match = !query || text.includes(query);
                item.style.display = match ? 'flex' : 'none';
                item.classList.remove('selected');
            });

            // Hide empty sections
            sections.forEach(section => {
                const visibleItems = section.querySelectorAll('.command-item:not([style*="none"])');
                section.style.display = visibleItems.length > 0 ? 'block' : 'none';
            });

            // Select first visible item
            const firstVisible = document.querySelector('.command-item:not([style*="none"])');
            if (firstVisible) firstVisible.classList.add('selected');
        }

        function navigateResults(direction) {
            const items = Array.from(document.querySelectorAll('.command-item:not([style*="none"])'));
            const current = document.querySelector('.command-item.selected');
            let index = current ? items.indexOf(current) : -1;

            index = (index + direction + items.length) % items.length;

            items.forEach(item => item.classList.remove('selected'));
            if (items[index]) {
                items[index].classList.add('selected');
                items[index].scrollIntoView({ block: 'nearest' });
            }
        }

        function executeCommand(item) {
            const href = item.getAttribute('data-href');
            if (href && href !== '#') {
                toggleCommandPalette();
                window.location.href = href;
            } else if (href === '#') {
                toggleCommandPalette();
                showToast('هذه الميزة هتكون متاحة قريبًا 🚧', 'info');
            }
        }

        // Click on command items
        document.querySelectorAll('.command-item').forEach(item => {
            item.addEventListener('click', function() {
                executeCommand(this);
            });
            item.addEventListener('mouseenter', function() {
                document.querySelectorAll('.command-item').forEach(i => i.classList.remove('selected'));
                this.classList.add('selected');
            });
        });
    }

    // ===== Chatbot Widget =====
    function initChatbot() {
        const toggle = document.querySelector('.chatbot-toggle');
        const panel = document.querySelector('.chatbot-panel');
        const closeBtn = document.querySelector('.chatbot-close');
        const input = document.querySelector('.chatbot-input input');
        const sendBtn = document.querySelector('.chatbot-input button');
        const messagesContainer = document.querySelector('.chatbot-messages');

        if (!toggle || !panel) return;

        // Predefined responses
        const botResponses = {
            'مرحبا': 'أهلاً بيك في كبسولة المحاسب! 🎉 أنا المساعد الذكي بتاعك. إزاي أقدر أساعدك النهاردة؟',
            'hello': 'Welcome to Accounting Capsule! 🎉 I am your smart assistant. How can I help you today?',
            'ضريبة': 'الضريبة في مصر بتختلف حسب نوع النشاط. للأفراد: تقدرية من 0% لـ 25%. للشركات: 22.5% للأرباح. عايز تفاصيل أكتر عن نوع معين؟',
            'tax': 'Tax rates vary by business type. In Egypt: Individuals 0-25%, Companies 22.5%. Need more details?',
            'excel': 'عندنا مجموعة ضخمة من شيتات Excel المحاسبية! فيه شيتات للمرتبات، المخزون، المبيعات، والميزانيات. عايز تتصفحهم؟',
            'شيت': 'شيتات Excel عندنا مقسمة لـ 3 أنواع: مجانية، مدفوعة، وVIP. كلها جاهزة للاستخدام مع معادلات ذكية.',
            'كورس': 'كورساتنا بتغطي: Excel للمحاسبين، التحليل المالي، الضرائب، وإدارة الأعمال. فيه كورسات مجانية ومدفوعة.',
            'course': 'Our courses cover: Excel for Accountants, Financial Analysis, Taxes, and Business Management.',
            'سعر': 'الشيتات المجانية متاحة للكل. الشيتات المدفوعة من 50 لـ 200 جنيه. الاشتراك VIP بـ 499 جنيه/شهر بيديك وصول لكل حاجة.',
            'price': 'Free sheets available to all. Paid sheets 50-200 EGP. VIP subscription 499 EGP/month for full access.',
            'تحميل': 'عشان تحمل أي ملف، لازم تسجل دخول الأول. التسجيل مجاني! بعد كده تقدر تحمل الشيتات المجانية فوراً.',
            'download': 'To download files, please log in first. Registration is free! Then you can download free sheets instantly.',
            'vip': 'الاشتراك VIP بيديك: وصول لكل الشيتات والكورسات، تحميل غير محدود، دعم فني مباشر، وتحديثات أول بأول.',
            'مساعدة': 'أنا هنا عشان أساعدك! ممكن تسألني عن: الشيتات، الكورسات، الأسعار، التسجيل، أو أي سؤال محاسبي.',
            'help': 'I am here to help! Ask me about: sheets, courses, pricing, registration, or any accounting question.',
            'شكرا': 'العفو! 🙏 لو عندك أي سؤال تاني، أنا هنا. بالتوفيق في شغلك!',
            'thanks': 'You are welcome! 🙏 If you have any other questions, I am here. Good luck with your work!',
            'default': 'شكراً لسؤالك! 🤔 ممكن توضح أكتر عشان أساعدك بشكل أفضل؟ أو تقدر تتواصل معانا مباشرة من صفحة "تواصل معنا".',
            'default_en': 'Thanks for your question! 🤔 Could you clarify more so I can help better? Or contact us directly from the "Contact Us" page.'
        };

        function toggleChat() {
            AppState.chatOpen = !AppState.chatOpen;
            panel.classList.toggle('active', AppState.chatOpen);
            if (AppState.chatOpen && input) {
                setTimeout(() => input.focus(), 100);
            }
        }

        toggle.addEventListener('click', toggleChat);
        if (closeBtn) closeBtn.addEventListener('click', toggleChat);

        function sendMessage() {
            const text = input.value.trim();
            if (!text) return;

            // Add user message
            addMessage(text, 'user');
            input.value = '';

            // Get bot response
            setTimeout(() => {
                const response = getBotResponse(text);
                addMessage(response, 'bot');
            }, 500 + Math.random() * 500);
        }

        function addMessage(text, type) {
            const message = document.createElement('div');
            message.className = `message ${type}`;
            message.innerHTML = `
                <p>${escapeHtml(text)}</p>
                <div class="message-time">${getCurrentTime()}</div>
            `;
            messagesContainer.appendChild(message);
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }

        function getBotResponse(text) {
            const lowerText = text.toLowerCase();
            const lang = AppState.currentLang;

            for (const key in botResponses) {
                if (lowerText.includes(key.toLowerCase())) {
                    return botResponses[key];
                }
            }

            return lang === 'ar' ? botResponses.default : botResponses.default_en;
        }

        if (sendBtn) sendBtn.addEventListener('click', sendMessage);
        if (input) {
            input.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') sendMessage();
            });
        }

        // Welcome message
        if (messagesContainer && messagesContainer.children.length === 0) {
            setTimeout(() => {
                const welcome = AppState.currentLang === 'ar' 
                    ? botResponses['مرحبا'] 
                    : botResponses['hello'];
                addMessage(welcome, 'bot');
            }, 1000);
        }
    }

    // ===== Notifications System =====
    function initNotifications() {
        const notificationBtn = document.querySelector('.notification-btn');
        const notificationPanel = document.querySelector('.notification-panel');

        if (!notificationBtn) return;

        // Mock notifications
        const mockNotifications = [
            { id: 1, title: 'شيت جديد متاح', message: 'شيت إدارة المخزون 2026 تم إضافته', time: 'منذ 5 دقائق', read: false, type: 'download' },
            { id: 2, title: 'كورس جديد', message: 'Excel المتقدم للمحاسبين - متاح الآن', time: 'منذ ساعة', read: false, type: 'course' },
            { id: 3, title: 'تحديث النظام', message: 'تم تحديث 5 شيتات بميزات جديدة', time: 'منذ 3 ساعات', read: true, type: 'update' }
        ];

        notificationBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            if (notificationPanel) {
                notificationPanel.classList.toggle('active');
            }
        });

        document.addEventListener('click', function(e) {
            if (notificationPanel && !notificationPanel.contains(e.target) && !notificationBtn.contains(e.target)) {
                notificationPanel.classList.remove('active');
            }
        });
    }

    // ===== Language Switcher =====
    function initLanguageSwitcher() {
        const switcher = document.querySelector('.lang-switcher');
        if (!switcher) return;

        switcher.addEventListener('click', function() {
            const newLang = AppState.currentLang === 'ar' ? 'en' : 'ar';
            AppState.currentLang = newLang;
            localStorage.setItem('lang', newLang);
            document.body.setAttribute('dir', newLang === 'ar' ? 'rtl' : 'ltr');

            // Update UI text (simplified - in production would reload page or use i18n)
            switcher.querySelector('span').textContent = newLang.toUpperCase();

            showToast(
                newLang === 'ar' ? 'تم تغيير اللغة إلى العربية' : 'Language changed to English',
                'success'
            );
        });
    }

    // ===== Mobile Menu =====
    function initMobileMenu() {
        // Handled in sidebar init
    }

    // ===== Scroll Animations =====
    function initAnimations() {
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, observerOptions);

        document.querySelectorAll('.fade-in, .animate-fade-in-up').forEach(el => {
            observer.observe(el);
        });

        // Animate bars on scroll
        document.querySelectorAll('.bar-fill').forEach(bar => {
            const targetHeight = bar.getAttribute('data-height') || '60%';
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        setTimeout(() => {
                            bar.style.height = targetHeight;
                        }, 200);
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.5 });
            observer.observe(bar);
        });

        // Animate progress circles
        document.querySelectorAll('.progress-circle-fill').forEach(circle => {
            const targetOffset = circle.getAttribute('data-offset');
            if (targetOffset) {
                const observer = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) {
                            setTimeout(() => {
                                circle.style.strokeDashoffset = targetOffset;
                            }, 300);
                            observer.unobserve(entry.target);
                        }
                    });
                }, { threshold: 0.5 });
                observer.observe(circle);
            }
        });
    }

    // ===== Cookie Consent =====
    function initCookieConsent() {
        const banner = document.querySelector('.cookie-banner');
        const acceptBtn = document.querySelector('.cookie-accept');

        if (!banner) return;

        const consent = localStorage.getItem('cookieConsent');
        if (consent === 'accepted') {
            banner.style.display = 'none';
        }

        if (acceptBtn) {
            acceptBtn.addEventListener('click', function() {
                localStorage.setItem('cookieConsent', 'accepted');
                banner.style.display = 'none';
                showToast('تم قبول سياسة الكوكيز', 'success');
            });
        }
    }

    // ===== Charts (CSS-based with JS animation) =====
    function initCharts() {
        // Bar chart animation handled in initAnimations
        // Additional chart logic can be added here
    }

    // ===== Search Functionality =====
    function initSearch() {
        const searchInputs = document.querySelectorAll('[data-search]');

        searchInputs.forEach(input => {
            const target = input.getAttribute('data-search');
            const container = document.querySelector(target);
            if (!container) return;

            input.addEventListener('input', debounce(function() {
                const query = this.value.toLowerCase().trim();
                const items = container.querySelectorAll('[data-searchable]');

                items.forEach(item => {
                    const text = item.textContent.toLowerCase();
                    item.style.display = (!query || text.includes(query)) ? '' : 'none';
                });
            }, 200));
        });
    }

    // ===== Form Validation =====
    function initFormValidation() {
        document.querySelectorAll('form[data-validate]').forEach(form => {
            form.addEventListener('submit', function(e) {
                let valid = true;

                form.querySelectorAll('[required]').forEach(field => {
                    if (!field.value.trim()) {
                        valid = false;
                        field.classList.add('error');

                        // Show error message
                        const errorMsg = field.parentElement.querySelector('.error-message');
                        if (errorMsg) {
                            errorMsg.textContent = 'هذا الحقل مطلوب';
                            errorMsg.style.display = 'block';
                        }
                    } else {
                        field.classList.remove('error');
                        const errorMsg = field.parentElement.querySelector('.error-message');
                        if (errorMsg) errorMsg.style.display = 'none';
                    }
                });

                // Email validation
                form.querySelectorAll('input[type="email"]').forEach(field => {
                    if (field.value && !isValidEmail(field.value)) {
                        valid = false;
                        field.classList.add('error');
                    }
                });

                if (!valid) {
                    e.preventDefault();
                    showToast('يرجى ملء جميع الحقول المطلوبة بشكل صحيح', 'error');
                }
            });

            // Real-time validation
            form.querySelectorAll('input, textarea, select').forEach(field => {
                field.addEventListener('blur', function() {
                    if (this.hasAttribute('required') && !this.value.trim()) {
                        this.classList.add('error');
                    } else {
                        this.classList.remove('error');
                    }
                });
            });
        });
    }

    // ===== Tooltips =====
    function initTooltips() {
        document.querySelectorAll('[data-tooltip]').forEach(el => {
            el.addEventListener('mouseenter', function() {
                const text = this.getAttribute('data-tooltip');
                const tooltip = document.createElement('div');
                tooltip.className = 'tooltip';
                tooltip.textContent = text;
                tooltip.style.cssText = `
                    position: absolute;
                    background: var(--gray-900);
                    color: white;
                    padding: 0.5rem 0.75rem;
                    border-radius: var(--radius-sm);
                    font-size: 0.75rem;
                    z-index: 1000;
                    white-space: nowrap;
                    pointer-events: none;
                `;
                document.body.appendChild(tooltip);

                const rect = this.getBoundingClientRect();
                tooltip.style.top = rect.top - tooltip.offsetHeight - 8 + 'px';
                tooltip.style.left = rect.left + (rect.width - tooltip.offsetWidth) / 2 + 'px';

                this._tooltip = tooltip;
            });

            el.addEventListener('mouseleave', function() {
                if (this._tooltip) {
                    this._tooltip.remove();
                    this._tooltip = null;
                }
            });
        });
    }

    // ===== Toast Notifications =====
    function showToast(message, type = 'info') {
        const container = document.querySelector('.toast-container') || createToastContainer();

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };

        const colors = {
            success: 'var(--secondary-500)',
            error: 'var(--red-500)',
            warning: 'var(--gold-500)',
            info: 'var(--primary-500)'
        };

        toast.innerHTML = `
            <i class="fas ${icons[type]}" style="color: ${colors[type]}; font-size: 1.25rem;"></i>
            <span style="flex: 1; font-size: 0.9375rem;">${escapeHtml(message)}</span>
            <button class="toast-close" style="background: none; border: none; color: var(--gray-400); cursor: pointer; padding: 0.25rem;">
                <i class="fas fa-times"></i>
            </button>
        `;

        container.appendChild(toast);

        // Auto remove
        const timeout = setTimeout(() => {
            toast.style.animation = 'fadeIn 0.3s ease-out reverse';
            setTimeout(() => toast.remove(), 300);
        }, 5000);

        // Manual close
        toast.querySelector('.toast-close').addEventListener('click', () => {
            clearTimeout(timeout);
            toast.remove();
        });
    }

    function createToastContainer() {
        const container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
        return container;
    }

    // ===== Utility Functions =====
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function getCurrentTime() {
        const now = new Date();
        return now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    // ===== Export for global access =====
    window.AccountingCapsule = {
        showToast,
        toggleSidebar: () => document.querySelector('.sidebar-toggle')?.click(),
        toggleChatbot: () => document.querySelector('.chatbot-toggle')?.click(),
        openCommandPalette: () => {
            const overlay = document.querySelector('.command-palette-overlay');
            if (overlay) overlay.classList.add('active');
        }
    };

})();

/* ============================================
   Launch fixes: graceful static behavior
   (added for first deploy - no backend yet)
   ============================================ */
document.addEventListener('DOMContentLoaded', function() {
    'use strict';

    function launchToast(message, type) {
        if (window.AccountingCapsule && window.AccountingCapsule.showToast) {
            window.AccountingCapsule.showToast(message, type || 'info');
        }
    }

    // 1. Placeholder links (pages not built yet): courses, VIP, socials, etc.
    document.querySelectorAll('a[href="#"]').forEach(function(a) {
        a.addEventListener('click', function(e) {
            e.preventDefault();
            launchToast('هذه الميزة هتكون متاحة قريبًا 🚧', 'info');
        });
    });

    // 2. Google sign-in buttons (needs backend OAuth)
    document.querySelectorAll('.btn-social.google').forEach(function(btn) {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            launchToast('الدخول بحساب Google هيكون متاح قريبًا 🚧', 'info');
        });
    });

    // 3. Download buttons (files not uploaded yet)
    document.querySelectorAll('.download-card .btn, .download-card-premium .btn').forEach(function(btn) {
        if (btn.tagName === 'BUTTON' && !btn.getAttribute('data-ready')) {
            btn.addEventListener('click', function(e) {
                e.preventDefault();
                launchToast('الملف ده لسه بيتجهز، هيكون متاح للتحميل قريبًا 📦', 'info');
            });
        }
    });

    // 4. Auth forms: local demo accounts (no backend)
    var page = window.location.pathname.split('/').pop() || 'index.html';

    function saveDemoUser(name, email) {
        var user = { name: name, email: email, role: 'member', joinedAt: new Date().toISOString() };
        try { localStorage.setItem('user', JSON.stringify(user)); } catch (err) {}
    }

    if (page === 'login.html') {
        var loginForm = document.querySelector('form[data-validate]');
        if (loginForm) {
            loginForm.addEventListener('submit', function(e) {
                e.preventDefault();
                var email = loginForm.querySelector('input[type="email"]');
                var pass = loginForm.querySelector('input[type="password"]');
                if (!email.value.trim() || !pass.value.trim()) return; // validation handler shows the error
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) return;
                var name = email.value.split('@')[0].replace(/[._-]+/g, ' ').trim() || 'مستخدم كبسولة المحاسب';
                saveDemoUser(name, email.value.trim());
                launchToast('تم تسجيل الدخول بنجاح ✅', 'success');
                setTimeout(function() { window.location.href = 'user-dashboard.html'; }, 600);
            });
        }
    }

    if (page === 'register.html') {
        var regForm = document.querySelector('form[data-validate]');
        if (regForm) {
            regForm.addEventListener('submit', function(e) {
                e.preventDefault();
                var name = regForm.querySelector('input[type="text"]');
                var email = regForm.querySelector('input[type="email"]');
                var passes = regForm.querySelectorAll('input[type="password"]');
                var terms = regForm.querySelector('input[type="checkbox"]');
                if (!name.value.trim() || !email.value.trim() || !passes[0].value || !passes[1].value) return;
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) return;
                if (passes[0].value.length < 8) {
                    launchToast('كلمة المرور لازم تكون 8 أحرف على الأقل', 'error');
                    return;
                }
                if (passes[0].value !== passes[1].value) {
                    launchToast('كلمتا المرور غير متطابقتين', 'error');
                    return;
                }
                if (terms && !terms.checked) {
                    launchToast('لازم توافق على شروط الاستخدام وسياسة الخصوصية', 'error');
                    return;
                }
                saveDemoUser(name.value.trim(), email.value.trim());
                launchToast('تم إنشاء حسابك بنجاح 🎉', 'success');
                setTimeout(function() { window.location.href = 'user-dashboard.html'; }, 600);
            });
        }
    }

    // 5. Show logged-in demo user name in sidebar user cards
    try {
        var stored = JSON.parse(localStorage.getItem('user'));
        if (stored && stored.name) {
            document.querySelectorAll('.user-card .user-name').forEach(function(el) { el.textContent = stored.name; });
            document.querySelectorAll('.user-card .user-avatar').forEach(function(el) { el.textContent = stored.name.charAt(0); });
            var roleEl = document.querySelector('.user-card .user-role');
            if (roleEl && stored.role === 'member') roleEl.textContent = 'عضو';
        }
    } catch (err) {}

    // 6. Contact form: send through FormSubmit (static form endpoint)
    if (page === 'contact.html') {
        var contactForm = document.querySelector('.contact-form form[data-validate]');
        if (contactForm) {
            contactForm.addEventListener('submit', function(e) {
                e.preventDefault();
                var nameF = contactForm.querySelector('input[type="text"]:not([name="_honey"])');
                var honeyF = contactForm.querySelector('input[name="_honey"]');
                var emailF = contactForm.querySelector('input[type="email"]');
                var subjectF = contactForm.querySelector('select');
                var msgF = contactForm.querySelector('textarea');
                if (!nameF.value.trim() || !emailF.value.trim() || !subjectF.value || !msgF.value.trim()) return;
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailF.value)) return;
                if (honeyF && honeyF.value) { contactForm.reset(); return; }

                var submitBtn = contactForm.querySelector('button[type="submit"]');
                var original = submitBtn.innerHTML;
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري الإرسال...';

                fetch('https://formsubmit.co/ajax/eeb6b8777d99d13406de417fa3cee082', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({
                        _honey: honeyF ? honeyF.value : '',
                        _subject: 'رسالة من موقع كبسولة المحاسب: ' + subjectF.options[subjectF.selectedIndex].text,
                        الاسم: nameF.value.trim(),
                        البريد: emailF.value.trim(),
                        الموضوع: subjectF.options[subjectF.selectedIndex].text,
                        الرسالة: msgF.value.trim()
                    })
                }).then(function(res) {
                    if (!res.ok) throw new Error('send failed');
                    return res.json();
                }).then(function(data) {
                    if (!data || (data.success !== true && data.success !== 'true')) throw new Error('provider rejected request');
                    launchToast('قبلت خدمة الإرسال الطلب. وصوله إلى البريد لم يُؤكد بعد.', 'success');
                    contactForm.reset();
                }).catch(function() {
                    launchToast('حصلت مشكلة في الإرسال، جرب تاني أو ابعتلنا على البريد مباشرة', 'error');
                }).finally(function() {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = original;
                });
            });
        }
    }

    // 7. Newsletter signup forms (FormSubmit, same approach as the contact form)
    // Recipient: existing site owner address. Inbox delivery still requires an end-to-end test.
    var NEWSLETTER_ENDPOINT = 'https://formsubmit.co/ajax/omarelbadry300@gmail.com';
    document.querySelectorAll('.newsletter-form').forEach(function(newsForm) {
        newsForm.addEventListener('submit', function(e) {
            e.preventDefault();
            var emailF = newsForm.querySelector('input[type="email"]');
            var honeyF = newsForm.querySelector('input[name="_honey"]');
            if (honeyF && honeyF.value) return;
            if (!emailF.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailF.value)) {
                launchToast('اكتب إيميل صحيح الأول', 'error');
                return;
            }
            var submitBtn = newsForm.querySelector('button[type="submit"]');
            var original = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> لحظة...';

            fetch(NEWSLETTER_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({
                    _subject: 'اشتراك جديد في نشرة كبسولة المحاسب',
                    نوع_الرسالة: 'اشتراك نشرة بريدية',
                    البريد: emailF.value.trim(),
                    الصفحة: window.location.pathname
                })
            }).then(function(res) {
                if (!res.ok) throw new Error('send failed');
                return res.json();
            }).then(function(data) {
                if (!data || (data.success !== true && data.success !== 'true')) throw new Error('provider rejected request');
                launchToast('قبلت خدمة الإرسال طلب التحديثات. هذا ليس تأكيد اشتراك بريدي آلي.', 'success');
                newsForm.reset();
            }).catch(function() {
                launchToast('حصلت مشكلة في الاشتراك، جرب تاني', 'error');
            }).finally(function() {
                submitBtn.disabled = false;
                submitBtn.innerHTML = original;
            });
        });
    });
});

// 8. GoatCounter privacy-friendly analytics (dashboard: https://accounting-capsule.goatcounter.com)
// Loads on the live site only, so local previews and test runs never pollute the stats.
if (location.hostname === 'accounting-capsule.github.io') {
    var gcScript = document.createElement('script');
    gcScript.async = true;
    gcScript.src = 'https://gc.zgo.at/count.js';
    gcScript.setAttribute('data-goatcounter', 'https://accounting-capsule.goatcounter.com/count');
    document.head.appendChild(gcScript);
}

// 8b. Anonymous engagement events (GoatCounter events: time on page bucket, scroll depth, downloads, outbound links, first tool use).
// Live site only. No text, input values or personal data are sent: only an event name with the page path.
(function () {
    if (location.hostname !== 'accounting-capsule.github.io') return;
    var path = location.pathname.replace(/\/index\.html$/, '/');
    var sent = {};
    function gcEvent(name, once) {
        if (once && sent[name]) return;
        sent[name] = 1;
        var tries = 0;
        (function go() {
            if (window.goatcounter && typeof window.goatcounter.count === 'function') {
                try { window.goatcounter.count({ path: name, title: name, event: true }); } catch (e) {}
            } else if (tries++ < 20) { setTimeout(go, 500); }
        })();
    }
    // Time on page: visible seconds, sent once when the page is hidden or closed.
    var visible = 0, since = document.visibilityState === 'visible' ? Date.now() : 0, timeSent = false;
    function flushTime() {
        if (since) { visible += Date.now() - since; since = 0; }
        if (timeSent || visible < 1000) return;
        timeSent = true;
        var s = visible / 1000;
        var b = s < 15 ? 'lt15s' : s < 60 ? '15-60s' : s < 180 ? '1-3m' : 'gt3m';
        gcEvent('time/' + b + ':' + path, true);
    }
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') flushTime(); else if (!since) since = Date.now();
    });
    window.addEventListener('pagehide', flushTime);
    // Scroll depth (50% and 90% of the page).
    var ticking = false;
    window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
            ticking = false;
            var d = document.documentElement, h = d.scrollHeight - window.innerHeight;
            if (h < 200) return;
            var p = (window.pageYOffset || d.scrollTop) / h;
            if (p >= 0.5) gcEvent('scroll50:' + path, true);
            if (p >= 0.9) gcEvent('scroll90:' + path, true);
        });
    }, { passive: true });
    // Downloads and outbound links.
    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href]');
        if (a) {
            var u;
            try { u = new URL(a.href, location.href); } catch (x) { u = null; }
            if (u) {
                var file = u.pathname.split('/').pop();
                if (/\.(pdf|xlsx|xls|xlsm|csv|zip|docx|doc)$/i.test(u.pathname) || a.hasAttribute('download')) {
                    gcEvent('download:' + (file || u.pathname) + ':' + path, false);
                } else if (u.hostname !== location.hostname) {
                    gcEvent('out:' + u.hostname, false);
                }
            }
        }
        // The download button itself: counts a press even when the file is generated in the page (blob) and no file URL is opened.
        var dlBtn = e.target.closest && e.target.closest('.download-card a, .download-card button, [data-download], a[download]');
        if (dlBtn) {
            var dlFile = '';
            var dlHref = dlBtn.getAttribute && dlBtn.getAttribute('href');
            if (dlHref) { try { dlFile = new URL(dlHref, location.href).pathname.split('/').pop(); } catch (x) { dlFile = ''; } }
            gcEvent('dlbtn:' + (dlFile ? dlFile + ':' + path : path), false);
        }
        // First use of a tool (button click outside navigation chrome).
        var btn = e.target.closest && e.target.closest('button');
        if (btn && !btn.closest('header, nav, footer, .command-palette, #wa-float')) gcEvent('tool-use:' + path, true);
    }, true);
    document.addEventListener('input', function (e) {
        var t = e.target;
        if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) && !t.closest('header, nav, footer, .command-palette')) gcEvent('tool-use:' + path, true);
    }, true);
})();

// WhatsApp consultation floating button (site-wide)
(function () {
    if (document.getElementById('wa-float')) return;
    var s = document.createElement('style');
    s.textContent = '#wa-float{position:fixed;bottom:1.25rem;left:1.25rem;z-index:999;width:3.5rem;height:3.5rem;border-radius:50%;background:#25D366;color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.75rem;box-shadow:0 4px 14px rgba(37,211,102,.45);text-decoration:none;transition:transform .2s}#wa-float:hover{transform:scale(1.08)}';
    document.head.appendChild(s);
    var a = document.createElement('a');
    a.id = 'wa-float';
    a.href = 'https://wa.me/201092445639?text=' + encodeURIComponent('أهلًا، عايز استشارة محاسبية');
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', 'للاستشارات المحاسبية - واتساب');
    a.title = 'للاستشارات المحاسبية';
    a.innerHTML = '<i class="fab fa-whatsapp"></i>';
    document.body.appendChild(a);
})();

// Availability source: static verified status, shared by all page views.
(function(){
 const base=new URL('../',document.currentScript.src);
 fetch(new URL('assets/download-status.json',base)).then(r=>{if(!r.ok)throw Error('status unavailable');return r.json()}).then(s=>{
  document.querySelectorAll('[data-download-count]').forEach(e=>e.textContent=s.available_workbooks);
  document.querySelectorAll('[data-article-count]').forEach(e=>e.textContent=s.published_articles);
  document.querySelectorAll('[data-count]').forEach(e=>{const v=s[e.dataset.count];if(v!==undefined)e.textContent=v;});
  document.querySelectorAll('[data-review-date]').forEach(e=>{const v=s.review_dates && s.review_dates[e.dataset.reviewDate];if(v)e.textContent=v;});
 }).catch(()=>{});
})();

// Public team files: the editor writes assets/user-files.json when a file is shared publicly.
(function(){
 const host=document.getElementById('team-files'); if(!host) return;
 const base=new URL('../',document.currentScript.src);
 fetch(new URL('assets/user-files.json',base)).then(r=>{if(!r.ok)throw Error('none');return r.json()}).then(d=>{
  const files=(d&&d.files)||[]; if(!files.length) return;
  const h=document.getElementById('team-files-h'), note=document.getElementById('team-files-note');
  if(h) h.style.display=''; if(note) note.style.display='';
  files.forEach(f=>{
    const name=String(f.name||'');
    const ext=(name.match(/\.[A-Za-z0-9]+$/)||[''])[0].toLowerCase();
    const icon = ext==='.pdf' ? 'fa-file-lines' : (['.xlsx','.xls','.csv'].indexOf(ext)>=0 ? 'fa-file-excel' : (['.png','.jpg','.jpeg','.webp'].indexOf(ext)>=0 ? 'fa-file-image' : 'fa-file'));
    const sz=Number(f.size||0);
    const size = sz>1048576 ? (sz/1048576).toFixed(1).replace('.','\u066b')+' ميجا' : (sz>1024 ? Math.round(sz/1024)+' ك.ب' : sz+' بايت');
    const card=document.createElement('div'); card.className='download-card';
    card.innerHTML='<div class="download-card-header"><div class="download-icon excel"><i class="fas '+icon+'"></i></div><div class="download-meta"><span class="file-type-badge">ملف فريق</span><h4></h4><span class="category"><i class="fas fa-folder"></i> ملفات الفريق</span></div></div><div class="download-card-body"><p style="color: var(--gray-600); font-size: 0.875rem; line-height: 1.7; margin: 0;">'+(f.date?('أُضيف في '+String(f.date)+' — '):'')+size+'</p></div><div class="download-card-footer"><span class="price-tag free">مجاني</span><a class="btn btn-gold btn-sm" download><i class="fas fa-download"></i> تنزيل</a></div>';
    card.querySelector('h4').textContent=name;
    card.querySelector('a').href=String(f.url||'');
    host.appendChild(card);
  });
 }).catch(()=>{});
})();

// Verified social profiles, shared footer links.
(function () {
    function addSocialLinks() {
        document.querySelectorAll('footer').forEach(function (footer) {
            if (footer.querySelector('.footer-social-links')) return;
            var nav = document.createElement('nav');
            nav.className = 'footer-social-links';
            nav.setAttribute('aria-label', 'تابعنا على مواقع التواصل');
            nav.style.cssText = 'margin-top:1rem;display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;';
            [
                ['Facebook', 'https://www.facebook.com/OmarElbadryAccounting'],
                ['YouTube', 'https://www.youtube.com/@ElMohasbaFiKabsola']
            ].forEach(function (profile) {
                var link = document.createElement('a');
                link.textContent = profile[0];
                link.href = profile[1];
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                link.style.cssText = 'color:var(--primary-600);padding:.5rem;text-decoration:underline;';
                nav.appendChild(link);
            });
            footer.appendChild(nav);
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addSocialLinks);
    else addSocialLinks();
})();

/* ===== PWA: service worker registration + install button + homepage banner ===== */
(function () {
    'use strict';
    var isStandalone = function () {
        return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    };
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(function () {});
        });
    }
    if (isStandalone()) return;

    var deferred = null, btn = null, banner = null;
    var ua = navigator.userAgent || '';
    var isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var isSafariIOS = isIOS && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
    var isMobile = isIOS || /android|mobile/i.test(ua);
    var DISMISS_KEY = 'ac-install-banner-dismissed';

    function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }

    function hint(text) {
        var old = document.getElementById('ac-ios-hint'); if (old) old.remove();
        var d = document.createElement('div');
        d.id = 'ac-ios-hint';
        d.setAttribute('role', 'dialog');
        d.style.cssText = 'position:fixed;left:1rem;right:1rem;bottom:1rem;z-index:10000;background:#0a1628;color:#fff;border-radius:1rem;padding:1rem 1.25rem;line-height:1.9;box-shadow:0 8px 30px rgba(0,0,0,.35);max-width:420px;margin:0 auto;font-size:.95rem';
        d.textContent = text;
        var x = document.createElement('button');
        x.type = 'button'; x.textContent = 'تمام';
        x.style.cssText = 'display:block;margin:.6rem auto 0;background:#fff;color:#0a1628;border:0;border-radius:99px;padding:.4rem 1.4rem;font-weight:700;cursor:pointer;font-family:inherit';
        x.addEventListener('click', function () { d.remove(); });
        d.appendChild(x);
        document.body.appendChild(d);
    }

    function removeInstallUi() {
        if (btn) { btn.remove(); btn = null; }
        if (banner) { banner.remove(); banner = null; }
    }

    /* single entry point used by the header button and the banner */
    function startInstall() {
        if (deferred) {
            var ev = deferred;
            ev.prompt();
            ev.userChoice.then(function (c) { deferred = null; if (c && c.outcome === 'accepted') removeInstallUi(); });
        } else if (isSafariIOS) {
            hint('لتثبيت التطبيق على الآيفون: اضغط زر المشاركة في Safari، ثم «إضافة إلى الشاشة الرئيسية».');
        } else if (isIOS) {
            hint('على الآيفون افتح الموقع في Safari، ثم اضغط زر المشاركة واختر «إضافة إلى الشاشة الرئيسية».');
        } else {
            hint('من قائمة المتصفح (النقاط الثلاث) اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».');
        }
    }

    function makeButton() {
        if (btn) return btn;
        var host = document.querySelector('.header-actions');
        if (!host) return null;
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'header-btn no-print';
        btn.id = 'ac-install';
        btn.setAttribute('aria-label', 'ثبّت التطبيق');
        btn.title = 'ثبّت التطبيق على جهازك';
        btn.style.cssText = 'width:auto;padding:0 .8rem;gap:.4rem;font-size:.85rem;font-weight:700;cursor:pointer;display:inline-flex;align-items:center';
        btn.innerHTML = '<i class="fas fa-download"></i><span>ثبّت التطبيق</span>';
        btn.addEventListener('click', startInstall);
        host.insertBefore(btn, host.firstChild);
        return btn;
    }

    function dismissedRecently() {
        try { var t = Number(localStorage.getItem(DISMISS_KEY) || 0); return t && (Date.now() - t) < 30 * 86400000; } catch (e) { return false; }
    }

    function makeBanner() {
        if (banner || !isMobile || dismissedRecently()) return;
        var path = location.pathname;
        if (!(path === '/' || path === '/index.html')) return;
        var host = document.querySelector('.page-content');
        if (!host) return;
        banner = document.createElement('div');
        banner.id = 'ac-install-banner';
        banner.className = 'no-print';
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-label', 'تثبيت التطبيق');
        banner.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:.7rem .9rem;background:linear-gradient(135deg,#0f2a4a,#134e4a);color:#fff;border-radius:1rem;padding:.9rem 1rem;margin-bottom:1.25rem;box-shadow:0 6px 20px rgba(10,22,40,.25);position:relative';
        var ic = document.createElement('img');
        ic.src = '/assets/icons/icon-192.png'; ic.alt = ''; ic.width = 48; ic.height = 48;
        ic.style.cssText = 'width:48px;height:48px;border-radius:12px;flex:0 0 auto';
        var tx = document.createElement('div');
        tx.style.cssText = 'flex:1;min-width:0;line-height:1.6';
        var t1 = document.createElement('div'); t1.style.cssText = 'font-weight:800;font-size:1rem'; t1.textContent = 'ثبّت كبسولة المحاسب على موبايلك';
        var t2 = document.createElement('div'); t2.style.cssText = 'font-size:.82rem;color:#cbd5e1'; t2.textContent = 'تفتح بضغطة من الشاشة الرئيسية، بدون متجر تطبيقات وبدون أي تكلفة.';
        tx.appendChild(t1); tx.appendChild(t2);
        var go = document.createElement('button');
        go.type = 'button'; go.id = 'ac-install-go';
        go.style.cssText = 'flex:1 1 100%;background:#f59e0b;color:#0a1628;border:0;border-radius:99px;padding:.65rem 1rem;font-weight:800;font-size:.92rem;cursor:pointer;font-family:inherit';
        go.textContent = 'اضغط هنا لتثبيت الموقع كتطبيق على موبايلك';
        go.addEventListener('click', startInstall);
        var cl = document.createElement('button');
        cl.type = 'button'; cl.setAttribute('aria-label', 'إغلاق');
        cl.style.cssText = 'position:absolute;top:.3rem;left:.45rem;background:transparent;border:0;color:#94a3b8;font-size:1.2rem;line-height:1;cursor:pointer;padding:.2rem .4rem';
        cl.textContent = '\u00d7';
        cl.addEventListener('click', function () {
            try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
            if (banner) { banner.remove(); banner = null; }
        });
        banner.appendChild(ic); banner.appendChild(tx); banner.appendChild(go); banner.appendChild(cl);
        host.insertBefore(banner, host.firstChild);
    }

    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        deferred = e;
        ready(function () { makeButton(); makeBanner(); });
    });
    window.addEventListener('appinstalled', function () { deferred = null; removeInstallUi(); });

    if (isMobile) ready(function () { makeBanner(); });
    if (isSafariIOS) ready(function () { makeButton(); });
})();
