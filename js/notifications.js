// notifications.js - 处理通知按钮和统计卡片的点击事件

/**
 * 初始化通知按钮和统计卡片
 * 这个函数会在页面加载完成后自动执行
 */
function initNotificationsAndStats() {
    // 初始化通知按钮
    initNotificationButton();
    
    // 初始化统计卡片点击事件
    initStatsCardClickEvents();
}

/**
 * 初始化通知按钮
 * 功能：点击通知按钮时显示/隐藏通知下拉框
 */
function initNotificationButton() {
    const notificationBtn = document.querySelector('.notification-btn');
    
    if (notificationBtn) {
        notificationBtn.addEventListener('click', function(e) {
            e.stopPropagation(); // 防止冒泡到document
            
            // 切换通知下拉框显示状态
            toggleNotificationDropdown();
        });
    }
}

/**
 * 切换通知下拉框的显示/隐藏状态
 */
function toggleNotificationDropdown() {
    const notificationBtn = document.querySelector('.notification-btn');
    if (!notificationBtn) return;
    
    // 检查是否已存在下拉框
    const existingDropdown = document.querySelector('.notification-dropdown');
    if (existingDropdown) {
        existingDropdown.remove(); // 如果已经存在，就移除它（关闭）
    } else {
        createNotificationDropdown(); // 如果不存在，就创建一个（打开）
    }
}

/**
 * 创建通知下拉框
 * 功能：动态生成通知列表并添加到页面中
 */
function createNotificationDropdown() {
    const notificationBtn = document.querySelector('.notification-btn');
    if (!notificationBtn) return;
    
    // 创建下拉框元素
    const dropdown = document.createElement('div');
    dropdown.className = 'notification-dropdown';
    
    // 设置下拉框样式
    dropdown.style.position = 'absolute';
    dropdown.style.top = '100%';
    dropdown.style.right = '0';
    dropdown.style.marginTop = '5px';
    dropdown.style.width = '300px';
    dropdown.style.backgroundColor = 'white';
    dropdown.style.borderRadius = '4px';
    dropdown.style.boxShadow = '0 2px 10px rgba(0,0,0,0.1)';
    dropdown.style.zIndex = '1000';
    dropdown.style.maxHeight = '400px';
    dropdown.style.overflowY = 'auto';
    
    // 添加下拉框头部
    const dropdownHeader = document.createElement('div');
    dropdownHeader.style.padding = '10px 15px';
    dropdownHeader.style.borderBottom = '1px solid #eee';
    dropdownHeader.style.fontWeight = 'bold';
    dropdownHeader.textContent = '通知';
    dropdown.appendChild(dropdownHeader);
    
    // 添加通知列表（模拟数据）
    const notifications = [
        { id: 1, content: '新用户注册: 张三', time: '10分钟前', type: 'user' },
        { id: 2, content: '用户李四完成了领导力评估', time: '30分钟前', type: 'assessment' },
        { id: 3, content: '系统维护通知: 今晚22:00-23:00', time: '2小时前', type: 'system' },
        { id: 4, content: '用户王五完成了案例训练《危机决策》', time: '3小时前', type: 'case' },
        { id: 5, content: '管理员登录提醒', time: '昨天', type: 'security' }
    ];
    
    // 为每个通知创建元素
    notifications.forEach(notification => {
        const notificationItem = document.createElement('div');
        notificationItem.className = 'notification-item';
        
        // 设置通知项样式
        notificationItem.style.padding = '10px 15px';
        notificationItem.style.borderBottom = '1px solid #eee';
        notificationItem.style.cursor = 'pointer';
        notificationItem.style.transition = 'background-color 0.2s';
        
        // 悬停效果
        notificationItem.addEventListener('mouseenter', function() {
            this.style.backgroundColor = '#f5f5f5';
        });
        
        notificationItem.addEventListener('mouseleave', function() {
            this.style.backgroundColor = 'white';
        });
        
        // 点击效果
        notificationItem.addEventListener('click', function() {
            console.log(`查看通知: ${notification.id}`);
            // 在实际应用中，这里应该标记通知为已读并显示通知详情
            showSuccessMessage(`已查看通知: ${notification.content}`);
        });
        
        // 设置通知内容
        notificationItem.innerHTML = `
            <p style="margin: 0 0 5px 0; font-size: 14px;">${notification.content}</p>
            <p style="margin: 0; font-size: 12px; color: #999;">${notification.time}</p>
        `;
        
        dropdown.appendChild(notificationItem);
    });
    
    // 添加查看全部按钮
    const viewAllButton = document.createElement('div');
    
    // 设置按钮样式
    viewAllButton.style.padding = '10px 15px';
    viewAllButton.style.textAlign = 'center';
    viewAllButton.style.backgroundColor = '#f8f9fa';
    viewAllButton.style.color = '#007bff';
    viewAllButton.style.cursor = 'pointer';
    viewAllButton.style.borderTop = '1px solid #eee';
    viewAllButton.style.fontSize = '14px';
    viewAllButton.textContent = '查看全部通知';
    
    // 点击事件
    viewAllButton.addEventListener('click', function() {
        console.log('查看全部通知');
        // 在实际应用中，这里应该跳转到通知列表页面
        showSuccessMessage('跳转到通知列表页面');
    });
    
    dropdown.appendChild(viewAllButton);
    
    // 将下拉框添加到按钮的父元素中
    notificationBtn.parentNode.appendChild(dropdown);
    
    // 点击页面其他地方关闭下拉框
    setTimeout(() => {
        const handleClickOutside = function(event) {
            // 确保点击的不是通知按钮或下拉框本身
            if (!notificationBtn.contains(event.target) && 
                !dropdown.contains(event.target)) {
                dropdown.remove();
                document.removeEventListener('click', handleClickOutside);
            }
        };
        document.addEventListener('click', handleClickOutside);
    }, 0);
}

/**
 * 初始化统计卡片点击事件
 * 功能：为所有统计卡片添加点击事件，点击后显示相应的提示信息
 */
function initStatsCardClickEvents() {
    const statCards = document.querySelectorAll('.stat-card');
    
    statCards.forEach(card => {
        // 添加点击事件
        card.addEventListener('click', function() {
            // 获取卡片标题
            const cardTitle = this.querySelector('.stat-title');
            const title = cardTitle ? cardTitle.textContent : '统计卡片';
            
            // 根据不同的卡片标题执行不同的操作
            console.log(`点击统计卡片: ${title}`);
            
            // 模拟跳转到相应的详情页面
            switch(title.trim()) {
                case '注册用户':
                    showSuccessMessage('跳转到用户管理页面');
                    // 在实际应用中，这里应该跳转到用户管理页面
                    // window.location.href = 'admin_users.html';
                    break;
                case '已完成评估':
                    showSuccessMessage('跳转到评估记录页面');
                    // 在实际应用中，这里应该跳转到评估记录页面
                    // window.location.href = 'admin_assessments.html';
                    break;
                case '训练案例':
                    showSuccessMessage('跳转到案例管理页面');
                    // 在实际应用中，这里应该跳转到案例管理页面
                    // window.location.href = 'admin_cases.html';
                    break;
                case '评估题目':
                    showSuccessMessage('跳转到题目管理页面');
                    // 在实际应用中，这里应该跳转到题目管理页面
                    // window.location.href = 'admin_questions.html';
                    break;
                default:
                    showSuccessMessage(`查看${title}详情`);
            }
        });
        
        // 添加悬停效果
        card.style.cursor = 'pointer';
        card.style.transition = 'transform 0.2s, box-shadow 0.2s';
        
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
            this.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
            this.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)';
        });
    });
}

/**
 * 显示成功消息
 * @param {string} message - 消息内容
 */
function showSuccessMessage(message) {
    // 检查是否已存在消息元素
    let messageElement = document.querySelector('.success-message');
    
    if (!messageElement) {
        // 创建消息元素
        messageElement = document.createElement('div');
        messageElement.className = 'alert alert-success success-message';
        
        // 设置消息样式
        messageElement.style.position = 'fixed';
        messageElement.style.top = '20px';
        messageElement.style.right = '20px';
        messageElement.style.zIndex = '2000';
        messageElement.style.minWidth = '300px';
        messageElement.style.animation = 'slideInRight 0.3s ease forwards';
        messageElement.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
        messageElement.style.backgroundColor = '#4CAF50';
        messageElement.style.color = 'white';
        messageElement.style.padding = '12px 20px';
        messageElement.style.borderRadius = '4px';
        messageElement.style.border = 'none';
        
        // 添加到body
        document.body.appendChild(messageElement);
    }
    
    // 设置消息内容
    messageElement.textContent = message;
    
    // 显示消息
    messageElement.style.display = 'block';
    
    // 3秒后自动隐藏
    setTimeout(() => {
        messageElement.style.opacity = '0';
        messageElement.style.transition = 'opacity 0.3s ease';
        setTimeout(() => {
            messageElement.style.display = 'none';
        }, 300);
    }, 3000);
}

// 在页面加载完成后初始化功能
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNotificationsAndStats);
} else {
    // 如果DOM已经加载完成，直接初始化
    initNotificationsAndStats();
}