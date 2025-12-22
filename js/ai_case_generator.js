// AI案例生成器前端JavaScript模块

// 从ai_case_api.js导入必要的函数
import { formatDateTime, showNotification } from './ai_case_api.js';

// DOM元素缓存
const elements = {
  // 评估报告相关
  assessmentReportSelect: document.getElementById('assessmentReportSelect'),
  assessmentPreview: document.getElementById('assessmentPreview'),
  assessmentSummary: document.getElementById('assessmentSummary'),
  
  // 案例生成相关
  generateCaseBtn: document.getElementById('generateCaseBtn'),
  caseTypeCheckboxes: {
    teamManagement: document.getElementById('teamManagementType'),
    conflictResolution: document.getElementById('conflictResolutionType'),
    decisionMaking: document.getElementById('decisionMakingType'),
    changeManagement: document.getElementById('changeManagementType'),
    communication: document.getElementById('communicationType'),
    innovation: document.getElementById('innovationType')
  },
  difficultySelect: document.getElementById('difficultySelect'),
  lengthSelect: document.getElementById('lengthSelect'),
  
  // 案例历史相关
  historySearchInput: document.getElementById('historySearchInput'),
  historySearchBtn: document.getElementById('historySearchBtn'),
  caseHistoryList: document.getElementById('caseHistoryList'),
  
  // 案例预览相关
  casePreviewContent: document.getElementById('casePreviewContent'),
  caseActions: document.getElementById('caseActions'),
  experienceCaseButton: document.getElementById('experienceCaseButton'),
  downloadCaseButton: document.getElementById('downloadCaseButton'),
  deleteCaseButton: document.getElementById('deleteCaseButton'),
  
  // 加载状态相关
  loadingOverlay: document.getElementById('loadingOverlay'),
  
  // 模板
  casePreviewTemplate: document.getElementById('casePreviewTemplate')
};

// 应用数据存储
const appData = {
  assessments: [],
  caseHistory: [],
  currentCase: null
};

// 初始化函数
function init() {
  // 绑定事件监听器
  bindEventListeners();
  
  // 初始化页面数据
  loadAssessmentOptions();
  loadCaseHistory();
}

// 绑定事件监听器
function bindEventListeners() {
  // 评估报告选择事件
  elements.assessmentReportSelect.addEventListener('change', handleAssessmentSelection);
  
  // 生成案例按钮点击事件
  elements.generateCaseBtn.addEventListener('click', handleGenerateCase);
  
  // 案例历史搜索事件
  elements.historySearchInput.addEventListener('input', debounce(handleSearchHistory, 500));
  elements.historySearchBtn.addEventListener('click', handleSearchHistory);
  
  // 案例操作按钮事件
  elements.experienceCaseButton.addEventListener('click', handleExperienceCase);
  elements.downloadCaseButton.addEventListener('click', handleDownloadCase);
  elements.deleteCaseButton.addEventListener('click', handleDeleteCase);
}

// 加载评估报告选项
async function loadAssessmentOptions() {
  try {
    // 显示加载状态
    elements.assessmentReportSelect.innerHTML = '<option value="">加载中...</option>';
    
    // 调用API获取评估报告列表
    // 注意：实际实现时需要使用真实的API调用
    // 这里使用模拟数据进行演示
    // const response = await getUserAssessments();
    // appData.assessments = response.data || [];
    
    // 模拟数据
    appData.assessments = [
      { id: 1, title: '领导力五维评估报告', date: '2023-06-15' },
      { id: 2, title: '团队管理能力专项评估', date: '2023-05-20' },
      { id: 3, title: '变革管理能力评估', date: '2023-04-10' }
    ];
    
    // 清空现有选项
    elements.assessmentReportSelect.innerHTML = '<option value="">-- 请选择评估报告 --</option>';
    
    // 添加评估报告选项
    appData.assessments.forEach(assessment => {
      const option = document.createElement('option');
      option.value = assessment.id;
      option.textContent = `${assessment.title} (${assessment.date})`;
      elements.assessmentReportSelect.appendChild(option);
    });
  } catch (error) {
    console.error('加载评估报告失败:', error);
    
    // 显示错误选项
    elements.assessmentReportSelect.innerHTML = '<option value="">加载失败，请刷新页面重试</option>';
    
    // 显示错误提示
    showNotification('错误', '加载评估报告失败，请刷新页面重试', 'error');
  }
}

// 处理评估报告选择
function handleAssessmentSelection() {
  const assessmentId = parseInt(elements.assessmentReportSelect.value);
  if (assessmentId) {
    showAssessmentPreview(assessmentId);
  } else {
    elements.assessmentPreview.classList.add('d-none');
  }
}

// 显示评估报告预览
async function showAssessmentPreview(assessmentId) {
  try {
    // 显示加载状态
    elements.assessmentSummary.innerHTML = '<p class="text-center text-muted">加载中...</p>';
    
    // 调用API获取评估报告详情
    // 注意：实际实现时需要使用真实的API调用
    // 这里使用模拟数据进行演示
    // const assessment = await getAssessmentDetail(assessmentId);
    
    // 模拟数据
    const assessment = {
      id: assessmentId,
      totalScore: 82,
      dimensionScores: {
        '前瞻力': 75,
        '感召力': 85,
        '影响力': 90,
        '决断力': 80,
        '控制力': 75
      },
      weakestDimension: '控制力'
    };
    
    if (assessment) {
      // 更新预览内容
      elements.assessmentSummary.innerHTML = `
        <div class="assessment-card">
          <div class="mb-3">
            <p><strong>总体得分：</strong> <span class="dimension-score">${assessment.totalScore}</span>/100</p>
          </div>
          <div id="dimensionScores">
            ${Object.entries(assessment.dimensionScores).map(([dimension, score]) => {
              const scoreClass = getScoreLevel(score);
              return `
                <div class="mb-2">
                  <div class="d-flex justify-content-between">
                    <span class="dimension-name">${dimension}:</span>
                    <span class="dimension-score">${score}</span>
                  </div>
                  <div class="dimension-bar">
                    <div class="dimension-bar-fill ${scoreClass}" style="width: ${score}%"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="mt-3">
            <p><strong>最需要提升的维度：</strong> <span class="text-danger">${assessment.weakestDimension}</span></p>
          </div>
        </div>
      `;
      
      // 显示预览区域
      elements.assessmentPreview.classList.remove('d-none');
    } else {
      // 隐藏预览区域
      elements.assessmentPreview.classList.add('d-none');
      showNotification('错误', '评估报告不存在', 'error');
    }
  } catch (error) {
    console.error('加载评估报告详情失败:', error);
    
    // 显示错误信息
    elements.assessmentSummary.innerHTML = '<p class="text-center text-danger">加载失败</p>';
  }
}

// 获取得分等级
function getScoreLevel(score) {
  if (score < 60) return 'low';
  if (score < 80) return 'medium';
  return 'high';
}

// 加载案例历史
async function loadCaseHistory(filters = {}) {
  try {
    // 显示加载状态
    elements.caseHistoryList.innerHTML = '<p class="text-center text-muted">加载中...</p>';
    
    // 调用API获取案例历史记录
    // 注意：实际实现时需要使用真实的API调用
    // 这里使用模拟数据进行演示
    // const response = await getCaseHistory(filters);
    // appData.caseHistory = response.data || [];
    
    // 模拟数据
    appData.caseHistory = [
      {
        id: 1,
        title: '团队协作冲突管理案例',
        case_type: 'collaborative',
        target_dimension: '冲突解决',
        based_on_assessment: 1,
        date: '2023-06-20 14:30:00'
      },
      {
        id: 2,
        title: '紧急决策领导力挑战',
        case_type: 'high-pressure',
        target_dimension: '决断力',
        based_on_assessment: 1,
        date: '2023-06-18 09:15:00'
      },
      {
        id: 3,
        title: '组织变革管理案例',
        case_type: 'strategic',
        target_dimension: '前瞻力',
        based_on_assessment: 3,
        date: '2023-06-10 16:45:00'
      }
    ];
    
    // 应用筛选
    let filteredCases = [...appData.caseHistory];
    
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filteredCases = filteredCases.filter(caseItem => 
        caseItem.title.toLowerCase().includes(searchTerm) || 
        getCaseTypeChineseName(caseItem.case_type).toLowerCase().includes(searchTerm)
      );
    }
    
    // 清空现有内容
    elements.caseHistoryList.innerHTML = '';
    
    if (filteredCases.length === 0) {
      // 显示无数据提示
      elements.caseHistoryList.innerHTML = `
        <div class="no-data-message">
          <i class="fas fa-folder-open"></i>
          <p>暂无案例历史记录<br>生成您的第一个定制化案例开始探索</p>
        </div>
      `;
    } else {
      // 添加案例历史条目
      filteredCases.forEach(caseItem => {
        // 查找对应的评估报告
        const assessment = appData.assessments.find(a => a.id === caseItem.based_on_assessment);
        
        // 获取案例类型中文名称
        const caseTypeName = getCaseTypeChineseName(caseItem.case_type);
        
        // 格式化日期
        const formattedDate = formatDateTime(caseItem.date);
        
        const caseHistoryItem = document.createElement('div');
        caseHistoryItem.className = 'case-history-item fade-in';
        caseHistoryItem.setAttribute('data-case-id', caseItem.id);
        caseHistoryItem.innerHTML = `
          <div class="d-flex justify-content-between align-items-start mb-2">
            <h4>${caseItem.title}</h4>
            <div>
              <span class="case-type-badge bg-primary">${caseTypeName}</span>
            </div>
          </div>
          <p class="text-sm mb-1">目标提升维度：${caseItem.target_dimension}</p>
          <p class="text-sm mb-1">基于评估：${assessment ? assessment.title : '未知评估'}</p>
          <p class="text-sm">生成时间：${formattedDate}</p>
        `;
        
        // 添加点击事件
        caseHistoryItem.addEventListener('click', function() {
          const caseId = this.getAttribute('data-case-id');
          showCasePreview(parseInt(caseId));
          
          // 切换到案例预览选项卡
          const previewTab = document.getElementById('preview-tab');
          previewTab.click();
        });
        
        elements.caseHistoryList.appendChild(caseHistoryItem);
      });
    }
  } catch (error) {
    console.error('加载案例历史失败:', error);
    
    // 显示错误提示
    elements.caseHistoryList.innerHTML = `
      <div class="no-data-message">
        <i class="fas fa-exclamation-circle"></i>
        <p>加载案例历史失败，请刷新页面重试</p>
      </div>
    `;
  }
}

// 获取案例类型中文名称
function getCaseTypeChineseName(type) {
  const typeMap = {
    'team_management': '团队管理',
    'conflict_resolution': '冲突解决',
    'decision_making': '决策制定',
    'change_management': '变革管理',
    'communication': '沟通协调',
    'innovation': '创新与战略',
    'immersive': '沉浸式',
    'adversarial': '对抗式',
    'high-pressure': '高压式',
    'strategic': '战略型',
    'collaborative': '协作型'
  };
  return typeMap[type] || type;
}

// 格式化日期时间
function formatDateTime(dateTime) {
  const date = new Date(dateTime);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

// 处理案例历史搜索
function handleSearchHistory() {
  const searchTerm = elements.historySearchInput.value.trim();
  loadCaseHistory({ search: searchTerm });
}

// 显示案例预览
async function showCasePreview(caseId) {
  try {
    // 显示加载状态
    elements.casePreviewContent.innerHTML = '<p class="text-center text-muted">加载中...</p>';
    elements.caseActions.classList.add('d-none');
    
    // 调用API获取案例详情
    // 注意：实际实现时需要使用真实的API调用
    // 这里使用模拟数据进行演示
    // const caseContent = await getCaseDetail(caseId);
    
    // 模拟数据
    const caseContent = {
      id: caseId,
      title: '团队协作冲突管理案例',
      case_type: 'collaborative',
      target_dimension: '冲突解决',
      generated_at: '2023-06-20 14:30:00',
      description: '本案例模拟团队协作过程中出现的冲突情境，考察管理者如何有效协调不同意见，促进团队合作，达成共同目标。',
      scenario: '你是某项目团队的负责人，团队成员由不同部门抽调组成，目前项目正处于关键阶段。团队中两名核心成员就技术方案产生严重分歧，双方各执己见，影响了项目进度。作为负责人，你需要迅速介入并妥善解决这一冲突，确保项目顺利推进。',
      challenges: [
        '如何平衡不同团队成员的专业意见和利益诉求',
        '如何在不伤害团队关系的前提下做出决策',
        '如何确保决策得到有效执行并恢复团队协作效率'
      ],
      expected_actions: [
        '安排一对一沟通，了解双方具体分歧和深层关切',
        '组织专题讨论会议，引导团队成员聚焦共同目标',
        '综合评估各方方案，提出折中优化建议',
        '明确决策结果和执行计划，监控实施效果'
      ],
      learning_goals: '通过本案例学习，提升冲突管理能力，掌握有效沟通技巧，学会在复杂情境下做出平衡各方利益的决策，增强团队凝聚力和协作效率。'
    };
    
    if (caseContent) {
      // 保存当前案例
      appData.currentCase = caseContent;
      
      // 获取案例类型中文名称
      const caseTypeName = getCaseTypeChineseName(caseContent.case_type);
      
      // 构建挑战列表HTML
      const challengesList = caseContent.challenges.map(challenge => `
        <div class="challenge-item">
          <i class="fas fa-exclamation-circle text-warning"></i>
          <span>${challenge}</span>
        </div>
      `).join('');
      
      // 构建预期行动列表HTML
      const actionsList = caseContent.expected_actions.map(action => `
        <div class="action-item">
          <i class="fas fa-check-circle text-success"></i>
          <span>${action}</span>
        </div>
      `).join('');
      
      // 更新案例预览内容
      elements.casePreviewContent.innerHTML = `
        <div class="fade-in">
          <h3>${caseContent.title}</h3>
          <div class="case-type-badge bg-primary mb-3">
            <i class="fas fa-tag"></i> ${caseTypeName}
          </div>
          
          <h4><i class="fas fa-info-circle"></i> 案例描述</h4>
          <p>${caseContent.description}</p>
          
          <h4><i class="fas fa-map-marked-alt"></i> 背景与场景</h4>
          <p>${caseContent.scenario}</p>
          
          <h4><i class="fas fa-exclamation-triangle"></i> 面临的挑战</h4>
          <div class="challenges-list">
            ${challengesList}
          </div>
          
          <h4><i class="fas fa-lightbulb"></i> 预期行动</h4>
          <div class="actions-list">
            ${actionsList}
          </div>
          
          <h4><i class="fas fa-graduation-cap"></i> 学习目标</h4>
          <p>${caseContent.learning_goals}</p>
        </div>
      `;
      
      // 显示操作按钮
      elements.caseActions.classList.remove('d-none');
    } else {
      // 显示错误提示
      elements.casePreviewContent.innerHTML = `
        <div class="no-data-message">
          <i class="fas fa-exclamation-circle"></i>
          <p>案例不存在或已被删除</p>
        </div>
      `;
    }
  } catch (error) {
    console.error('加载案例详情失败:', error);
    
    // 显示错误提示
    elements.casePreviewContent.innerHTML = `
      <div class="no-data-message">
        <i class="fas fa-exclamation-circle"></i>
        <p>加载案例详情失败，请刷新页面重试</p>
      </div>
    `;
  }
}

// 处理生成案例
async function handleGenerateCase() {
  try {
    const assessmentId = parseInt(elements.assessmentReportSelect.value);
    if (!assessmentId) {
      showNotification('错误', '请选择评估报告', 'error');
      return;
    }
    
    // 获取选中的案例类型
    const selectedCaseTypes = [];
    for (const [type, checkbox] of Object.entries(elements.caseTypeCheckboxes)) {
      if (checkbox.checked) {
        selectedCaseTypes.push(type);
      }
    }
    
    // 如果没有选择案例类型，使用默认值
    if (selectedCaseTypes.length === 0) {
      selectedCaseTypes.push('team_management');
    }
    
    // 构建生成选项
    const caseTypeMap = {
      'teamManagement': '团队管理',
      'conflictResolution': '冲突解决',
      'decisionMaking': '决策制定',
      'changeManagement': '变革管理',
      'communication': '沟通协调',
      'innovation': '创新与战略'
    };
    
    // 显示加载遮罩层
    elements.loadingOverlay.classList.add('active');
    
    // 获取评估报告详情
    const assessment = {
      id: assessmentId,
      totalScore: 82,
      dimensionScores: {
        '前瞻力': 75,
        '感召力': 85,
        '影响力': 90,
        '决断力': 80,
        '控制力': 75
      },
      weakestDimension: '控制力'
    };
    
    // 使用AI服务生成案例
    const generatedCase = await window.generateAICase({
      caseType: caseTypeMap[selectedCaseTypes[0]] || '团队管理',
      difficulty: elements.difficultySelect.value,
      length: elements.lengthSelect.value,
      targetDimension: assessment.weakestDimension,
      basedOnAssessment: assessment
    });
    
    // 隐藏加载遮罩层
    elements.loadingOverlay.classList.remove('active');
    
    // 显示成功提示
    showNotification('成功', '定制化案例已生成！', 'success');
    
    // 刷新案例历史列表
    loadCaseHistory();
    
    // 显示新生成的案例预览
    appData.currentCase = generatedCase;
    
    // 获取案例类型中文名称
    const caseTypeName = getCaseTypeChineseName(generatedCase.case_type);
    
    // 构建挑战列表HTML
    const challengesList = generatedCase.challenges.map(challenge => `
      <div class="challenge-item">
        <i class="fas fa-exclamation-circle text-warning"></i>
        <span>${challenge}</span>
      </div>
    `).join('');
    
    // 构建预期行动列表HTML
    const actionsList = generatedCase.expected_actions.map(action => `
      <div class="action-item">
        <i class="fas fa-check-circle text-success"></i>
        <span>${action}</span>
      </div>
    `).join('');
    
    // 更新案例预览内容
    elements.casePreviewContent.innerHTML = `
      <div class="fade-in">
        <h3>${generatedCase.title}</h3>
        <div class="case-type-badge bg-primary mb-3">
          <i class="fas fa-tag"></i> ${caseTypeName}
        </div>
        
        <h4><i class="fas fa-info-circle"></i> 案例描述</h4>
        <p>${generatedCase.description}</p>
        
        <h4><i class="fas fa-map-marked-alt"></i> 背景与场景</h4>
        <p>${generatedCase.scenario}</p>
        
        <h4><i class="fas fa-exclamation-triangle"></i> 面临的挑战</h4>
        <div class="challenges-list">
          ${challengesList}
        </div>
        
        <h4><i class="fas fa-lightbulb"></i> 预期行动</h4>
        <div class="actions-list">
          ${actionsList}
        </div>
        
        <h4><i class="fas fa-graduation-cap"></i> 学习目标</h4>
        <p>${generatedCase.learning_goals}</p>
      </div>
    `;
    
    // 显示操作按钮
    elements.caseActions.classList.remove('d-none');
    
    // 切换到案例预览选项卡
    const previewTab = document.getElementById('preview-tab');
    previewTab.click();
  } catch (error) {
    console.error('生成案例失败:', error);
    
    // 隐藏加载遮罩层
    elements.loadingOverlay.classList.remove('active');
    
    // 显示错误提示
    showNotification('错误', error.message || '生成案例失败，请稍后重试', 'error');
  }
}

// 处理案例体验
function handleExperienceCase() {
  if (appData.currentCase) {
    // 这里应该跳转到案例体验页面或开始案例交互
    showNotification('提示', '即将开始案例体验...', 'info');
    // window.location.href = `case_experience.html?id=${appData.currentCase.id}`;
  }
}

// 处理案例下载
function handleDownloadCase() {
  if (appData.currentCase) {
    // 调用API下载案例
    // 注意：实际实现时需要使用真实的API调用
    // downloadCase(appData.currentCase.id);
    
    showNotification('提示', '案例下载功能即将实现', 'info');
  }
}

// 处理案例删除
function handleDeleteCase() {
  if (appData.currentCase) {
    if (confirm('确定要删除这个案例吗？删除后将无法恢复。')) {
      // 调用API删除案例
      // 注意：实际实现时需要使用真实的API调用
      // deleteCase(appData.currentCase.id);
      
      showNotification('成功', '案例已删除', 'success');
      
      // 刷新案例历史列表
      loadCaseHistory();
      
      // 清空预览内容
      elements.casePreviewContent.innerHTML = `
        <div class="no-data-message">
          <i class="fas fa-file-alt"></i>
          <p>请从案例历史中选择一个案例<br>或生成新的案例进行预览</p>
        </div>
      `;
      elements.caseActions.classList.add('d-none');
      appData.currentCase = null;
    }
  }
}

// 显示通知
function showNotification(title, message, type = 'info') {
  // 创建通知元素
  const notification = document.createElement('div');
  notification.className = `toast fade show fixed-top end-0 m-4 bg-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'primary'} text-white`;
  notification.role = 'alert';
  notification.setAttribute('aria-live', 'assertive');
  notification.setAttribute('aria-atomic', 'true');
  notification.style.zIndex = '9999';
  
  notification.innerHTML = `
    <div class="toast-header">
      <strong class="me-auto">${title}</strong>
      <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>
    <div class="toast-body">
      ${message}
    </div>
  `;
  
  // 添加到页面
  document.body.appendChild(notification);
  
  // 设置自动关闭
  setTimeout(() => {
    notification.classList.remove('show');
    notification.classList.add('hide');
    
    // 动画结束后移除元素
    setTimeout(() => {
      if (document.body.contains(notification)) {
        document.body.removeChild(notification);
      }
    }, 500);
  }, 3000);
}

// 防抖函数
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

// 当页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', init);