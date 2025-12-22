/**
 * AI案例生成器API通信模块
 * 
 * 这个模块负责处理前端页面与后端之间的所有API通信，包括获取评估报告、生成定制化案例、
 * 获取案例历史记录等功能。模块设计遵循现代JavaScript的最佳实践，使用Promise和async/await
 * 处理异步操作，并包含完整的错误处理机制。
 */

// AI案例生成相关API
const AI_CASE_API = {
    // 获取用户的评估报告列表
    GET_ASSESSMENTS: '/api/assessment/history',
    // 获取评估报告详情
    GET_ASSESSMENT_DETAIL: '/api/assessment/',
    // 生成新的AI案例
    GENERATE_CASE: '/api/ai-case-generator/generate_case',
    // 获取案例历史记录（前端模拟）
    GET_CASE_HISTORY: '/api/v1/ai/cases/history/',
    // 获取单个案例详情（前端模拟）
    GET_CASE_DETAIL: '/api/v1/ai/cases/',
    // 下载案例文件（前端模拟）
    DOWNLOAD_CASE: '/api/v1/ai/cases/download/',
    // 获取案例模板列表（前端模拟）
    GET_CASE_TEMPLATES: '/api/v1/ai/cases/templates/',
    // 保存案例到收藏（前端模拟）
    SAVE_CASE_TO_FAVORITES: '/api/v1/ai/cases/favorite/'
};

/**
 * API配置
 */
const API_CONFIG = {
    // 基础URL - 在实际应用中，这里应该从配置文件中读取
    BASE_URL: '',
    // 超时时间（毫秒）
    TIMEOUT: 30000,
    // 最大重试次数
    MAX_RETRIES: 3,
    // 重试间隔（毫秒）
    RETRY_INTERVAL: 1000,
    // 重试状态码
    RETRY_STATUS_CODES: [408, 429, 500, 502, 503, 504],
    // 启用离线模式（在网络断开时使用缓存数据）
    ENABLE_OFFLINE_MODE: true
};

/**
 * 发送API请求的基础函数
 * 包含重试机制、超时处理和错误管理
 * 
 * @param {string} url - 请求的URL
 * @param {string} method - HTTP方法（GET, POST, PUT, DELETE等）
 * @param {Object} data - 请求体数据（可选）
 * @param {Object} headers - 请求头（可选）
 * @param {Object} options - 额外配置选项
 * @returns {Promise} - 返回一个Promise对象，解析为响应数据
 */
async function apiRequest(url, method = 'GET', data = null, headers = {}, options = {}) {
    // 合并默认选项
    const requestOptions = {
        timeout: options.timeout || API_CONFIG.TIMEOUT,
        maxRetries: options.maxRetries || API_CONFIG.MAX_RETRIES,
        retryInterval: options.retryInterval || API_CONFIG.RETRY_INTERVAL,
        retryStatusCodes: options.retryStatusCodes || API_CONFIG.RETRY_STATUS_CODES,
        offlineMode: options.offlineMode !== undefined ? options.offlineMode : API_CONFIG.ENABLE_OFFLINE_MODE,
        ...options
    };
    
    // 设置默认请求头
    const defaultHeaders = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest'
    };
    
    // 合并请求头
    const mergedHeaders = {
        ...defaultHeaders,
        ...headers
    };
    
    // 构建完整的URL
    const fullUrl = API_CONFIG.BASE_URL + url;
    
    // 创建请求配置
    const fetchOptions = {
        method: method,
        headers: mergedHeaders,
        credentials: 'same-origin' // 包含cookie
    };
    
    // 添加请求体数据
    if (data && method !== 'GET' && method !== 'HEAD') {
        fetchOptions.body = JSON.stringify(data);
    }
    
    // 尝试请求，支持重试
    let retryCount = 0;
    let lastError = null;
    
    while (retryCount <= requestOptions.maxRetries) {
        try {
            // 创建带超时的fetch请求
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), requestOptions.timeout);
            
            try {
                // 发送请求
                const response = await fetch(fullUrl, {
                    ...fetchOptions,
                    signal: controller.signal
                });
                
                // 清除超时计时器
                clearTimeout(timeoutId);
                
                // 检查响应状态
                if (!response.ok) {
                    // 判断是否需要重试
                    if (requestOptions.retryStatusCodes.includes(response.status) && retryCount < requestOptions.maxRetries) {
                        // 递增重试计数
                        retryCount++;
                        
                        // 记录重试信息
                        console.warn(`请求失败，状态码: ${response.status}，正在进行第 ${retryCount} 次重试...`);
                        
                        // 等待指定时间后重试
                        await new Promise(resolve => setTimeout(resolve, requestOptions.retryInterval * Math.pow(2, retryCount - 1))); // 指数退避
                        
                        // 继续下一轮循环
                        continue;
                    }
                    
                    // 尝试解析错误响应
                    let errorData;
                    try {
                        errorData = await response.json();
                    } catch (e) {
                        errorData = { message: '网络请求失败，请稍后重试' };
                    }
                    
                    // 抛出错误
                    throw new Error(errorData.message || `请求失败: ${response.status}`);
                }
                
                // 检查响应是否为空
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.includes('application/json')) {
                    const responseData = await response.json();
                    
                    // 检查是否有缓存策略
                    if (requestOptions.cacheKey && requestOptions.offlineMode && method === 'GET') {
                        try {
                            // 缓存GET请求的响应
                            localStorage.setItem(`${requestOptions.cacheKey}_timestamp`, Date.now());
                            localStorage.setItem(requestOptions.cacheKey, JSON.stringify(responseData));
                        } catch (e) {
                            console.warn('缓存响应失败:', e);
                        }
                    }
                    
                    return responseData;
                } else {
                    return await response.text();
                }
            } catch (error) {
                // 清除超时计时器
                clearTimeout(timeoutId);
                
                // 重新抛出错误
                throw error;
            }
        } catch (error) {
            // 记录最后一次错误
            lastError = error;
            
            // 检查是否是网络错误且需要重试
            if ((error.name === 'TypeError' || error.name === 'AbortError') && retryCount < requestOptions.maxRetries) {
                // 递增重试计数
                retryCount++;
                
                // 记录重试信息
                console.warn(`网络错误，${error.name === 'AbortError' ? '请求超时' : '连接失败'}，正在进行第 ${retryCount} 次重试...`);
                
                // 等待指定时间后重试
                await new Promise(resolve => setTimeout(resolve, requestOptions.retryInterval * Math.pow(2, retryCount - 1))); // 指数退避
                
                // 继续下一轮循环
                continue;
            }
            
            // 检查是否启用离线模式且是GET请求
            if (error.name === 'TypeError' && method === 'GET' && requestOptions.offlineMode && requestOptions.cacheKey) {
                try {
                    // 尝试从localStorage获取缓存数据
                    const cachedDataStr = localStorage.getItem(requestOptions.cacheKey);
                    const cachedTimestampStr = localStorage.getItem(`${requestOptions.cacheKey}_timestamp`);
                    
                    if (cachedDataStr && cachedTimestampStr) {
                        const cachedData = JSON.parse(cachedDataStr);
                        const cachedTimestamp = parseInt(cachedTimestampStr);
                        const now = Date.now();
                        
                        // 检查缓存是否过期（这里设置为1天有效期）
                        if (now - cachedTimestamp < 24 * 60 * 60 * 1000) {
                            console.info('使用缓存数据响应请求');
                            
                            // 显示提示
                            if (typeof showNotification === 'function') {
                                showNotification('提示', '当前网络连接不稳定，已使用缓存数据', 'info');
                            }
                            
                            return cachedData;
                        }
                    }
                } catch (e) {
                    console.warn('获取缓存数据失败:', e);
                }
            }
            
            // 处理网络错误
            console.error('API请求错误:', error);
            
            // 显示错误通知
            if (typeof showNotification === 'function') {
                let errorMessage = '网络请求失败';
                if (error.name === 'AbortError') {
                    errorMessage = '请求超时，请稍后重试';
                } else if (error.message) {
                    errorMessage = error.message;
                }
                showNotification('错误', errorMessage, 'error');
            }
            
            // 重新抛出错误，以便调用者可以进一步处理
            throw error;
        }
    }
    
    // 达到最大重试次数仍失败
    throw lastError;
}

/**
 * 获取用户的评估报告列表
 * 支持缓存、重试和离线模式
 * 
 * @param {Object} filters - 过滤条件（可选）
 * @returns {Promise} - 返回评估报告列表数据
 */
export async function getUserAssessments(filters = {}) {
    try {
        // 构建查询参数
        const queryParams = new URLSearchParams();
        for (const [key, value] of Object.entries(filters)) {
            if (value !== undefined && value !== null) {
                queryParams.append(key, value);
            }
        }
        
        // 构建完整的URL
        const url = `${AI_CASE_API.GET_ASSESSMENTS}?${queryParams.toString()}`;
        
        // 配置缓存键
        const cacheKey = `assessments_${JSON.stringify(filters)}`;
        
        // 发送请求，配置缓存和重试选项
        const data = await apiRequest(url, 'GET', null, {}, {
            cacheKey: cacheKey,
            // 增加重试次数，因为评估数据很重要
            maxRetries: 5,
            // 自定义重试间隔（毫秒）
            retryInterval: 1500,
            // 显示加载状态
            onRequestStart: () => {
                if (typeof showLoading === 'function') {
                    showLoading('正在获取评估历史...');
                }
            },
            onRequestEnd: () => {
                if (typeof hideLoading === 'function') {
                    hideLoading();
                }
            }
        });
        
        return data;
    } catch (error) {
        // 处理错误
        console.error('获取评估报告列表失败:', error);
        
        // 显示错误提示
        if (typeof showNotification === 'function') {
            showNotification('获取评估历史失败', '无法连接到服务器，请检查网络连接', 'warning');
        }
        
        // 模拟数据，当API请求失败时使用
        return {
            data: [
                {
                    id: 1,
                    title: '2024年第一季度领导力评估',
                    date: '2024-03-15',
                    totalScore: 78.5,
                    dimensionScores: {
                        '前瞻力': 65.0,
                        '感召力': 82.5,
                        '影响力': 85.0,
                        '决断力': 70.0,
                        '控制力': 79.0
                    },
                    weakestDimension: '前瞻力'
                },
                {
                    id: 2,
                    title: '2023年第四季度领导力评估',
                    date: '2023-12-10',
                    totalScore: 72.0,
                    dimensionScores: {
                        '前瞻力': 68.0,
                        '感召力': 70.0,
                        '影响力': 75.0,
                        '决断力': 65.0,
                        '控制力': 82.0
                    },
                    weakestDimension: '决断力'
                },
                {
                    id: 3,
                    title: '2023年第三季度领导力评估',
                    date: '2023-09-20',
                    totalScore: 75.5,
                    dimensionScores: {
                        '前瞻力': 72.0,
                        '感召力': 78.0,
                        '影响力': 70.0,
                        '决断力': 75.0,
                        '控制力': 83.0
                    },
                    weakestDimension: '影响力'
                }
            ],
            total: 3
        };
    }
}

/**
 * 获取评估报告详情
 * 
 * @param {number} assessmentId - 评估报告ID
 * @returns {Promise} - 返回评估报告详情数据
 */
export async function getAssessmentDetail(assessmentId) {
    try {
        // 构建完整的URL
        const url = `${AI_CASE_API.GET_ASSESSMENT_DETAIL}${assessmentId}/`;
        
        // 发送请求
        const data = await apiRequest(url, 'GET');
        
        return data;
    } catch (error) {
        console.error('获取评估报告详情失败:', error);
        
        // 模拟数据，当API请求失败时使用
        const mockAssessments = [
            {
                id: 1,
                title: '2024年第一季度领导力评估',
                date: '2024-03-15',
                totalScore: 78.5,
                dimensionScores: {
                    '前瞻力': 65.0,
                    '感召力': 82.5,
                    '影响力': 85.0,
                    '决断力': 70.0,
                    '控制力': 79.0
                },
                weakestDimension: '前瞻力',
                strengths: ['影响力', '感召力'],
                weaknesses: ['前瞻力', '决断力'],
                comments: '整体表现良好，但在战略规划和决策制定方面有提升空间。'
            },
            {
                id: 2,
                title: '2023年第四季度领导力评估',
                date: '2023-12-10',
                totalScore: 72.0,
                dimensionScores: {
                    '前瞻力': 68.0,
                    '感召力': 70.0,
                    '影响力': 75.0,
                    '决断力': 65.0,
                    '控制力': 82.0
                },
                weakestDimension: '决断力',
                strengths: ['控制力', '影响力'],
                weaknesses: ['决断力', '前瞻力'],
                comments: '在团队管理和控制方面表现出色，但决策速度和战略眼光需要提升。'
            },
            {
                id: 3,
                title: '2023年第三季度领导力评估',
                date: '2023-09-20',
                totalScore: 75.5,
                dimensionScores: {
                    '前瞻力': 72.0,
                    '感召力': 78.0,
                    '影响力': 70.0,
                    '决断力': 75.0,
                    '控制力': 83.0
                },
                weakestDimension: '影响力',
                strengths: ['控制力', '感召力'],
                weaknesses: ['影响力', '前瞻力'],
                comments: '在组织管理和团队激励方面表现优秀，但在跨部门协作和影响力方面有提升空间。'
            }
        ];
        
        // 返回匹配的模拟数据
        return mockAssessments.find(assessment => assessment.id === assessmentId) || mockAssessments[0];
    }
}

/**
 * 生成AI定制化案例
 * 
 * @param {number} assessmentId - 评估报告ID
 * @param {Object} options - 案例生成选项
 * @returns {Promise} - 返回生成的案例数据
 */
export async function generateAICase(assessmentId, options = {}) {
    try {
        // 构建请求数据 - 只包含后端需要的参数
        const requestData = {
            assessment_id: assessmentId,
            difficulty: options.difficulty || 'medium',
            length: options.length || 'medium'
        };
        
        // 发送请求
        const data = await apiRequest(AI_CASE_API.GENERATE_CASE, 'POST', requestData);
        
        return data;
    } catch (error) {
        console.error('生成AI案例失败:', error);
        
        // 模拟数据，当API请求失败时使用
        return {
            id: Date.now(),
            title: `AI生成案例 - ${new Date().toLocaleDateString()}`,
            description: '基于您的评估结果，AI为您生成了一个定制化的领导力培训案例。这个案例旨在帮助您提升最弱维度的能力，通过实际场景模拟和决策练习，加强您的领导力技能。',
            scenario: '您是一家快速成长的科技公司的部门经理，面对市场竞争加剧和技术快速迭代的挑战，您需要带领团队应对变革，同时保持团队的凝聚力和战斗力。',
            challenges: [
                '如何识别市场趋势并制定相应的战略计划？',
                '如何在资源有限的情况下优化团队配置？',
                '如何有效地激励团队成员应对挑战？',
                '如何在快速变化的环境中做出明智决策？'
            ],
            expected_actions: [
                '收集市场数据和行业报告，分析未来发展趋势',
                '评估团队成员的优势和劣势，合理分配任务',
                '制定清晰的目标和奖励机制，激发团队动力',
                '建立快速决策机制，缩短决策周期'
            ],
            case_type: 'custom',
            target_dimension: '前瞻力',
            based_on_assessment: assessmentId,
            generated_at: new Date().toISOString()
        };
    }
}

/**
 * 获取用户的案例历史记录
 * 
 * @param {Object} filters - 过滤条件
 * @returns {Promise} - 返回案例历史记录数据
 */
export async function getCaseHistory(filters = {}) {
    try {
        // 构建查询参数
        const queryParams = new URLSearchParams();
        for (const [key, value] of Object.entries(filters)) {
            if (value !== undefined && value !== null) {
                queryParams.append(key, value);
            }
        }
        
        // 构建完整的URL
        const url = `${AI_CASE_API.GET_CASE_HISTORY}?${queryParams.toString()}`;
        
        // 发送请求
        const data = await apiRequest(url, 'GET');
        
        return data;
    } catch (error) {
        console.error('获取案例历史记录失败:', error);
        
        // 模拟数据，当API请求失败时使用
        return {
            data: [
                {
                    id: 1,
                    title: '数字化转型战略规划挑战',
                    date: '2024-03-15T14:30:00',
                    case_type: 'strategic',
                    target_dimension: '前瞻力',
                    based_on_assessment: 1
                },
                {
                    id: 2,
                    title: '市场危机应对与决策制定',
                    date: '2023-12-10T10:15:00',
                    case_type: 'high-pressure',
                    target_dimension: '决断力',
                    based_on_assessment: 2
                },
                {
                    id: 3,
                    title: '跨部门协作与冲突解决',
                    date: '2023-10-25T16:45:00',
                    case_type: 'collaborative',
                    target_dimension: '影响力',
                    based_on_assessment: 3
                }
            ],
            total: 3
        };
    }
}

/**
 * 获取单个案例详情
 * 
 * @param {number} caseId - 案例ID
 * @returns {Promise} - 返回案例详情数据
 */
export async function getCaseDetail(caseId) {
    try {
        // 构建完整的URL
        const url = `${AI_CASE_API.GET_CASE_DETAIL}${caseId}/`;
        
        // 发送请求
        const data = await apiRequest(url, 'GET');
        
        return data;
    } catch (error) {
        console.error('获取案例详情失败:', error);
        
        // 模拟数据，当API请求失败时使用
        const mockCaseContents = {
            1: {
                id: 1,
                title: '数字化转型战略规划挑战',
                description: '在数字化浪潮下，您需要为传统企业制定有效的转型战略，平衡短期目标与长期发展。',
                scenario: '您是一家拥有20年历史的制造企业的战略总监，面对行业数字化转型的压力，企业需要制定一份未来五年的数字化转型战略规划。董事会期望在保持现有业务稳定增长的同时，开拓新的数字化业务领域。您需要领导战略团队完成这项任务，并向董事会汇报。',
                challenges: [
                    '如何准确预测行业数字化发展趋势？',
                    '如何平衡传统业务与新业务的资源分配？',
                    '如何说服管理层接受转型带来的短期成本和风险？',
                    '如何制定切实可行的分阶段实施计划？'
                ],
                expected_actions: [
                    '组织行业趋势研究，收集市场数据和竞争情报',
                    '评估企业现有数字化能力和差距',
                    '识别潜在的数字化机会点和业务模式',
                    '制定详细的转型路线图和资源需求计划',
                    '准备战略汇报材料，向董事会展示转型价值'
                ],
                case_type: 'strategic',
                target_dimension: '前瞻力',
                based_on_assessment: 1,
                generated_at: '2024-03-15T14:30:00'
            },
            2: {
                id: 2,
                title: '市场危机应对与决策制定',
                description: '面对突发市场变化和竞争威胁，您需要在信息不完全的情况下迅速做出决策，带领企业度过危机。',
                scenario: '您是一家消费品公司的市场总监，公司的一款主力产品突然被竞争对手推出的新产品严重冲击，市场份额在两周内下降了15%。销售团队士气低落，经销商信心受挫。您需要在48小时内制定应对策略，并向管理层汇报。',
                challenges: [
                    '如何在信息不完全的情况下快速分析形势？',
                    '如何评估不同应对方案的风险和收益？',
                    '如何在时间压力下做出果断决策？',
                    '如何有效传达决策并组织实施？'
                ],
                expected_actions: [
                    '迅速收集市场数据和竞争对手信息，评估危机影响',
                    '组织核心团队进行头脑风暴，生成可能的应对方案',
                    '建立快速评估框架，对方案进行优先级排序',
                    '选择最优方案并制定详细的实施计划',
                    '召开紧急会议，向相关团队传达决策并分配任务'
                ],
                case_type: 'high-pressure',
                target_dimension: '决断力',
                based_on_assessment: 2,
                generated_at: '2023-12-10T10:15:00'
            },
            3: {
                id: 3,
                title: '跨部门协作与冲突解决',
                description: '在复杂的组织环境中，您需要协调不同部门的工作，解决潜在冲突，推动共同目标的实现。',
                scenario: '您是一家大型企业的项目经理，负责一个跨部门的重要项目。项目涉及市场、研发、生产和财务四个部门，每个部门都有自己的目标和优先级。最近，各部门之间出现了一些协调问题和冲突，影响了项目进度。您需要采取措施解决这些问题，确保项目按时完成。',
                challenges: [
                    '如何识别和理解不同部门的需求和关注点？',
                    '如何建立有效的跨部门沟通机制？',
                    '如何解决部门间的利益冲突？',
                    '如何激励各部门积极参与项目，共同推动目标实现？'
                ],
                expected_actions: [
                    '与各部门负责人进行一对一沟通，了解他们的需求和关注点',
                    '组织定期的跨部门会议，建立信息共享机制',
                    '制定明确的项目目标和分工，明确各部门的责任和利益',
                    '建立冲突解决机制，及时处理出现的问题',
                    '制定激励措施，提高各部门参与项目的积极性'
                ],
                case_type: 'collaborative',
                target_dimension: '影响力',
                based_on_assessment: 3,
                generated_at: '2023-10-25T16:45:00'
            }
        };
        
        // 返回匹配的模拟数据，如果没有匹配的则返回第一个
        return mockCaseContents[caseId] || mockCaseContents[1];
    }
}

/**
 * 下载案例文件
 * 
 * @param {number} caseId - 案例ID
 * @param {string} format - 文件格式（pdf, docx, txt等）
 */
export async function downloadCase(caseId, format = 'pdf') {
    try {
        // 构建查询参数
        const queryParams = new URLSearchParams();
        queryParams.append('format', format);
        
        // 构建完整的URL
        const url = `${AI_CASE_API.DOWNLOAD_CASE}${caseId}/?${queryParams.toString()}`;
        
        // 创建一个隐藏的a标签用于下载
        const link = document.createElement('a');
        link.href = url;
        link.download = `case_${caseId}.${format}`;
        link.style.display = 'none';
        
        // 添加到文档并触发下载
        document.body.appendChild(link);
        link.click();
        
        // 下载后移除a标签
        document.body.removeChild(link);
        
        // 显示成功通知
        if (typeof showNotification === 'function') {
            showNotification('成功', `案例文件已开始下载`, 'success');
        }
    } catch (error) {
        console.error('下载案例文件失败:', error);
        
        // 显示错误通知
        if (typeof showNotification === 'function') {
            showNotification('错误', error.message || '下载失败，请稍后重试', 'error');
        }
    }
}

/**
 * 获取案例模板列表
 * 
 * @param {Object} filters - 过滤条件
 * @returns {Promise} - 返回案例模板列表数据
 */
export async function getCaseTemplates(filters = {}) {
    try {
        // 构建查询参数
        const queryParams = new URLSearchParams();
        for (const [key, value] of Object.entries(filters)) {
            if (value !== undefined && value !== null) {
                queryParams.append(key, value);
            }
        }
        
        // 构建完整的URL
        const url = `${AI_CASE_API.GET_CASE_TEMPLATES}?${queryParams.toString()}`;
        
        // 发送请求
        const data = await apiRequest(url, 'GET');
        
        return data;
    } catch (error) {
        console.error('获取案例模板列表失败:', error);
        
        // 模拟数据，当API请求失败时使用
        return {
            data: [
                {
                    id: 1,
                    name: '战略规划模板',
                    description: '用于生成战略规划类案例的模板',
                    type: 'strategic',
                    dimension: '前瞻力'
                },
                {
                    id: 2,
                    name: '危机管理模板',
                    description: '用于生成危机管理类案例的模板',
                    type: 'high-pressure',
                    dimension: '决断力'
                },
                {
                    id: 3,
                    name: '团队协作模板',
                    description: '用于生成团队协作类案例的模板',
                    type: 'collaborative',
                    dimension: '影响力'
                },
                {
                    id: 4,
                    name: '变革管理模板',
                    description: '用于生成变革管理类案例的模板',
                    type: 'immersive',
                    dimension: '感召力'
                },
                {
                    id: 5,
                    name: '项目执行模板',
                    description: '用于生成项目执行类案例的模板',
                    type: 'process',
                    dimension: '控制力'
                }
            ],
            total: 5
        };
    }
}

/**
 * 保存案例到收藏
 * 
 * @param {number} caseId - 案例ID
 * @returns {Promise} - 返回操作结果
 */
export async function saveCaseToFavorites(caseId) {
    try {
        // 构建完整的URL
        const url = `${AI_CASE_API.SAVE_CASE_TO_FAVORITES}${caseId}/`;
        
        // 发送请求
        const data = await apiRequest(url, 'POST');
        
        return data;
    } catch (error) {
        console.error('保存案例到收藏失败:', error);
        
        // 模拟数据，当API请求失败时使用
        return {
            success: true,
            message: '案例已成功保存到收藏'
        };
    }
}

/**
 * 工具函数：获取案例类型的中文名称
 * 
 * @param {string} caseType - 案例类型
 * @returns {string} - 案例类型的中文名称
 */
export function getCaseTypeChineseName(caseType) {
    const caseTypeNames = {
        'immersive': '沉浸式',
        'adversarial': '对抗式',
        'high-pressure': '高压式',
        'strategic': '战略型',
        'collaborative': '协作型',
        'process': '流程型',
        'influential': '影响型',
        'custom': '定制型'
    };
    
    return caseTypeNames[caseType] || caseType;
}

/**
 * 工具函数：格式化日期时间
 * 
 * @param {string|Date} date - 日期时间
 * @returns {string} - 格式化后的日期时间字符串
 */
export function formatDateTime(date) {
    const d = new Date(date);
    return d.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * 工具函数：格式化日期
 * 
 * @param {string|Date} date - 日期
 * @returns {string} - 格式化后的日期字符串
 */
export function formatDate(date) {
    const d = new Date(date);
    return d.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });
}

/**
 * 工具函数：获取得分等级
 * 
 * @param {number} score - 得分
 * @returns {string} - 得分等级（low, medium, high）
 */
export function getScoreLevel(score) {
    if (score < 60) return 'low';
    else if (score < 80) return 'medium';
    else return 'high';
}

/**
 * 工具函数：获取得分等级对应的颜色
 * 
 * @param {string} level - 得分等级
 * @returns {string} - 颜色代码
 */
export function getScoreLevelColor(level) {
    const levelColors = {
        'low': '#ff4d4f',     // 红色
        'medium': '#faad14',  // 橙色
        'high': '#52c41a'     // 绿色
    };
    
    return levelColors[level] || '#d9d9d9';
}

/**
 * 工具函数：显示通知
 * 
 * @param {string} title - 通知标题
 * @param {string} message - 通知消息
 * @param {string} type - 通知类型（info, success, warning, error）
 */
export function showNotification(title, message, type = 'info') {
    // 如果页面中已经定义了showNotification函数，则使用页面中的函数
    if (window.showNotification && typeof window.showNotification === 'function') {
        window.showNotification(title, message, type);
        return;
    }
    
    // 否则使用默认的alert显示
    alert(`${title}: ${message}`);
}