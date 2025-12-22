# AI案例生成器视图
from flask import request, jsonify
from flask_login import login_required, current_user
import os
from app import db
from app.models import Assessment, Dimension, Answer
from app.ai_case_generator import sai_case_generator
import json
import logging
import time
from app.ai_case_generator.config import SIMULATION_MODE
from app.ai_case_generator.models import AIGeneratedCase, CaseGenerationLog

# 配置日志
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger('ai_case_generator')

# 使用配置文件中的设置
AI_MODEL = "deepseek-chat"
CASE_GENERATION_PROMPT_TEMPLATE = """请基于以下用户评估数据，生成一个领导力训练案例：

用户维度得分：{dimension_scores}
总体得分：{total_score}
案例类型：{case_type}
难度：{difficulty}
长度：{length}

请生成一个包含标题、描述、场景、挑战和预期行动的完整案例。"""


# 模拟响应库
SIMULATED_CASE_TEMPLATES = {
    '前瞻力': [
        {
            'title': '战略转型决策：新技术趋势下的组织变革',
            'description': '在新兴技术快速发展的背景下，您需要分析市场趋势，制定组织转型战略，并说服团队接受变革。',
            'scenario': '您是一家传统制造企业的部门负责人，近年来行业受到智能化、自动化技术的巨大冲击。市场竞争加剧，客户需求也在发生变化。您需要制定一项战略转型计划，以应对这些挑战。',
            'challenges': [
                '如何准确预测未来3-5年的技术发展趋势？',
                '如何平衡短期业绩压力与长期战略转型的关系？',
                '如何说服团队接受变革并积极参与转型？'
            ],
            'expected_actions': [
                '分析行业技术发展趋势和市场变化',
                '评估组织现有能力与未来需求的差距',
                '制定分阶段转型战略和具体实施计划',
                '设计有效的沟通方案以获得团队支持'
            ],
            'case_type': 'immersive'
        },
        {
            'title': '市场拓展决策：新兴市场机会识别与评估',
            'description': '面对饱和的传统市场，您需要识别新兴市场机会，评估风险与收益，并制定进入策略。',
            'scenario': '您所在的企业在国内市场已占据一定份额，但增长乏力。管理层希望开拓新的市场领域以实现业务增长。作为市场部门负责人，您需要进行市场机会分析并提出建议。',
            'challenges': [
                '如何系统性地识别潜在的新兴市场机会？',
                '如何评估不同市场机会的潜力和风险？',
                '如何制定有效的市场进入策略？'
            ],
            'expected_actions': [
                '收集和分析市场数据，识别潜在机会',
                '建立评估框架，对机会进行优先级排序',
                '制定详细的市场进入计划和资源配置方案',
                '准备应对可能的风险和挑战的预案'
            ],
            'case_type': 'strategic'
        }
    ],
    '感召力': [
        {
            'title': '团队士气重建：应对项目失败后的团队激励',
            'description': '在一个重要项目失败后，团队士气低落，您需要重建团队信心，激发团队成员的工作热情。',
            'scenario': '您负责的一个重要项目因多种原因未能达到预期目标，团队成员情绪低落，工作效率下降。作为团队 leader，您需要采取措施重建团队士气。',
            'challenges': [
                '如何处理团队成员的挫败感和失望情绪？',
                '如何重新定义成功标准，建立团队信心？',
                '如何设计有效的激励机制，激发团队动力？'
            ],
            'expected_actions': [
                '组织团队反思会议，分析失败原因，总结经验教训',
                '与团队成员进行一对一沟通，了解他们的顾虑和需求',
                '设定新的、可实现的短期目标，创造小成功机会',
                '建立更加透明的沟通机制和更加公平的激励体系'
            ],
            'case_type': 'adversarial'
        }
    ],
    '影响力': [
        {
            'title': '跨部门协作：推动资源共享与协同创新',
            'description': '在复杂的组织环境中，您需要说服不同部门共享资源，协作完成跨部门项目，实现共同目标。',
            'scenario': '您负责推动一个跨部门的创新项目，需要协调多个部门的资源和工作。但各部门都有自己的优先事项和考核指标，对参与新项目的积极性不高。',
            'challenges': [
                '如何理解并尊重各部门的利益诉求？',
                '如何构建双赢的合作框架，让各部门看到参与价值？',
                '如何建立有效的沟通机制，保持项目推进的透明度？'
            ],
            'expected_actions': [
                '调研各部门的需求和关注点，寻找共同利益点',
                '设计能够平衡各方利益的协作方案',
                '通过数据和案例展示项目的潜在价值',
                '建立定期沟通机制，及时解决合作中的问题'
            ],
            'case_type': 'collaborative'
        }
    ],
    '决断力': [
        {
            'title': '危机处理：突发问题的快速响应与决策',
            'description': '面对突发危机事件，您需要在信息不完全、时间紧迫的情况下做出快速而明智的决策。',
            'scenario': '您负责的生产基地突然发生设备故障，导致生产线停产，可能影响多个重要客户的订单交付。故障原因尚未完全明确，但修复可能需要较长时间。',
            'challenges': [
                '如何在信息不完整的情况下做出决策？',
                '如何平衡不同决策选项的风险和收益？',
                '如何有效沟通决策结果并组织实施？'
            ],
            'expected_actions': [
                '迅速收集关键信息，评估影响范围和程度',
                '识别可行的应对方案并进行快速评估',
                '在时间允许的范围内咨询相关专家意见',
                '明确决策并制定详细的实施计划',
                '及时向相关方通报情况和决策'
            ],
            'case_type': 'high-pressure'
        }
    ],
    '控制力': [
        {
            'title': '项目风险管理：复杂项目的风险识别与控制',
            'description': '在一个复杂的跨期项目中，您需要识别潜在风险，制定风险应对策略，并在项目执行过程中进行有效控制。',
            'scenario': '您负责的一个大型信息化项目正处于关键阶段，但近期出现了一些迹象表明项目可能面临预算超支、进度延误等风险。您需要采取措施确保项目顺利完成。',
            'challenges': [
                '如何系统性地识别项目中的潜在风险？',
                '如何评估风险的影响程度和发生概率？',
                '如何制定有效的风险应对策略？',
                '如何建立风险监控机制，及时发现和处理风险？'
            ],
            'expected_actions': [
                '组织团队进行全面的风险识别工作坊',
                '建立风险评估矩阵，对风险进行优先级排序',
                '为高优先级风险制定具体的应对计划和措施',
                '建立定期的风险监控和报告机制',
                '根据实际情况及时调整风险应对策略'
            ],
            'case_type': 'immersive'
        }
    ]
}

@sai_case_generator.route('/generate_case', methods=['POST'])
@login_required
def generate_case():
    """
    生成定制化案例
    """
    try:
        # 获取请求数据
        data = request.get_json()
        assessment_id = data.get('assessment_id')
        user_id = current_user.id  # 使用当前登录用户ID
        difficulty = data.get('difficulty')  # 新增：难度参数
        length = data.get('length')  # 新增：长度参数
        
        # 检查评估数据是否存在
        assessment = Assessment.query.get(assessment_id)
        if not assessment or assessment.user_id != user_id:
            return jsonify({'error': '评估数据不存在'}), 404
        
        # 获取用户在该评估中的答案和相关维度数据
        answers = Answer.query.filter_by(assessment_id=assessment_id).all()
        if not answers:
            return jsonify({'error': '没有找到评估答案'}), 404
        
        # 构建评估数据字典
        assessment_data = {
            'assessment_id': assessment_id,
            'user_id': user_id,
            'dimensions': [],
            'difficulty': difficulty,
            'length': length
        }
        
        # 添加维度和答案数据
        for answer in answers:
            dimension = Dimension.query.get(answer.dimension_id)
            if dimension:
                assessment_data['dimensions'].append({
                    'id': dimension.id,
                    'name': dimension.name,
                    'score': answer.score,
                    'description': dimension.description
                })
        
        # 记录请求日志
        logger.info(f'生成案例请求: 用户ID={user_id}, 评估ID={assessment_id}, 难度={difficulty}, 长度={length}')
        
        # 根据模拟模式选择生成方式
        if SIMULATION_MODE:
            # 模拟生成案例
            case_data = generate_simulation_case(assessment_data)
        else:
            # 使用AI生成案例
            case_data = generate_ai_case(assessment_data)
        
        # 保存生成的案例
        if case_data:
            # 获取目标提升维度（最弱维度）
            target_dimension = None
            min_score = float('inf')
            for dim in assessment_data['dimensions']:
                if dim['score'] < min_score:
                    min_score = dim['score']
                    target_dimension = dim['name']
            
            # 创建AI生成的案例
            new_case = AIGeneratedCase(
                user_id=user_id,
                assessment_id=assessment_id,
                title=case_data['title'],
                description=case_data['description'],
                scenario=case_data['scenario'],
                challenges=case_data['challenges'],
                expected_actions=case_data['expected_actions'],
                case_type=case_data['case_type'],
                target_dimension=target_dimension or 'general',
                generation_method='simulation' if SIMULATION_MODE else 'ai',
                status='pending'  # 初始状态为待审核
            )
            db.session.add(new_case)
            db.session.flush()  # 获取新案例的ID
            
            # 创建生成日志
            generation_log = CaseGenerationLog(
                user_id=user_id,
                assessment_id=assessment_id,
                generated_case_id=new_case.id,
                generation_params={
                    'difficulty': difficulty,
                    'length': length,
                    'simulation_mode': SIMULATION_MODE
                },
                generation_status='success'
            )
            db.session.add(generation_log)
            db.session.commit()
            
            # 返回生成的案例
            return jsonify(new_case.to_dict()), 200
        else:
            return jsonify({'error': '生成案例失败'}), 500
            
    except Exception as e:
        logger.error(f'生成案例时出错: {str(e)}')
        return jsonify({'error': '生成案例失败', 'message': str(e)}), 500

# 获取待审核的AI生成案例
@sai_case_generator.route('/pending_cases', methods=['GET'])
@login_required
def get_pending_cases():
    """
    获取待审核的AI生成案例（仅教员和管理员可见）
    """
    # 只有教员和管理员可以查看待审核案例
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取所有待审核的案例
    pending_cases = AIGeneratedCase.query.filter_by(status='pending').all()
    
    result = []
    for case in pending_cases:
        result.append(case.to_dict())
    
    return jsonify(result), 200

# 审核AI生成案例
@sai_case_generator.route('/cases/<int:case_id>/review', methods=['POST'])
@login_required
def review_case(case_id):
    """
    审核AI生成案例（仅教员和管理员可见）
    """
    # 只有教员和管理员可以审核案例
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取案例
    case = AIGeneratedCase.query.get_or_404(case_id)
    
    # 获取请求数据
    data = request.get_json()
    status = data.get('status')  # approved, rejected
    rejection_reason = data.get('rejection_reason', '')
    
    # 验证状态
    if status not in ['approved', 'rejected']:
        return jsonify({'message': '无效的审核状态'}), 400
    
    # 更新案例状态
    case.status = status
    case.reviewed_by = current_user.id
    case.reviewed_at = datetime.utcnow()
    
    if status == 'rejected':
        case.rejection_reason = rejection_reason
    
    try:
        db.session.commit()
        return jsonify({'message': '案例审核成功', 'case_id': case.id}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'审核失败: {str(e)}'}), 500

# 将AI生成案例导入系统案例库
@sai_case_generator.route('/cases/<int:case_id>/import', methods=['POST'])
@login_required
def import_case_to_system(case_id):
    """
    将审核通过的AI生成案例导入系统案例库（仅教员和管理员可见）
    """
    # 只有教员和管理员可以导入案例
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取AI生成的案例
    ai_case = AIGeneratedCase.query.get_or_404(case_id)
    
    # 检查案例是否已审核通过
    if ai_case.status != 'approved':
        return jsonify({'message': '只有审核通过的案例才能导入系统'}), 400
    
    # 查找对应的维度ID
    dimension = Dimension.query.filter_by(name=ai_case.target_dimension).first()
    dimension_id = dimension.id if dimension else None
    
    # 创建系统案例
    from app.models import Case
    system_case = Case(
        title=ai_case.title,
        description=ai_case.description,
        case_type=ai_case.case_type,
        content_url='',  # AI生成的案例没有外部URL
        recommended_dimension_id=dimension_id,
        created_by=current_user.id,
        is_ai_generated=True,
        status='approved'  # 直接设置为已批准
    )
    
    try:
        db.session.add(system_case)
        ai_case.is_used = True  # 标记为已使用
        db.session.commit()
        return jsonify({'message': '案例导入成功', 'system_case_id': system_case.id}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'导入失败: {str(e)}'}), 500

def generate_simulation_case(assessment_data):
    """
    模拟生成案例
    """
    try:
        # 获取用户最弱的维度
        weakest_dimension = None
        min_score = float('inf')
        
        for dim in assessment_data['dimensions']:
            if dim['score'] < min_score:
                min_score = dim['score']
                weakest_dimension = dim['name']
        
        # 根据最弱维度选择案例模板
        if weakest_dimension and weakest_dimension in SIMULATED_CASE_TEMPLATES:
            templates = SIMULATED_CASE_TEMPLATES[weakest_dimension]
            # 简单随机选择一个模板（实际应用中可以根据更多条件选择）
            import random
            selected_template = random.choice(templates)
            
            # 根据难度和长度调整案例内容
            case = selected_template.copy()
            
            # 获取难度和长度参数，设置默认值
            difficulty = assessment_data.get('difficulty', 'medium')
            length = assessment_data.get('length', 'medium')
            
            # 根据难度调整挑战数量和复杂度
            if difficulty == 'easy':
                # 简单模式：减少挑战数量，简化挑战描述
                if len(case['challenges']) > 2:
                    case['challenges'] = case['challenges'][:2]
            elif difficulty == 'hard':
                # 困难模式：增加挑战数量，增加复杂度
                additional_challenges = {
                    '前瞻力': ['如何应对不确定性因素对战略的影响？', '如何平衡不同利益相关者的需求？'],
                    '感召力': ['如何处理团队中的消极情绪？', '如何建立长期的激励机制？'],
                    '影响力': ['如何处理跨部门合作中的冲突？', '如何建立持续的协作文化？'],
                    '决断力': ['如何在压力下保持清晰的思维？', '如何处理决策后的执行障碍？'],
                    '控制力': ['如何预测和防范不可预见的风险？', '如何在风险发生时迅速反应？']
                }
                if weakest_dimension in additional_challenges:
                    case['challenges'].extend(additional_challenges[weakest_dimension][:2])
            
            # 根据长度调整场景描述和预期行动
            if length == 'short':
                # 简短模式：简化场景描述，减少预期行动
                case['scenario'] = case['scenario'][:200] + '...'
                if len(case['expected_actions']) > 3:
                    case['expected_actions'] = case['expected_actions'][:3]
            elif length == 'long':
                # 详细模式：扩展场景描述，增加预期行动细节
                additional_details = {
                    '前瞻力': '\n此外，您需要考虑组织文化的变革、技术人才的引进与培养、以及转型过程中的成本控制等方面的问题。',
                    '感召力': '\n同时，您需要与上级管理层保持沟通，争取必要的资源和支持，以确保激励措施的有效实施。',
                    '影响力': '\n您还需要制定具体的项目里程碑和评估标准，以确保各部门的工作进展符合项目整体目标。',
                    '决断力': '\n在决策过程中，您需要权衡短期损失与长期利益，并考虑不同决策对团队士气和客户关系的影响。',
                    '控制力': '\n您还需要建立应急响应机制，确保在风险发生时能够迅速调动资源，将损失降至最低。'
                }
                additional_actions = {
                    '前瞻力': ['制定组织文化变革计划', '设计技术人才培养体系', '建立转型成本监控机制'],
                    '感召力': ['向上级争取资源支持', '设计个性化的激励方案', '建立持续反馈机制'],
                    '影响力': ['制定详细的项目里程碑', '建立跨部门评估标准', '设计冲突解决机制'],
                    '决断力': ['评估决策的长期影响', '制定团队情绪管理计划', '设计客户沟通方案'],
                    '控制力': ['建立应急响应机制', '设计资源储备方案', '制定损失评估与恢复计划']
                }
                if weakest_dimension in additional_details:
                    case['scenario'] += additional_details[weakest_dimension]
                if weakest_dimension in additional_actions:
                    case['expected_actions'].extend(additional_actions[weakest_dimension])
            
            return case
        
        return None
        
    except Exception as e:
        logger.error(f'模拟生成案例时出错: {str(e)}')
        return None

def generate_ai_case(assessment_data):
    """
    使用AI生成案例
    """
    try:
        # 导入deepseek_integration模块
        from app.ai_case_generator.deepseek_integration import deepseek_integration
        
        # 构建评估数据字典
        dimension_scores = {dim['name']: dim['score'] for dim in assessment_data['dimensions']}
        
        # 获取用户的维度得分信息和综合得分
        total_score = sum(dimension_scores.values()) / len(dimension_scores) if dimension_scores else 0
        
        ai_assessment_data = {
            'dimension_scores': dimension_scores,
            'total_score': total_score
        }
        
        # 获取难度和长度参数，设置默认值
        difficulty = assessment_data.get('difficulty', 'medium')
        length = assessment_data.get('length', 'medium')
        
        # 确定案例类型（使用immersive作为默认类型）
        case_type = 'immersive'
        
        # 调用DeepSeek模型生成案例
        logger.info(f'调用DeepSeek模型生成AI案例，难度: {difficulty}, 长度: {length}')
        
        # 调用DeepSeek模型生成案例
        case_data = deepseek_integration.generate_case(ai_assessment_data, case_type, difficulty, length)
        
        # 如果模型生成失败，返回None
        if not case_data or not case_data.get('title'):
            logger.error('DeepSeek模型未能生成有效的案例数据')
            return None
        
        return case_data
        
    except Exception as e:
        logger.error(f'AI生成案例时出错: {str(e)}')
        return None

def build_case_generation_prompt(assessment_data):
    """
    构建案例生成提示词
    """
    # 提取评估数据
    dimensions = assessment_data['dimensions']
    weakest_dimension = None
    min_score = float('inf')
    
    for dim in dimensions:
        if dim['score'] < min_score:
            min_score = dim['score']
            weakest_dimension = dim
    
    # 获取难度和长度
    difficulty = assessment_data.get('difficulty', 'medium')
    length = assessment_data.get('length', 'medium')
    
    # 构建提示词
    prompt = CASE_GENERATION_PROMPT_TEMPLATE.format(
        weakest_dimension_name=weakest_dimension['name'],
        weakest_dimension_description=weakest_dimension['description'],
        weakest_dimension_score=weakest_dimension['score'],
        difficulty=difficulty,
        length=length
    )
    
    return prompt


def parse_ai_case_response(ai_response):
    """
    解析AI生成的案例响应
    """
    # 实际应用中，这里需要解析AI返回的文本为结构化的案例数据
    # 这里只是一个简单的示例
    try:
        # 假设AI返回的是JSON格式的数据
        case_data = json.loads(ai_response)
        return case_data
    except:
        # 如果解析失败，尝试从文本中提取关键信息
        # 这里是一个简化的实现
        return {
            'title': 'AI生成的案例',
            'description': ai_response[:200] + '...',
            'scenario': '这是一个由AI生成的案例场景...',
            'challenges': ['挑战1', '挑战2'],
            'expected_actions': ['行动1', '行动2'],
            'case_type': 'ai_generated'
        }