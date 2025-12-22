// 领导力评估系统 - 前端逻辑
// 这个文件包含了评估流程的核心功能实现

class Assessment {
    // 构造函数 - 初始化评估对象的各种属性
    constructor() {
        // 当前问题索引
        this.currentQuestionIndex = 0;
        // 存储用户的答案
        this.answers = {};
        // 评估数据
        this.assessmentData = null;
        // 自动保存定时器
        this.autoSaveTimer = null;
        // 语音助手相关
        this.speechSynthesis = window.speechSynthesis;
        this.utterance = null;
        this.voiceEnabled = false;
        // 上次自动保存时间
        this.lastAutoSaveTime = new Date().getTime();
        // 评估完成状态
        this.completed = false;
        // 当前激活的维度
        this.currentDimension = null;
    }

    // 初始化评估
    async init() {
        return new Promise((resolve) => {
            // 等待Auth对象完全加载
            function waitForAuth() {
                if (window.Auth && window.Auth.isLoaded) {
                    // 检查登录状态
                    if (!this.isLoggedIn()) {
                        // 未登录状态下只能预览评估
                        this.initPreviewMode();
                        resolve();
                        return;
                    }

                    // 加载评估数据
                    this.loadAssessmentData();
                    // 加载已保存的答案
                    this.loadSavedAnswers();
                    // 初始化事件监听
                    this.initEventListeners();
                    // 动态生成维度导航
                    this.generateDimensionNavigation();
                    // 渲染当前问题
                    this.renderCurrentQuestion();
                    // 更新维度导航状态
                    this.updateDimensionNavigation();
                    // 更新总体进度
                    this.updateOverallProgress();
                    // 启动自动保存
                    this.startAutoSave();
                    // 初始化语音UI
                    this.initVoiceUI();
                    
                    resolve();
                } else {
                    // 如果Auth对象尚未加载，则等待一段时间后重试
                    setTimeout(() => waitForAuth.call(this), 100);
                }
            }
            
            // 开始等待Auth对象加载
            waitForAuth.call(this);
        });
    }

    // 检查用户是否登录
    isLoggedIn() {
        return Auth.isLoggedIn();
    }

    // 初始化预览模式
    initPreviewMode() {
        // 加载评估数据用于预览
        this.loadAssessmentData();
        // 显示预览模式的提示
        const questionContainer = document.getElementById('question-container');
        const previewHint = document.createElement('div');
        previewHint.className = 'preview-hint';
        previewHint.textContent = '您当前处于预览模式，请登录后完成完整评估';
        questionContainer.appendChild(previewHint);
        // 渲染第一个问题用于预览
        this.renderCurrentQuestion(true);
    }

    // 开始新的评估
    startNewAssessment() {
        // 重置评估状态
        this.currentQuestionIndex = 0;
        this.answers = {};
        this.completed = false;
        // 清除本地存储的答案
        this.clearLocalStorage();
        // 加载评估数据
        this.loadAssessmentData();
        // 渲染第一个问题
        this.renderCurrentQuestion();
        // 显示开始评估的提示
        alert('新的评估已开始，请诚实回答每个问题。');
    }

    // 加载评估数据
    loadAssessmentData() {
        // 首先尝试从本地加载，如果没有则使用模拟数据
        this.assessmentData = this.loadMockAssessmentData();
    }

    // 加载已保存的答案
    loadSavedAnswers() {
        const savedAnswers = this.loadFromLocalStorage('assessment_answers');
        if (savedAnswers) {
            this.answers = JSON.parse(savedAnswers);
            // 查找最后回答的问题索引
            this.findLastAnsweredQuestion();
        }
    }

    // 查找最后回答的问题索引
    findLastAnsweredQuestion() {
        let lastIndex = 0;
        const allQuestions = this.getAllQuestions();
        
        for (let i = allQuestions.length - 1; i >= 0; i--) {
            if (this.answers[allQuestions[i].id]) {
                lastIndex = i;
                break;
            }
        }
        
        this.currentQuestionIndex = lastIndex;
    }

    // 获取所有问题列表
    getAllQuestions() {
        let allQuestions = [];
        if (this.assessmentData && this.assessmentData.dimensions) {
            this.assessmentData.dimensions.forEach(dimension => {
                allQuestions = allQuestions.concat(dimension.questions);
            });
        }
        return allQuestions;
    }

    // 保存当前答案
    saveCurrentAnswer(answer) {
        const currentQuestion = this.getCurrentQuestion();
        if (!currentQuestion) return;

        // 保存答案
        this.answers[currentQuestion.id] = answer;
        
        // 保存到本地存储
        this.saveToLocalStorage('assessment_answers', JSON.stringify(this.answers));
        
        // 更新实时得分
        this.updateRealTimeScore();
        
        // 更新最后保存时间
        this.lastAutoSaveTime = new Date().getTime();
        
        // 显示保存成功通知
        this.showSaveNotification();
        
        // 更新维度导航状态
        this.updateDimensionNavigation();
        
        // 更新总体进度
        this.updateOverallProgress();
    }

    // 完成评估
    completeAssessment() {
        // 检查是否所有必填问题都已回答
        const allQuestions = this.getAllQuestions();
        for (let i = 0; i < allQuestions.length; i++) {
            if (!this.answers[allQuestions[i].id] && allQuestions[i].required) {
                alert('请完成所有必填问题后再提交评估。');
                this.currentQuestionIndex = i;
                this.renderCurrentQuestion();
                return false;
            }
        }

        // 标记评估为已完成
        this.completed = true;
        
        // 清除自动保存定时器
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }

        // 保存完成状态
        this.saveToLocalStorage('assessment_completed', 'true');
        
        // 生成评估报告
        const reportData = this.generateAssessmentReport();
        
        // 保存报告数据到本地存储
        this.saveToLocalStorage('assessment_report', JSON.stringify(reportData));
        
        // 显示完成提示
        alert('评估已完成！感谢您的参与，我们正在生成您的个性化评估报告。');
        
        // 直接跳转到报告解读页面
        window.location.href = 'reports.html';
        
        return true;
    }
    
    // 生成评估报告 - 实现真实评估流程
    generateAssessmentReport() {
        // 计算各维度得分 - 考虑不同问题类型和权重
        const dimensionScores = this.calculateDimensionScores();
        
        // 计算综合得分（各维度加权平均）
        const totalScore = this.calculateTotalScore(dimensionScores);
        
        // 获取评级
        const rating = this.getRatingByScore(totalScore);
        
        // 获取分数等级
        const scoreLevel = this.getScoreLevel(totalScore);
        
        // 计算完成时间
        const completionTime = this.calculateCompletionTime();
        
        // 生成综合分析
        const overallAnalysis = this.generateOverallAnalysis(dimensionScores, totalScore);
        
        // 生成各维度分析
        dimensionScores.forEach(dim => {
            dim.analysis = this.generateDimensionAnalysis(dim);
        });
        
        // 找出优势和待改进的维度
        const { strengths, areasForImprovement } = this.identifyStrengthsAndAreasForImprovement(dimensionScores);
        
        // 生成个性化改进建议
        const improvementSuggestions = this.generateImprovementSuggestions(areasForImprovement, strengths);
        
        // 构建完整的报告数据
        const report = {
            userId: Auth.currentUser().id,
            userName: Auth.currentUser().name,
            assessmentDate: new Date().toLocaleDateString('zh-CN'),
            completionTime: completionTime,
            totalScore: totalScore,
            rating: rating,
            scoreLevel: scoreLevel,
            dimensions: dimensionScores,
            overallAnalysis: overallAnalysis,
            strengths: strengths,
            areasForImprovement: areasForImprovement,
            suggestions: improvementSuggestions,
            rawAnswers: this.answers // 保存用户的原始答案，用于未来分析
        };
        
        // 保存报告到localStorage
        this.saveToLocalStorage('assessmentReport', JSON.stringify(report));
        
        // 保存历史报告记录
        this.saveHistoricalReport(report);
        
        console.log('生成的真实评估报告:', report);
        return report;
    }

    // 计算各维度得分 - 考虑不同问题类型和权重
    calculateDimensionScores() {
        const dimensionScores = [];
        
        this.assessmentData.dimensions.forEach(dimension => {
            const dimensionIndex = dimension.id - 1;
            let totalScore = 0;
            let totalWeight = 0;
            let answeredQuestions = 0;
            
            dimension.questions.forEach(question => {
                // 根据问题类型和权重计算得分
                const weight = question.weight || 1; // 默认权重为1
                
                if (question.type === 'scale' && this.answers[question.id]) {
                    const score = parseInt(this.answers[question.id]);
                    totalScore += score * weight;
                    totalWeight += weight;
                    answeredQuestions++;
                } else if (question.type === 'open' && this.answers[question.id]) {
                    // 开放式问题的评分逻辑 - 这里简化处理，实际应根据回答内容进行分析
                    const answerLength = this.answers[question.id].length;
                    let score = 3; // 默认中等分数
                    
                    if (answerLength > 200) score = 5;   // 详细回答
                    else if (answerLength > 100) score = 4; // 较好回答
                    else if (answerLength > 50) score = 3;  // 一般回答
                    else if (answerLength > 0) score = 2;   // 简短回答
                    
                    totalScore += score * weight;
                    totalWeight += weight;
                    answeredQuestions++;
                }
            });
            
            // 计算维度得分
            const score = totalWeight > 0 ? parseFloat((totalScore / totalWeight).toFixed(1)) : 0;
            const progress = dimension.questions.length > 0 ? parseFloat(((answeredQuestions / dimension.questions.length) * 100).toFixed(1)) : 0;
            
            dimensionScores.push({
                id: dimension.id,
                name: dimension.name,
                description: dimension.description,
                score: score,
                progress: progress
            });
        });
        
        return dimensionScores;
    }

    // 计算综合得分（各维度加权平均）
    calculateTotalScore(dimensionScores) {
        // 为不同维度设置不同权重
        const dimensionWeights = {
            '前瞻力': 1.2,
            '感召力': 1.1,
            '影响力': 1.0,
            '决断力': 1.1,
            '控制力': 1.2
        };
        
        let totalWeightedScore = 0;
        let totalWeights = 0;
        
        dimensionScores.forEach(dimension => {
            const weight = dimensionWeights[dimension.name] || 1.0;
            totalWeightedScore += dimension.score * weight;
            totalWeights += weight;
        });
        
        return totalWeights > 0 ? parseFloat((totalWeightedScore / totalWeights).toFixed(1)) : 0;
    }

    // 获取分数等级
    getScoreLevel(score) {
        if (score >= 4.5) return '优秀';
        if (score >= 4.0) return '良好';
        if (score >= 3.5) return '中等';
        if (score >= 3.0) return '及格';
        return '需提升';
    }

    // 识别优势和待改进的维度
    identifyStrengthsAndAreasForImprovement(dimensionScores) {
        // 按得分降序排序
        const sortedDimensions = [...dimensionScores].sort((a, b) => b.score - a.score);
        
        // 优势维度：得分≥4.0的维度
        const strengths = sortedDimensions.filter(d => d.score >= 4.0);
        
        // 待改进维度：得分<3.5的维度，最多显示3个
        const areasForImprovement = sortedDimensions.filter(d => d.score < 3.5).slice(0, 3);
        
        return { strengths, areasForImprovement };
    }

    // 保存历史报告记录
    saveHistoricalReport(report) {
        try {
            // 获取现有历史报告
            const historicalReports = JSON.parse(localStorage.getItem('historicalReports') || '[]');
            
            // 创建历史记录摘要
            const historyEntry = {
                id: Date.now(), // 使用时间戳作为唯一ID
                date: report.assessmentDate,
                totalScore: report.totalScore,
                completionTime: report.completionTime,
                reportKey: `report_${Date.now()}` // 用于引用完整报告
            };
            
            // 将完整报告单独保存
            localStorage.setItem(historyEntry.reportKey, JSON.stringify(report));
            
            // 添加到历史记录列表并保存
            historicalReports.unshift(historyEntry); // 添加到列表开头
            
            // 限制历史记录数量为10条
            if (historicalReports.length > 10) {
                // 删除最旧的完整报告
                const oldestReport = historicalReports.pop();
                localStorage.removeItem(oldestReport.reportKey);
            }
            
            localStorage.setItem('historicalReports', JSON.stringify(historicalReports));
        } catch (error) {
            console.error('保存历史报告失败:', error);
        }
    }
    
    // 计算完成时间
    calculateCompletionTime() {
        // 简单模拟完成时间计算
        // 实际项目中可以记录开始和结束时间的差值
        const totalQuestions = this.assessmentData.dimensions.reduce((sum, dim) => sum + dim.questions.length, 0);
        const answeredQuestions = Object.keys(this.answers).length;
        
        // 假设每道题平均需要30秒到60秒
        const avgTimePerQuestion = 45; // 秒
        const totalSeconds = answeredQuestions * avgTimePerQuestion;
        
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        
        return seconds > 0 ? `${minutes}分钟${seconds}秒` : `${minutes}分钟`;
    }
    
    // 根据分数获取评级
    getRatingByScore(score) {
        if (score >= 4.5) return '卓越领导者';
        if (score >= 4.0) return '优秀领导者';
        if (score >= 3.5) return '良好领导者';
        if (score >= 3.0) return '合格领导者';
        return '需提升领导者';
    }
    
    // 生成总体分析
    generateOverallAnalysis(dimensionScores, totalScore) {
        const strengths = dimensionScores.filter(d => d.score >= 4.0);
        const areasForImprovement = dimensionScores.filter(d => d.score < 3.5);
        
        let analysis = `
        基于您在${dimensionScores.length}个领导力维度的回答，我们对您的领导能力进行了综合评估。您的综合得分为${totalScore}分，评级为${this.getRatingByScore(totalScore)}。
        `;
        
        // 根据总分等级提供不同的总体评价
        if (totalScore >= 4.5) {
            analysis += `
            您展现出了卓越的领导能力，在多个维度上表现优异。您善于把握全局，制定战略性决策，并且能够有效地激励团队成员，建立良好的团队氛围。
            `;
        } else if (totalScore >= 4.0) {
            analysis += `
            您具备出色的领导能力，能够有效地引导团队实现目标。您在决策制定和团队协作方面展现出了较强的能力，但仍有一些提升空间。
            `;
        } else if (totalScore >= 3.5) {
            analysis += `
            您具备基本的领导能力，能够在大多数情况下完成领导职责。您在某些关键领域表现良好，但在其他方面还需要进一步发展。
            `;
        } else if (totalScore >= 3.0) {
            analysis += `
            您展现出了领导潜力，但在多个维度上需要加强。通过有针对性的学习和实践，您的领导能力将得到显著提升。
            `;
        } else {
            analysis += `
            您目前的领导能力还有较大的提升空间。建议您积极学习领导技巧，寻求指导，并通过实践不断积累经验。
            `;
        }
        
        // 分析优势维度
        if (strengths.length > 0) {
            const strengthsList = strengths.map(s => s.name).join('、');
            analysis += `
            在评估中，您在${strengthsList}等方面表现出色，这些是您的核心优势，建议继续保持和发展。
            `;
        }
        
        // 分析待改进维度
        if (areasForImprovement.length > 0) {
            const improvementList = areasForImprovement.map(a => a.name).join('、');
            analysis += `
            同时，在${improvementList}等方面还有一定的提升空间。通过有针对性的训练和实践，这些方面的能力将得到有效提升。
            `;
        }
        
        return analysis;
    }
    
    // 生成维度分析
    generateDimensionAnalysis(dimension) {
        let analysis = '';
        
        if (dimension.score >= 4.5) {
            analysis = `${dimension.description}。您在这一维度的表现非常出色，展现出了卓越的能力。您能够有效地将这一能力应用到实际工作中，为团队的成功做出了重要贡献。`;
        } else if (dimension.score >= 4.0) {
            analysis = `${dimension.description}。您在这一维度表现良好，具备较强的能力。您能够熟练地运用相关技能，但在某些复杂情况下还有提升空间。`;
        } else if (dimension.score >= 3.5) {
            analysis = `${dimension.description}。您在这一维度具备基本的能力，能够完成相关任务。建议进一步学习和实践，以提升这方面的能力水平。`;
        } else if (dimension.score >= 3.0) {
            analysis = `${dimension.description}。您在这一维度的能力有待加强，在面对复杂或挑战性任务时可能需要额外的支持和指导。建议通过针对性的训练来提升这方面的能力。`;
        } else {
            analysis = `${dimension.description}。您在这一维度的能力还比较薄弱，是需要重点发展的领域。建议积极寻求培训和指导，并通过实践不断积累经验。`;
        }
        
        return analysis;
    }
    
    // 生成改进建议
    generateImprovementSuggestions(areasForImprovement, strengths) {
        const suggestions = [];
        
        // 为每个待改进维度生成具体建议
        areasForImprovement.forEach(dimension => {
            let suggestion = {
                dimension: dimension.name,
                title: this.getImprovementTitle(dimension.name),
                description: this.getImprovementDescription(dimension.name),
                actions: this.getImprovementActions(dimension.name),
                icon: this.getDimensionIcon(dimension.name)
            };
            
            suggestions.push(suggestion);
        });
        
        // 如果优势维度较多，也提供如何发挥优势的建议
        if (strengths && strengths.length >= 2) {
            const strengthSuggestion = {
                dimension: '综合优势发挥',
                title: '发挥您的领导优势',
                description: `您在${strengths.map(s => s.name).join('、')}等方面表现出色，这些优势是您领导风格的核心竞争力。`,
                actions: [
                    '在团队中充分展示您的优势能力，成为相关领域的专家和榜样',
                    '将您的优势与团队成员的能力互补，形成更高效的团队协作模式',
                    '考虑如何将您的优势应用到更具挑战性的任务中，推动团队创新和发展'
                ],
                icon: 'star'
            };
            
            suggestions.push(strengthSuggestion);
        }
        
        return suggestions;
    }

    // 获取改进建议标题
    getImprovementTitle(dimensionName) {
        const titleMap = {
            '前瞻力': '提升战略思维能力',
            '感召力': '增强团队激励技巧',
            '影响力': '提高说服力和影响力',
            '决断力': '强化决策能力',
            '控制力': '优化团队管理能力'
        };
        
        return titleMap[dimensionName] || '提升领导能力';
    }

    // 获取改进建议描述
    getImprovementDescription(dimensionName) {
        const descriptionMap = {
            '前瞻力': '战略思维是领导者必备的核心能力，它能够帮助您识别未来发展趋势，制定长远规划。',
            '感召力': '团队激励是提升团队凝聚力和战斗力的关键，能够帮助您有效地引导和激励团队成员。',
            '影响力': '说服力和影响力是影响他人决策和行为的重要能力，对于推动团队和组织发展至关重要。',
            '决断力': '决策能力是领导者的核心素养，影响团队的效率和方向，尤其是在复杂和不确定的环境中。',
            '控制力': '团队管理能力有助于维持团队秩序，提升执行效率，确保目标的顺利实现。'
        };
        
        return descriptionMap[dimensionName] || '通过针对性的学习和实践，您的领导能力将得到有效提升。';
    }

    // 获取改进行动建议
    getImprovementActions(dimensionName) {
        const actionsMap = {
            '前瞻力': [
                '定期阅读行业报告和趋势分析，了解最新发展动态',
                '参与战略规划讨论，培养全局思维和长远眼光',
                '学习系统性思维方法，提升分析复杂问题的能力'
            ],
            '感召力': [
                '学习有效的沟通技巧和激励方法',
                '关注团队成员的需求和发展，建立良好的人际关系',
                '通过自身行动树立榜样，增强说服力和影响力'
            ],
            '影响力': [
                '学习逻辑思维和论证方法，提升说服力',
                '了解不同沟通风格，灵活调整沟通策略',
                '通过实践积累谈判和影响他人的经验'
            ],
            '决断力': [
                '学习系统化决策方法，提升决策质量',
                '培养在压力下做出决策的能力',
                '建立快速评估信息的框架，提高决策效率'
            ],
            '控制力': [
                '学习项目管理和团队管理方法论',
                '建立有效的目标设定和进度管理机制',
                '学会灵活应对突发情况和变化'
            ]
        };
        
        return actionsMap[dimensionName] || [
            '参与相关培训课程，学习领导技巧',
            '寻求导师指导，借鉴成功经验',
            '定期反思自身领导行为，不断改进'
        ];
    }
    
    // 获取维度对应的图标
    getDimensionIcon(dimensionName) {
        const iconMap = {
            '前瞻力': 'binoculars',
            '感召力': 'bullhorn',
            '影响力': 'handshake',
            '决断力': 'gavel',
            '控制力': 'shield-alt'
        };
        
        return iconMap[dimensionName] || 'chart-line';
    }

    // 显示评估结果
    showAssessmentResults() {
        // 生成真实的评估报告
        const report = this.generateAssessmentReport();
        
        const resultsContainer = document.getElementById('assessment-results');
        if (resultsContainer) {
            // 构建评估报告HTML
            let reportHTML = `
                <div class="assessment-report">
                    <div class="report-header">
                        <h2>领导力评估报告</h2>
                        <div class="report-meta">
                            <span class="assessment-date">评估日期：${report.assessmentDate}</span>
                            <span class="completion-time">完成时间：${report.completionTime}</span>
                        </div>
                    </div>
                    
                    <div class="overall-score-section">
                        <div class="score-display">
                            <div class="score-circle">
                                <span class="total-score">${report.totalScore}</span>
                                <span class="score-max">/ 5</span>
                            </div>
                            <div class="rating-badge ${report.rating.toLowerCase()}">
                                ${report.rating}
                            </div>
                        </div>
                    </div>
                    
                    <div class="overall-analysis-section">
                        <h3>总体分析</h3>
                        <div class="analysis-content">
                            ${report.overallAnalysis}
                        </div>
                    </div>
                    
                    <div class="dimensions-section">
                        <h3>各维度得分与分析</h3>
                        <div class="dimensions-grid">
            `;
            
            // 添加各个维度的分析
            report.dimensionAnalysis.forEach(dimension => {
                reportHTML += `
                    <div class="dimension-card">
                        <div class="dimension-header">
                            <i class="fas fa-${this.getDimensionIcon(dimension.name)}"></i>
                            <h4>${dimension.name}</h4>
                        </div>
                        <div class="dimension-score">
                            ${dimension.score.toFixed(1)} / 5
                        </div>
                        <div class="dimension-analysis">
                            ${dimension.analysis}
                        </div>
                    </div>
                `;
            });
            
            reportHTML += `
                        </div>
                    </div>
                    
                    <div class="improvement-suggestions-section">
                        <h3>改进建议</h3>
                        <div class="suggestions-list">
            `;
            
            // 添加改进建议
            report.improvementSuggestions.forEach(suggestion => {
                reportHTML += `
                    <div class="suggestion-card">
                        <div class="suggestion-header">
                            <i class="fas fa-${suggestion.icon}"></i>
                            <div class="suggestion-info">
                                <h4>${suggestion.dimension}</h4>
                                <h5>${suggestion.title}</h5>
                            </div>
                        </div>
                        <p class="suggestion-description">${suggestion.description}</p>
                        <ul class="suggestion-actions">
                `;
                
                suggestion.actions.forEach(action => {
                    reportHTML += `<li><i class="fas fa-check-circle"></i> ${action}</li>`;
                });
                
                reportHTML += `
                        </ul>
                    </div>
                `;
            });
            
            reportHTML += `
                        </div>
                    </div>
                    
                    <div class="report-footer">
                        <button class="download-report-btn" onclick="window.print()">
                            <i class="fas fa-download"></i> 下载报告
                        </button>
                        <button class="restart-assessment-btn" onclick="assessment.restartAssessment()">
                            <i class="fas fa-redo-alt"></i> 重新评估
                        </button>
                    </div>
                </div>
            `;
            
            // 设置内容并显示
            resultsContainer.innerHTML = reportHTML;
            resultsContainer.style.display = 'block';
            
            // 保存报告到历史记录
            this.saveHistoricalReport(report);
        }
    }

    // 获取当前问题
    getCurrentQuestion() {
        const allQuestions = this.getAllQuestions();
        return allQuestions[this.currentQuestionIndex];
    }

    // 获取当前维度
    getCurrentDimension() {
        const currentQuestion = this.getCurrentQuestion();
        if (!currentQuestion || !this.assessmentData) return null;
        
        for (let i = 0; i < this.assessmentData.dimensions.length; i++) {
            const dimension = this.assessmentData.dimensions[i];
            for (let j = 0; j < dimension.questions.length; j++) {
                if (dimension.questions[j].id === currentQuestion.id) {
                    return dimension;
                }
            }
        }
        
        return null;
    }

    // 下一题
    nextQuestion() {
        const allQuestions = this.getAllQuestions();
        
        if (this.currentQuestionIndex < allQuestions.length - 1) {
            this.currentQuestionIndex++;
            this.renderCurrentQuestion();
            
            // 检查是否完成了一个维度
            this.checkDimensionCompletion();
            
            return true;
        }
        
        // 已经是最后一题，尝试完成评估
        return this.completeAssessment();
    }

    // 跳转到下一题（不检查维度完成）
    goToNextQuestion() {
        const allQuestions = this.getAllQuestions();
        
        if (this.currentQuestionIndex < allQuestions.length - 1) {
            this.currentQuestionIndex++;
            this.renderCurrentQuestion();
            return true;
        }
        
        return false;
    }

    // 检查是否有上一题
    hasPreviousQuestion() {
        return this.currentQuestionIndex > 0;
    }

    // 检查是否有下一题
    hasNextQuestion() {
        const allQuestions = this.getAllQuestions();
        return this.currentQuestionIndex < allQuestions.length - 1;
    }

    // 跳转到指定问题
    goToQuestion(index) {
        const allQuestions = this.getAllQuestions();
        if (index >= 0 && index < allQuestions.length) {
            this.currentQuestionIndex = index;
            this.renderCurrentQuestion();
            return true;
        }
        return false;
    }

    // 上一题
    goToPreviousQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.renderCurrentQuestion();
            return true;
        }
        return false;
    }

    // 上一题的另一种实现
    prevQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.renderCurrentQuestion();
            return true;
        }
        return false;
    }

    // 检查评估是否已完成
    isCompleted() {
        return this.completed;
    }

    // 获取评估进度
    getProgress() {
        const allQuestions = this.getAllQuestions();
        const totalQuestions = allQuestions.length;
        let answeredQuestions = 0;
        
        for (let i = 0; i < totalQuestions; i++) {
            if (this.answers[allQuestions[i].id]) {
                answeredQuestions++;
            }
        }
        
        return (answeredQuestions / totalQuestions) * 100;
    }

    // 检查维度是否完成
    checkDimensionCompletion() {
        const currentDimension = this.getCurrentDimension();
        if (!currentDimension) return;
        
        const currentQuestion = this.getCurrentQuestion();
        let dimensionCompleted = true;
        
        // 检查当前维度的所有问题是否都已回答
        for (let i = 0; i < currentDimension.questions.length; i++) {
            const question = currentDimension.questions[i];
            if (question.id === currentQuestion.id) {
                // 检查当前维度之前的所有问题
                for (let j = 0; j < i; j++) {
                    if (!this.answers[currentDimension.questions[j].id]) {
                        dimensionCompleted = false;
                        break;
                    }
                }
                break;
            }
        }
        
        // 如果维度已完成，显示提示
        if (dimensionCompleted) {
            this.showDimensionModal(currentDimension);
        }
    }

    // 显示维度完成弹窗
    showDimensionModal(dimension) {
        // 这里是示例实现，实际应根据UI需求显示更美观的弹窗
        alert(`您已完成${dimension.name}维度的评估！`);
    }

    // 初始化事件监听
    initEventListeners() {
        // 上一题按钮
        const prevButton = document.getElementById('btn-prev');
        if (prevButton) {
            prevButton.addEventListener('click', () => this.prevQuestion());
        }
        
        // 下一题按钮
        const nextButton = document.getElementById('btn-next');
        if (nextButton) {
            nextButton.addEventListener('click', () => this.nextQuestion());
        }
        
        // 完成评估按钮
        const finishButton = document.getElementById('btn-finish');
        if (finishButton) {
            finishButton.addEventListener('click', () => this.completeAssessment());
        }
        
        // 模态框相关事件
        const closeModalBtn = document.getElementById('close-modal');
        const cancelModalBtn = document.getElementById('cancel-modal');
        const confirmModalBtn = document.getElementById('confirm-modal');
        const dimensionModal = document.getElementById('dimension-modal');
        
        if (closeModalBtn && dimensionModal) {
            closeModalBtn.addEventListener('click', () => dimensionModal.classList.remove('active'));
        }
        
        if (cancelModalBtn && dimensionModal) {
            cancelModalBtn.addEventListener('click', () => dimensionModal.classList.remove('active'));
        }
        
        if (confirmModalBtn && dimensionModal) {
            confirmModalBtn.addEventListener('click', () => {
                dimensionModal.classList.remove('active');
                this.navigateToNextDimension();
            });
        }
        
        // 窗口点击事件，关闭模态框
        document.addEventListener('click', (e) => {
            if (e.target === dimensionModal) {
                dimensionModal.classList.remove('active');
            }
        });
        
        // 问题答案选择事件
        this.initAnswerSelectionEvents();
    }

    // 动态生成维度导航
    generateDimensionNavigation() {
        const navContainer = document.getElementById('dimension-nav');
        if (!navContainer || !this.assessmentData) return;

        // 清空现有导航
        navContainer.innerHTML = '';

        // 遍历所有维度生成导航项
        this.assessmentData.dimensions.forEach((dimension, index) => {
            const li = document.createElement('li');
            li.className = 'dimension-item';
            
            const a = document.createElement('a');
            a.href = `#dimension-${dimension.id}`;
            a.className = `dimension-link ${index === 0 ? 'active' : ''}`;
            a.setAttribute('data-dimension-id', dimension.id);
            
            const dimensionInfo = document.createElement('div');
            dimensionInfo.className = 'dimension-info';
            
            const dimensionTitle = document.createElement('span');
            dimensionTitle.innerHTML = `<i class="fas fa-star"></i> ${dimension.name}`;
            
            const dimensionProgress = document.createElement('span');
            dimensionProgress.className = 'dimension-progress';
            dimensionProgress.id = `progress-${dimension.id}`;
            
            // 计算该维度已回答的问题数量
            const answeredCount = this.getDimensionAnsweredCount(dimension.id);
            dimensionProgress.textContent = `${answeredCount}/${dimension.questions.length}`;
            
            dimensionInfo.appendChild(dimensionTitle);
            dimensionInfo.appendChild(dimensionProgress);
            a.appendChild(dimensionInfo);
            li.appendChild(a);
            navContainer.appendChild(li);
            
            // 添加点击事件
            a.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateToDimension(dimension.id);
            });
        });
    }

    // 获取指定维度已回答的问题数量
    getDimensionAnsweredCount(dimensionId) {
        if (!this.assessmentData) return 0;
        
        const dimension = this.assessmentData.dimensions.find(d => d.id === dimensionId);
        if (!dimension) return 0;
        
        return dimension.questions.filter(question => this.answers[question.id]).length;
    }

    // 更新维度导航状态
    updateDimensionNavigation() {
        const currentQuestion = this.getCurrentQuestion();
        if (!currentQuestion) return;
        
        const currentDimId = this.getDimensionOfQuestion(currentQuestion).id;
        if (!currentDimId) return;
        
        // 更新当前激活的维度
        this.currentDimension = currentDimId;
        
        // 更新维度导航的激活状态
        const dimensionLinks = document.querySelectorAll('.dimension-link');
        dimensionLinks.forEach(link => {
            const dimId = parseInt(link.getAttribute('data-dimension-id'));
            if (dimId === currentDimId) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
        
        // 更新各维度的进度显示
        this.assessmentData.dimensions.forEach(dimension => {
            const progressElement = document.getElementById(`progress-${dimension.id}`);
            if (progressElement) {
                const answeredCount = this.getDimensionAnsweredCount(dimension.id);
                progressElement.textContent = `${answeredCount}/${dimension.questions.length}`;
            }
        });
    }

    // 更新总体进度
    updateOverallProgress() {
        const allQuestions = this.getAllQuestions();
        const totalQuestions = allQuestions.length;
        const answeredCount = Object.keys(this.answers).length;
        
        // 更新进度条
        const progressBar = document.getElementById('assessment-progress');
        const progressText = document.getElementById('progress-text');
        
        if (progressBar && progressText) {
            const progressPercentage = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;
            progressBar.style.width = `${progressPercentage}%`;
            progressText.textContent = `已完成 ${answeredCount}/${totalQuestions} 题`;
        }
    }
    
    // 初始化答案选择事件
    initAnswerSelectionEvents() {
        // 为所有量表题添加事件监听
        document.addEventListener('change', (e) => {
            if (e.target.classList.contains('scale-radio')) {
                const questionId = e.target.name;
                const answerValue = parseInt(e.target.value);
                this.saveCurrentAnswer(answerValue);
                this.updateButtonStates();
            }
        });
        
        // 为所有开放题添加事件监听
        document.addEventListener('input', (e) => {
            if (e.target.classList.contains('open-textarea')) {
                const questionId = e.target.id;
                const answerValue = e.target.value;
                // 实时保存开放题答案
                this.saveCurrentAnswer(answerValue);
                this.updateButtonStates();
            }
        });
    }
    
    // 上一题
    prevQuestion() {
        const allQuestions = this.getAllQuestions();
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.renderCurrentQuestion();
            this.updateButtonStates();
        }
    }
    
    // 下一题
    nextQuestion() {
        const allQuestions = this.getAllQuestions();
        if (this.currentQuestionIndex < allQuestions.length - 1) {
            // 检查当前维度是否已完成
            const currentQuestion = allQuestions[this.currentQuestionIndex];
            const nextQuestion = allQuestions[this.currentQuestionIndex + 1];
            
            // 如果是同一维度内移动
            if (this.getDimensionOfQuestion(currentQuestion) === this.getDimensionOfQuestion(nextQuestion)) {
                this.currentQuestionIndex++;
                this.renderCurrentQuestion();
                this.updateButtonStates();
            } else {
                // 维度切换，显示确认弹窗
                this.showDimensionCompleteModal();
            }
        } else {
            // 最后一题，检查是否可以完成评估
            this.completeAssessment();
        }
    }
    
    // 获取问题所属的维度
    getDimensionOfQuestion(question) {
        if (!this.assessmentData || !this.assessmentData.dimensions) return null;
        
        for (let i = 0; i < this.assessmentData.dimensions.length; i++) {
            const dimension = this.assessmentData.dimensions[i];
            if (dimension.questions.some(q => q.id === question.id)) {
                return dimension;
            }
        }
        
        return null;
    }
    
    // 显示维度完成确认弹窗
    showDimensionCompleteModal() {
        const dimensionModal = document.getElementById('dimension-modal');
        if (!dimensionModal) return;
        
        // 计算当前维度得分
        const currentQuestion = this.getCurrentQuestion();
        const currentDimension = this.getDimensionOfQuestion(currentQuestion);
        
        if (currentDimension) {
            // 更新模态框中的维度得分和进度
            const modalDimensionScore = document.getElementById('modal-dimension-score');
            const modalDimensionProgress = document.getElementById('modal-dimension-progress');
            
            if (modalDimensionScore && modalDimensionProgress) {
                // 计算当前维度得分
                let dimensionScore = 0;
                let answeredQuestions = 0;
                
                currentDimension.questions.forEach(question => {
                    if (this.answers[question.id]) {
                        dimensionScore += question.type === 'scale' ? this.answers[question.id] : 0;
                        answeredQuestions++;
                    }
                });
                
                // 计算维度完成度
                const progressPercentage = Math.round((answeredQuestions / currentDimension.questions.length) * 100);
                
                // 更新模态框数据
                modalDimensionScore.textContent = currentDimension.questions.length > 0 && currentDimension.questions[0].type === 'scale' ? dimensionScore.toFixed(1) : '待评分';
                modalDimensionProgress.textContent = `${progressPercentage}%`;
            }
        }
        
        // 显示模态框
        dimensionModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
    
    // 导航到下一个维度
    navigateToNextDimension() {
        const currentQuestion = this.getCurrentQuestion();
        const currentDimension = this.getDimensionOfQuestion(currentQuestion);
        const allQuestions = this.getAllQuestions();
        
        // 找到下一个维度的第一个问题
        for (let i = this.currentQuestionIndex + 1; i < allQuestions.length; i++) {
            const nextDimension = this.getDimensionOfQuestion(allQuestions[i]);
            if (nextDimension && nextDimension.id !== currentDimension.id) {
                this.currentQuestionIndex = i;
                this.renderCurrentQuestion();
                this.updateButtonStates();
                return;
            }
        }
    }
    
    // 导航到指定维度
    navigateToDimension(dimensionId) {
        const allQuestions = this.getAllQuestions();
        
        // 找到该维度的第一个问题
        for (let i = 0; i < allQuestions.length; i++) {
            const questionDimension = this.getDimensionOfQuestion(allQuestions[i]);
            if (questionDimension && questionDimension.id === dimensionId) {
                this.currentQuestionIndex = i;
                this.renderCurrentQuestion();
                this.updateButtonStates();
                return;
            }
        }
    }
    
    // 更新按钮状态
    updateButtonStates() {
        const prevButton = document.getElementById('btn-prev');
        const nextButton = document.getElementById('btn-next');
        const finishButton = document.getElementById('btn-finish');
        const currentProgress = document.getElementById('current-progress');
        
        const allQuestions = this.getAllQuestions();
        
        // 更新上一题按钮状态
        if (prevButton) {
            if (this.currentQuestionIndex === 0) {
                prevButton.disabled = true;
                prevButton.classList.add('btn-disabled');
            } else {
                prevButton.disabled = false;
                prevButton.classList.remove('btn-disabled');
            }
        }
        
        // 更新下一题按钮和完成按钮状态
        if (nextButton && finishButton) {
            if (this.currentQuestionIndex === allQuestions.length - 1) {
                nextButton.style.display = 'none';
                finishButton.style.display = 'block';
            } else {
                nextButton.style.display = 'block';
                finishButton.style.display = 'none';
            }
        }
        
        // 更新进度显示
        if (currentProgress) {
            currentProgress.textContent = `${this.currentQuestionIndex + 1}/${allQuestions.length}`;
        }
        
        // 更新维度导航状态
        this.updateDimensionNavigation();
    }
    
    // 更新维度导航状态
    updateDimensionNavigation() {
        const currentQuestion = this.getCurrentQuestion();
        const currentDimension = this.getDimensionOfQuestion(currentQuestion);
        
        if (!currentDimension) return;
        
        // 更新维度链接的激活状态
        const dimensionLinks = document.querySelectorAll('.dimension-link');
        dimensionLinks.forEach(link => {
            const linkDimensionId = parseInt(link.getAttribute('data-dimension-id'));
            if (linkDimensionId === currentDimension.id) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
        
        // 更新各维度的进度
        if (this.assessmentData && this.assessmentData.dimensions) {
            this.assessmentData.dimensions.forEach(dimension => {
                const progressElement = document.getElementById(`progress-${dimension.id}`);
                if (progressElement) {
                    let answeredCount = 0;
                    dimension.questions.forEach(question => {
                        if (this.answers[question.id]) {
                            answeredCount++;
                        }
                    });
                    progressElement.textContent = `${answeredCount}/${dimension.questions.length}`;
                }
            });
        }
    }

    // 渲染当前问题
    renderCurrentQuestion(isPreviewMode = false) {
        // 更新按钮状态
        this.updateButtonStates();
        
        // 更新维度导航状态
        this.updateDimensionNavigation();
        
        // 更新总体进度
        this.updateOverallProgress();

        // 获取问题容器
        const contentContainer = document.getElementById('dimension-content');
        if (!contentContainer) return;

        // 清空容器
        contentContainer.innerHTML = '';

        const currentQuestion = this.getCurrentQuestion();
        if (!currentQuestion) {
            contentContainer.innerHTML = '<p>无法加载问题，请刷新页面重试。</p>';
            return;
        }

        // 获取当前维度
        const currentDimension = this.getDimensionOfQuestion(currentQuestion);
        
        // 创建维度标题
        const dimensionTitle = document.createElement('h3');
        dimensionTitle.className = 'section-title';
        dimensionTitle.style.textAlign = 'left';
        dimensionTitle.style.marginBottom = '2rem';
        dimensionTitle.textContent = `${currentDimension.name}评估`;
        
        // 创建问题容器
        const questionContainer = document.createElement('div');
        questionContainer.className = 'question-container active';
        
        // 创建问题头部
        const questionHeader = document.createElement('div');
        questionHeader.className = 'question-header';

        const questionNumber = document.createElement('span');
        questionNumber.className = 'question-number';
        
        // 获取当前维度的问题列表
        const dimensionQuestions = currentDimension.questions;
        // 找到当前问题在维度中的索引
        const questionInDimensionIndex = dimensionQuestions.findIndex(q => q.id === currentQuestion.id) + 1;
        
        questionNumber.textContent = `问题 ${questionInDimensionIndex}/${dimensionQuestions.length}`;

        const questionType = document.createElement('span');
        questionType.className = 'question-type';
        questionType.textContent = currentQuestion.type === 'scale' ? '量表题' : '开放题';

        questionHeader.appendChild(questionNumber);
        questionHeader.appendChild(questionType);

        // 创建问题内容
        const questionContent = document.createElement('div');
        questionContent.className = 'question-content';
        questionContent.textContent = currentQuestion.text;

        // 创建问题选项或文本框
        let questionInput;

        if (currentQuestion.type === 'scale') {
            questionInput = document.createElement('div');
            questionInput.className = 'scale-options';

            // 创建1-5分的选项
            for (let i = 1; i <= 5; i++) {
                const optionLabel = document.createElement('label');
                optionLabel.className = 'scale-option';

                const radio = document.createElement('input');
                radio.type = 'radio';
                radio.name = `q${currentQuestion.id}`;
                radio.value = i;
                radio.className = 'scale-radio';
                radio.disabled = isPreviewMode;

                // 如果有已保存的答案，设置为选中状态
                if (this.answers[currentQuestion.id] && parseInt(this.answers[currentQuestion.id]) === i) {
                    radio.checked = true;
                }

                const scaleLabel = document.createElement('span');
                scaleLabel.className = 'scale-label';
                scaleLabel.textContent = this.getScaleLabel(i);

                optionLabel.appendChild(radio);
                optionLabel.appendChild(scaleLabel);
                questionInput.appendChild(optionLabel);
            }
        } else if (currentQuestion.type === 'open') {
            questionInput = document.createElement('div');
            questionInput.className = 'open-question';

            const textarea = document.createElement('textarea');
            textarea.id = `q${currentQuestion.id}`;
            textarea.className = 'open-textarea';
            textarea.placeholder = '请输入您的回答...';
            textarea.disabled = isPreviewMode;

            // 如果有已保存的答案，填充文本框
            if (this.answers[currentQuestion.id]) {
                textarea.value = this.answers[currentQuestion.id];
            }

            questionInput.appendChild(textarea);
        }

        // 添加到容器
        questionContainer.appendChild(questionHeader);
        questionContainer.appendChild(questionContent);
        questionContainer.appendChild(questionInput);
        
        contentContainer.appendChild(dimensionTitle);
        contentContainer.appendChild(questionContainer);

        // 添加答案提示按钮
        this.addAnswerHint();

        // 更新进度条
        this.updateProgressBar();

        // 如果启用了语音朗读，尝试朗读当前问题
        if (this.voiceEnabled) {
            this.readCurrentQuestion();
        }
    }

    // 获取量表题选项标签
    getScaleLabel(score) {
        const labels = {
            1: '完全不符合',
            2: '不太符合',
            3: '一般',
            4: '比较符合',
            5: '完全符合'
        };
        
        return labels[score] || score;
    }

    // 更新进度条
    updateProgressBar() {
        const progressBar = document.getElementById('assessment-progress');
        if (progressBar) {
            const progress = this.getProgress();
            progressBar.style.width = `${progress}%`;
            progressBar.setAttribute('aria-valuenow', progress);
        }
    }

    // 更新按钮状态
    updateButtonStates() {
        const prevButton = document.getElementById('btn-prev');
        const nextButton = document.getElementById('btn-next');
        const finishButton = document.getElementById('btn-finish');
        const currentProgress = document.getElementById('current-progress');
        
        const allQuestions = this.getAllQuestions();
        
        // 更新上一题按钮状态
        if (prevButton) {
            if (this.currentQuestionIndex === 0) {
                prevButton.disabled = true;
                prevButton.classList.add('btn-disabled');
            } else {
                prevButton.disabled = false;
                prevButton.classList.remove('btn-disabled');
            }
        }
        
        // 更新下一题按钮和完成按钮状态
        if (nextButton && finishButton) {
            if (this.currentQuestionIndex === allQuestions.length - 1) {
                nextButton.style.display = 'none';
                finishButton.style.display = 'block';
            } else {
                nextButton.style.display = 'block';
                finishButton.style.display = 'none';
            }
        }
        
        // 更新进度显示
        if (currentProgress) {
            currentProgress.textContent = `${this.currentQuestionIndex + 1}/${allQuestions.length}`;
        }
        
        // 更新维度导航状态
        this.updateDimensionNavigation();
    }

    // 保存到本地存储
    saveToLocalStorage(key, value) {
        try {
            localStorage.setItem(key, value);
            return true;
        } catch (error) {
            console.error('保存到本地存储失败:', error);
            return false;
        }
    }

    // 从本地存储加载
    loadFromLocalStorage(key) {
        try {
            return localStorage.getItem(key);
        } catch (error) {
            console.error('从本地存储加载失败:', error);
            return null;
        }
    }

    // 清除本地存储
    clearLocalStorage() {
        try {
            localStorage.removeItem('assessment_answers');
            localStorage.removeItem('assessment_completed');
            return true;
        } catch (error) {
            console.error('清除本地存储失败:', error);
            return false;
        }
    }

    // 加载模拟评估数据
    loadMockAssessmentData() {
        return {
            dimensions: [
                {
                    id: 1,
                    name: '前瞻力',
                    description: '前瞻力是指领导者对未来的预见和规划能力，包括识别趋势、把握机遇和制定战略的能力。',
                    questions: [
                        {
                            id: 1,
                            text: '我能够识别行业发展的关键趋势并据此调整团队战略方向。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 2,
                            text: '我经常思考团队或组织在未来3-5年内的发展方向。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 3,
                            text: '我善于发现潜在的市场机会并制定相应的行动计划。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 4,
                            text: '我能够预见决策可能带来的长期影响。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 5,
                            text: '我会定期评估团队的战略目标并根据实际情况进行调整。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 6,
                            text: '我鼓励团队成员思考未来可能出现的挑战和机遇。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 7,
                            text: '我能够制定切实可行的长期规划并确保其有效实施。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 8,
                            text: '我关注新技术发展并思考其对团队工作的潜在影响。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 9,
                            text: '我能够在复杂多变的环境中保持清晰的战略方向。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 10,
                            text: '请分享一次您成功预见并抓住重要机遇的经历。',
                            type: 'open',
                            required: true
                        }
                    ]
                },
                {
                    id: 2,
                    name: '感召力',
                    description: '感召力是指领导者激发和引导团队成员的能力，包括建立愿景、鼓舞士气和赢得信任的能力。',
                    questions: [
                        {
                            id: 11,
                            text: '我能够清晰地传达团队的愿景和目标，使成员理解其重要性。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 12,
                            text: '我善于在团队成员中建立信任感和凝聚力。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 13,
                            text: '我能够在团队面临挑战时保持积极态度并鼓舞士气。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 14,
                            text: '我会认可团队成员的贡献并给予适当的表扬。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 15,
                            text: '我能够以身作则，为团队成员树立良好的榜样。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 16,
                            text: '我善于将团队目标与成员个人发展需求相结合。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 17,
                            text: '我能够理解和关注团队成员的情感需求。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 18,
                            text: '我鼓励团队成员表达不同观点和想法。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 19,
                            text: '我能够有效地处理团队中的冲突和负面情绪。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 20,
                            text: '请分享一次您成功激励团队成员完成挑战性任务的经历。',
                            type: 'open',
                            required: true
                        }
                    ]
                },
                {
                    id: 3,
                    name: '影响力',
                    description: '影响力是指领导者说服和引导他人的能力，包括沟通表达、建立关系和影响决策的能力。',
                    questions: [
                        {
                            id: 21,
                            text: '我能够清晰地表达自己的观点和想法，使他人容易理解。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 22,
                            text: '我善于倾听他人的意见和建议，并给予适当的回应。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 23,
                            text: '我能够有效地说服他人接受我的观点或建议。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 24,
                            text: '我在团队中具有一定的影响力，能够影响决策过程。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 25,
                            text: '我善于处理团队中的不同意见和冲突。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 26,
                            text: '我能够与不同背景和观点的人建立良好的合作关系。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 27,
                            text: '我在跨部门合作中能够有效地协调和沟通。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 28,
                            text: '我能够在不使用权威的情况下影响他人的行为和决策。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 29,
                            text: '我善于通过提问和引导来帮助团队成员思考问题。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 30,
                            text: '请分享一次您成功说服他人接受您观点的经历。',
                            type: 'open',
                            required: true
                        }
                    ]
                },
                {
                    id: 4,
                    name: '决断力',
                    description: '决断力是指领导者做出决策的能力，包括分析问题、权衡利弊和采取行动的能力。',
                    questions: [
                        {
                            id: 31,
                            text: '我能够在复杂情况下快速做出决策。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 32,
                            text: '我在做决策时会充分考虑各种因素和可能的后果。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 33,
                            text: '我能够在信息不完整的情况下做出合理的决策。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 34,
                            text: '我愿意为自己的决策负责，并承担可能的风险。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 35,
                            text: '我能够在压力下保持冷静并做出有效决策。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 36,
                            text: '我善于在团队决策中发挥主导作用，但也会听取他人意见。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 37,
                            text: '我能够平衡决策速度和决策质量之间的关系。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 38,
                            text: '我会根据实际情况及时调整和修正决策。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 39,
                            text: '我能够处理决策过程中的不确定性和模糊性。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 40,
                            text: '请分享一次您在紧急情况下做出关键决策的经历。',
                            type: 'open',
                            required: true
                        }
                    ]
                },
                {
                    id: 5,
                    name: '控制力',
                    description: '控制力是指领导者规划和执行的能力，包括设定目标、组织资源和监督过程的能力。',
                    questions: [
                        {
                            id: 41,
                            text: '我能够制定详细的工作计划并确保其有效执行。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 42,
                            text: '我善于合理分配任务和资源，确保团队高效运作。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 43,
                            text: '我会定期跟踪和评估工作进度，及时发现和解决问题。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 44,
                            text: '我能够有效地应对和处理突发情况和变化。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 45,
                            text: '我会为团队设定明确的目标和衡量标准。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 46,
                            text: '我能够确保团队成员理解和认同工作目标和计划。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 47,
                            text: '我善于管理和控制项目进度，确保按时完成任务。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 48,
                            text: '我会根据实际情况调整工作计划和目标。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 49,
                            text: '我能够有效地管理和利用团队资源。',
                            type: 'scale',
                            required: true
                        },
                        {
                            id: 50,
                            text: '请分享一次您成功控制和完成复杂项目的经历。',
                            type: 'open',
                            required: true
                        },
                        {
                            id: 51,
                            text: '我能够在压力下保持冷静并做出明智决策。',
                            type: 'scale',
                            required: true
                        }
                    ]
                }
            ]
        };
    }

    // 启动自动保存
    startAutoSave() {
        // 每30秒自动保存一次
        this.autoSaveTimer = setInterval(() => {
            const now = new Date().getTime();
            // 只有在有变化且距离上次保存超过30秒时才保存
            if (Object.keys(this.answers).length > 0 && now - this.lastAutoSaveTime > 30000) {
                this.saveToLocalStorage('assessment_answers', JSON.stringify(this.answers));
                this.lastAutoSaveTime = now;
            }
        }, 10000); // 每10秒检查一次
    }

    // 显示保存通知
    showSaveNotification() {
        const notification = document.getElementById('save-notification');
        if (notification) {
            notification.textContent = '答案已保存';
            notification.style.display = 'block';
            
            // 3秒后隐藏通知
            setTimeout(() => {
                notification.style.display = 'none';
            }, 3000);
        }
    }

    // 初始化语音UI
    initVoiceUI() {
        const voiceToggle = document.createElement('button');
        voiceToggle.id = 'voice-toggle';
        voiceToggle.className = 'voice-button';
        voiceToggle.textContent = '语音助手';
        
        const voicePanel = document.createElement('div');
        voicePanel.id = 'voice-panel';
        voicePanel.className = 'voice-panel';
        voicePanel.style.display = 'none';
        
        const readButton = document.createElement('button');
        readButton.id = 'read-question';
        readButton.textContent = '朗读当前问题';
        readButton.addEventListener('click', () => {
            this.readCurrentQuestion();
        });
        
        const stopButton = document.createElement('button');
        stopButton.id = 'stop-voice';
        stopButton.textContent = '停止朗读';
        stopButton.addEventListener('click', () => {
            this.stopVoice();
        });
        
        voicePanel.appendChild(readButton);
        voicePanel.appendChild(stopButton);
        
        const controlPanel = document.getElementById('assessment-controls');
        if (controlPanel) {
            controlPanel.appendChild(voiceToggle);
            controlPanel.appendChild(voicePanel);
        }
        
        // 添加语音面板显示/隐藏的事件监听
        voiceToggle.addEventListener('click', () => {
            this.toggleVoicePanel();
        });
    }

    // 切换语音面板显示状态
    toggleVoicePanel() {
        const voicePanel = document.getElementById('voice-panel');
        if (voicePanel) {
            voicePanel.style.display = voicePanel.style.display === 'none' ? 'block' : 'none';
        }
    }

    // 朗读当前问题
    readCurrentQuestion() {
        const currentQuestion = this.getCurrentQuestion();
        if (!currentQuestion || !('speechSynthesis' in window)) {
            return;
        }
        
        // 停止之前的朗读
        this.stopVoice();
        
        // 创建新的语音实例
        const utterance = new SpeechSynthesisUtterance(currentQuestion.text);
        utterance.lang = 'zh-CN';
        
        // 保存语音实例引用
        this.utterance = utterance;
        this.speechSynthesis.speak(utterance);
    }

    // 停止语音朗读
    stopVoice() {
        if (this.utterance) {
            this.speechSynthesis.cancel();
            this.utterance = null;
        }
    }

    // 更新实时得分
    updateRealTimeScore() {
        const scoreDisplay = document.getElementById('real-time-score');
        if (!scoreDisplay) return;
        
        let totalScore = 0;
        let answeredScaleQuestions = 0;
        
        // 遍历所有维度的问题
        this.assessmentData.dimensions.forEach(dimension => {
            dimension.questions.forEach(question => {
                if (question.type === 'scale' && this.answers[question.id]) {
                    totalScore += parseInt(this.answers[question.id]);
                    answeredScaleQuestions++;
                }
            });
        });
        
        // 计算平均分
        const avgScore = answeredScaleQuestions > 0 ? (totalScore / answeredScaleQuestions).toFixed(1) : 0;
        scoreDisplay.textContent = '实时得分: ' + avgScore;
        
        // 更新当前维度的进度显示
        const currentQuestion = this.getCurrentQuestion();
        if (currentQuestion) {
            const dimId = this.getDimensionOfQuestion(currentQuestion).id;
            const progressElement = document.getElementById(`progress-${dimId}`);
            if (progressElement) {
                const dimension = this.assessmentData.dimensions.find(d => d.id === dimId);
                const answeredCount = this.getDimensionAnsweredCount(dimId);
                progressElement.textContent = `${answeredCount}/${dimension.questions.length}`;
            }
        }
        
        // 更新总体进度
        this.updateOverallProgress();
    }

    // 计算维度得分
    calculateDimensionScore(dimensionIndex) {
        const dimension = this.assessmentData.dimensions[dimensionIndex];
        let totalScore = 0;
        let answeredScaleQuestions = 0;
        
        dimension.questions.forEach(question => {
            if (question.type === 'scale' && this.answers[question.id]) {
                totalScore += parseInt(this.answers[question.id]);
                answeredScaleQuestions++;
            }
        });
        
        // 计算平均分，满分5分
        return answeredScaleQuestions > 0 ? totalScore / answeredScaleQuestions : 0;
    }

    // 计算维度进度
    calculateDimensionProgress(dimensionIndex) {
        const dimension = this.assessmentData.dimensions[dimensionIndex];
        let answeredQuestions = 0;
        
        dimension.questions.forEach(question => {
            if (this.answers[question.id]) {
                answeredQuestions++;
            }
        });
        
        return (answeredQuestions / dimension.questions.length) * 100;
    }

    // 添加答案提示
    addAnswerHint() {
        const questionContainer = document.getElementById('question-container');
        
        // 检查question-container元素是否存在
        if (!questionContainer) {
            console.warn('question-container元素不存在，无法添加提示按钮');
            return;
        }
        
        const hintButton = document.createElement('button');
        hintButton.className = 'hint-button';
        hintButton.textContent = '查看提示';
        
        hintButton.addEventListener('click', () => {
            const currentQuestion = this.getCurrentQuestion();
            let hintText = '';
            
            // 根据问题类型和内容提供相应的提示
            if (currentQuestion.type === 'scale') {
                hintText = '请根据您的实际情况选择最符合的选项。每个选项都代表不同的行为表现，没有绝对的对错，诚实回答最重要。';
            }
            
            alert('提示: ' + hintText);
        });
        
        questionContainer.appendChild(hintButton);
    }

    // 完成评估
    completeAssessment() {
        try {
            // 保存所有答案到本地存储
            this.saveToLocalStorage('assessment_answers', JSON.stringify(this.answers));
            
            // 标记评估已完成
            this.saveToLocalStorage('assessment_completed', 'true');
            
            // 清除自动保存计时器
            if (this.autoSaveTimer) {
                clearInterval(this.autoSaveTimer);
            }
            
            // 显示完成弹窗
            this.showCompletionModal();
            
            console.log('评估已完成并保存');
        } catch (error) {
            console.error('完成评估时出错:', error);
            alert('保存评估结果时出错，请稍后重试。');
        }
    }

    // 显示完成弹窗
    showCompletionModal() {
        // 创建模态框元素
        const modal = document.createElement('div');
        modal.className = 'completion-modal';
        modal.innerHTML = `
            <div class="completion-modal-content">
                <h2>评估已完成！</h2>
                <p>感谢您的参与，我们正在生成您的个性化评估报告。</p>
                <button id="close-completion-modal" class="btn btn-primary">确认</button>
            </div>
        `;
        
        // 添加模态框到body
        document.body.appendChild(modal);
        
        // 添加关闭按钮事件监听
        const closeButton = document.getElementById('close-completion-modal');
        closeButton.addEventListener('click', () => {
            document.body.removeChild(modal);
            
            // 重定向到结果页面（如果存在）
            if (typeof window.redirectToResults !== 'undefined') {
                window.redirectToResults();
            }
        });
        
        // 点击模态框外部关闭
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                document.body.removeChild(modal);
                
                // 重定向到结果页面（如果存在）
                if (typeof window.redirectToResults !== 'undefined') {
                    window.redirectToResults();
                }
            }
        });
    }

    // 重新开始评估
    restartAssessment() {
        // 确认对话框
        if (confirm('确定要重新开始评估吗？所有已保存的答案将会丢失。')) {
            try {
                // 清除本地存储
                this.clearLocalStorage();
                
                // 重置评估状态
                this.answers = {};
                this.currentQuestionIndex = 0;
                this.lastAutoSaveTime = 0;
                
                // 清除自动保存计时器
                if (this.autoSaveTimer) {
                    clearInterval(this.autoSaveTimer);
                }
                
                // 重新初始化评估
                this.init().then(() => {
                    console.log('评估已重置');
                    
                    // 重新开始自动保存
                    this.startAutoSave();
                });
            } catch (error) {
                console.error('重置评估时出错:', error);
                alert('重置评估时出错，请稍后重试。');
            }
        }
    }
}

// 页面加载完成后初始化评估系统
document.addEventListener('DOMContentLoaded', async () => {
    // 等待Auth对象加载完成
    function waitForAuth() {
        return new Promise(resolve => {
            if (window.Auth && window.Auth.isLoaded) {
                resolve();
            } else {
                const checkAuth = setInterval(() => {
                    if (window.Auth && window.Auth.isLoaded) {
                        clearInterval(checkAuth);
                        resolve();
                    }
                }, 100);
            }
        });
    }
    
    // 等待Auth加载完成
    await waitForAuth();
    
    // 创建Assessment实例
    const assessment = new Assessment();
    
    // 初始化评估
    await assessment.init();
    
    // 将assessment对象挂载到window上，方便调试和扩展
    window.assessment = assessment;
});