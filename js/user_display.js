// 用户信息显示处理脚本
// 这个脚本用于在所有页面的导航栏中显示当前登录用户的信息
// 不使用额外的div嵌套，保持简洁

/**
 * 初始化用户信息显示
 * 在页面加载完成后调用，确保所有DOM元素都已加载
 */
function initializeUserInfo() {
    // 检查Auth对象是否存在
    if (typeof Auth === 'undefined') {
        console.error('Auth对象未定义，无法显示用户信息');
        return;
    }
    
    // 获取用户导航区域元素
    const userNav = document.getElementById('user-nav');
    if (!userNav) {
        console.error('未找到用户导航区域元素');
        return;
    }
    
    // 检查用户是否已登录
    if (Auth.isLoggedIn()) {
        try {
            // 获取用户信息
            const userInfo = Auth.getUserInfo();
            const username = userInfo?.username || userInfo?.full_name || '用户';
            
            // 设置基本样式，确保内容可见
            userNav.style.display = 'flex';
            userNav.style.alignItems = 'center';
            userNav.style.gap = '1rem';
            
            // 检查是否已经有用户名显示元素
            let usernameDisplay = userNav.querySelector('.username-display');
            
            // 如果不存在，创建一个新的用户名显示元素
            if (!usernameDisplay) {
                usernameDisplay = document.createElement('span');
                usernameDisplay.className = 'username-display';
                usernameDisplay.style.color = 'white';
                usernameDisplay.style.fontSize = '1rem';
                usernameDisplay.style.fontWeight = '600';
                
                // 将用户名显示元素添加到导航区域
                userNav.appendChild(usernameDisplay);
            }
            
            // 设置用户名文本
            usernameDisplay.textContent = `欢迎，${username}`;
            
            // 检查是否有退出按钮
            let logoutButton = document.getElementById('logout-btn');
            
            // 如果不存在，创建一个新的退出按钮
            if (!logoutButton) {
                logoutButton = document.createElement('button');
                logoutButton.id = 'logout-btn';
                logoutButton.className = 'btn-logout';
                logoutButton.innerHTML = '<i class="fas fa-sign-out-alt"></i> 退出';
                logoutButton.style.backgroundColor = '#d4a017';
                logoutButton.style.color = 'white';
                logoutButton.style.border = 'none';
                logoutButton.style.padding = '0.5rem 1rem';
                logoutButton.style.borderRadius = '8px';
                logoutButton.style.cursor = 'pointer';
                logoutButton.style.fontWeight = '500';
                logoutButton.style.transition = 'all 0.3s ease';
                
                // 添加悬停效果
                logoutButton.addEventListener('mouseover', function() {
                    this.style.backgroundColor = '#b38613';
                    this.style.transform = 'translateY(-2px)';
                });
                
                logoutButton.addEventListener('mouseout', function() {
                    this.style.backgroundColor = '#d4a017';
                    this.style.transform = 'translateY(0)';
                });
                
                // 添加点击事件 - 退出登录
                logoutButton.addEventListener('click', function() {
                    if (typeof Auth !== 'undefined' && typeof Auth.logout === 'function') {
                        Auth.logout();
                    } else {
                        // 如果Auth对象不存在或没有logout方法，直接跳转到登录页
                        window.location.href = 'login.html';
                    }
                });
                
                // 将退出按钮添加到导航区域
                userNav.appendChild(logoutButton);
            }
        } catch (error) {
            console.error('显示用户信息时出错:', error);
        }
    } else {
        // 用户未登录，清空用户导航区域
        userNav.innerHTML = '';
        
        // 可以选择添加登录链接
        const loginLink = document.createElement('a');
        loginLink.href = 'login.html';
        loginLink.textContent = '登录';
        loginLink.style.color = 'white';
        loginLink.style.textDecoration = 'none';
        loginLink.style.padding = '0.5rem 1rem';
        loginLink.style.borderRadius = '8px';
        loginLink.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
        
        userNav.appendChild(loginLink);
    }
}

// 在DOM加载完成后初始化用户信息显示
document.addEventListener('DOMContentLoaded', function() {
    // 稍微延迟执行，确保其他脚本已经加载完成
    setTimeout(initializeUserInfo, 100);
});