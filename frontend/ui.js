// UI相关功能模块
// 提供页面交互、动画效果和组件管理等功能

// UI工具对象
const UI = {
    // 初始化页面UI
    init: function() {
        this.setupScrollAnimation();
        this.setupNavbar();
        this.setupLogoutButton();
        this.setupResponsiveMenu();
    },
    
    // 设置滚动动画
    setupScrollAnimation: function() {
        const animateElements = document.querySelectorAll('.fade-in-up, .fade-in, .slide-in');
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        
        animateElements.forEach(el => observer.observe(el));
    },
    
    // 设置导航栏
    setupNavbar: function() {
        const navbar = document.querySelector('.navbar');
        let lastScrollTop = 0;
        
        window.addEventListener('scroll', function() {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            
            if (scrollTop > 50) {
                navbar.classList.add('navbar-scrolled');
            } else {
                navbar.classList.remove('navbar-scrolled');
            }
            
            lastScrollTop = scrollTop;
        }, false);
    },
    
    // 设置登出按钮
    setupLogoutButton: function() {
        const logoutButton = document.querySelector('.logout-btn');
        if (logoutButton) {
            logoutButton.addEventListener('click', function(e) {
                e.preventDefault();
                if (confirm('确定要退出登录吗？')) {
                    Auth.logout();
                }
            });
        }
    },
    
    // 设置响应式菜单
    setupResponsiveMenu: function() {
        const menuToggle = document.querySelector('.menu-toggle');
        const navMenu = document.querySelector('.nav-menu');
        
        if (menuToggle && navMenu) {
            menuToggle.addEventListener('click', function() {
                navMenu.classList.toggle('active');
                menuToggle.classList.toggle('active');
            });
            
            // 点击菜单项后关闭菜单
            const navItems = navMenu.querySelectorAll('a');
            navItems.forEach(item => {
                item.addEventListener('click', function() {
                    navMenu.classList.remove('active');
                    menuToggle.classList.remove('active');
                });
            });
        }
    },
    
    // 显示加载指示器
    showLoader: function(element) {
        if (!element) return;
        
        const loader = document.createElement('div');
        loader.className = 'loader';
        loader.innerHTML = '<div class="spinner"></div>';
        
        // 保存原始内容
        element.dataset.originalContent = element.innerHTML;
        element.innerHTML = '';
        element.appendChild(loader);
        element.disabled = true;
    },
    
    // 隐藏加载指示器
    hideLoader: function(element) {
        if (!element || !element.dataset.originalContent) return;
        
        element.innerHTML = element.dataset.originalContent;
        element.disabled = false;
        delete element.dataset.originalContent;
    },
    
    // 显示模态框
    showModal: function(modalId) {
        const modal = document.getElementById(modalId);
        if (!modal) return;
        
        modal.classList.add('active');
        document.body.classList.add('modal-open');
        
        // 设置关闭事件
        const closeButton = modal.querySelector('.close-modal');
        if (closeButton) {
            closeButton.addEventListener('click', () => this.hideModal(modalId));
        }
        
        // 点击外部关闭
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.hideModal(modalId);
            }
        });
    },
    
    // 隐藏模态框
    hideModal: function(modalId) {
        const modal = document.getElementById(modalId);
        if (!modal) return;
        
        modal.classList.remove('active');
        document.body.classList.remove('modal-open');
    },
    
    // 设置标签页
    setupTabs: function(tabsContainerId) {
        const tabsContainer = document.getElementById(tabsContainerId);
        if (!tabsContainer) return;
        
        const tabButtons = tabsContainer.querySelectorAll('.tab-button');
        const tabContents = tabsContainer.querySelectorAll('.tab-content');
        
        tabButtons.forEach(button => {
            button.addEventListener('click', function() {
                const tabId = this.getAttribute('data-tab');
                
                // 切换按钮状态
                tabButtons.forEach(btn => btn.classList.remove('active'));
                this.classList.add('active');
                
                // 切换内容显示
                tabContents.forEach(content => {
                    content.classList.remove('active');
                    if (content.id === tabId) {
                        content.classList.add('active');
                    }
                });
            });
        });
    },
    
    // 平滑滚动到元素
    scrollToElement: function(elementId, offset = 0) {
        const element = document.getElementById(elementId);
        if (!element) return;
        
        const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
        const offsetPosition = elementPosition - offset;
        
        window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
        });
    },
    
    // 设置数字计数器动画
    animateCounter: function(counterElement, targetValue, duration = 2000) {
        let startValue = 0;
        const incrementTime = 20;
        const incrementValue = targetValue / (duration / incrementTime);
        
        const updateCounter = () => {
            startValue += incrementValue;
            if (startValue >= targetValue) {
                counterElement.textContent = targetValue;
                return;
            }
            counterElement.textContent = Math.floor(startValue);
            setTimeout(updateCounter, incrementTime);
        };
        
        updateCounter();
    },
    
    // 高亮当前导航项
    highlightActiveNavItem: function() {
        const currentPath = window.location.pathname;
        const navItems = document.querySelectorAll('.nav-menu a');
        
        navItems.forEach(item => {
            const itemPath = new URL(item.href).pathname;
            if (currentPath.includes(itemPath) && itemPath !== '/') {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }
        });
    },
    
    // 设置下拉菜单
    setupDropdown: function(dropdownId) {
        const dropdown = document.getElementById(dropdownId);
        if (!dropdown) return;
        
        const toggle = dropdown.querySelector('.dropdown-toggle');
        const menu = dropdown.querySelector('.dropdown-menu');
        
        if (toggle && menu) {
            toggle.addEventListener('click', function(e) {
                e.stopPropagation();
                menu.classList.toggle('active');
            });
            
            // 点击外部关闭下拉菜单
            document.addEventListener('click', function() {
                menu.classList.remove('active');
            });
        }
    },
    
    // 设置工具提示
    setupTooltip: function(element, content) {
        if (!element) return;
        
        element.setAttribute('data-tooltip', content);
        element.classList.add('tooltip');
    },
    
    // 创建确认对话框
    confirmDialog: function(message, callback) {
        const confirmed = confirm(message);
        if (confirmed && typeof callback === 'function') {
            callback();
        }
        return confirmed;
    }
};

// 数据可视化工具
const DataVisualization = {
    // 绘制雷达图
    drawRadarChart: function(canvasId, data, options = {}) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;
        
        const ctx = canvas.getContext('2d');
        
        // 合并默认配置和用户配置
        const defaultOptions = {
            title: '领导力评估',
            maxValue: 5,
            showLegend: true,
            colors: {
                primary: '#003366',
                background: 'rgba(0, 51, 102, 0.1)',
                grid: 'rgba(0, 51, 102, 0.1)',
                text: '#333'
            }
        };
        
        const config = { ...defaultOptions, ...options };
        
        // 检查Chart.js是否已加载
        if (typeof Chart === 'undefined') {
            console.error('Chart.js is not loaded');
            return null;
        }
        
        // 销毁已存在的图表
        if (canvas.chart) {
            canvas.chart.destroy();
        }
        
        // 准备图表数据
        const chartData = {
            labels: data.map(item => item.dimension_name),
            datasets: [{
                label: config.title,
                data: data.map(item => item.score),
                backgroundColor: config.colors.background,
                borderColor: config.colors.primary,
                borderWidth: 2,
                pointBackgroundColor: '#fff',
                pointBorderColor: config.colors.primary,
                pointBorderWidth: 2,
                pointRadius: 5
            }]
        };
        
        // 图表配置
        const chartConfig = {
            type: 'radar',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        min: 0,
                        max: config.maxValue,
                        ticks: {
                            stepSize: 1,
                            backdropColor: 'transparent'
                        },
                        pointLabels: {
                            font: {
                                size: 12
                            },
                            color: config.colors.text
                        },
                        grid: {
                            color: config.colors.grid
                        },
                        angleLines: {
                            color: config.colors.grid
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: config.showLegend,
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.label + ': ' + context.raw + '/' + config.maxValue;
                            }
                        }
                    }
                }
            }
        };
        
        // 创建图表
        canvas.chart = new Chart(ctx, chartConfig);
        return canvas.chart;
    },
    
    // 绘制柱状图
    drawBarChart: function(canvasId, data, options = {}) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return null;
        
        const ctx = canvas.getContext('2d');
        
        // 检查Chart.js是否已加载
        if (typeof Chart === 'undefined') {
            console.error('Chart.js is not loaded');
            return null;
        }
        
        // 销毁已存在的图表
        if (canvas.chart) {
            canvas.chart.destroy();
        }
        
        // 准备图表数据
        const chartData = {
            labels: data.map(item => item.label),
            datasets: [{
                label: options.title || '数据统计',
                data: data.map(item => item.value),
                backgroundColor: options.barColor || '#0059b2',
                borderColor: options.borderColor || '#003366',
                borderWidth: 1
            }]
        };
        
        // 图表配置
        const chartConfig = {
            type: 'bar',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            display: true,
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: options.showLegend !== false
                    }
                }
            }
        };
        
        // 创建图表
        canvas.chart = new Chart(ctx, chartConfig);
        return canvas.chart;
    }
};

// 表单验证工具
const FormValidator = {
    // 验证表单
    validateForm: function(formId, rules = {}) {
        const form = document.getElementById(formId);
        if (!form) return false;
        
        let isValid = true;
        
        // 遍历所有规则
        Object.entries(rules).forEach(([fieldName, fieldRules]) => {
            const field = form.querySelector(`[name="${fieldName}"]`);
            if (!field) return;
            
            const value = field.value.trim();
            let fieldError = '';
            
            // 必填验证
            if (fieldRules.required && !value) {
                fieldError = fieldRules.requiredMessage || '此字段为必填项';
            }
            // 最小长度验证
            else if (fieldRules.minLength && value.length < fieldRules.minLength) {
                fieldError = fieldRules.minLengthMessage || 
                    `长度不能少于${fieldRules.minLength}个字符`;
            }
            // 最大长度验证
            else if (fieldRules.maxLength && value.length > fieldRules.maxLength) {
                fieldError = fieldRules.maxLengthMessage || 
                    `长度不能超过${fieldRules.maxLength}个字符`;
            }
            // 正则表达式验证
            else if (fieldRules.pattern && !fieldRules.pattern.test(value)) {
                fieldError = fieldRules.patternMessage || '格式不正确';
            }
            // 自定义验证
            else if (fieldRules.validator && typeof fieldRules.validator === 'function') {
                const validationResult = fieldRules.validator(value, form);
                if (validationResult !== true) {
                    fieldError = validationResult || '验证失败';
                }
            }
            
            // 显示错误信息
            this.showError(field, fieldError);
            
            if (fieldError) {
                isValid = false;
            }
        });
        
        return isValid;
    },
    
    // 显示错误信息
    showError: function(field, errorMessage) {
        // 移除之前的错误提示
        const existingError = field.parentElement.querySelector('.error-message');
        if (existingError) {
            field.parentElement.removeChild(existingError);
        }
        
        // 移除错误样式
        field.classList.remove('error');
        
        // 如果有错误信息，显示错误
        if (errorMessage) {
            const errorElement = document.createElement('div');
            errorElement.className = 'error-message';
            errorElement.textContent = errorMessage;
            
            field.classList.add('error');
            field.parentElement.appendChild(errorElement);
        }
    },
    
    // 清除表单错误
    clearErrors: function(formId) {
        const form = document.getElementById(formId);
        if (!form) return;
        
        const errorElements = form.querySelectorAll('.error-message');
        errorElements.forEach(el => el.remove());
        
        const errorFields = form.querySelectorAll('.error');
        errorFields.forEach(field => field.classList.remove('error'));
    }
};

// 页面加载完成后初始化UI
document.addEventListener('DOMContentLoaded', function() {
    UI.init();
    UI.highlightActiveNavItem();
});