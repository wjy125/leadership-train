// 导航管理器 - 增强版，负责平台所有页面的统一导航管理
const NavManager = {
    // 定义平台模块结构（三层导航结构）
    moduleStructure: {
        '首页': {
            url: 'index.html',
            icon: 'fa-home',
            module: 'home',
            isTopLevel: true
        },
        '评估中心': {
            url: '#',
            icon: 'fa-shield-alt', // 统一使用盾牌图标
            module: 'assessment',
            isTopLevel: true,
            children: {
                '领导力评估': {
                    url: 'assessment.html',
                    icon: 'fa-shield-alt', // 统一使用盾牌图标
                    module: 'assessment'
                },
                '评估报告': {
                    url: 'reports.html',
                    icon: 'fa-file-alt',
                    module: 'reports'
                }
            }
        },
        '学习训练': {
            url: '#',
            icon: 'fa-shield-alt', // 统一使用盾牌图标
            module: 'resources',
            isTopLevel: true,
            children: {
                '通用案例库': {
                    url: 'cases.html',
                    icon: 'fa-folder-open',
                    module: 'cases'
                },
                'AI定制化案例生成器': {
                    url: 'ai_case_generator.html',
                    icon: 'fa-magic',
                    isNew: true,
                    module: 'ai'
                },
                '学习资源': {
                    url: 'leadership_model.html',
                    icon: 'fa-graduation-cap',
                    module: 'resources'
                }
            }
        },
        'AI助手': {
            url: 'ai_chat.html',
            icon: 'fa-robot',
            module: 'ai',
            isTopLevel: true
        },
        '用户中心': {
            url: 'user_center.html',
            icon: 'fa-user',
            module: 'user',
            isTopLevel: true
        }
    },

    // 初始化导航系统
    init: function() {
        this.initTopNavigation();
        this.initBreadcrumb();
        this.setupBackButton();
        this.setupUserNavigation();
        
        // 如果页面有侧边栏，初始化侧边栏导航
        if (document.querySelector('.sidebar')) {
            this.setupSidebarNavigation();
        }
        
        // 确保所有导航链接都能正确响应点击事件
        this.setupNavigationClickHandlers();
    },
    
    // 初始化面包屑导航
    // 参数：breadcrumbItems - 面包屑项目数组，例如 ['首页', '领导力评估']
    initBreadcrumb: function(breadcrumbItems) {
        // 如果传入了自定义面包屑项目，就使用它们
        if (breadcrumbItems && Array.isArray(breadcrumbItems)) {
            this.createBreadcrumb(breadcrumbItems);
        } else {
            // 否则根据当前URL自动生成面包屑
            this.generateBreadcrumbFromUrl();
        }
    },
    
    // 创建面包屑导航
    createBreadcrumb: function(items) {
        // 获取面包屑容器，如果不存在则创建一个
        let breadcrumbContainer = document.querySelector('.breadcrumb-container');
        if (!breadcrumbContainer) {
            // 面包屑容器不存在，创建一个并添加到页面
            return;
        }
        
        // 清空现有内容
        breadcrumbContainer.innerHTML = '';
        
        // 创建面包屑导航
        const breadcrumb = document.createElement('nav');
        breadcrumb.setAttribute('aria-label', 'breadcrumb');
        
        const ol = document.createElement('ol');
        ol.className = 'breadcrumb';
        
        // 添加面包屑项目
        items.forEach((item, index) => {
            const li = document.createElement('li');
            li.className = 'breadcrumb-item' + (index === items.length - 1 ? ' active' : '');
            
            if (index === items.length - 1) {
                li.setAttribute('aria-current', 'page');
                li.textContent = item;
            } else {
                const a = document.createElement('a');
                a.href = '#';
                a.textContent = item;
                li.appendChild(a);
            }
            
            ol.appendChild(li);
        });
        
        breadcrumb.appendChild(ol);
        breadcrumbContainer.appendChild(breadcrumb);
    },
    
    // 根据URL自动生成面包屑
    generateBreadcrumbFromUrl: function() {
        // 获取当前页面URL
        const currentUrl = window.location.pathname;
        const filename = currentUrl.split('/').pop();
        
        // 简单的映射，实际项目中应该更完善
        const breadcrumbMap = {
            'index.html': ['首页'],
            'assessment.html': ['首页', '评估中心', '领导力评估'],
            'reports.html': ['首页', '评估中心', '评估报告'],
            'user_center.html': ['首页', '用户中心']
        };
        
        // 根据文件名获取面包屑项目
        const breadcrumbItems = breadcrumbMap[filename] || ['首页'];
        
        // 创建面包屑
        this.createBreadcrumb(breadcrumbItems);
    },

    // 初始化顶部导航
    initTopNavigation: function() {
        // 检查是否需要动态生成导航
        const navbarMenu = document.querySelector('.navbar-menu');
        if (navbarMenu && navbarMenu.innerHTML.trim() === '') {
            // 动态生成导航菜单
            this.generateNavigationMenu(navbarMenu);
        }
        
        // 获取当前页面URL
        const currentUrl = window.location.pathname.split('/').pop() || 'index.html';
        
        // 高亮当前页面导航项
        this.updateActiveNavItem(currentUrl);
        
        // 初始化响应式导航行为
        this.initResponsiveBehavior();
    },

    // 动态生成导航菜单
    generateNavigationMenu: function(container) {
        const navList = document.createElement('ul');
        navList.className = 'navbar-nav me-auto mb-2 mb-lg-0';
        
        // 遍历模块结构，生成导航项
        for (const [moduleName, moduleConfig] of Object.entries(this.moduleStructure)) {
            if (moduleConfig.isTopLevel) {
                const navItem = document.createElement('li');
                navItem.className = 'nav-item';
                
                if (moduleConfig.children) {
                    // 有子菜单的导航项
            navItem.className = 'nav-item dropdown';
            
            const dropdownToggle = document.createElement('a');
            dropdownToggle.className = 'nav-link dropdown-toggle';
            dropdownToggle.href = moduleConfig.url;
            dropdownToggle.id = `${moduleName.replace(/\s+/g, '')}Dropdown`;
            dropdownToggle.setAttribute('data-bs-toggle', 'dropdown');
            dropdownToggle.setAttribute('aria-expanded', 'false');
            dropdownToggle.innerHTML = `<i class="fas ${moduleConfig.icon}"></i> ${moduleName}`;
            
            // 添加模块标识属性
            if (moduleConfig.module) {
                dropdownToggle.setAttribute('data-module', moduleConfig.module);
            }
                    
                    const dropdownMenu = document.createElement('ul');
                    dropdownMenu.className = 'dropdown-menu';
                    dropdownMenu.setAttribute('aria-labelledby', dropdownToggle.id);
                    
                    // 添加子菜单项
                    for (const [childName, childConfig] of Object.entries(moduleConfig.children)) {
                        const childItem = document.createElement('li');
                        const childLink = document.createElement('a');
                        childLink.className = 'dropdown-item';
                        childLink.href = childConfig.url;
                        childLink.innerHTML = `<i class="fas ${childConfig.icon}"></i> ${childName}`;
                        
                        // 添加模块标识属性
                        if (childConfig.module) {
                            childLink.setAttribute('data-module', childConfig.module);
                        }
                        
                        if (childConfig.isNew) {
                            const newBadge = document.createElement('span');
                            newBadge.className = 'badge bg-primary ms-2';
                            newBadge.textContent = '新';
                            childLink.appendChild(newBadge);
                        }
                        
                        childItem.appendChild(childLink);
                        dropdownMenu.appendChild(childItem);
                    }
                    
                    navItem.appendChild(dropdownToggle);
                    navItem.appendChild(dropdownMenu);
                } else {
                    // 普通导航项
                    const navLink = document.createElement('a');
                    navLink.className = 'nav-link';
                    navLink.href = moduleConfig.url;
                    navLink.innerHTML = `<i class="fas ${moduleConfig.icon}"></i> ${moduleName}`;
                    
                    // 添加模块标识属性
                    if (moduleConfig.module) {
                        navLink.setAttribute('data-module', moduleConfig.module);
                    }
                    
                    navItem.appendChild(navLink);
                }
                
                navList.appendChild(navItem);
            }
        }
        
        container.appendChild(navList);
    },

    // 更新当前活动导航项
    updateActiveNavItem: function(currentUrl) {
        // 移除所有活动状态
        document.querySelectorAll('.nav-link, .dropdown-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // 查找并高亮当前页面导航项
        document.querySelectorAll('a[href="' + currentUrl + '"]').forEach(link => {
            link.classList.add('active');
            
            // 同时高亮父级下拉菜单
            const parentDropdown = link.closest('.dropdown');
            if (parentDropdown) {
                const dropdownToggle = parentDropdown.querySelector('.dropdown-toggle');
                if (dropdownToggle) {
                    dropdownToggle.classList.add('active');
                }
            }
        });
    },

    // 初始化响应式行为
    initResponsiveBehavior: function() {
        // 响应式导航栏折叠功能已由Bootstrap处理
        // 添加其他自定义响应式导航行为
        const navbarToggler = document.querySelector('.navbar-toggler');
        const navbarMenu = document.querySelector('.navbar-menu');
        
        if (navbarToggler && navbarMenu) {
            navbarToggler.addEventListener('click', function() {
                navbarMenu.classList.toggle('show');
            });
        }
    },
    
    // 设置导航点击处理程序
    setupNavigationClickHandlers: function() {
        // 为所有导航链接添加点击处理
        document.querySelectorAll('.nav-link, .dropdown-item').forEach(link => {
            // 排除下拉菜单切换按钮
            if (!link.classList.contains('dropdown-toggle')) {
                // 确保链接有正确的href属性
                if (link.getAttribute('href') && link.getAttribute('href') !== '#') {
                    link.addEventListener('click', function(e) {
                        // 正常的页面跳转不需要阻止默认行为
                        // 但如果有特殊处理逻辑可以在这里添加
                        console.log('Navigating to:', this.getAttribute('href'));
                    });
                }
            }
        });
    },

    // 生成面包屑导航
    generateBreadcrumb: function(currentPageName) {
        const breadcrumbContainer = document.querySelector('.breadcrumb');
        if (!breadcrumbContainer) return;
        
        // 获取当前页面URL
        const currentUrl = window.location.pathname.split('/').pop() || 'index.html';
        
        // 查找当前页面在模块结构中的位置
        const breadcrumbPath = this.findBreadcrumbPath(currentUrl);
        
        // 清空现有面包屑项
        breadcrumbContainer.innerHTML = '';
        
        // 添加面包屑项
        breadcrumbPath.forEach((item, index) => {
            const li = document.createElement('li');
            li.className = `breadcrumb-item ${index === breadcrumbPath.length - 1 ? 'active' : ''}`;
            
            if (index < breadcrumbPath.length - 1) {
                const a = document.createElement('a');
                a.href = item.url;
                a.textContent = item.name;
                li.appendChild(a);
            } else {
                li.textContent = item.name;
                li.setAttribute('aria-current', 'page');
            }
            
            breadcrumbContainer.appendChild(li);
        });
    },

    // 查找面包屑路径
    findBreadcrumbPath: function(targetUrl) {
        const path = [{ name: '首页', url: 'index.html' }];
        
        // 检查是否是首页
        if (targetUrl === 'index.html' || targetUrl === '') {
            return path;
        }
        
        // 在模块结构中查找目标URL
        for (const [moduleName, moduleConfig] of Object.entries(this.moduleStructure)) {
            if (moduleConfig.url === targetUrl) {
                // 找到一级模块
                path.push({ name: moduleName, url: targetUrl });
                return path;
            } else if (moduleConfig.children) {
                // 查找子模块
                for (const [childName, childConfig] of Object.entries(moduleConfig.children)) {
                    if (childConfig.url === targetUrl) {
                        // 找到二级模块
                        path.push({ name: moduleName, url: moduleConfig.url });
                        path.push({ name: childName, url: targetUrl });
                        return path;
                    }
                }
            }
        }
        
        // 未找到匹配项，返回默认路径
        return path;
    },

    // 设置返回按钮
    setupBackButton: function() {
        const backButton = document.querySelector('.back-button');
        if (backButton) {
            backButton.addEventListener('click', () => {
                this.goBack();
            });
        } else {
            // 如果没有返回按钮，尝试创建一个
            this.createBackButton();
        }
    },

    // 创建返回按钮
    createBackButton: function() {
        const container = document.querySelector('.container');
        if (!container) return;
        
        // 检查是否已经有返回按钮容器
        let backButtonContainer = container.querySelector('.mb-3');
        if (!backButtonContainer) {
            backButtonContainer = document.createElement('div');
            backButtonContainer.className = 'mb-3';
            
            // 插入到container的第一个子元素前
            if (container.firstChild) {
                container.insertBefore(backButtonContainer, container.firstChild);
            } else {
                container.appendChild(backButtonContainer);
            }
        }
        
        // 创建返回按钮
        const backButton = document.createElement('button');
        backButton.className = 'btn btn-outline-secondary back-button';
        backButton.innerHTML = '<i class="fas fa-arrow-left mr-2"></i>返回上一页';
        backButton.addEventListener('click', () => {
            this.goBack();
        });
        
        backButtonContainer.appendChild(backButton);
    },

    // 页面返回功能
    goBack: function() {
        // 检查是否有历史记录可返回
        if (window.history.length > 1) {
            window.history.back();
        } else {
            // 如果没有历史记录，默认返回首页
            window.location.href = 'index.html';
        }
    },

    // 设置用户导航
    setupUserNavigation: function() {
        const userNav = document.getElementById('user-nav');
        if (!userNav) return;
        
        // 检查用户是否登录
        if (Auth.isLoggedIn()) {
            // 用户已登录，显示用户头像和下拉菜单
            userNav.innerHTML = `
                <div class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" id="userDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                        <i class="fas fa-user-circle mr-1"></i> ${Auth.getUserInfo() ? Auth.getUserInfo().username : '用户'}
                    </a>
                    <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="userDropdown">
                        <li><a class="dropdown-item" href="user_center.html"><i class="fas fa-user"></i> 个人中心</a></li>
                        ${Auth.hasRole('admin') ? '<li><a class="dropdown-item" href="admin_dashboard.html"><i class="fas fa-cog"></i> 管理控制台</a></li>' : ''}
                        <li><hr class="dropdown-divider"></li>
                        <li><a class="dropdown-item" href="#" id="logout-btn"><i class="fas fa-sign-out-alt"></i> 退出登录</a></li>
                    </ul>
                </div>
            `;
            
            // 添加退出登录事件监听
            document.getElementById('logout-btn').addEventListener('click', (e) => {
                e.preventDefault();
                Auth.logout();
            });
        } else {
            // 用户未登录，显示登录注册链接
            userNav.innerHTML = `
                <a href="login_simple.html" class="nav-link">
                    <i class="fas fa-sign-in-alt mr-1"></i> 登录
                </a>
                <a href="register.html" class="nav-link">
                    <i class="fas fa-user-plus mr-1"></i> 注册
                </a>
            `;
        }
    },

    // 设置侧边栏导航
    setupSidebarNavigation: function() {
        // 初始化侧边栏交互
        const sidebarToggle = document.querySelector('.sidebar-toggle');
        const sidebar = document.querySelector('.sidebar');
        const mainContent = document.querySelector('.main-content');
        
        if (sidebarToggle && sidebar && mainContent) {
            sidebarToggle.addEventListener('click', function() {
                sidebar.classList.toggle('collapsed');
                mainContent.classList.toggle('expanded');
            });
        }
        
        // 高亮当前侧边栏项
        const currentUrl = window.location.pathname.split('/').pop() || 'index.html';
        
        // 处理带锚点的URL（如用户中心内部导航）
        const currentPath = currentUrl.split('#')[0];
        const currentAnchor = currentUrl.split('#')[1];
        
        // 高亮侧边栏中的导航项
        const sidebarLinks = document.querySelectorAll('.sidebar-nav a');
        sidebarLinks.forEach(link => {
            const href = link.getAttribute('href');
            const linkPath = href.split('#')[0];
            const linkAnchor = href.split('#')[1];
            
            // 如果是当前页面的锚点链接，或者是当前页面
            if ((linkPath === currentPath && linkAnchor === currentAnchor) || linkPath === currentUrl) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    },

    // 模块跳转功能
    navigateTo: function(moduleName) {
        // 查找模块URL
        const moduleUrl = this.findModuleUrl(moduleName);
        if (moduleUrl) {
            window.location.href = moduleUrl;
        }
    },

    // 查找模块URL
    findModuleUrl: function(moduleName) {
        // 查找一级模块
        if (this.moduleStructure[moduleName]) {
            return this.moduleStructure[moduleName].url;
        }
        
        // 查找二级模块
        for (const moduleConfig of Object.values(this.moduleStructure)) {
            if (moduleConfig.children && moduleConfig.children[moduleName]) {
                return moduleConfig.children[moduleName].url;
            }
        }
        
        return null;
    },

    // 更新整个导航状态
    updateNavigation: function() {
        const currentUrl = window.location.pathname.split('/').pop() || 'index.html';
        this.updateActiveNavItem(currentUrl);
        this.generateBreadcrumb();
        this.setupUserNavigation();
    }
};

// 导出导航管理器（用于模块化导入）
// 注意：使用全局的Auth对象，而不是在本地定义
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { NavManager };
} else if (typeof window !== 'undefined') {
    window.NavManager = NavManager;
}