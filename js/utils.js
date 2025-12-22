/**
 * 公共工具模块
 * 包含通用的工具函数和配置
 */

// 全局配置
const API_BASE_URL = '/api/v1';

// 工具函数：显示错误信息
function showError(message) {
    const alert = document.createElement('div');
    alert.className = 'alert alert-danger alert-dismissible fade show';
    alert.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    document.body.prepend(alert);
    
    // 5秒后自动移除
    setTimeout(() => {
        alert.remove();
    }, 5000);
}

// 工具函数：显示成功信息
function showSuccess(message) {
    const alert = document.createElement('div');
    alert.className = 'alert alert-success alert-dismissible fade show';
    alert.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    document.body.prepend(alert);
    
    // 5秒后自动移除
    setTimeout(() => {
        alert.remove();
    }, 5000);
}

// 工具函数：显示加载动画
function showLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = '<div class="spinner-border text-primary" role="status"><span class="visually-hidden">加载中...</span></div>';
    }
}

// 工具函数：隐藏加载动画
function hideLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.innerHTML = '';
    }
}

// 工具函数：检查是否为空
function isEmpty(value) {
    return value === null || value === undefined || value === '';
}

// 工具函数：格式化日期
function formatDate(date, format = 'YYYY-MM-DD HH:mm:ss') {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    
    return format
        .replace('YYYY', year)
        .replace('MM', month)
        .replace('DD', day)
        .replace('HH', hours)
        .replace('mm', minutes)
        .replace('ss', seconds);
}

// 工具函数：生成随机ID
function generateId(prefix = '') {
    return `${prefix}${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// 工具函数：深拷贝对象
function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') {
        return obj;
    }
    
    if (obj instanceof Date) {
        return new Date(obj.getTime());
    }
    
    if (obj instanceof Array) {
        return obj.map(item => deepClone(item));
    }
    
    const clonedObj = {};
    for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
            clonedObj[key] = deepClone(obj[key]);
        }
    }
    
    return clonedObj;
}

// 工具函数：防抖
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

// 工具函数：节流
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// API请求封装
async function apiRequest(url, options = {}) {
    try {
        // 确保URL以API_BASE_URL开头
        let fullUrl = url;
        if (!url.startsWith('http')) {
            fullUrl = `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
        }
        
        // 默认请求头
        const defaultHeaders = {
            'Content-Type': 'application/json'
        };
        
        // 如果用户已登录，添加认证头
        if (typeof window.Auth !== 'undefined' && window.Auth.getToken) {
            const token = window.Auth.getToken();
            if (token) {
                defaultHeaders['Authorization'] = `Bearer ${token}`;
            }
        }
        
        // 合并选项
        const config = {
            ...options,
            headers: {
                ...defaultHeaders,
                ...options.headers
            }
        };
        
        // 发送请求
        const response = await fetch(fullUrl, config);
        
        // 处理响应
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `请求失败: ${response.status}`);
        }
        
        // 处理空响应
        if (response.status === 204) {
            return null;
        }
        
        return await response.json();
    } catch (error) {
        console.error('API请求错误:', error);
        throw error;
    }
}

// 导出工具函数和配置
const Utils = {
    API_BASE_URL,
    showError,
    showSuccess,
    showLoading,
    hideLoading,
    isEmpty,
    formatDate,
    generateId,
    deepClone,
    debounce,
    throttle,
    apiRequest
};

// 将工具函数挂载到window对象
window.Utils = Utils;

// 同时导出单个函数，保持向后兼容
window.showError = showError;
window.showSuccess = showSuccess;
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.apiRequest = apiRequest;