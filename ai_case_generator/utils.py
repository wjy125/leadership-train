# AI案例生成器工具函数
import json
import re
import random
import logging
from datetime import datetime
from flask import jsonify

# 配置日志
logger = logging.getLogger('ai_case_generator.utils')

# 领导力维度映射
dimension_mapping = {
    '前瞻力': 'foresight',
    '感召力': 'charisma',
    '影响力': 'influence',
    '决断力': 'decision',
    '控制力': 'control'
}

# 案例类型定义
case_types = {
    'immersive': {'name': '沉浸式案例', 'description': '让学员完全沉浸在真实的工作场景中，模拟实际决策过程'}, 
    'adversarial': {'name': '对抗式案例', 'description': '设计具有挑战性的情境，激发学员面对困难时的领导力'}, 
    'high-pressure': {'name': '高压式案例', 'description': '在时间紧迫、资源有限的情况下锻炼学员的决策能力'}, 
    'strategic': {'name': '战略型案例', 'description': '关注长期战略规划和组织发展的案例'}, 
    'collaborative': {'name': '协作型案例', 'description': '强调跨部门协作和团队合作的案例'}, 
    'process': {'name': '流程型案例', 'description': '聚焦于流程优化和管理控制的案例'}, 
    'influential': {'name': '影响型案例', 'description': '锻炼学员说服和影响他人能力的案例'}, 
    'custom': {'name': '定制型案例', 'description': '根据学员具体情况定制的个性化案例'}
}

def calculate_dimension_scores(assessment_answers):
    """
    根据评估答案计算各维度得分
    
    参数:
        assessment_answers: 评估答案列表，每个答案包含维度ID和得分
    
    返回:
        维度得分字典，格式为 {维度名称: 平均得分}
    """
    # 初始化维度得分计数器
    dimension_scores = {}
    dimension_counts = {}
    
    # 按维度统计得分
    for answer in assessment_answers:
        dimension_name = answer.get('dimension_name')
        score = answer.get('score', 0)
        
        if dimension_name:
            if dimension_name in dimension_scores:
                dimension_scores[dimension_name] += score
                dimension_counts[dimension_name] += 1
            else:
                dimension_scores[dimension_name] = score
                dimension_counts[dimension_name] = 1
    
    # 计算平均分
    for dimension_name in dimension_scores:
        dimension_scores[dimension_name] = round(dimension_scores[dimension_name] / dimension_counts[dimension_name], 1)
    
    return dimension_scores

def identify_weakest_dimension(dimension_scores):
    """
    识别最需要提升的维度
    
    参数:
        dimension_scores: 维度得分字典
    
    返回:
        最弱维度的名称
    """
    if not dimension_scores:
        return None
    
    # 找出得分最低的维度
    weakest_dimension = min(dimension_scores, key=dimension_scores.get)
    
    return weakest_dimension

def build_case_prompt(assessment_data):
    """
    构建用于生成案例的提示词
    
    参数:
        assessment_data: 评估数据字典
    
    返回:
        构建好的提示词字符串
    """
    try:
        # 获取最需要提升的维度
        weakest_dimension = assessment_data.get('weakest_dimension', '')
        
        # 构建提示词
        prompt = f"""
我需要你为一位学员设计一个定制化的领导力培训案例。以下是该学员的评估信息：

1. 总体得分: {assessment_data.get('total_score', '未知')}/100

2. 各维度得分情况:
"""
        
        # 添加各维度得分
        for dim_name, score in assessment_data.get('dimension_scores', {}).items():
            prompt += f"   - {dim_name}: {score}\n"
        
        # 添加需要提升的维度
        prompt += f"\n3. 需要重点提升的维度: {weakest_dimension}\n"
        
        # 添加AI分析
        if assessment_data.get('ai_analysis'):
            prompt += f"\n4. AI分析结果: {assessment_data['ai_analysis'][:200]}...\n"
        
        # 添加优势和劣势
        if assessment_data.get('strengths'):
            prompt += f"\n5. 优势: {assessment_data['strengths']}\n"
        
        if assessment_data.get('weaknesses'):
            prompt += f"\n6. 劣势: {assessment_data['weaknesses']}\n"
        
        # 添加具体要求
        prompt += f"""

请根据以上信息，设计一个针对该学员{weakest_dimension}维度提升的定制化培训案例。

案例需要包含以下要素：
1. 案例标题：简洁明了地反映案例主题
2. 案例描述：简要介绍案例的目的和主要内容
3. 案例场景：详细描述案例发生的背景和具体情境
4. 主要挑战：列出学员在案例中需要面对的关键挑战
5. 预期行动：说明学员在案例中需要采取的具体行动
6. 案例类型：根据情境特点，选择合适的类型（如：沉浸式、对抗式、高压式等）

请确保案例设计紧密结合学员的实际情况，具有针对性和实用性，能够有效帮助学员提升{weakest_dimension}维度的能力。
"""
        
        return prompt
        
    except Exception as e:
        logger.error(f'构建案例提示词失败: {str(e)}')
        return ''

def parse_ai_response(text_response):
    """
    解析AI生成的文本响应，提取案例各部分内容
    
    参数:
        text_response: AI生成的文本响应
    
    返回:
        解析后的案例数据字典
    """
    case_data = {
        'title': 'AI生成案例',
        'description': '',
        'scenario': '',
        'challenges': [],
        'expected_actions': [],
        'case_type': 'custom'
    }
    
    try:
        # 解析标题
        title_match = re.search(r'1\.\s*案例标题[:：]\s*(.*?)\n', text_response, re.DOTALL)
        if title_match:
            case_data['title'] = title_match.group(1).strip()
        
        # 解析描述
        desc_match = re.search(r'2\.\s*案例描述[:：]\s*(.*?)\n', text_response, re.DOTALL)
        if desc_match:
            case_data['description'] = desc_match.group(1).strip()
        
        # 解析场景
        scenario_match = re.search(r'3\.\s*案例场景[:：]\s*(.*?)(?=4\.|$)', text_response, re.DOTALL)
        if scenario_match:
            case_data['scenario'] = scenario_match.group(1).strip()
        
        # 解析挑战
        challenges_match = re.search(r'4\.\s*主要挑战[:：]\s*(.*?)(?=5\.|$)', text_response, re.DOTALL)
        if challenges_match:
            challenges_text = challenges_match.group(1).strip()
            # 提取挑战列表
            challenges = []
            for line in challenges_text.split('\n'):
                # 匹配带数字前缀的挑战项
                challenge_match = re.search(r'[\d\-]\.\s*(.*)', line.strip())
                if challenge_match:
                    challenges.append(challenge_match.group(1).strip())
                elif line.strip() and not line.strip().startswith('5.'):
                    # 如果没有数字前缀但不是空行，也添加到挑战列表
                    challenges.append(line.strip())
            case_data['challenges'] = challenges
        
        # 解析预期行动
        actions_match = re.search(r'5\.\s*预期行动[:：]\s*(.*?)(?=6\.|$)', text_response, re.DOTALL)
        if actions_match:
            actions_text = actions_match.group(1).strip()
            # 提取行动列表
            actions = []
            for line in actions_text.split('\n'):
                # 匹配带数字前缀的行动项
                action_match = re.search(r'[\d\-]\.\s*(.*)', line.strip())
                if action_match:
                    actions.append(action_match.group(1).strip())
                elif line.strip() and not line.strip().startswith('6.'):
                    # 如果没有数字前缀但不是空行，也添加到行动列表
                    actions.append(line.strip())
            case_data['expected_actions'] = actions
        
        # 解析案例类型
        type_match = re.search(r'6\.\s*案例类型[:：]\s*(\w+)', text_response)
        if type_match:
            case_type = type_match.group(1).strip().lower()
            # 验证案例类型是否有效
            if case_type in case_types:
                case_data['case_type'] = case_type
        
    except Exception as e:
        logger.error(f'解析AI响应失败: {str(e)}')
        
    return case_data

def validate_case_data(case_data):
    """
    验证案例数据的完整性和有效性
    
    参数:
        case_data: 案例数据字典
    
    返回:
        验证结果元组 (是否有效, 错误信息)
    """
    # 检查必填字段
    required_fields = ['title', 'description', 'scenario', 'challenges', 'expected_actions', 'case_type']
    
    for field in required_fields:
        if field not in case_data or not case_data[field]:
            return False, f'缺少必填字段: {field}'
    
    # 检查挑战和行动列表
    if not isinstance(case_data['challenges'], list) or len(case_data['challenges']) == 0:
        return False, '挑战列表必须是非空数组'
    
    if not isinstance(case_data['expected_actions'], list) or len(case_data['expected_actions']) == 0:
        return False, '预期行动列表必须是非空数组'
    
    # 检查案例类型
    if case_data['case_type'] not in case_types:
        return False, f'无效的案例类型: {case_data["case_type"]}'
    
    # 检查文本长度
    if len(case_data['title']) > 200:
        return False, '案例标题长度不能超过200个字符'
    
    if len(case_data['description']) > 500:
        return False, '案例描述长度不能超过500个字符'
    
    # 所有验证通过
    return True, '验证通过'

def format_case_for_display(case_data):
    """
    格式化案例数据，使其适合前端展示
    
    参数:
        case_data: 案例数据字典
    
    返回:
        格式化后的案例数据字典
    """
    formatted_case = case_data.copy()
    
    # 添加案例类型的中文名称和描述
    if formatted_case.get('case_type') in case_types:
        formatted_case['case_type_name'] = case_types[formatted_case['case_type']]['name']
        formatted_case['case_type_description'] = case_types[formatted_case['case_type']]['description']
    else:
        formatted_case['case_type_name'] = '其他'
        formatted_case['case_type_description'] = '自定义类型的案例'
    
    # 确保挑战和行动是列表
    if not isinstance(formatted_case.get('challenges'), list):
        formatted_case['challenges'] = []
    
    if not isinstance(formatted_case.get('expected_actions'), list):
        formatted_case['expected_actions'] = []
    
    # 格式化日期时间
    if 'created_at' in formatted_case:
        try:
            # 尝试解析ISO格式的日期时间字符串
            if isinstance(formatted_case['created_at'], str):
                dt = datetime.fromisoformat(formatted_case['created_at'].replace('Z', '+00:00'))
                formatted_case['created_at_formatted'] = dt.strftime('%Y-%m-%d %H:%M:%S')
            elif hasattr(formatted_case['created_at'], 'strftime'):
                formatted_case['created_at_formatted'] = formatted_case['created_at'].strftime('%Y-%m-%d %H:%M:%S')
        except Exception as e:
            logger.error(f'格式化日期时间失败: {str(e)}')
    
    return formatted_case

def generate_sample_assessment_data(user_id=1, assessment_id=1):
    """
    生成示例评估数据，用于测试
    
    参数:
        user_id: 用户ID
        assessment_id: 评估ID
    
    返回:
        示例评估数据字典
    """
    # 生成随机维度得分
    dimension_scores = {
        '前瞻力': round(random.uniform(60, 90), 1),
        '感召力': round(random.uniform(60, 90), 1),
        '影响力': round(random.uniform(60, 90), 1),
        '决断力': round(random.uniform(60, 90), 1),
        '控制力': round(random.uniform(60, 90), 1)
    }
    
    # 计算总体得分
    total_score = round(sum(dimension_scores.values()) / len(dimension_scores), 1)
    
    # 找出最弱维度
    weakest_dimension = identify_weakest_dimension(dimension_scores)
    
    # 构建示例评估数据
    sample_data = {
        'user_id': user_id,
        'assessment_id': assessment_id,
        'total_score': total_score,
        'dimension_scores': dimension_scores,
        'weakest_dimension': weakest_dimension,
        'ai_analysis': f'根据评估结果，您在{weakest_dimension}维度的表现有待提升。建议通过实践案例学习，重点培养相关能力。',
        'strengths': '您在其他维度表现良好，具有扎实的领导力基础。',
        'weaknesses': f'在{weakest_dimension}方面，您需要进一步提升相关技能和经验。',
        'created_at': datetime.now().isoformat()
    }
    
    return sample_data

def create_response(success=True, data=None, message='操作成功'):
    """
    创建统一的API响应格式
    
    参数:
        success: 是否成功
        data: 响应数据
        message: 响应消息
    
    返回:
        Flask响应对象
    """
    response_data = {
        'success': success,
        'message': message
    }
    
    if data is not None:
        response_data['data'] = data
    
    return jsonify(response_data)

def extract_dimension_keywords(text):
    """
    从文本中提取维度相关的关键词
    
    参数:
        text: 输入文本
    
    返回:
        提取的维度关键词列表
    """
    keywords = []
    
    # 定义各维度的关键词
    dimension_keywords = {
        '前瞻力': ['战略', '预测', '未来', '趋势', '规划', '愿景', '创新'],
        '感召力': ['激励', '鼓舞', '团队', '文化', '信任', '愿景', '价值观'],
        '影响力': ['说服', '沟通', '合作', '协调', '谈判', '关系', '人脉'],
        '决断力': ['决策', '判断', '风险', '机会', '选择', '果断', '责任'],
        '控制力': ['管理', '监督', '执行', '流程', '质量', '效率', '结果']
    }
    
    # 遍历各维度的关键词
    for dimension, dim_keywords in dimension_keywords.items():
        for keyword in dim_keywords:
            if keyword in text:
                if dimension not in keywords:
                    keywords.append(dimension)
                break
    
    return keywords