from flask import request, jsonify
from flask_login import login_required, current_user
from app import db
from app.models import User, Assessment, Answer
from app.ai_chat import ai_chat_blueprint
import re
import random

# 简单的AI回答生成函数
def generate_ai_response(query):
    # 这里是一个简单的AI回答生成器
    # 在实际应用中，这里应该连接到真正的AI服务，如OpenAI的GPT模型
    
    # 预处理用户问题
    query = query.lower().strip()
    
    # 基于关键词匹配回答
    if re.search(r'(决策|决定)', query):
        return "<p>有效的决策通常遵循以下步骤：</p><ol><li><strong>识别问题</strong>：明确需要解决的问题或需要做出的决策</li><li><strong>收集信息</strong>：获取与决策相关的所有必要信息</li><li><strong>分析选项</strong>：评估各种可能的解决方案及其后果</li><li><strong>做出选择</strong>：基于分析结果选择最佳方案</li><li><strong>执行并评估</strong>：实施决策并监控结果</li></ol><p>在压力下做决策时，保持冷静、关注核心问题、依靠团队智慧都是有效的策略。</p>"
    
    elif re.search(r'(团队|成员|激励)', query):
        return "<p>有效激励团队成员的关键方法包括：</p><ul><li><strong>明确目标</strong>：确保团队成员理解共同目标和个人角色</li><li><strong>认可成就</strong>：及时表扬和奖励优秀表现</li><li><strong>提供发展机会</strong>：支持团队成员学习和成长</li><li><strong>培养信任</strong>：建立开放、诚实的沟通环境</li><li><strong>个性化管理</strong>：了解每个成员的需求和动机，采取相应的激励措施</li></ul>"
    
    elif re.search(r'(冲突|矛盾)', query):
        return "<p>管理团队冲突的有效策略：</p><ul><li><strong>积极倾听</strong>：让各方表达观点和感受</li><li><strong>聚焦问题</strong>：将讨论集中在问题本身，而非个人攻击</li><li><strong>寻求共同目标</strong>：提醒团队成员共同的使命和目标</li><li><strong>协商解决方案</strong>：引导团队找到双赢的解决方法</li><li><strong>建立规范</strong>：制定处理冲突的团队规则</li></ul>"
    
    elif re.search(r'(演讲|表达|感染力)', query):
        return "<p>提升演讲感染力的技巧：</p><ul><li><strong>准备充分</strong>：深入了解主题，预测可能的问题</li><li><strong>明确目标</strong>：确定演讲的核心信息和预期效果</li><li><strong>情感连接</strong>：运用故事、案例和情感语言吸引听众</li><li><strong>身体语言</strong>：使用手势、眼神交流和恰当的姿态增强表达力</li><li><strong>练习与反馈</strong>：反复练习并寻求他人反馈</li></ul>"
    
    elif re.search(r'(压力|应对)', query):
        return "<p>在压力下保持高效的方法：</p><ul><li><strong>时间管理</strong>：设置优先级，分解任务</li><li><strong>正念练习</strong>：通过深呼吸、冥想等方式保持冷静</li><li><strong>寻求支持</strong>：与团队成员合作，分担压力</li><li><strong>保持健康</strong>：充足的睡眠、合理的饮食和适量的运动</li><li><strong>积极心态</strong>：关注解决方案而非问题本身</li></ul>"
    
    elif re.search(r'(目标|设定|规划)', query):
        return "<p>有效的目标设定应遵循SMART原则：</p><ul><li><strong>具体（Specific）</strong>：明确、详细的目标</li><li><strong>可衡量（Measurable）</strong>：有量化的标准来评估进展</li><li><strong>可实现（Achievable）</strong>：具有挑战性但可达成的目标</li><li><strong>相关性（Relevant）</strong>：与整体使命和价值观一致</li><li><strong>时限性（Time-bound）</strong>：有明确的截止日期</li></ul><p>定期回顾和调整目标也是确保目标实现的重要环节。</p>"
    
    elif re.search(r'(学习|提升|发展)', query):
        return "<p>领导者持续学习和自我提升的方法：</p><ul><li><strong>阅读与研究</strong>：定期阅读专业书籍和文章</li><li><strong>反思实践</strong>：总结成功和失败的经验教训</li><li><strong>寻求反馈</strong>：主动向同事和下属征求反馈</li><li><strong>参与培训</strong>：参加相关的培训课程和研讨会</li><li><strong>建立学习网络</strong>：与同行交流分享经验</li></ul>"
    
    # 根据用户评估数据生成个性化建议
    elif re.search(r'(评估|报告|得分|建议)', query):
        return get_personalized_assessment_advice()
    
    # 默认回答
    default_responses = [
        "<p>非常感谢您的提问！领导力是一个广泛而深入的话题，我需要了解更多细节来提供更精准的建议。您可以具体说明您面临的挑战或想了解的方面，我会尽力为您提供帮助。</p>",
        "<p>领导力的培养是一个持续的过程，需要理论学习和实践经验的结合。根据您的问题，我建议您可以从以下几个方面入手：首先，明确自己的领导风格和优势；其次，了解团队成员的需求和期望；最后，通过实际项目不断练习和提升。</p>",
        "<p>不同的情境需要不同的领导方式。作为领导者，关键是要保持灵活性，同时坚守核心价值观。您可以分享更多关于您当前面临的具体情境的信息，我可以为您提供更有针对性的建议。</p>"
    ]
    
    return random.choice(default_responses)

# 获取个性化评估建议
def get_personalized_assessment_advice():
    # 获取用户最近的评估结果
    latest_assessment = Assessment.query.filter_by(user_id=current_user.id).order_by(Assessment.created_at.desc()).first()
    
    if not latest_assessment:
        return "<p>我注意到您还没有完成任何领导力评估。建议您先进行一次完整的评估，这样我可以根据您的具体情况提供更有针对性的建议。</p>"
    
    # 获取评估维度得分
    answers = Answer.query.filter_by(assessment_id=latest_assessment.id).all()
    
    if not answers:
        return f"<p>感谢您完成了领导力评估。您的综合得分是{latest_assessment.overall_score}分（满分100分）。建议您查看详细的评估报告，了解各个维度的具体表现，以便制定有针对性的提升计划。</p>"
    
    # 简单分析维度得分
    strengths = []
    areas_for_improvement = []
    
    for answer in answers:
        # 假设有一个dimension对象关联到answer
        if hasattr(answer, 'dimension') and answer.dimension:
            dimension_name = answer.dimension.name
            # 假设score是0-100的整数
            score = answer.score if hasattr(answer, 'score') else 0
            
            if score >= 80:
                strengths.append(dimension_name)
            elif score < 60:
                areas_for_improvement.append(dimension_name)
    
    response = f"<p>根据您最近的评估结果（得分：{latest_assessment.overall_score}分），我为您提供以下建议：</p>"
    
    if strengths:
        response += f"<p><strong>您的优势领域：</strong>{', '.join(strengths)}。请继续保持和发扬这些优势，它们是您领导力的核心竞争力。</p>"
    
    if areas_for_improvement:
        response += f"<p><strong>可以提升的领域：</strong>{', '.join(areas_for_improvement)}。针对这些方面，建议您制定具体的学习和发展计划，通过实践和反馈不断提升。</p>"
    
    response += "<p>如需更详细的建议，请告诉我您想重点提升的具体维度，我可以为您提供更有针对性的指导。</p>"
    
    return response

# AI对话查询API
@ai_chat_blueprint.route('/query', methods=['POST'])
@login_required
def query_ai():
    # 获取请求中的JSON数据
    data = request.get_json()
    
    if not data or 'query' not in data:
        return jsonify({'error': '查询内容不能为空'}), 400
    
    # 提取用户查询
    user_query = data['query']
    
    try:
        # 调用AI回答生成函数
        ai_response = generate_ai_response(user_query)
        
        # 返回成功响应
        return jsonify({
            'success': True,
            'query': user_query,
            'response': ai_response
        })
    except Exception as e:
        # 处理可能的错误
        print(f"AI查询错误: {str(e)}")
        return jsonify({'error': '生成AI回答时发生错误'}), 500