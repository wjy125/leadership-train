/**
 * 领导力评估平台UI交互逻辑文件
 * 包含前端界面的所有交互功能
 */

// 引入Assessment类
// 在HTML文件中已通过script标签引入，这里不再重复引入

// DOM加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 初始化密码显示切换功能
    initPasswordToggle();
    
    // 初始化密码强度指示器
    initPasswordStrength();
    
    // 初始化侧边栏切换功能
    initSidebarToggle();
    
    // 初始化模态框功能
    initModals();
    
    // 初始化表单验证
    initFormValidation();
    
    // 初始化滚动动画
    initScrollAnimations();
    
    // 检查登录状态并更新导航栏
    checkLoginStatus();
    
    // 如果是评估页面，初始化评估功能
    if (document.getElementById('assessment-container')) {
        initAssessment();
    }
    
    // 如果是仪表盘页面，初始化仪表盘功能
    if (document.getElementById('dashboard-container')) {
        initDashboard();
    }
    
    // 如果是案例页面，初始化案例功能
    if (document.getElementById('cases-container')) {
        initCases();
    }
    
    // 如果是报告页面，初始化报告功能
    if (document.getElementById('reports-container')) {
        initReports();
    }
    
    // 如果是管理员页面，初始化管理员功能
    if (document.querySelector('.admin-page')) {
        initAdmin();
    }
});

/**
 * 检查用户登录状态并更新导航栏
 */
function checkLoginStatus() {
    // 首先确保Auth对象存在
    if (typeof Auth === 'undefined') {
        console.error('Auth对象未定义，请检查auth.js文件是否正确引入');
        return;
    }
    
    // 获取导航元素 - 使用正确的文件名和选择器
    const loginLink = document.querySelector('a[href="login.html"]');
    const registerLink = document.querySelector('a[href="register.html"]');
    const userCenterLink = document.querySelector('a[href="user_center.html"]');
    const navbarMenu = document.querySelector('.navbar-menu');
    const userNav = document.getElementById('user-nav') || document.querySelector('.user-nav');
    
    // 查找或创建登出按钮 - 使用正确的ID
    let logoutButton = document.getElementById('logout-btn');
    
    // 如果用户已登录
    if (Auth.isLoggedIn()) {
        try {
            const userInfo = Auth.getUserInfo();
            const username = userInfo?.username || userInfo?.full_name || '用户';
            
            // 隐藏登录和注册链接
            if (loginLink) loginLink.style.display = 'none';
            if (registerLink) registerLink.style.display = 'none';
            
            // 显示用户中心链接
            if (userCenterLink) userCenterLink.style.display = '';
            
            // 更新用户信息显示（如果有user-nav元素）
            if (userNav) {
                // 检查是否有现有的用户名元素
                const existingUsername = userNav.querySelector('#current-username');
                if (existingUsername) {
                    // 如果有，只更新文本内容，不覆盖整个结构
                    existingUsername.textContent = username;
                }
                
                // 检查是否有现有的角色元素
                const existingRole = userNav.querySelector('#current-role');
                if (existingRole && userInfo) {
                    // 根据角色显示对应的中文名称
                    let roleText = '用户';
                    if (userInfo.role === 'admin') {
                        roleText = '管理员';
                    } else if (userInfo.role === 'teacher') {
                        roleText = '教员';
                    } else if (userInfo.role === 'student' || userInfo.role === 'user') {
                        roleText = '学员';
                    }
                    existingRole.textContent = roleText;
                }
            }
            
            // 确保登出按钮存在并且有事件监听
            if (logoutButton) {
                // 确保登出按钮有事件监听
                if (!logoutButton.dataset.eventBound) {
                    logoutButton.addEventListener('click', function(e) {
                        e.preventDefault();
                        handleLogout();
                    });
                    logoutButton.dataset.eventBound = 'true';
                }
            } else if (navbarMenu) {
                // 如果没有登出按钮，则提示创建
                console.warn('未找到登出按钮，请在HTML中添加 <button class="btn-logout" id="logout-btn"> 元素');
            }
        } catch (error) {
            console.error('更新导航栏失败:', error);
        }
    } else {
        // 用户未登录，显示登录和注册链接，隐藏用户中心和登出按钮
        if (loginLink) loginLink.style.display = '';
        if (registerLink) registerLink.style.display = '';
        if (userCenterLink) userCenterLink.style.display = 'none';
        if (logoutButton) logoutButton.style.display = 'none';
        
        // 不要清空用户导航区域，只更新用户名和角色
        if (userNav) {
            const existingUsername = userNav.querySelector('#current-username');
            if (existingUsername) {
                existingUsername.textContent = '用户';
            }
            
            const existingRole = userNav.querySelector('#current-role');
            if (existingRole) {
                existingRole.textContent = '（身份信息加载中...）';
            }
        }
    }
}

/**
 * 处理登出逻辑
 */
function handleLogout() {
    // 创建确认模态框
    const confirmModal = document.createElement('div');
    confirmModal.id = 'confirm-logout-modal';
    confirmModal.className = 'modal fade show';
    confirmModal.style.display = 'block';
    confirmModal.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
    confirmModal.style.position = 'fixed';
    confirmModal.style.top = '0';
    confirmModal.style.left = '0';
    confirmModal.style.width = '100%';
    confirmModal.style.height = '100%';
    confirmModal.style.zIndex = '1050';
    confirmModal.style.display = 'flex';
    confirmModal.style.alignItems = 'center';
    confirmModal.style.justifyContent = 'center';
    
    confirmModal.innerHTML = `
        <div class="modal-dialog" role="document">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">确认退出</h5>
                    <button type="button" class="close" id="close-logout-modal">
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>
                <div class="modal-body">
                    <p>确定要退出登录吗？</p>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" id="cancel-logout">取消</button>
                    <button type="button" class="btn btn-primary" id="confirm-logout">确认退出</button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(confirmModal);
    document.body.style.overflow = 'hidden';
    
    // 模态框关闭功能
    document.getElementById('close-logout-modal').addEventListener('click', function() {
        confirmModal.remove();
        document.body.style.overflow = '';
    });
    
    document.getElementById('cancel-logout').addEventListener('click', function() {
        confirmModal.remove();
        document.body.style.overflow = '';
    });
    
    // 点击模态框外部关闭
    confirmModal.addEventListener('click', function(e) {
        if (e.target === this) {
            this.remove();
            document.body.style.overflow = '';
        }
    });
    
    // 确认退出
    const confirmLogoutBtn = document.getElementById('confirm-logout');
    confirmLogoutBtn.addEventListener('click', function() {
        try {
            // 调用统一的Auth.logout方法
            Auth.logout();
        } catch (error) {
            console.error('登出失败:', error);
            // 即使出错，也清除本地存储并跳转
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('userToken');
            localStorage.removeItem('userInfo');
            window.location.href = 'login.html';
        }
    });
}

/**
 * 初始化滚动动画
 */
function initScrollAnimations() {
    // 获取所有需要动画的元素
    const animatedElements = document.querySelectorAll('.fade-in-up, .fade-in, .slide-in-left, .slide-in-right');
    
    // 检查元素是否在视口中
    function isInViewport(element) {
        const rect = element.getBoundingClientRect();
        const windowHeight = window.innerHeight || document.documentElement.clientHeight;
        const windowWidth = window.innerWidth || document.documentElement.clientWidth;
        
        return (
            rect.top <= windowHeight * 0.8 &&
            rect.bottom >= 0 &&
            rect.left <= windowWidth * 0.8 &&
            rect.right >= 0
        );
    }
    
    // 显示元素动画
    function showElement(element) {
        element.classList.add('animate');
    }
    
    // 检查所有元素
    function checkElements() {
        animatedElements.forEach(element => {
            if (isInViewport(element) && !element.classList.contains('animate')) {
                showElement(element);
            }
        });
    }
    
    // 初始检查
    checkElements();
    
    // 滚动时检查
    window.addEventListener('scroll', checkElements);
    
    // 调整窗口大小时检查
    window.addEventListener('resize', checkElements);
}

/**
 * 初始化密码显示切换功能
 */
function initPasswordToggle() {
    const toggleButtons = document.querySelectorAll('.toggle-password');
    
    toggleButtons.forEach(button => {
        button.addEventListener('click', function() {
            const passwordInput = this.parentNode.querySelector('input');
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            // 切换图标
            const icon = this.querySelector('i');
            if (icon) {
                if (type === 'password') {
                    icon.classList.remove('fa-eye-slash');
                    icon.classList.add('fa-eye');
                } else {
                    icon.classList.remove('fa-eye');
                    icon.classList.add('fa-eye-slash');
                }
            }
        });
    });
}

/**
 * 初始化密码强度指示器
 */
function initPasswordStrength() {
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    
    passwordInputs.forEach(input => {
        input.addEventListener('input', function() {
            const password = this.value;
            const strengthIndicator = this.parentNode.querySelector('.password-strength');
            
            if (!strengthIndicator) return;
            
            // 重置样式
            strengthIndicator.className = 'password-strength';
            
            if (password.length === 0) {
                return;
            }
            
            // 简单的密码强度检测
            let score = 0;
            
            // 长度检查
            if (password.length >= 8) score++;
            if (password.length >= 12) score++;
            
            // 包含小写字母
            if (/[a-z]/.test(password)) score++;
            
            // 包含大写字母
            if (/[A-Z]/.test(password)) score++;
            
            // 包含数字
            if (/\d/.test(password)) score++;
            
            // 包含特殊字符
            if (/[^A-Za-z0-9]/.test(password)) score++;
            
            // 根据分数设置强度等级
            if (score <= 2) {
                strengthIndicator.classList.add('strength-weak');
                strengthIndicator.textContent = '弱';
            } else if (score <= 4) {
                strengthIndicator.classList.add('strength-medium');
                strengthIndicator.textContent = '中';
            } else {
                strengthIndicator.classList.add('strength-strong');
                strengthIndicator.textContent = '强';
            }
        });
    });
}

/**
 * 初始化侧边栏切换功能
 */
function initSidebarToggle() {
    const sidebar = document.querySelector('.sidebar');
    const toggleButton = document.querySelector('.sidebar-toggle');
    const mainContent = document.querySelector('.main-content');
    
    if (!sidebar || !toggleButton || !mainContent) return;
    
    toggleButton.addEventListener('click', function() {
        sidebar.classList.toggle('collapsed');
        mainContent.classList.toggle('expanded');
    });
}

/**
 * 初始化模态框功能
 */
function initModals() {
    const modalButtons = document.querySelectorAll('[data-modal]');
    const modals = document.querySelectorAll('.modal');
    const closeButtons = document.querySelectorAll('.modal-close, .modal .btn-secondary');
    
    // 打开模态框
    modalButtons.forEach(button => {
        button.addEventListener('click', function() {
            const modalId = this.getAttribute('data-modal');
            const modal = document.getElementById(modalId);
            
            if (modal) {
                modal.classList.add('active');
                document.body.style.overflow = 'hidden'; // 防止背景滚动
            }
        });
    });
    
    // 关闭模态框
    closeButtons.forEach(button => {
        button.addEventListener('click', function() {
            const modal = this.closest('.modal');
            if (modal) {
                modal.classList.remove('active');
                document.body.style.overflow = ''; // 恢复背景滚动
            }
        });
    });
    
    // 点击模态框外部关闭
    modals.forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    });
    
    // ESC键关闭模态框
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            modals.forEach(modal => {
                modal.classList.remove('active');
            });
            document.body.style.overflow = '';
        }
    });
}

/**
 * 初始化表单验证
 */
function initFormValidation() {
    const forms = document.querySelectorAll('form');
    
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            let isValid = true;
            const requiredFields = this.querySelectorAll('[required]');
            
            // 简单的必填字段验证
            requiredFields.forEach(field => {
                if (!field.value.trim()) {
                    isValid = false;
                    field.classList.add('error');
                    
                    // 添加错误提示
                    if (!field.nextElementSibling || !field.nextElementSibling.classList.contains('error-message')) {
                        const errorMsg = document.createElement('div');
                        errorMsg.className = 'error-message';
                        errorMsg.style.color = 'var(--danger-color)';
                        errorMsg.style.fontSize = '14px';
                        errorMsg.style.marginTop = '5px';
                        errorMsg.textContent = '此字段不能为空';
                        field.parentNode.appendChild(errorMsg);
                    }
                } else {
                    field.classList.remove('error');
                    const errorMsg = field.nextElementSibling;
                    if (errorMsg && errorMsg.classList.contains('error-message')) {
                        errorMsg.remove();
                    }
                }
            });
            
            // 邮箱格式验证
            const emailFields = this.querySelectorAll('input[type="email"]');
            emailFields.forEach(field => {
                if (field.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value)) {
                    isValid = false;
                    field.classList.add('error');
                    
                    if (!field.nextElementSibling || !field.nextElementSibling.classList.contains('error-message')) {
                        const errorMsg = document.createElement('div');
                        errorMsg.className = 'error-message';
                        errorMsg.style.color = 'var(--danger-color)';
                        errorMsg.style.fontSize = '14px';
                        errorMsg.style.marginTop = '5px';
                        errorMsg.textContent = '请输入有效的邮箱地址';
                        field.parentNode.appendChild(errorMsg);
                    }
                }
            });
            
            // 密码匹配验证
            const passwordFields = this.querySelectorAll('input[type="password"]');
            if (passwordFields.length >= 2) {
                const password1 = passwordFields[0].value;
                const password2 = passwordFields[1].value;
                
                if (password1 && password2 && password1 !== password2) {
                    isValid = false;
                    passwordFields[1].classList.add('error');
                    
                    if (!passwordFields[1].nextElementSibling || 
                        !passwordFields[1].nextElementSibling.classList.contains('error-message')) {
                        const errorMsg = document.createElement('div');
                        errorMsg.className = 'error-message';
                        errorMsg.style.color = 'var(--danger-color)';
                        errorMsg.style.fontSize = '14px';
                        errorMsg.style.marginTop = '5px';
                        errorMsg.textContent = '两次输入的密码不一致';
                        passwordFields[1].parentNode.appendChild(errorMsg);
                    }
                }
            }
            
            if (!isValid) {
                e.preventDefault(); // 阻止表单提交
                
                // 滚动到第一个错误字段
                const firstError = this.querySelector('.error');
                if (firstError) {
                    firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    firstError.focus();
                }
            }
        });
        
        // 输入时移除错误状态
        const inputs = form.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            input.addEventListener('input', function() {
                this.classList.remove('error');
                const errorMsg = this.nextElementSibling;
                if (errorMsg && errorMsg.classList.contains('error-message')) {
                    errorMsg.remove();
                }
            });
        });
    });
}

/**
 * 初始化评估功能
 */
function initAssessment() {
    const assessmentContainer = document.getElementById('assessment-container');
    const questionsContainer = document.getElementById('questions-container');
    
    if (!assessmentContainer || !questionsContainer) return;
    
    // 检查用户是否已登录
    if (!checkLogin()) {
        return;
    }
    
    // 创建Assessment实例
    const assessment = new Assessment();
    
    // 初始化评估
    assessment.init().then(() => {
        // 渲染当前问题
        renderCurrentQuestion(assessment);
        
        // 初始化导航按钮
        initNavigationButtons(assessment);
        
        // 初始化维度导航
        initDimensionNavigation(assessment);
        
        // 更新进度显示
        updateProgressDisplay(assessment);
    }).catch(error => {
        console.error('评估初始化失败:', error);
        showErrorMessage('评估初始化失败，请刷新页面重试。');
    });
}

/**
 * 从API加载评估数据
 */
async function loadAssessmentData(assessmentData) {
    // 这里应该从服务器加载评估数据
    // 实际应用中应该使用前面定义的Assessment模块
    // 由于我们没有完整的API环境，这里返回一个Promise用于演示
    return new Promise((resolve, reject) => {
        // 模拟API调用延迟
        setTimeout(() => {
            reject(new Error('模拟API调用失败'));
        }, 1000);
    });
}

/**
 * 加载模拟评估数据
 */
function loadMockAssessmentData(assessmentData) {
    // 为每个维度生成一些示例问题
    assessmentData.dimensions.forEach((dimension, dimIndex) => {
        const questionTypes = ['scale', 'scale', 'scale', 'open']; // 3个量表题，1个开放题
        
        questionTypes.forEach((type, qIndex) => {
            let questionText = '';
            
            switch(dimension.name) {
                case '前瞻力':
                    if (type === 'scale') {
                        questionText = `我能够预见团队面临的挑战和机遇 (${dimIndex+1}.${qIndex+1})`;
                    } else {
                        questionText = `请描述一次您成功预见并应对团队挑战的经历 (${dimIndex+1}.${qIndex+1})`;
                    }
                    break;
                case '感召力':
                    if (type === 'scale') {
                        questionText = `我能够激发团队成员的工作热情和忠诚度 (${dimIndex+1}.${qIndex+1})`;
                    } else {
                        questionText = `请描述一次您成功激励团队完成艰巨任务的经历 (${dimIndex+1}.${qIndex+1})`;
                    }
                    break;
                case '影响力':
                    if (type === 'scale') {
                        questionText = `我的决策和建议能够对团队产生积极影响 (${dimIndex+1}.${qIndex+1})`;
                    } else {
                        questionText = `请描述一次您通过自身影响力改变团队决策的经历 (${dimIndex+1}.${qIndex+1})`;
                    }
                    break;
                case '决断力':
                    if (type === 'scale') {
                        questionText = `在复杂情况下我能够迅速做出明智的决策 (${dimIndex+1}.${qIndex+1})`;
                    } else {
                        questionText = `请描述一次您在压力下做出关键决策的经历 (${dimIndex+1}.${qIndex+1})`;
                    }
                    break;
                case '控制力':
                    if (type === 'scale') {
                        questionText = `我能够有效控制和管理团队资源，确保目标实现 (${dimIndex+1}.${qIndex+1})`;
                    } else {
                        questionText = `请描述一次您成功控制团队危机的经历 (${dimIndex+1}.${qIndex+1})`;
                    }
                    break;
            }
            
            dimension.questions.push({
                id: `${dimension.id}-${qIndex+1}`,
                text: questionText,
                type: type
            });
        });
    });
}

/**
 * 显示当前问题
 */
function showCurrentQuestion(assessmentData) {
    const questionsContainer = document.getElementById('questions-container');
    const currentDimension = assessmentData.dimensions[assessmentData.currentDimension];
    const currentQuestion = currentDimension.questions[assessmentData.currentQuestion];
    
    // 清空问题容器
    questionsContainer.innerHTML = '';
    
    // 创建问题元素
    const questionElement = document.createElement('div');
    questionElement.className = 'question-container fade-in';
    
    // 问题标题
    const questionTitle = document.createElement('h3');
    questionTitle.className = 'question-text';
    questionTitle.innerHTML = `<span class="question-number">${assessmentData.currentQuestion + 1}</span>${currentQuestion.text}`;
    questionElement.appendChild(questionTitle);
    
    // 根据问题类型创建不同的回答区域
    if (currentQuestion.type === 'scale') {
        // 量表题 (1-5分)
        const ratingContainer = document.createElement('div');
        ratingContainer.className = 'rating';
        
        // 添加评分标签
        const ratingLabels = ['完全不符合', '不太符合', '一般', '比较符合', '完全符合'];
        
        for (let i = 1; i <= 5; i++) {
            const ratingLabel = document.createElement('label');
            ratingLabel.className = 'rating-item';
            
            const inputId = `rating-${currentQuestion.id}-${i}`;
            
            ratingLabel.innerHTML = `
                <input type="radio" name="rating-${currentQuestion.id}" id="${inputId}" value="${i}">
                <span class="rating-number">${i}</span>
                <span class="rating-text">${ratingLabels[i-1]}</span>
            `;
            
            // 如果有之前的答案，设置选中状态
            const answerKey = `${currentDimension.id}-${currentQuestion.id}`;
            if (assessmentData.answers[answerKey] === i) {
                const input = ratingLabel.querySelector('input');
                if (input) input.checked = true;
                ratingLabel.classList.add('active');
            }
            
            // 添加点击事件
            const input = ratingLabel.querySelector('input');
            input.addEventListener('change', function() {
                // 移除同组其他选项的active类
                document.querySelectorAll(`.rating input[name="rating-${currentQuestion.id}"]`).forEach(inp => {
                    inp.parentNode.classList.remove('active');
                });
                // 添加当前选项的active类
                this.parentNode.classList.add('active');
            });
            
            ratingContainer.appendChild(ratingLabel);
        }
        
        questionElement.appendChild(ratingContainer);
    } else if (currentQuestion.type === 'open') {
        // 开放题 (文本输入)
        const textarea = document.createElement('textarea');
        textarea.className = 'textarea form-control';
        textarea.placeholder = '请输入您的回答...';
        textarea.id = `answer-${currentQuestion.id}`;
        textarea.rows = 4;
        
        // 如果有之前的答案，填充内容
        const answerKey = `${currentDimension.id}-${currentQuestion.id}`;
        if (assessmentData.answers[answerKey]) {
            textarea.value = assessmentData.answers[answerKey];
        }
        
        questionElement.appendChild(textarea);
    }
    
    // 添加到容器
    questionsContainer.appendChild(questionElement);
    
    // 更新按钮状态
    updateButtonStates(assessmentData);
    
    // 更新进度显示
    updateProgressDisplay(assessmentData);
}

/**
 * 保存当前答案
 */
function saveCurrentAnswer(assessmentData) {
    const currentDimension = assessmentData.dimensions[assessmentData.currentDimension];
    const currentQuestion = currentDimension.questions[assessmentData.currentQuestion];
    const answerKey = `${currentDimension.id}-${currentQuestion.id}`;
    
    if (currentQuestion.type === 'scale') {
        // 保存量表题答案
        const selectedRating = document.querySelector(`input[name="rating-${currentQuestion.id}"]:checked`);
        if (selectedRating) {
            assessmentData.answers[answerKey] = parseInt(selectedRating.value);
        }
    } else if (currentQuestion.type === 'open') {
        // 保存开放题答案
        const textarea = document.getElementById(`answer-${currentQuestion.id}`);
        if (textarea) {
            assessmentData.answers[answerKey] = textarea.value;
        }
    }
    
    // 保存到本地存储，实现断点续传
    localStorage.setItem('assessmentProgress', JSON.stringify(assessmentData));
}

/**
 * 更新按钮状态
 */
function updateButtonStates(assessmentData) {
    const prevButton = document.getElementById('btn-prev');
    const nextButton = document.getElementById('btn-next');
    
    // 上一题按钮
    if (prevButton) {
        if (assessmentData.currentDimension === 0 && assessmentData.currentQuestion === 0) {
            prevButton.disabled = true;
            prevButton.classList.add('disabled');
        } else {
            prevButton.disabled = false;
            prevButton.classList.remove('disabled');
        }
    }
    
    // 下一题按钮
    if (nextButton) {
        const currentDimension = assessmentData.dimensions[assessmentData.currentDimension];
        if (assessmentData.currentDimension === assessmentData.dimensions.length - 1 && 
            assessmentData.currentQuestion === currentDimension.questions.length - 1) {
            nextButton.disabled = true;
            nextButton.classList.add('disabled');
        } else {
            nextButton.disabled = false;
            nextButton.classList.remove('disabled');
        }
    }
}

/**
 * 更新进度显示
 */
function updateProgressDisplay(assessmentData) {
    const progressElement = document.getElementById('assessment-progress');
    const progressText = document.getElementById('progress-text');
    
    if (!progressElement || !progressText) return;
    
    // 计算总问题数
    let totalQuestions = 0;
    assessmentData.dimensions.forEach(dimension => {
        totalQuestions += dimension.questions.length;
    });
    
    // 计算已完成问题数
    let completedQuestions = 0;
    for (let dimIndex = 0; dimIndex < assessmentData.dimensions.length; dimIndex++) {
        if (dimIndex < assessmentData.currentDimension) {
            // 计算当前维度之前的所有维度的已完成问题数
            const dimQuestions = assessmentData.dimensions[dimIndex].questions;
            dimQuestions.forEach(question => {
                const answerKey = `${assessmentData.dimensions[dimIndex].id}-${question.id}`;
                if (assessmentData.answers[answerKey] !== undefined && assessmentData.answers[answerKey] !== '') {
                    completedQuestions++;
                }
            });
        } else if (dimIndex === assessmentData.currentDimension) {
            // 计算当前维度的已完成问题数
            for (let qIndex = 0; qIndex < assessmentData.currentQuestion; qIndex++) {
                const question = assessmentData.dimensions[dimIndex].questions[qIndex];
                const answerKey = `${assessmentData.dimensions[dimIndex].id}-${question.id}`;
                if (assessmentData.answers[answerKey] !== undefined && assessmentData.answers[answerKey] !== '') {
                    completedQuestions++;
                }
            }
            // 当前问题是否已回答
            const currentQuestion = assessmentData.dimensions[dimIndex].questions[assessmentData.currentQuestion];
            const currentAnswerKey = `${assessmentData.dimensions[dimIndex].id}-${currentQuestion.id}`;
            if (assessmentData.answers[currentAnswerKey] !== undefined && assessmentData.answers[currentAnswerKey] !== '') {
                completedQuestions++;
            }
        }
    }
    
    // 更新进度条
    const progressPercentage = (completedQuestions / totalQuestions) * 100;
    progressElement.style.width = `${progressPercentage}%`;
    
    // 更新进度文本
    progressText.textContent = `${completedQuestions}/${totalQuestions} 问题已完成`;
}

/**
 * 初始化仪表盘功能
 */
function initDashboard() {
    // 绘制雷达图
    drawRadarChart();
    
    // 初始化数据统计卡片
    initStatsCards();
}

/**
 * 绘制雷达图
 */
function drawRadarChart() {
    const ctx = document.getElementById('radar-chart');
    
    if (!ctx) return;
    
    // 检查是否有Chart.js库
    if (typeof Chart !== 'undefined') {
        // 模拟数据
        const data = {
            labels: ['前瞻力', '感召力', '影响力', '决断力', '控制力'],
            datasets: [{
                label: '当前评估分数',
                data: [4.2, 3.8, 4.0, 3.5, 4.5],
                backgroundColor: 'rgba(0, 51, 102, 0.2)',
                borderColor: 'rgba(0, 51, 102, 0.8)',
                pointBackgroundColor: 'rgba(0, 51, 102, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(0, 51, 102, 1)'
            }, {
                label: '上次评估分数',
                data: [3.8, 3.5, 3.7, 3.2, 4.0],
                backgroundColor: 'rgba(212, 160, 23, 0.2)',
                borderColor: 'rgba(212, 160, 23, 0.8)',
                pointBackgroundColor: 'rgba(212, 160, 23, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(212, 160, 23, 1)'
            }]
        };
        
        // 配置选项
        const options = {
            scales: {
                r: {
                    angleLines: {
                        display: true
                    },
                    suggestedMin: 0,
                    suggestedMax: 5
                }
            },
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        };
        
        // 创建雷达图
        new Chart(ctx, {
            type: 'radar',
            data: data,
            options: options
        });
    }
}

/**
 * 初始化数据统计卡片
 */
function initStatsCards() {
    const statCards = document.querySelectorAll('.stat-card');
    
    statCards.forEach(card => {
        const statValue = card.querySelector('.stat-value');
        if (statValue) {
            // 添加简单的数字动画
            const targetValue = parseInt(statValue.textContent.replace(/,/g, ''));
            let currentValue = 0;
            const duration = 2000; // 动画持续时间（毫秒）
            const frameDuration = 1000 / 60; // 每帧持续时间（假设60fps）
            const totalFrames = Math.round(duration / frameDuration);
            let frame = 0;
            
            const animateValue = () => {
                frame++;
                const progress = frame / totalFrames;
                const easeProgress = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress); // 缓动函数
                currentValue = Math.round(targetValue * easeProgress);
                
                // 格式化数字（添加千位分隔符）
                statValue.textContent = currentValue.toLocaleString();
                
                if (frame < totalFrames) {
                    requestAnimationFrame(animateValue);
                }
            };
            
            // 当卡片进入视口时开始动画
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        animateValue();
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1 });
            
            observer.observe(card);
        }
    });
}

/**
 * 初始化案例功能
 */
function initCases() {
    // 初始化案例筛选器
    initCaseFilters();
    
    // 初始化案例卡片交互
    initCaseCards();
    
    // 初始化分页控件
    initPagination();
}

/**
 * 初始化案例筛选器
 */
function initCaseFilters() {
    const filterSelects = document.querySelectorAll('.filter select');
    
    filterSelects.forEach(select => {
        select.addEventListener('change', function() {
            // 这里应该实现筛选逻辑
            // 实际应用中应该通过API获取筛选后的案例
            console.log(`筛选条件变更: ${this.name} = ${this.value}`);
            
            // 显示加载状态
            const casesGrid = document.querySelector('.cases-grid');
            if (casesGrid) {
                casesGrid.innerHTML = '<div class="loading"></div>';
            }
            
            // 模拟加载延迟
            setTimeout(() => {
                // 重置案例列表（实际应用中应该根据筛选条件重新加载）
                if (casesGrid) {
                    initMockCases();
                }
            }, 800);
        });
    });
}

/**
 * 初始化案例卡片交互
 */
function initCaseCards() {
    const caseCards = document.querySelectorAll('.case-card');
    
    caseCards.forEach(card => {
        card.addEventListener('click', function() {
            // 获取案例ID
            const caseId = this.getAttribute('data-case-id');
            
            // 打开案例训练模态框或跳转到案例详情页
            if (caseId) {
                console.log(`打开案例: ${caseId}`);
                
                // 显示案例详情模态框
                const caseModal = document.getElementById('case-modal');
                if (caseModal) {
                    // 设置模态框内容
                    const modalTitle = caseModal.querySelector('.modal-title');
                    const modalBody = caseModal.querySelector('.modal-body');
                    
                    if (modalTitle && modalBody) {
                        modalTitle.textContent = `案例训练: ${this.querySelector('.case-title').textContent}`;
                        modalBody.innerHTML = `
                            <div class="loading"></div>
                            <p style="margin-top: 20px; text-align: center;">正在加载案例内容...</p>
                        `;
                        
                        // 模拟加载案例内容
                        setTimeout(() => {
                            modalBody.innerHTML = `
                                <div class="case-training-content">
                                    <h4>案例背景</h4>
                                    <p>这是一个模拟的案例背景，实际应用中应该从服务器加载真实的案例内容。</p>
                                    
                                    <h4 style="margin-top: 20px;">训练目标</h4>
                                    <p>通过本案例训练，提升您的${this.querySelector('.case-type').textContent.replace('类型：', '')}能力。</p>
                                    
                                    <div style="margin-top: 30px; text-align: center;">
                                        <button class="btn btn-primary" onclick="startCaseTraining('${caseId}')">
                                            开始训练
                                        </button>
                                    </div>
                                </div>
                            `;
                        }, 1500);
                    }
                    
                    caseModal.classList.add('active');
                    document.body.style.overflow = 'hidden';
                }
            }
        });
    });
}

/**
 * 初始化分页控件
 */
function initPagination() {
    const paginationItems = document.querySelectorAll('.pagination-item:not(.disabled)');
    
    paginationItems.forEach(item => {
        if (!item.classList.contains('pagination-prev') && !item.classList.contains('pagination-next')) {
            item.addEventListener('click', function() {
                // 移除其他页码的active类
                document.querySelectorAll('.pagination-item').forEach(i => {
                    i.classList.remove('active');
                });
                
                // 添加当前页码的active类
                this.classList.add('active');
                
                // 这里应该实现分页逻辑
                // 实际应用中应该通过API获取对应页码的案例
                console.log(`切换到页码: ${this.textContent}`);
                
                // 显示加载状态
                const casesGrid = document.querySelector('.cases-grid');
                if (casesGrid) {
                    casesGrid.innerHTML = '<div class="loading"></div>';
                }
                
                // 模拟加载延迟
                setTimeout(() => {
                    // 重置案例列表（实际应用中应该根据页码重新加载）
                    if (casesGrid) {
                        initMockCases();
                    }
                }, 800);
            });
        }
    });
    
    // 上一页和下一页按钮
    const prevButton = document.querySelector('.pagination-prev');
    const nextButton = document.querySelector('.pagination-next');
    
    if (prevButton && !prevButton.classList.contains('disabled')) {
        prevButton.addEventListener('click', function() {
            const activePage = document.querySelector('.pagination-item.active');
            const prevPage = activePage.previousElementSibling;
            
            if (prevPage && !prevPage.classList.contains('pagination-prev')) {
                prevPage.click();
            }
        });
    }
    
    if (nextButton && !nextButton.classList.contains('disabled')) {
        nextButton.addEventListener('click', function() {
            const activePage = document.querySelector('.pagination-item.active');
            const nextPage = activePage.nextElementSibling;
            
            if (nextPage && !nextPage.classList.contains('pagination-next')) {
                nextPage.click();
            }
        });
    }
}

/**
 * 初始化模拟案例数据
 */
function initMockCases() {
    const casesGrid = document.querySelector('.cases-grid');
    if (!casesGrid) return;
    
    // 清空网格
    casesGrid.innerHTML = '';
    
    // 模拟案例数据
    const mockCases = [
        {
            id: 'case-001',
            title: '突发任务分配',
            type: '决断力',
            difficulty: '中等',
            description: '在紧急情况下，如何快速有效地分配任务资源，确保任务顺利完成。',
            image: 'case1.jpg'
        },
        {
            id: 'case-002',
            title: '团队士气激励',
            type: '感召力',
            difficulty: '初级',
            description: '面对长期高压训练，如何有效激励团队成员，保持高昂士气。',
            image: 'case2.jpg'
        },
        {
            id: 'case-003',
            title: '战略决策制定',
            type: '前瞻力',
            difficulty: '高级',
            description: '分析战场态势，制定长远战略规划，应对未来可能出现的各种情况。',
            image: 'case3.jpg'
        },
        {
            id: 'case-004',
            title: '危机事件处理',
            type: '控制力',
            difficulty: '高级',
            description: '面对突发危机事件，如何保持冷静，迅速控制局面并妥善处理。',
            image: 'case4.jpg'
        },
        {
            id: 'case-005',
            title: '跨部门协作',
            type: '影响力',
            difficulty: '中等',
            description: '在多部门协同作战中，如何发挥个人影响力，促进有效沟通与合作。',
            image: 'case5.jpg'
        },
        {
            id: 'case-006',
            title: '创新训练方法',
            type: '前瞻力',
            difficulty: '中等',
            description: '针对传统训练方法的不足，如何引入创新理念和技术，提高训练效果。',
            image: 'case6.jpg'
        }
    ];
    
    // 创建案例卡片
    mockCases.forEach(caseItem => {
        const card = document.createElement('div');
        card.className = 'case-card';
        card.setAttribute('data-case-id', caseItem.id);
        
        // 获取难度对应的样式类
        let difficultyClass = '';
        switch(caseItem.difficulty) {
            case '初级':
                difficultyClass = 'difficulty-easy';
                break;
            case '中等':
                difficultyClass = 'difficulty-medium';
                break;
            case '高级':
                difficultyClass = 'difficulty-hard';
                break;
        }
        
        card.innerHTML = `
            <div class="case-image-container">
                <img src="img/${caseItem.image}" alt="${caseItem.title}" class="case-image" onerror="this.src='img/default-case.jpg'">
                <div class="case-overlay">
                    <span class="case-type">类型：${caseItem.type}</span>
                    <span class="case-difficulty ${difficultyClass}">难度：${caseItem.difficulty}</span>
                </div>
            </div>
            <div class="case-content">
                <h3 class="case-title">${caseItem.title}</h3>
                <p class="case-description">${caseItem.description}</p>
                <button class="btn btn-primary btn-sm">开始训练</button>
            </div>
        `;
        
        // 添加到网格
        casesGrid.appendChild(card);
    });
    
    // 重新初始化案例卡片交互
    initCaseCards();
}

/**
 * 初始化报告功能
 */
function initReports() {
    // 绘制雷达图
    drawReportRadarChart();
    
    // 初始化报告下载功能
    initReportDownload();
    
    // 初始化历史报告切换
    initHistoryReports();
}

/**
 * 绘制报告雷达图
 */
function drawReportRadarChart() {
    const ctx = document.getElementById('report-radar-chart');
    
    if (!ctx) return;
    
    // 检查是否有Chart.js库
    if (typeof Chart !== 'undefined') {
        // 模拟数据
        const data = {
            labels: ['前瞻力', '感召力', '影响力', '决断力', '控制力'],
            datasets: [{
                label: '您的分数',
                data: [4.2, 3.8, 4.0, 3.5, 4.5],
                backgroundColor: 'rgba(0, 51, 102, 0.2)',
                borderColor: 'rgba(0, 51, 102, 0.8)',
                pointBackgroundColor: 'rgba(0, 51, 102, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(0, 51, 102, 1)'
            }, {
                label: '平均水平',
                data: [3.5, 3.2, 3.3, 3.0, 3.8],
                backgroundColor: 'rgba(212, 160, 23, 0.2)',
                borderColor: 'rgba(212, 160, 23, 0.8)',
                pointBackgroundColor: 'rgba(212, 160, 23, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(212, 160, 23, 1)'
            }]
        };
        
        // 配置选项
        const options = {
            scales: {
                r: {
                    angleLines: {
                        display: true
                    },
                    suggestedMin: 0,
                    suggestedMax: 5
                }
            },
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        };
        
        // 创建雷达图
        new Chart(ctx, {
            type: 'radar',
            data: data,
            options: options
        });
    }
}

/**
 * 初始化报告下载功能
 */
function initReportDownload() {
    const downloadButton = document.getElementById('download-report');
    const printButton = document.getElementById('print-report');
    
    if (downloadButton) {
        downloadButton.addEventListener('click', function() {
            console.log('下载报告');
            showSuccessMessage('报告下载成功！');
            // 实际应用中应该调用API生成并下载PDF报告
        });
    }
    
    if (printButton) {
        printButton.addEventListener('click', function() {
            console.log('打印报告');
            window.print();
        });
    }
}

/**
 * 初始化历史报告切换
 */
function initHistoryReports() {
    const historyLinks = document.querySelectorAll('.history-report-link');
    
    historyLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // 获取报告ID
            const reportId = this.getAttribute('data-report-id');
            
            if (reportId) {
                console.log(`查看历史报告: ${reportId}`);
                
                // 显示加载状态
                const reportContent = document.querySelector('.report-content');
                if (reportContent) {
                    reportContent.innerHTML = '<div class="loading"></div>';
                }
                
                // 模拟加载延迟
                setTimeout(() => {
                    // 这里应该从服务器加载历史报告内容
                    // 为了演示，我们只更新标题和一些基本信息
                    const reportTitle = document.querySelector('.report-title');
                    const reportDate = document.querySelector('.report-date');
                    
                    if (reportTitle && reportDate) {
                        reportTitle.textContent = `领导力评估报告 - ${this.querySelector('.report-date').textContent}`;
                        reportDate.textContent = `生成日期：${this.querySelector('.report-date').textContent}`;
                    }
                    
                    // 重新绘制雷达图
                    drawReportRadarChart();
                }, 1000);
            }
        });
    });
}

/**
 * 初始化管理员功能
 */
function initAdmin() {
    // 初始化管理员侧边栏
    initAdminSidebar();
    
    // 初始化数据表格
    initDataTables();
    
    // 如果是仪表盘页面，初始化图表
    if (document.getElementById('admin-dashboard')) {
        initAdminDashboard();
    }
}

/**
 * 初始化管理员侧边栏
 */
function initAdminSidebar() {
    const sidebarLinks = document.querySelectorAll('.sidebar-link');
    
    sidebarLinks.forEach(link => {
        link.addEventListener('click', function() {
            // 移除其他链接的active类
            document.querySelectorAll('.sidebar-link').forEach(l => {
                l.classList.remove('active');
            });
            
            // 添加当前链接的active类
            this.classList.add('active');
        });
    });
    
    // 退出登录功能
    const logoutButton = document.getElementById('logout-btn');
    if (logoutButton) {
        logoutButton.addEventListener('click', function(e) {
            e.preventDefault();
            
            // 显示确认模态框
            const confirmModal = document.getElementById('confirm-logout-modal');
            if (confirmModal) {
                confirmModal.classList.add('active');
                document.body.style.overflow = 'hidden';
            }
            
            // 确认退出
            const confirmLogoutBtn = document.getElementById('confirm-logout');
            if (confirmLogoutBtn) {
                confirmLogoutBtn.addEventListener('click', function() {
                    // 清除本地存储的用户信息和token
                    localStorage.removeItem('adminToken');
                    localStorage.removeItem('adminInfo');
                    
                    // 跳转到登录页面
                    window.location.href = 'admin_login.html';
                });
            }
        });
    }
}

/**
 * 初始化数据表格
 */
function initDataTables() {
    const tables = document.querySelectorAll('.data-table');
    
    tables.forEach(table => {
        // 搜索功能
        const searchInput = table.parentNode.querySelector('.table-search input');
        if (searchInput) {
            searchInput.addEventListener('input', function() {
                const searchTerm = this.value.toLowerCase();
                const rows = table.querySelectorAll('tbody tr');
                
                rows.forEach(row => {
                    const text = row.textContent.toLowerCase();
                    if (text.includes(searchTerm)) {
                        row.style.display = '';
                    } else {
                        row.style.display = 'none';
                    }
                });
            });
        }
        
        // 排序功能
        const headers = table.querySelectorAll('thead th[data-sort]');
        headers.forEach(header => {
            header.addEventListener('click', function() {
                const sortField = this.getAttribute('data-sort');
                const sortDirection = this.getAttribute('data-direction') === 'asc' ? 'desc' : 'asc';
                
                // 更新排序方向
                headers.forEach(h => h.removeAttribute('data-direction'));
                this.setAttribute('data-direction', sortDirection);
                
                // 排序表格行
                const tbody = table.querySelector('tbody');
                const rows = Array.from(tbody.querySelectorAll('tr'));
                
                rows.sort((a, b) => {
                    const aValue = a.querySelector(`[data-field="${sortField}"]`).textContent.trim();
                    const bValue = b.querySelector(`[data-field="${sortField}"]`).textContent.trim();
                    
                    // 尝试数字排序
                    if (!isNaN(parseFloat(aValue)) && !isNaN(parseFloat(bValue))) {
                        return sortDirection === 'asc' ? parseFloat(aValue) - parseFloat(bValue) : parseFloat(bValue) - parseFloat(aValue);
                    }
                    
                    // 字符串排序
                    return sortDirection === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
                });
                
                // 重新添加行到表格
                rows.forEach(row => tbody.appendChild(row));
                
                // 更新排序图标
                headers.forEach(h => {
                    h.innerHTML = h.innerHTML.replace(/ <i class="fas .+"><\/i>$/, '');
                });
                
                this.innerHTML += sortDirection === 'asc' ? ' <i class="fas fa-sort-up"></i>' : ' <i class="fas fa-sort-down"></i>';
            });
        });
        
        // 操作按钮事件委托
        const actionButtons = table.querySelectorAll('.action-button');
        actionButtons.forEach(button => {
            button.addEventListener('click', function() {
                const action = this.getAttribute('data-action');
                const itemId = this.closest('tr').getAttribute('data-id');
                
                console.log(`执行操作: ${action} 目标ID: ${itemId}`);
                
                // 根据操作类型显示不同的模态框或执行不同的逻辑
                switch(action) {
                    case 'edit':
                        // 显示编辑模态框
                        showEditModal(itemId);
                        break;
                    case 'delete':
                        // 显示删除确认模态框
                        showDeleteConfirmModal(itemId);
                        break;
                    case 'view':
                        // 查看详情
                        viewItemDetails(itemId);
                        break;
                    // 可以添加更多操作类型
                }
            });
        });
    });
}

/**
 * 初始化管理员仪表盘
 */
function initAdminDashboard() {
    // 初始化统计卡片
    initStatsCards();
    
    // 绘制图表
    drawAdminCharts();
}

/**
 * 绘制管理员仪表盘图表
 */
function drawAdminCharts() {
    // 活跃用户趋势图
    const activeUsersCtx = document.getElementById('active-users-chart');
    if (activeUsersCtx && typeof Chart !== 'undefined') {
        const data = {
            labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
            datasets: [{
                label: '活跃用户数',
                data: [65, 59, 80, 81, 56, 55, 72],
                fill: true,
                backgroundColor: 'rgba(0, 51, 102, 0.1)',
                borderColor: 'rgba(0, 51, 102, 0.8)',
                tension: 0.4
            }]
        };
        
        new Chart(activeUsersCtx, {
            type: 'line',
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }
    
    // 领导力维度分布饼图
    const dimensionDistCtx = document.getElementById('dimension-distribution-chart');
    if (dimensionDistCtx && typeof Chart !== 'undefined') {
        const data = {
            labels: ['前瞻力', '感召力', '影响力', '决断力', '控制力'],
            datasets: [{
                data: [25, 20, 22, 18, 15],
                backgroundColor: [
                    'rgba(0, 51, 102, 0.8)',
                    'rgba(212, 160, 23, 0.8)',
                    'rgba(50, 205, 50, 0.8)',
                    'rgba(17, 17, 17, 0.8)',
                    'rgba(17, 122, 194, 0.8)'
                ],
                borderColor: [
                    'rgba(0, 51, 102, 1)',
                    'rgba(212, 160, 23, 1)',
                    'rgba(50, 205, 50, 1)',
                    'rgba(17, 17, 17, 1)',
                    'rgba(17, 122, 194, 1)'
                ],
                borderWidth: 1
            }]
        };
        
        new Chart(dimensionDistCtx, {
            type: 'doughnut',
            data: data,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                    }
                }
            }
        });
    }
}

/**
 * 显示成功消息
 */
function showSuccessMessage(message) {
    // 检查是否已存在消息元素
    let messageElement = document.querySelector('.success-message');
    
    if (!messageElement) {
        // 创建消息元素
        messageElement = document.createElement('div');
        messageElement.className = 'alert alert-success success-message';
        messageElement.style.position = 'fixed';
        messageElement.style.top = '20px';
        messageElement.style.right = '20px';
        messageElement.style.zIndex = '2000';
        messageElement.style.minWidth = '300px';
        messageElement.style.animation = 'slideInRight 0.3s ease forwards';
        messageElement.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
        
        // 添加到body
        document.body.appendChild(messageElement);
    }
    
    // 设置消息内容
    messageElement.textContent = message;
    
    // 显示消息
    messageElement.style.display = 'block';
    
    // 3秒后自动隐藏
    setTimeout(() => {
        messageElement.style.animation = 'slideOutRight 0.3s ease forwards';
        setTimeout(() => {
            messageElement.style.display = 'none';
        }, 300);
    }, 3000);
}

/**
 * 显示编辑模态框
 */
function showEditModal(itemId) {
    const editModal = document.getElementById('edit-modal');
    if (!editModal) {
        // 如果没有编辑模态框，创建一个
        const modalHTML = `
            <div id="edit-modal" class="modal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 class="modal-title">编辑项目</h3>
                        <button class="modal-close">&times;</button>
                    </div>
                    <div class="modal-body">
                        <p>正在加载项目详情...</p>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary modal-close">取消</button>
                        <button class="btn btn-primary" id="save-edit">保存</button>
                    </div>
                </div>
            </div>
        `;
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHTML;
        document.body.appendChild(modalContainer.firstElementChild);
        
        // 重新获取模态框
        editModal = document.getElementById('edit-modal');
        
        // 初始化模态框关闭功能
        const closeButtons = editModal.querySelectorAll('.modal-close');
        closeButtons.forEach(button => {
            button.addEventListener('click', function() {
                editModal.classList.remove('active');
                document.body.style.overflow = '';
            });
        });
        
        // 点击模态框外部关闭
        editModal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
        
        // 保存按钮点击事件
        const saveButton = editModal.querySelector('#save-edit');
        saveButton.addEventListener('click', function() {
            // 这里应该实现保存逻辑
            console.log(`保存编辑项: ${itemId}`);
            
            // 显示成功消息
            showSuccessMessage('编辑成功！');
            
            // 关闭模态框
            editModal.classList.remove('active');
            document.body.style.overflow = '';
        });
    }
    
    // 显示模态框
    editModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

/**
 * 显示删除确认模态框
 */
function showDeleteConfirmModal(itemId) {
    const deleteModal = document.getElementById('delete-confirm-modal');
    if (!deleteModal) {
        // 如果没有删除确认模态框，创建一个
        const modalHTML = `
            <div id="delete-confirm-modal" class="modal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 class="modal-title">确认删除</h3>
                        <button class="modal-close">&times;</button>
                    </div>
                    <div class="modal-body">
                        <p>您确定要删除这个项目吗？此操作不可撤销。</p>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary modal-close">取消</button>
                        <button class="btn btn-danger" id="confirm-delete">删除</button>
                    </div>
                </div>
            </div>
        `;
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHTML;
        document.body.appendChild(modalContainer.firstElementChild);
        
        // 重新获取模态框
        deleteModal = document.getElementById('delete-confirm-modal');
        
        // 初始化模态框关闭功能
        const closeButtons = deleteModal.querySelectorAll('.modal-close');
        closeButtons.forEach(button => {
            button.addEventListener('click', function() {
                deleteModal.classList.remove('active');
                document.body.style.overflow = '';
            });
        });
        
        // 点击模态框外部关闭
        deleteModal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
        
        // 删除按钮点击事件
        const deleteButton = deleteModal.querySelector('#confirm-delete');
        deleteButton.addEventListener('click', function() {
            // 这里应该实现删除逻辑
            console.log(`删除项目: ${itemId}`);
            
            // 显示成功消息
            showSuccessMessage('删除成功！');
            
            // 关闭模态框
            deleteModal.classList.remove('active');
            document.body.style.overflow = '';
        });
    }
    
    // 显示模态框
    deleteModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

/**
 * 查看项目详情
 */
function viewItemDetails(itemId) {
    const viewModal = document.getElementById('view-modal');
    if (!viewModal) {
        // 如果没有查看详情模态框，创建一个
        const modalHTML = `
            <div id="view-modal" class="modal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 class="modal-title">项目详情</h3>
                        <button class="modal-close">&times;</button>
                    </div>
                    <div class="modal-body">
                        <p>正在加载项目详情...</p>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary modal-close">关闭</button>
                    </div>
                </div>
            </div>
        `;
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHTML;
        document.body.appendChild(modalContainer.firstElementChild);
        
        // 重新获取模态框
        viewModal = document.getElementById('view-modal');
        
        // 初始化模态框关闭功能
        const closeButtons = viewModal.querySelectorAll('.modal-close');
        closeButtons.forEach(button => {
            button.addEventListener('click', function() {
                viewModal.classList.remove('active');
                document.body.style.overflow = '';
            });
        });
        
        // 点击模态框外部关闭
        viewModal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    }
    
    // 显示模态框
    viewModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

/**
 * 开始案例训练
 */
function startCaseTraining(caseId) {
    console.log(`开始案例训练: ${caseId}`);
    
    // 关闭模态框
    const caseModal = document.getElementById('case-modal');
    if (caseModal) {
        caseModal.classList.remove('active');
        document.body.style.overflow = '';
    }
    
    // 跳转到案例训练页面
    // 实际应用中应该打开一个新的训练界面或加载训练内容
    showSuccessMessage('正在进入案例训练...');
}

/**
 * 渲染当前问题
 * @param {Assessment} assessment - Assessment实例
 */
function renderCurrentQuestion(assessment) {
    const questionsContainer = document.getElementById('questions-container');
    const dimensionNav = document.getElementById('dimension-nav');
    
    if (!questionsContainer) return;
    
    const currentDimension = assessment.getCurrentDimension();
    const currentQuestion = assessment.getCurrentQuestion();
    
    // 清空容器
    questionsContainer.innerHTML = '';
    
    if (!currentQuestion) {
        questionsContainer.innerHTML = '<p class="text-center text-gray-500">没有找到问题数据</p>';
        return;
    }
    
    // 创建问题元素
    const questionElement = document.createElement('div');
    questionElement.className = 'question-item';
    
    // 问题标题
    const questionTitle = document.createElement('h3');
    questionTitle.className = 'question-title';
    questionTitle.textContent = currentQuestion.text;
    questionElement.appendChild(questionTitle);
    
    // 根据问题类型显示不同的界面
    if (currentQuestion.type === 'scale') {
        // 量表题
        const scaleContainer = document.createElement('div');
        scaleContainer.className = 'scale-container';
        
        // 评分说明
        const scaleLabels = document.createElement('div');
        scaleLabels.className = 'scale-labels';
        scaleLabels.innerHTML = '<span>完全不符合</span><span>完全符合</span>';
        scaleContainer.appendChild(scaleLabels);
        
        // 评分选项
        const scaleOptions = document.createElement('div');
        scaleOptions.className = 'scale-options';
        
        for (let i = 1; i <= 5; i++) {
            const option = document.createElement('label');
            option.className = 'scale-option';
            
            const radio = document.createElement('input');
            radio.type = 'radio';
            radio.name = 'question-' + currentQuestion.id;
            radio.value = i;
            
            // 检查是否有保存的答案
            const savedAnswer = assessment.getAnswer(currentQuestion.id);
            if (savedAnswer && parseInt(savedAnswer) === i) {
                radio.checked = true;
            }
            
            const span = document.createElement('span');
            span.textContent = i;
            
            option.appendChild(radio);
            option.appendChild(span);
            scaleOptions.appendChild(option);
        }
        
        scaleContainer.appendChild(scaleOptions);
        questionElement.appendChild(scaleContainer);
    } else if (currentQuestion.type === 'text') {
        // 开放题
        const textContainer = document.createElement('div');
        textContainer.className = 'text-container';
        
        const textarea = document.createElement('textarea');
        textarea.name = 'question-' + currentQuestion.id;
        textarea.className = 'form-control';
        textarea.rows = 4;
        textarea.placeholder = '请输入您的回答...';
        
        // 检查是否有保存的答案
        const savedAnswer = assessment.getAnswer(currentQuestion.id);
        if (savedAnswer) {
            textarea.value = savedAnswer;
        }
        
        textContainer.appendChild(textarea);
        questionElement.appendChild(textContainer);
    }
    
    // 添加到容器
    questionsContainer.appendChild(questionElement);
    
    // 更新按钮状态
    updateButtonStates(assessment);
    
    // 保存答案事件监听
    saveAnswerOnChange(assessment);
}

/**
 * 初始化导航按钮
 * @param {Assessment} assessment - Assessment实例
 */
function initNavigationButtons(assessment) {
    const prevButton = document.getElementById('btn-prev');
    const nextButton = document.getElementById('btn-next');
    const submitButton = document.getElementById('btn-finish');
    
    // 上一题按钮
    if (prevButton) {
        prevButton.addEventListener('click', function() {
            if (assessment.hasPreviousQuestion()) {
                assessment.goToPreviousQuestion();
                renderCurrentQuestion(assessment);
                updateProgressDisplay(assessment);
            }
        });
    }
    
    // 下一题按钮
    if (nextButton) {
        nextButton.addEventListener('click', function() {
            // 保存当前答案
            saveCurrentAnswer(assessment);
            
            if (assessment.hasNextQuestion()) {
                assessment.goToNextQuestion();
                renderCurrentQuestion(assessment);
                updateProgressDisplay(assessment);
            }
        });
    }
    
    // 提交评估按钮
    if (submitButton) {
        submitButton.addEventListener('click', function() {
            // 保存当前答案
            saveCurrentAnswer(assessment);
            
            // 显示确认模态框
            const confirmModal = document.getElementById('confirm-submit-modal');
            if (confirmModal) {
                confirmModal.classList.add('active');
                document.body.style.overflow = 'hidden';
            }
            
            // 确认提交
            const confirmSubmitBtn = document.getElementById('confirm-submit');
            if (confirmSubmitBtn) {
                // 移除之前的事件监听器，防止多次绑定
                const newConfirmSubmitBtn = confirmSubmitBtn.cloneNode(true);
                confirmSubmitBtn.parentNode.replaceChild(newConfirmSubmitBtn, confirmSubmitBtn);
                
                newConfirmSubmitBtn.addEventListener('click', function() {
                    // 提交评估
                    assessment.submitAssessment().then(() => {
                        // 显示成功提示
                        showSuccessMessage('评估提交成功！正在生成报告...');
                        
                        // 清除本地存储的进度
                        localStorage.removeItem('assessmentProgress');
                        
                        // 跳转到报告页面
                        setTimeout(() => {
                            window.location.href = 'reports.html';
                        }, 2000);
                    }).catch(error => {
                        console.error('提交评估失败:', error);
                        showErrorMessage('提交评估失败，请重试。');
                    });
                });
            }
        });
    }
}

/**
 * 初始化维度导航
 * @param {Assessment} assessment - Assessment实例
 */
function initDimensionNavigation(assessment) {
    const dimensionNav = document.getElementById('dimension-nav');
    
    if (!dimensionNav) return;
    
    const dimensions = assessment.getDimensions();
    
    // 清空导航
    dimensionNav.innerHTML = '';
    
    // 创建维度导航项
    dimensions.forEach((dimension, index) => {
        const navItem = document.createElement('li');
        const navLink = document.createElement('a');
        navLink.href = '#';
        navLink.textContent = dimension.name;
        navLink.addEventListener('click', function(e) {
            e.preventDefault();
            // 保存当前答案
            saveCurrentAnswer(assessment);
            
            // 切换到选中的维度
            assessment.goToDimension(index);
            renderCurrentQuestion(assessment);
            updateProgressDisplay(assessment);
            
            // 更新导航高亮
            dimensionNav.querySelectorAll('a').forEach(a => a.classList.remove('active'));
            this.classList.add('active');
        });
        
        // 高亮当前维度
        if (index === assessment.getCurrentDimensionIndex()) {
            navLink.classList.add('active');
        }
        
        navItem.appendChild(navLink);
        dimensionNav.appendChild(navItem);
    });
}

/**
 * 保存当前答案
 * @param {Assessment} assessment - Assessment实例
 */
function saveCurrentAnswer(assessment) {
    const currentQuestion = assessment.getCurrentQuestion();
    
    if (!currentQuestion) return;
    
    let answer;
    
    if (currentQuestion.type === 'scale') {
        // 量表题答案
        const radio = document.querySelector('input[name="question-' + currentQuestion.id + '"]:checked');
        answer = radio ? radio.value : null;
    } else if (currentQuestion.type === 'text') {
        // 开放题答案
        const textarea = document.querySelector('textarea[name="question-' + currentQuestion.id + '"]');
        answer = textarea ? textarea.value : null;
    }
    
    if (answer) {
        assessment.saveAnswer(currentQuestion.id, answer);
    }
}

/**
 * 监听答案变化并自动保存
 * @param {Assessment} assessment - Assessment实例
 */
function saveAnswerOnChange(assessment) {
    const currentQuestion = assessment.getCurrentQuestion();
    
    if (!currentQuestion) return;
    
    if (currentQuestion.type === 'scale') {
        // 量表题变化监听
        const radios = document.querySelectorAll('input[name="question-' + currentQuestion.id + '"]');
        radios.forEach(radio => {
            radio.addEventListener('change', function() {
                assessment.saveAnswer(currentQuestion.id, this.value);
            });
        });
    } else if (currentQuestion.type === 'text') {
        // 开放题变化监听
        const textarea = document.querySelector('textarea[name="question-' + currentQuestion.id + '"]');
        if (textarea) {
            // 添加防抖保存
            let saveTimeout;
            textarea.addEventListener('input', function() {
                clearTimeout(saveTimeout);
                saveTimeout = setTimeout(() => {
                    assessment.saveAnswer(currentQuestion.id, this.value);
                }, 500);
            });
        }
    }
}

/**
 * 更新按钮状态
 * @param {Assessment} assessment - Assessment实例
 */
function updateButtonStates(assessment) {
    const prevButton = document.getElementById('btn-prev');
    const nextButton = document.getElementById('btn-next');
    const submitButton = document.getElementById('btn-finish');
    
    // 更新上一题按钮状态
    if (prevButton) {
        if (assessment.hasPreviousQuestion()) {
            prevButton.classList.remove('disabled');
            prevButton.removeAttribute('disabled');
        } else {
            prevButton.classList.add('disabled');
            prevButton.setAttribute('disabled', 'disabled');
        }
    }
    
    // 更新下一题按钮状态
    if (nextButton) {
        if (assessment.hasNextQuestion()) {
            nextButton.classList.remove('disabled');
            nextButton.removeAttribute('disabled');
        } else {
            nextButton.classList.add('disabled');
            nextButton.setAttribute('disabled', 'disabled');
        }
    }
    
    // 更新提交按钮状态
    if (submitButton) {
        if (assessment.isLastQuestion()) {
            submitButton.classList.remove('hidden');
        } else {
            submitButton.classList.add('hidden');
        }
    }
}

/**
 * 更新进度显示
 * @param {Assessment} assessment - Assessment实例
 */
function updateProgressDisplay(assessment) {
    const progressBar = document.getElementById('assessment-progress');
    const progressText = document.getElementById('progress-text');
    
    if (!progressBar || !progressText) return;
    
    const totalQuestions = assessment.getTotalQuestions();
    const completedQuestions = assessment.getCompletedQuestionsCount();
    const currentQuestionIndex = assessment.getCurrentQuestionIndex();
    
    // 更新进度条
    const progressPercentage = totalQuestions > 0 ? (completedQuestions / totalQuestions) * 100 : 0;
    progressBar.style.width = progressPercentage + '%';
    
    // 更新进度文本
    progressText.textContent = `已完成 ${completedQuestions}/${totalQuestions} 题`;
    
    // 更新维度标题
    const dimensionTitle = document.getElementById('dimension-title');
    if (dimensionTitle) {
        const currentDimension = assessment.getCurrentDimension();
        dimensionTitle.textContent = currentDimension ? currentDimension.name : '';
    }
    
    // 更新问题序号
    const questionNumber = document.getElementById('question-number');
    if (questionNumber) {
        questionNumber.textContent = `${currentQuestionIndex + 1}`;
    }
}

/**
 * 显示成功消息
 * @param {string} message - 消息内容
 */
function showSuccessMessage(message) {
    // 这里可以实现显示成功消息的逻辑
    console.log('Success:', message);
    
    // 简单的消息提示
    const messageElement = document.createElement('div');
    messageElement.className = 'success-message';
    messageElement.textContent = message;
    messageElement.style.position = 'fixed';
    messageElement.style.top = '20px';
    messageElement.style.right = '20px';
    messageElement.style.padding = '12px 20px';
    messageElement.style.backgroundColor = '#4CAF50';
    messageElement.style.color = 'white';
    messageElement.style.borderRadius = '4px';
    messageElement.style.zIndex = '1000';
    document.body.appendChild(messageElement);
    
    setTimeout(() => {
        messageElement.remove();
    }, 3000);
}

/**
 * 显示错误消息
 * @param {string} message - 消息内容
 */
function showErrorMessage(message) {
    // 这里可以实现显示错误消息的逻辑
    console.error('Error:', message);
    
    // 简单的消息提示
    const messageElement = document.createElement('div');
    messageElement.className = 'error-message';
    messageElement.textContent = message;
    messageElement.style.position = 'fixed';
    messageElement.style.top = '20px';
    messageElement.style.right = '20px';
    messageElement.style.padding = '12px 20px';
    messageElement.style.backgroundColor = '#f44336';
    messageElement.style.color = 'white';
    messageElement.style.borderRadius = '4px';
    messageElement.style.zIndex = '1000';
    document.body.appendChild(messageElement);
    
    setTimeout(() => {
        messageElement.remove();
    }, 3000);
}

/**
 * 初始化语音助手功能
 */
function initVoiceAssistant() {
    // 获取语音助手相关元素
    const voiceAssistantBtn = document.getElementById('voice-assistant-btn');
    const voicePanel = document.getElementById('voice-panel');
    const voicePanelClose = document.getElementById('voice-panel-close');
    const readCurrentQuestionBtn = document.getElementById('read-current-question');
    const stopVoiceBtn = document.getElementById('stop-voice');
    const voiceStatus = document.getElementById('voice-status');
    
    // 检查浏览器是否支持语音合成
    const isSpeechSupported = 'speechSynthesis' in window;
    
    // 如果不支持语音合成，禁用相关功能
    if (!isSpeechSupported) {
        if (voiceStatus) {
            voiceStatus.innerHTML = '<span style="color: red;">您的浏览器不支持语音朗读功能</span>';
        }
        if (readCurrentQuestionBtn) {
            readCurrentQuestionBtn.disabled = true;
            readCurrentQuestionBtn.classList.add('disabled');
        }
        
        console.warn('SpeechSynthesis API 不可用，浏览器不支持语音朗读功能');
    }
    
    // 检查是否有语音助手元素
    if (!voiceAssistantBtn || !voicePanel) {
        console.warn('未找到语音助手相关元素');
        return;
    }
    
    // 打开/关闭语音面板
    function toggleVoicePanel() {
        if (voicePanel.style.display === 'none' || voicePanel.style.display === '') {
            voicePanel.style.display = 'block';
            // 添加淡入动画
            voicePanel.style.opacity = '0';
            setTimeout(() => {
                voicePanel.style.transition = 'opacity 0.3s ease';
                voicePanel.style.opacity = '1';
            }, 10);
        } else {
            // 添加淡出动画
            voicePanel.style.opacity = '0';
            setTimeout(() => {
                voicePanel.style.display = 'none';
            }, 300);
        }
    }
    
    // 朗读当前问题
    function readCurrentQuestion() {
        if (!isSpeechSupported) {
            alert('您的浏览器不支持语音朗读功能');
            return;
        }
        
        // 获取当前问题文本
        const activeQuestion = document.querySelector('.question-container.active .question-content');
        if (!activeQuestion) {
            console.warn('未找到当前问题');
            return;
        }
        
        const questionText = activeQuestion.textContent.trim();
        if (!questionText) {
            console.warn('问题文本为空');
            return;
        }
        
        // 停止之前的朗读
        window.speechSynthesis.cancel();
        
        // 更新状态
        if (voiceStatus) {
            voiceStatus.innerHTML = '<span style="color: #28a745;">正在朗读...</span>';
        }
        
        // 创建语音实例
        const utterance = new SpeechSynthesisUtterance(questionText);
        utterance.lang = 'zh-CN';
        utterance.volume = 1; // 音量 (0-1)
        utterance.rate = 1; // 语速 (0.1-10)
        utterance.pitch = 1; // 音调 (0-2)
        
        // 设置语音朗读结束后的回调
        utterance.onend = function() {
            if (voiceStatus) {
                voiceStatus.innerHTML = '<span>语音助手已就绪</span>';
            }
        };
        
        // 设置语音朗读错误的回调
        utterance.onerror = function(event) {
            console.error('语音朗读出错:', event.error);
            if (voiceStatus) {
                voiceStatus.innerHTML = '<span style="color: red;">朗读失败，请重试</span>';
            }
        };
        
        // 开始朗读
        window.speechSynthesis.speak(utterance);
    }
    
    // 停止朗读
    function stopVoice() {
        if (!isSpeechSupported) {
            return;
        }
        
        window.speechSynthesis.cancel();
        
        // 更新状态
        if (voiceStatus) {
            voiceStatus.innerHTML = '<span>语音助手已就绪</span>';
        }
    }
    
    // 添加事件监听器
    voiceAssistantBtn.addEventListener('click', toggleVoicePanel);
    
    if (voicePanelClose) {
        voicePanelClose.addEventListener('click', toggleVoicePanel);
    }
    
    if (readCurrentQuestionBtn) {
        readCurrentQuestionBtn.addEventListener('click', readCurrentQuestion);
    }
    
    if (stopVoiceBtn) {
        stopVoiceBtn.addEventListener('click', stopVoice);
    }
    
    // 点击面板外部关闭面板
    document.addEventListener('click', function(event) {
        if (!voiceAssistantBtn.contains(event.target) && 
            !voicePanel.contains(event.target) && 
            voicePanel.style.display === 'block') {
            toggleVoicePanel();
        }
    });
    
    console.log('语音助手功能已初始化');
}

// 在页面加载完成后初始化语音助手
document.addEventListener('DOMContentLoaded', function() {
    // 检查是否在评估页面
    if (window.location.pathname.includes('assessment.html')) {
        // 等待一小段时间，确保页面其他元素已经加载完成
        setTimeout(initVoiceAssistant, 1000);
    }
});