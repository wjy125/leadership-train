/**
 * 前端大模型模拟实现
 * 这个文件提供了一个简单的AI大模型模拟功能，可以在前端直接处理用户的问题并给出回答
 */

class AIChatModel {
    constructor() {
        // 初始化模型配置
        this.modelName = "LeadershipAI";
        
        // 预定义的问答库，针对领导力相关问题
        this.qaLibrary = {
            "如何提高我的决策能力？": `
                <p>提高决策能力是一个持续学习和实践的过程，以下是几个实用建议：</p>
                <ul>
                    <li><strong>收集充分信息</strong>：在做决策前，尽可能收集相关数据和不同角度的观点</li>
                    <li><strong>分析利弊</strong>：列出每个选项的优缺点，评估长期和短期影响</li>
                    <li><strong>设定决策标准</strong>：明确什么对您和团队最重要</li>
                    <li><strong>从小决策开始练习</strong>：逐步建立决策信心和经验</li>
                    <li><strong>反思过去决策</strong>：分析成功和失败的决策，总结经验教训</li>
                </ul>
            `,
            
            "如何更好地激励团队成员？": `
                <p>有效激励团队成员需要了解他们的需求和动机，以下是一些实用方法：</p>
                <ul>
                    <li><strong>明确目标和意义</strong>：帮助团队成员理解工作的重要性</li>
                    <li><strong>个性化认可</strong>：针对不同人的贡献给予具体的表扬</li>
                    <li><strong>提供成长机会</strong>：支持学习和职业发展</li>
                    <li><strong>授权和信任</strong>：给予团队成员自主权和决策权</li>
                    <li><strong>创造积极环境</strong>：建立相互尊重和支持的团队文化</li>
                </ul>
            `,
            
            "如何有效管理团队冲突？": `
                <p>团队冲突是正常的，关键是如何建设性地管理它们：</p>
                <ul>
                    <li><strong>保持冷静</strong>：作为领导者，保持中立和客观很重要</li>
                    <li><strong>倾听各方意见</strong>：给每个人表达观点的机会</li>
                    <li><strong>聚焦问题而非个人</strong>：将讨论集中在解决问题上</li>
                    <li><strong>寻找共同点</strong>：找出双方都认同的目标或原则</li>
                    <li><strong>协商解决方案</strong>：引导团队共同制定解决冲突的方案</li>
                </ul>
            `,
            
            "如何提升团队凝聚力？": `
                <p>建立一支凝聚力强的团队需要时间和努力，以下是一些方法：</p>
                <ul>
                    <li><strong>创建共同目标</strong>：确保每个人都理解并认同团队的使命</li>
                    <li><strong>促进团队互动</strong>：组织团队建设活动，增强成员间的了解</li>
                    <li><strong>鼓励开放沟通</strong>：建立一个可以自由表达想法的环境</li>
                    <li><strong>公平对待每个人</strong>：确保资源和机会的公平分配</li>
                    <li><strong>庆祝团队成功</strong>：共同分享成果，增强团队荣誉感</li>
                </ul>
            `,
            
            "如何处理团队中的消极情绪？": `
                <p>处理团队消极情绪需要及时识别和有效干预：</p>
                <ul>
                    <li><strong>主动倾听</strong>：给成员表达感受的机会，不急于下判断</li>
                    <li><strong>识别根源</strong>：了解消极情绪产生的根本原因</li>
                    <li><strong>提供支持</strong>：针对具体问题提供实际帮助</li>
                    <li><strong>引导积极思维</strong>：鼓励关注解决方案而非问题本身</li>
                    <li><strong>必要时进行个人谈话</strong>：对于持续消极的成员进行单独沟通</li>
                </ul>
            `
        };
        
        // 默认回复模板
        this.defaultResponses = [
            `
                <p>感谢您的提问！虽然我无法给出针对这个具体问题的专业建议，但我可以为您提供一些通用的领导力原则：</p>
                <ul>
                    <li>以身作则，成为团队的榜样</li>
                    <li>持续学习和自我提升</li>
                    <li>善于倾听团队成员的意见</li>
                    <li>在压力下保持冷静和清晰思考</li>
                    <li>关注团队整体成长而非个人成就</li>
                </ul>
            `,
            
            `
                <p>针对您的问题，我建议考虑以下几个方面：</p>
                <ul>
                    <li>明确问题的核心是什么</li>
                    <li>分析有哪些可用资源</li>
                    <li>考虑可能的解决方案及其后果</li>
                    <li>寻求团队成员的输入和反馈</li>
                    <li>制定计划并跟踪执行</li>
                </ul>
            `,
            
            `
                <p>这个问题很有深度。作为领导者，面对此类情况时，以下策略可能会有所帮助：</p>
                <ul>
                    <li>保持开放和灵活的思维方式</li>
                    <li>将复杂问题分解为可管理的部分</li>
                    <li>从过去的经验中汲取教训</li>
                    <li>不要害怕寻求外部专家的帮助</li>
                    <li>在行动后进行反思和调整</li>
                </ul>
            `
        ];
    }
    
    /**
     * 生成AI回复
     * @param {string} query 用户输入的问题
     * @returns {Promise<string>} AI的回复内容
     */
    async generateResponse(query) {
        // 模拟API调用的延迟，让交互更真实
        await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1000));
        
        // 转换为小写以便匹配
        const lowercaseQuery = query.toLowerCase();
        
        // 1. 检查是否有精确匹配的预定义问题
        for (const [question, answer] of Object.entries(this.qaLibrary)) {
            if (lowercaseQuery.includes(question.toLowerCase())) {
                return answer;
            }
        }
        
        // 2. 检查是否包含关键词，提供相关回复
        if (lowercaseQuery.includes('决策')) {
            return this.qaLibrary["如何提高我的决策能力？"];
        } else if (lowercaseQuery.includes('激励')) {
            return this.qaLibrary["如何更好地激励团队成员？"];
        } else if (lowercaseQuery.includes('冲突')) {
            return this.qaLibrary["如何有效管理团队冲突？"];
        } else if (lowercaseQuery.includes('凝聚力')) {
            return this.qaLibrary["如何提升团队凝聚力？"];
        } else if (lowercaseQuery.includes('消极') || lowercaseQuery.includes('情绪')) {
            return this.qaLibrary["如何处理团队中的消极情绪？"];
        }
        
        // 3. 如果没有匹配的问题，返回随机默认回复
        const randomIndex = Math.floor(Math.random() * this.defaultResponses.length);
        return this.defaultResponses[randomIndex];
    }
    
    /**
     * 处理快捷指令
     * @param {string} command 快捷指令名称
     * @returns {string} 对应的提示文本
     */
    getCommandPrompt(command) {
        const commandPrompts = {
            "目标设定": "我需要帮助设定有效的团队目标，可以给我一些建议吗？",
            "时间管理": "作为领导者，如何在繁忙的工作中有效管理时间？",
            "沟通技巧": "如何提升与团队成员的沟通效果？",
            "团队建设": "有哪些有效的团队建设方法？",
            "冲突解决": "如何处理团队内部的冲突？",
            "决策制定": "在不确定的情况下，如何做出更好的决策？",
            "项目规划": "如何有效规划和执行一个新项目？",
            "学习建议": "作为领导者，应该如何持续学习和成长？"
        };
        
        return commandPrompts[command] || "请给我一些关于领导力的建议";
    }
}

// 创建全局实例，方便其他地方使用
window.AIChatModel = new AIChatModel();