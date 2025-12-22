/**
 * 应用主入口文件
 * 整合所有功能模块，确保模块间的兼容性
 */

// 页面加载后执行的初始化函数
document.addEventListener('DOMContentLoaded', function() {
    try {
        // 初始化导航管理器
        if (typeof window.NavManager !== 'undefined') {
            window.NavManager.init();
        }
        
        // 检查Auth对象是否存在和isLoggedIn是否是函数
        if (typeof window.Auth === 'undefined' || typeof window.Auth.isLoggedIn !== 'function') {
            console.log('Auth对象或isLoggedIn方法不存在，使用模拟Auth对象');
            
            // 创建一个模拟的Auth对象作为后备
            window.Auth = {
                isLoggedIn: function() {
                    return localStorage.getItem('userToken') !== null || document.cookie.includes('userToken');
                },
                getUserInfo: function() {
                    try {
                        let userInfo = localStorage.getItem('userInfo');
                        if (!userInfo) {
                            const cookieMatch = document.cookie.match(/userInfo=([^;]+)/);
                            if (cookieMatch) {
                                userInfo = decodeURIComponent(cookieMatch[1]);
                            }
                        }
                        return userInfo ? JSON.parse(userInfo) : null;
                    } catch (e) {
                        console.error('获取用户信息失败:', e);
                        return null;
                    }
                },
                getToken: function() {
                    let token = localStorage.getItem('userToken');
                    if (!token) {
                        const cookieMatch = document.cookie.match(/userToken=([^;]+)/);
                        if (cookieMatch) {
                            token = cookieMatch[1];
                        }
                    }
                    return token;
                }
            };
        }
        
        // 现在安全地检查用户是否登录
        if (!window.Auth.isLoggedIn()) {
            // 如果当前不是登录页面，则跳转到登录页面
            const currentPath = window.location.pathname;
            // 使用更可靠的方式检查路径，避免子路径包含相同文件名导致的问题
            const pathParts = currentPath.split('/');
            const filename = pathParts[pathParts.length - 1];
            
            // 只有当页面不是login.html或register.html时才重定向
            // 这样可以避免在login.html页面上的重定向冲突
            if (filename !== 'login.html' && filename !== 'register.html') {
                // 使用相对路径确保正确跳转
                const basePath = window.location.pathname.includes('/frontend/') ? '../' : '';
                window.location.href = basePath + 'login.html';
            }
        } else {
            // 获取当前用户信息
            const user = window.Auth.getUserInfo();
            if (user) {
                // 更新导航栏中的用户信息
                const userNav = document.getElementById('user-nav');
                if (userNav) {
                    const usernameElement = document.getElementById('current-username');
                    const roleElement = document.getElementById('current-role');
                    const logoutBtn = document.getElementById('logout-btn');
                    
                    // 只更新内容，不覆盖整个结构
                    if (usernameElement) {
                        usernameElement.textContent = user.username;
                    }
                    
                    if (roleElement) {
                        // 根据角色显示对应的中文名称
                        let roleText = '用户';
                        if (user.role === 'admin') {
                            roleText = '管理员';
                        } else if (user.role === 'teacher') {
                            roleText = '教员';
                        } else if (user.role === 'student' || user.role === 'user') {
                            roleText = '学员';
                        }
                        roleElement.textContent = roleText;
                    }
                    
                    // 绑定注销按钮事件 - 避免与页面内脚本冲突
                    if (logoutBtn && !logoutBtn.dataset.eventBound) {
                        logoutBtn.addEventListener('click', function() {
                            if (window.Auth && window.Auth.logout) {
                                window.Auth.logout();
                            } else {
                                console.log('注销功能不可用');
                            }
                        });
                        logoutBtn.dataset.eventBound = 'true';
                    }
                }
            }
        }
    } catch (error) {
        console.error('初始化错误:', error);
    }
});

// 评估相关功能
const Assessment = {
    // 获取所有评估维度
    getDimensions: async () => {
        try {
            return await window.apiRequest('assessment/dimensions');
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 获取指定维度的问题
    getQuestions: async (dimensionId) => {
        try {
            return await window.apiRequest(`assessment/dimensions/${dimensionId}/questions`);
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 开始新的评估
    startAssessment: async () => {
        try {
            return await window.apiRequest('assessment/start', { method: 'POST' });
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 提交评估答案
    submitAnswers: async (assessmentId, answers) => {
        try {
            const result = await window.apiRequest('assessment/answers/batch', {
                method: 'POST',
                body: JSON.stringify({ assessment_id: assessmentId, answers })
            });
            window.showSuccess('答案提交成功');
            return result;
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 完成评估
    completeAssessment: async (assessmentId) => {
        try {
            const result = await window.apiRequest(`assessment/${assessmentId}/complete`, { 
                method: 'POST' 
            });
            window.showSuccess('评估已完成，正在生成报告...');
            return result;
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 获取评估历史
    getHistory: async () => {
        try {
            return await window.apiRequest('assessment/history');
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 获取评估详情
    getDetails: async (assessmentId) => {
        try {
            return await window.apiRequest(`assessment/${assessmentId}`);
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    }
};

// 案例相关功能
const Cases = {
    // 获取所有案例（仅教员和管理员可见）
    getAllCases: async () => {
        try {
            return await window.apiRequest('cases/');
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 获取用户的案例
    getUserCases: async () => {
        try {
            return await window.apiRequest('cases/user-cases');
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 创建新案例（仅管理员可见）
    createCase: async (caseData) => {
        try {
            const result = await window.apiRequest('cases/', {
                method: 'POST',
                body: JSON.stringify(caseData)
            });
            window.showSuccess('案例创建成功');
            return result;
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 推送案例给学员（仅教员和管理员可见）
    assignCase: async (caseId, userIds) => {
        try {
            const result = await window.apiRequest('cases/assign', {
                method: 'POST',
                body: JSON.stringify({ case_id: caseId, user_ids: userIds })
            });
            window.showSuccess('案例已推送给学员');
            return result;
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 标记案例为已完成
    completeCase: async (caseId) => {
        try {
            const result = await window.apiRequest(`cases/user-cases/${caseId}/complete`, { 
                method: 'POST' 
            });
            window.showSuccess('案例已标记为完成');
            return result;
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 获取推荐案例（根据评估结果）
    getRecommendedCases: async () => {
        try {
            return await window.apiRequest('cases/recommended');
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 删除案例（仅管理员可见）
    deleteCase: async (caseId) => {
        try {
            const result = await window.apiRequest(`cases/${caseId}`, { 
                method: 'DELETE' 
            });
            window.showSuccess('案例已删除');
            return result;
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    }
};

// 数据可视化功能
const Visualization = {
    // 绘制雷达图
    drawRadarChart: (canvasId, data) => {
        try {
            const ctx = document.getElementById(canvasId).getContext('2d');
            const labels = data.map(item => item.dimension_name);
            const scores = data.map(item => item.score);
            
            // 使用Chart.js绘制雷达图
            new Chart(ctx, {
                type: 'radar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: '领导力得分',
                        data: scores,
                        backgroundColor: 'rgba(0, 51, 102, 0.2)',
                        borderColor: 'rgba(0, 51, 102, 1)',
                        pointBackgroundColor: 'rgba(212, 160, 23, 1)',
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: 'rgba(212, 160, 23, 1)'
                    }]
                },
                options: {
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
                            display: true,
                            position: 'bottom'
                        }
                    }
                }
            });
        } catch (error) {
            console.error('绘制雷达图失败:', error);
        }
    },
    
    // 绘制条形图
    drawBarChart: (canvasId, data) => {
        try {
            const ctx = document.getElementById(canvasId).getContext('2d');
            const labels = data.map(item => item.dimension_name);
            const scores = data.map(item => item.score);
            
            new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: '领导力得分',
                        data: scores,
                        backgroundColor: 'rgba(0, 51, 102, 0.7)',
                        borderColor: 'rgba(0, 51, 102, 1)',
                        borderWidth: 1
                    }]
                },
                options: {
                    scales: {
                        y: {
                            beginAtZero: true,
                            max: 5
                        }
                    },
                    plugins: {
                        legend: {
                            display: true,
                            position: 'bottom'
                        }
                    }
                }
            });
        } catch (error) {
            console.error('绘制条形图失败:', error);
        }
    }
};

// 扩展Array原型：打乱数组顺序
if (!Array.prototype.shuffle) {
    Array.prototype.shuffle = function() {
        for (let i = this.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this[i], this[j]] = [this[j], this[i]];
        }
        return this;
    };
}

// 问卷管理相关功能
const Questions = {
    // 获取所有题目（仅管理员和教员可见）
    getAllQuestions: async () => {
        try {
            return await window.apiRequest('questions/');
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 获取指定维度的题目
    getQuestionsByDimension: async (dimensionId) => {
        try {
            return await window.apiRequest(`questions/dimension/${dimensionId}`);
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 创建新题目（仅管理员可见）
    createQuestion: async (questionData) => {
        try {
            const result = await window.apiRequest('questions/', {
                method: 'POST',
                body: JSON.stringify(questionData)
            });
            window.showSuccess('题目创建成功');
            return result;
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 更新题目（仅管理员可见）
    updateQuestion: async (questionId, questionData) => {
        try {
            const result = await window.apiRequest(`questions/${questionId}`, {
                method: 'PUT',
                body: JSON.stringify(questionData)
            });
            window.showSuccess('题目更新成功');
            return result;
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 删除题目（仅管理员可见）
    deleteQuestion: async (questionId) => {
        try {
            const result = await window.apiRequest(`questions/${questionId}`, { 
                method: 'DELETE' 
            });
            window.showSuccess('题目已删除');
            return result;
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 导出题目（仅管理员和教员可见）
    exportQuestions: async (filters = {}) => {
        try {
            // 构建查询参数
            const queryParams = new URLSearchParams();
            if (filters.dimension_id) queryParams.append('dimension_id', filters.dimension_id);
            if (filters.difficulty) queryParams.append('difficulty', filters.difficulty);
            
            const response = await fetch(`${window.Utils.API_BASE_URL}/questions/export?${queryParams}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${window.Auth.getToken()}`
                }
            });
            
            if (response.ok) {
                // 创建下载链接
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'questions_export.xlsx';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                
                window.showSuccess('题目导出成功');
                return true;
            } else {
                const data = await response.json();
                throw new Error(data.message || '导出题目失败');
            }
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    },
    
    // 获取评估维度列表
    getDimensions: async () => {
        try {
            return await window.apiRequest('dimensions/');
        } catch (error) {
            window.showError(error.message);
            throw error;
        }
    }
};

// 管理员相关功能 - 统一命名为Admin命名空间，避免与用户功能冲突
const Admin = {
    // 用户管理
    Users: {
        // 获取用户列表（带分页和搜索）
        getUsers: async (params = {}) => {
            try {
                // 构建查询参数
                const queryParams = new URLSearchParams();
                if (params.page) queryParams.append('page', params.page);
                if (params.page_size) queryParams.append('page_size', params.page_size);
                if (params.search) queryParams.append('search', params.search);
                if (params.role) queryParams.append('role', params.role);
                
                return await window.apiRequest(`admin/users/?${queryParams}`);
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 获取单个用户详情
        getUserById: async (userId) => {
            try {
                return await window.apiRequest(`admin/users/${userId}/`);
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 创建新用户
        createUser: async (userData) => {
            try {
                const result = await window.apiRequest('admin/users/', {
                    method: 'POST',
                    body: JSON.stringify(userData)
                });
                window.showSuccess('用户创建成功');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 更新用户信息
        updateUser: async (userId, userData) => {
            try {
                const result = await window.apiRequest(`admin/users/${userId}/`, {
                    method: 'PUT',
                    body: JSON.stringify(userData)
                });
                window.showSuccess('用户信息更新成功');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 删除用户
        deleteUser: async (userId) => {
            try {
                const result = await window.apiRequest(`admin/users/${userId}/`, { 
                    method: 'DELETE' 
                });
                window.showSuccess('用户已删除');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 导出用户列表
        exportUsers: async (filters = {}) => {
            try {
                // 构建查询参数
                const queryParams = new URLSearchParams();
                if (filters.role) queryParams.append('role', filters.role);
                if (filters.search) queryParams.append('search', filters.search);
                
                const response = await fetch(`${window.Utils.API_BASE_URL}/admin/users/export?${queryParams}`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${window.Auth.getToken()}`
                    }
                });
                
                if (response.ok) {
                    // 创建下载链接
                    const blob = await response.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'users_export.xlsx';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    window.URL.revokeObjectURL(url);
                    
                    window.showSuccess('用户列表导出成功');
                    return true;
                } else {
                    const data = await response.json();
                    throw new Error(data.message || '导出用户列表失败');
                }
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 获取所有角色列表
        getRoles: async () => {
            try {
                return await window.apiRequest('roles/');
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 获取用户统计数据
        getUserStats: async () => {
            try {
                return await window.apiRequest('admin/users/stats');
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        }
    },
    
    // 评估管理
    Assessments: {
        // 获取所有评估列表（带分页和搜索）
        getAllAssessments: async (params = {}) => {
            try {
                // 构建查询参数
                const queryParams = new URLSearchParams();
                for (const [key, value] of Object.entries(params)) {
                    if (value) queryParams.append(key, value);
                }
                
                return await window.apiRequest(`admin/assessments?${queryParams}`);
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 获取单个评估详情
        getAssessmentById: async (assessmentId) => {
            try {
                return await window.apiRequest(`admin/assessments/${assessmentId}`);
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 创建新评估
        createAssessment: async (assessmentData) => {
            try {
                const result = await window.apiRequest('admin/assessments', {
                    method: 'POST',
                    body: JSON.stringify(assessmentData)
                });
                window.showSuccess('评估创建成功');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 更新评估
        updateAssessment: async (assessmentId, assessmentData) => {
            try {
                const result = await window.apiRequest(`admin/assessments/${assessmentId}`, {
                    method: 'PUT',
                    body: JSON.stringify(assessmentData)
                });
                window.showSuccess('评估更新成功');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 删除评估
        deleteAssessment: async (assessmentId) => {
            try {
                const result = await window.apiRequest(`admin/assessments/${assessmentId}`, { 
                    method: 'DELETE' 
                });
                window.showSuccess('评估已删除');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 导出评估数据
        exportAssessment: async (assessmentId) => {
            try {
                const response = await fetch(`${window.Utils.API_BASE_URL}/admin/assessments/${assessmentId}/export`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${window.Auth.getToken()}`
                    }
                });
                
                if (response.ok) {
                    // 处理文件下载
                    const blob = await response.blob();
                    const urlObj = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = urlObj;
                    a.download = `评估报告_${assessmentId}.xlsx`;
                    document.body.appendChild(a);
                    a.click();
                    
                    // 清理
                    setTimeout(() => {
                        document.body.removeChild(a);
                        window.URL.revokeObjectURL(urlObj);
                    }, 0);
                    
                    return true;
                } else {
                    throw new Error(`导出评估失败: ${response.status}`);
                }
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 获取评估统计数据
        getAssessmentStats: async () => {
            try {
                return await window.apiRequest('admin/assessments/stats');
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        }
    },
    
    // 题目管理
    Questions: {
        // 获取所有题目列表（带分页和搜索）
        getAllQuestions: async (params = {}) => {
            try {
                // 构建查询参数
                const queryParams = new URLSearchParams();
                if (params instanceof URLSearchParams) {
                    queryParams = params;
                } else {
                    for (const [key, value] of Object.entries(params)) {
                        if (value) queryParams.append(key, value);
                    }
                }
                
                return await window.apiRequest(`admin/questions?${queryParams}`);
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 获取单个题目详情
        getQuestionById: async (questionId) => {
            try {
                return await window.apiRequest(`admin/questions/${questionId}`);
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 创建新题目
        createQuestion: async (questionData) => {
            try {
                const result = await window.apiRequest('admin/questions', {
                    method: 'POST',
                    body: JSON.stringify(questionData)
                });
                window.showSuccess('题目创建成功');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 更新题目
        updateQuestion: async (questionId, questionData) => {
            try {
                const result = await window.apiRequest(`admin/questions/${questionId}`, {
                    method: 'PUT',
                    body: JSON.stringify(questionData)
                });
                window.showSuccess('题目更新成功');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 删除题目
        deleteQuestion: async (questionId) => {
            try {
                const result = await window.apiRequest(`admin/questions/${questionId}`, { 
                    method: 'DELETE' 
                });
                window.showSuccess('题目已删除');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 导出题目
        exportQuestions: async (filters = {}) => {
            try {
                // 构建查询参数
                const queryParams = new URLSearchParams();
                for (const [key, value] of Object.entries(filters)) {
                    if (value) queryParams.append(key, value);
                }
                
                const response = await fetch(`${window.Utils.API_BASE_URL}/admin/questions/export?${queryParams}`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${window.Auth.getToken()}`
                    }
                });
                
                if (response.ok) {
                    // 处理文件下载
                    const blob = await response.blob();
                    const urlObj = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = urlObj;
                    a.download = `题库导出_${new Date().toISOString().split('T')[0]}.xlsx`;
                    document.body.appendChild(a);
                    a.click();
                    
                    // 清理
                    setTimeout(() => {
                        document.body.removeChild(a);
                        window.URL.revokeObjectURL(urlObj);
                    }, 0);
                    
                    return true;
                } else {
                    throw new Error(`导出题目失败: ${response.status}`);
                }
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 获取题目维度列表
        getDimensions: async () => {
            try {
                return await window.apiRequest('admin/questions/dimensions');
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 获取题目统计数据
        getQuestionStats: async () => {
            try {
                return await window.apiRequest('admin/questions/stats');
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        }
    },
    
    // 案例管理
    Cases: {
        // 获取所有案例列表（带分页和搜索）
        getAllCases: async (params = {}) => {
            try {
                // 构建查询参数
                const queryParams = new URLSearchParams();
                for (const [key, value] of Object.entries(params)) {
                    if (value) queryParams.append(key, value);
                }
                
                return await window.apiRequest(`admin/cases?${queryParams}`);
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 获取单个案例详情
        getCaseById: async (caseId) => {
            try {
                return await window.apiRequest(`admin/cases/${caseId}`);
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 创建新案例
        createCase: async (caseData) => {
            try {
                const result = await window.apiRequest('admin/cases', {
                    method: 'POST',
                    body: JSON.stringify(caseData)
                });
                window.showSuccess('案例创建成功');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 更新案例
        updateCase: async (caseId, caseData) => {
            try {
                const result = await window.apiRequest(`admin/cases/${caseId}`, {
                    method: 'PUT',
                    body: JSON.stringify(caseData)
                });
                window.showSuccess('案例更新成功');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 删除案例
        deleteCase: async (caseId) => {
            try {
                const result = await window.apiRequest(`admin/cases/${caseId}`, { 
                    method: 'DELETE' 
                });
                window.showSuccess('案例已删除');
                return result;
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 导出案例
        exportCases: async (filters = {}) => {
            try {
                // 构建查询参数
                const queryParams = new URLSearchParams();
                for (const [key, value] of Object.entries(filters)) {
                    if (value) queryParams.append(key, value);
                }
                
                const response = await fetch(`${window.Utils.API_BASE_URL}/admin/cases/export?${queryParams}`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${window.Auth.getToken()}`
                    }
                });
                
                if (response.ok) {
                    // 处理文件下载
                    const blob = await response.blob();
                    const urlObj = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = urlObj;
                    a.download = `案例库导出_${new Date().toISOString().split('T')[0]}.xlsx`;
                    document.body.appendChild(a);
                    a.click();
                    
                    // 清理
                    setTimeout(() => {
                        document.body.removeChild(a);
                        window.URL.revokeObjectURL(urlObj);
                    }, 0);
                    
                    return true;
                } else {
                    throw new Error(`导出案例失败: ${response.status}`);
                }
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        },
        
        // 获取案例统计数据
        getCaseStats: async () => {
            try {
                return await window.apiRequest('admin/cases/stats');
            } catch (error) {
                window.showError(error.message);
                throw error;
            }
        }
    }
};

// 将所有对象挂载到window对象上，使其在全局作用域中可用
window.Assessment = Assessment;
window.Cases = Cases;
window.Questions = Questions;
window.Visualization = Visualization;
window.Admin = Admin;

// 移除重复的全局函数定义，使用Utils模块中的函数
if (typeof window.showError !== 'undefined') {
    delete window.showError;
}
if (typeof window.showSuccess !== 'undefined') {
    delete window.showSuccess;
}
if (typeof window.showLoading !== 'undefined') {
    delete window.showLoading;
}
if (typeof window.hideLoading !== 'undefined') {
    delete window.hideLoading;
}

// 重新导出工具函数，确保向后兼容
window.showError = window.Utils.showError;
window.showSuccess = window.Utils.showSuccess;
window.showLoading = window.Utils.showLoading;
window.hideLoading = window.Utils.hideLoading;
window.apiRequest = window.Utils.apiRequest;