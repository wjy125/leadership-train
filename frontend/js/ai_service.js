/**
 * AI服务模块
 * 封装与ollama本地模型的交互，支持测评、案例生成和问答功能
 */

// AI服务配置
const AI_CONFIG = {
    // ollama本地服务地址
    OLLAMA_API_URL: 'http://localhost:11434/api',
    // 默认使用的模型
    DEFAULT_MODEL: 'qwen3:8b'
};

/**
 * AI服务类
 * 封装与ollama的交互，提供测评、案例生成和问答功能
 */
class AIService {
    constructor() {
        this.apiUrl = AI_CONFIG.OLLAMA_API_URL;
        this.defaultModel = AI_CONFIG.DEFAULT_MODEL;
    }

    /**
     * 通用API请求方法
     * @param {string} endpoint - API端点
     * @param {object} data - 请求数据
     * @returns {Promise<object>} - 返回AI模型的响应
     */
    async request(endpoint, data) {
        try {
            const response = await fetch(`${this.apiUrl}/${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error(`AI服务请求失败: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error('AI服务错误:', error);
            throw error;
        }
    }

    /**
     * 生成AI响应
     * @param {string} prompt - 提示词
     * @param {string} model - 模型名称，默认使用配置的模型
     * @returns {Promise<string>} - 返回AI生成的文本
     */
    async generateResponse(prompt, model = this.defaultModel) {
        try {
            const response = await this.request('generate', {
                model: model,
                prompt: prompt,
                stream: false
            });

            return response.response || '';
        } catch (error) {
            console.error('AI生成响应错误:', error);
            throw error;
        }
    }

    /**
     * 生成领导力评估问题
     * @param {number} count - 生成的问题数量
     * @param {string} dimension - 评估维度，如"前瞻力"、"感召力"等
     * @returns {Promise<Array>} - 返回生成的问题列表
     */
    async generateAssessmentQuestions(count = 10, dimension = '') {
        const prompt = `请生成${count}个关于领导力${dimension ? dimension : ''}维度的评估问题，要求：
1. 问题要具体，避免抽象
2. 问题要能够反映真实的领导力情境
3. 问题要适合采用5分制评分（1-非常不符合，5-非常符合）
4. 每个问题单独一行，不要编号
5. 问题语言要简洁明了
6. 避免重复的问题类型

示例：
我能够清晰地向团队传达组织的愿景和目标
我能够识别团队成员的优势并合理分配任务
我能够在压力下保持冷静并做出明智决策`;

        const response = await this.generateResponse(prompt);
        return response.split('\n').filter(q => q.trim()).map(q => q.trim());
    }

    /**
     * 生成领导力案例
     * @param {object} options - 案例生成选项
     * @returns {Promise<object>} - 返回生成的案例对象
     */
    async generateLeadershipCase(options = {}) {
        const {
            caseType = '团队管理',
            difficulty = '中等',
            length = '中等',
            targetDimension = '综合',
            basedOnAssessment = null
        } = options;

        // 根据难度和长度生成描述
        const difficultyDesc = {
            '简单': '适合初级管理者，情境相对简单，解决方案明确',
            '中等': '适合中级管理者，情境复杂，需要权衡多种因素',
            '困难': '适合高级管理者，情境非常复杂，需要长远战略思考'
        };

        const lengthDesc = {
            '简短': '案例描述简洁，重点突出，约500字',
            '中等': '案例描述详细，包含丰富情境，约1000字',
            '详细': '案例描述非常详细，包含完整背景和复杂情境，约2000字'
        };

        // 如果有评估基础，加入评估信息
        let assessmentInfo = '';
        if (basedOnAssessment) {
            assessmentInfo = `\n基于的评估信息：
- 总体得分：${basedOnAssessment.totalScore}/100
- 各维度得分：${JSON.stringify(basedOnAssessment.dimensionScores)}
- 最需要提升的维度：${basedOnAssessment.weakestDimension}`;
        }

        const prompt = `请生成一个关于${caseType}的领导力案例，要求：
1. 难度：${difficulty}（${difficultyDesc[difficulty]})}
2. 长度：${length}（${lengthDesc[length]})}
3. 目标提升维度：${targetDimension}
4. 案例要包含背景、情境、面临的挑战和预期行动
5. 案例要贴近真实的管理情境
6. 案例要具有启发性和学习价值${assessmentInfo}

请按照以下格式输出：
# 案例标题

## 案例类型
${caseType}

## 目标提升维度
${targetDimension}

## 案例描述
[详细的案例描述]

## 背景与场景
[案例的背景信息和具体场景]

## 面临的挑战
1. [挑战1]
2. [挑战2]
3. [挑战3]

## 预期行动
1. [预期行动1]
2. [预期行动2]
3. [预期行动3]

## 学习目标
[通过本案例学习可以提升的能力和达成的目标]`;

        const response = await this.generateResponse(prompt);
        return this.parseCaseResponse(response);
    }

    /**
     * 解析案例响应文本为结构化对象
     * @param {string} response - AI生成的案例文本
     * @returns {object} - 结构化的案例对象
     */
    parseCaseResponse(response) {
        // 使用正则表达式解析案例文本
        const titleMatch = response.match(/# (.*?)
/);
        const caseTypeMatch = response.match(/## 案例类型\n(.*?)
/);
        const targetDimensionMatch = response.match(/## 目标提升维度\n(.*?)
/);
        const descriptionMatch = response.match(/## 案例描述\n([\s\S]*?)(?=## 背景与场景|$)/);
        const scenarioMatch = response.match(/## 背景与场景\n([\s\S]*?)(?=## 面临的挑战|$)/);
        const challengesMatch = response.match(/## 面临的挑战\n([\s\S]*?)(?=## 预期行动|$)/);
        const actionsMatch = response.match(/## 预期行动\n([\s\S]*?)(?=## 学习目标|$)/);
        const learningGoalsMatch = response.match(/## 学习目标\n([\s\S]*?)$/);

        // 解析挑战列表
        const challenges = challengesMatch ? challengesMatch[1].split('\n')
            .filter(line => line.trim() && line.match(/^\d+\./))
            .map(line => line.replace(/^\d+\.\s*/, '').trim()) : [];

        // 解析预期行动列表
        const actions = actionsMatch ? actionsMatch[1].split('\n')
            .filter(line => line.trim() && line.match(/^\d+\./))
            .map(line => line.replace(/^\d+\.\s*/, '').trim()) : [];

        return {
            title: titleMatch ? titleMatch[1].trim() : '未命名案例',
            case_type: caseTypeMatch ? caseTypeMatch[1].trim().toLowerCase().replace(/\s+/g, '_') : 'general',
            target_dimension: targetDimensionMatch ? targetDimensionMatch[1].trim() : '综合',
            description: descriptionMatch ? descriptionMatch[1].trim() : '',
            scenario: scenarioMatch ? scenarioMatch[1].trim() : '',
            challenges: challenges,
            expected_actions: actions,
            learning_goals: learningGoalsMatch ? learningGoalsMatch[1].trim() : ''
        };
    }

    /**
     * 回答领导力相关问题
     * @param {string} question - 用户问题
     * @param {string} context - 上下文信息（可选）
     * @returns {Promise<string>} - 返回AI的回答
     */
    async answerLeadershipQuestion(question, context = '') {
        const prompt = `你是一位专业的领导力教练，请回答以下问题：

问题：${question}

${context ? `上下文信息：${context}` : ''}

要求：
1. 回答要专业、准确
2. 回答要结合实际的领导力理论和实践
3. 回答要具有启发性和实用性
4. 回答要条理清晰，结构分明
5. 避免使用过于学术化的语言，保持通俗易懂`;

        return await this.generateResponse(prompt);
    }

    /**
     * 生成领导力测评报告
     * @param {object} assessmentData - 测评数据
     * @returns {Promise<object>} - 返回生成的测评报告
     */
    async generateAssessmentReport(assessmentData) {
        const prompt = `请根据以下领导力测评数据生成一份详细的测评报告：

测评数据：
${JSON.stringify(assessmentData, null, 2)}

要求：
1. 报告要包含总体评价、各维度分析、优势和不足、提升建议
2. 报告要专业、客观、有针对性
3. 报告要具有实用性，能够指导被评估者提升领导力
4. 报告要结构清晰，易于理解
5. 避免使用过于技术化的语言

请按照以下格式输出：
# 领导力测评报告

## 总体评价
[总体评价内容]

## 各维度分析
### [维度1]
[维度1的详细分析]

### [维度2]
[维度2的详细分析]

## 优势分析
1. [优势1]
2. [优势2]
3. [优势3]

## 不足与改进方向
1. [不足1及改进建议]
2. [不足2及改进建议]
3. [不足3及改进建议]

## 综合提升建议
[综合的提升建议和发展路径]`;

        const response = await this.generateResponse(prompt);
        return this.parseReportResponse(response);
    }

    /**
     * 解析测评报告响应为结构化对象
     * @param {string} response - AI生成的报告文本
     * @returns {object} - 结构化的报告对象
     */
    parseReportResponse(response) {
        // 这里可以根据需要实现报告的解析逻辑
        // 目前直接返回原始响应
        return {
            content: response
        };
    }
}

// 创建AI服务实例并挂载到window对象
const aiService = new AIService();
window.AIService = AIService;
window.aiService = aiService;

/**
 * 简化的API调用函数，方便直接使用
 */

/**
 * 生成领导力案例
 * @param {object} options - 案例生成选项
 * @returns {Promise<object>} - 返回生成的案例
 */
async function generateAICase(options) {
    return await aiService.generateLeadershipCase(options);
}

/**
 * 回答领导力问题
 * @param {string} question - 用户问题
 * @param {string} context - 上下文信息
 * @returns {Promise<string>} - 返回AI的回答
 */
async function askAIQuestion(question, context = '') {
    return await aiService.answerLeadershipQuestion(question, context);
}

/**
 * 生成领导力测评问题
 * @param {number} count - 问题数量
 * @param {string} dimension - 评估维度
 * @returns {Promise<Array>} - 返回生成的问题列表
 */
async function generateAIQuestions(count, dimension = '') {
    return await aiService.generateAssessmentQuestions(count, dimension);
}

/**
 * 生成领导力测评报告
 * @param {object} assessmentData - 测评数据
 * @returns {Promise<object>} - 返回生成的测评报告
 */
async function generateAIReport(assessmentData) {
    return await aiService.generateAssessmentReport(assessmentData);
}

// 将简化的API函数挂载到window对象
window.generateAICase = generateAICase;
window.askAIQuestion = askAIQuestion;
window.generateAIQuestions = generateAIQuestions;
window.generateAIReport = generateAIReport;