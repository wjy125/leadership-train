/**
 * 统一的认证管理模块
 * 处理用户登录、注销、状态检查等功能
 */

// 全局Auth对象
const Auth = {
    // 检查用户是否已登录
    isLoggedIn: function() {
        return localStorage.getItem('userToken') !== null || document.cookie.includes('userToken');
    },
    
    // 获取当前登录用户信息
    getUserInfo: function() {
        let userInfo = localStorage.getItem('userInfo');
        if (!userInfo) {
            // 尝试从cookie中获取
            const cookieMatch = document.cookie.match(/userInfo=([^;]+)/);
            if (cookieMatch) {
                userInfo = decodeURIComponent(cookieMatch[1]);
            }
        }
        return userInfo ? JSON.parse(userInfo) : null;
    },
    
    // 获取用户Token
    getToken: function() {
        let token = localStorage.getItem('userToken');
        if (!token) {
            // 尝试从cookie中获取
            const cookieMatch = document.cookie.match(/userToken=([^;]+)/);
            if (cookieMatch) {
                token = cookieMatch[1];
            }
        }
        return token;
    },
    
    // 登录函数
    login: async function(username, password, rememberMe = false) {
        try {
            // 检查是否在开发环境中运行
            const isDevelopment = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
            
            let data;
            
            // 在开发环境下完全使用模拟数据，不调用实际API
            if (isDevelopment) {
                console.log('开发环境，使用模拟登录数据');
                
                // 模拟网络延迟
                await new Promise(resolve => setTimeout(resolve, 800));
                
                // 模拟登录逻辑
                if ((username === 'admin' && password === 'admin123') ||
                    (username === 'test' && password === 'test123') ||
                    (username === 'student' && password === 'student123') ||
                    (username === 'wjy0807' && password === 'wjy0807')) {
                    
                    // 根据用户名设置用户信息
                    let userRole = 'user';
                    if (username === 'admin') {
                        userRole = 'admin';
                    } else if (username === 'teacher') {
                        userRole = 'teacher';
                    } else if (username === 'wjy0807' || username === 'student') {
                        userRole = 'student';
                    }
                    
                    data = {
                        success: true,
                        token: `mock_jwt_token_${username}_${Date.now()}`,
                        user_info: {
                            id: username === 'admin' ? 'admin001' : `user_${Date.now()}`,
                            username: username,
                            role: userRole,
                            permissions: userRole === 'admin' ? ['all'] : ['basic']
                        }
                    };
                } else {
                    // 模拟登录失败
                    data = {
                        success: false,
                        message: '用户名或密码错误'
                    };
                }
            } else {
                // 生产环境下调用实际API - 在真实环境中启用
                try {
                    const response = await fetch('/api/v1/auth/login', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ username, password })
                    });
                    
                    // 检查响应状态
                    if (!response.ok) {
                        throw new Error(`HTTP错误! 状态码: ${response.status}`);
                    }
                    
                    // 尝试解析JSON响应
                    try {
                        data = await response.json();
                    } catch (jsonError) {
                        console.error('JSON解析错误:', jsonError);
                        throw new Error('服务器返回了无效的JSON响应');
                    }
                } catch (apiError) {
                    console.error('API调用错误:', apiError);
                    throw new Error('登录请求失败，请检查网络连接或稍后再试');
                }
            }
            
            if (data.success) {
                // 存储用户信息
                const token = data.token;
                const userInfo = data.user_info;
                
                localStorage.setItem('userToken', token);
                localStorage.setItem('userInfo', JSON.stringify(userInfo));
                
                // 如果是管理员，也存储管理员特定的信息
                if (userInfo.role === 'admin') {
                    localStorage.setItem('admin_token', token);
                    localStorage.setItem('admin_user', JSON.stringify(userInfo));
                }
                
                // 如果选择记住我，可以使用更长时间的存储
                if (rememberMe) {
                    // 设置cookie，有效期7天
                    const expireDays = 7;
                    const date = new Date();
                    date.setTime(date.getTime() + (expireDays * 24 * 60 * 60 * 1000));
                    document.cookie = `userToken=${token}; expires=${date.toUTCString()}; path=/`;
                    document.cookie = `userInfo=${encodeURIComponent(JSON.stringify(userInfo))}; expires=${date.toUTCString()}; path=/`;
                    
                    // 如果是管理员，也设置管理员特定的cookie
                    if (userInfo.role === 'admin') {
                        document.cookie = `admin_token=${token}; expires=${date.toUTCString()}; path=/`;
                        document.cookie = `admin_user=${encodeURIComponent(JSON.stringify(userInfo))}; expires=${date.toUTCString()}; path=/`;
                    }
                }
                
                return { success: true, token, userInfo };
            } else {
                throw new Error(data.message || '登录失败');
            }
        } catch (error) {
            console.error('登录错误:', error);
            throw error;
        }
    },
    
    // 登出函数 - 改进版，增加确认参数和回调
    logout: function(options = {}) {
        // 默认参数
        const defaults = {
            confirm: true, // 是否显示确认对话框
            confirmMessage: '确定要退出登录吗？', // 确认消息
            redirect: true, // 是否自动跳转
            redirectUrl: 'login.html', // 跳转地址
            adminMode: false, // 是否是管理员模式
            onConfirm: null // 确认后的回调函数
        };
        
        // 合并参数
        const settings = { ...defaults, ...options };
        
        // 如果需要确认
        if (settings.confirm) {
            if (!confirm(settings.confirmMessage)) {
                return false; // 用户取消
            }
        }
        
        // 清除localStorage
        localStorage.removeItem('userToken');
        localStorage.removeItem('userInfo');
        localStorage.removeItem('token'); // 兼容旧版存储
        localStorage.removeItem('user'); // 兼容旧版存储
        
        // 如果是管理员模式，清除管理员特定的存储
        if (settings.adminMode) {
            localStorage.removeItem('admin_token');
            localStorage.removeItem('admin_user');
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminInfo');
        }
        
        // 清除cookie
        document.cookie = 'userToken=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        document.cookie = 'userInfo=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        document.cookie = 'user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        
        // 如果有确认后的回调函数
        if (typeof settings.onConfirm === 'function') {
            settings.onConfirm();
        }
        
        // 显示系统已退出的确认提示
        const showLogoutConfirmation = () => {
            // 创建一个临时提示元素
            const logoutMessage = document.createElement('div');
            logoutMessage.className = 'logout-confirmation';
            logoutMessage.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background-color: #28a745;
                color: white;
                padding: 20px 40px;
                border-radius: 8px;
                z-index: 9999;
                font-size: 16px;
                text-align: center;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                animation: fadeInOut 2s ease-in-out;
            `;
            logoutMessage.textContent = '您已成功退出系统';
            
            // 添加动画样式
            const style = document.createElement('style');
            style.textContent = `
                @keyframes fadeInOut {
                    0% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
                    20% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                    80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                    100% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
                }
            `;
            document.head.appendChild(style);
            
            document.body.appendChild(logoutMessage);
            
            // 2秒后移除提示
            setTimeout(() => {
                logoutMessage.remove();
                style.remove();
                
                // 延迟跳转，让用户看到退出成功的提示
                if (settings.redirect) {
                    window.location.href = settings.redirectUrl;
                }
            }, 2000);
        };
        
        // 先显示确认提示，然后再跳转
        showLogoutConfirmation();
        
        return true;
    },
    
    // 检查用户是否有特定角色
    hasRole: function(role) {
        const user = this.getUserInfo();
        return user && user.role && user.role === role;
    },
    
    // 检查用户是否有特定权限
    hasPermission: function(permission) {
        const user = this.getUserInfo();
        return user && user.permissions && user.permissions.includes(permission);
    },
    
    // 获取当前用户名（为了兼容旧代码）
    getCurrentUsername: function() {
        const user = this.getUserInfo();
        return user && user.username ? user.username : '用户';
    }
};

// 将Auth对象绑定到window上，使其在全局范围内可访问
window.Auth = Auth;

// 设置加载完成标志
window.Auth.isLoaded = true;