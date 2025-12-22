# AI案例生成服务
import json
import time
import os
import logging
from datetime import datetime

# 导入配置文件
from app.ai_case_generator.config import (
    SIMULATION_MODE,
    AI_MODEL_SETTINGS,
    CASE_GENERATION_CONFIG,
    LEADERSHIP_DIMENSIONS,
    CASE_TYPES
)

# 导入DeepSeek模型集成模块
from app.ai_case_generator.deepseek_integration import DeepSeekIntegration

# 配置日志
logger = logging.getLogger('ai_case_generator.service')

class AICaseGeneratorService:
    def __init__(self, db_session, simulation_mode=SIMULATION_MODE):
        """
        初始化AI案例生成服务
        
        参数:
            db_session: 数据库会话对象
            simulation_mode: 是否使用模拟模式（不调用真实AI API）
        """
        self.db_session = db_session
        self.simulation_mode = simulation_mode
        self.ai_model_settings = AI_MODEL_SETTINGS
        self.case_config = CASE_GENERATION_CONFIG
        
        # 初始化DeepSeek模型集成
        self.deepseek = DeepSeekIntegration()
        
        # 案例模板库 - 在实际应用中可以从数据库加载
        self.case_templates = {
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
                },
                {
                    'title': '文化融合：新团队的凝聚力建设',
                    'description': '在团队重组或新成员加入后，您需要促进团队文化融合，建立高效协作的团队氛围。',
                    'scenario': '您所在的部门最近进行了重组，合并了来自不同背景的团队成员。团队中出现了沟通不畅、协作困难等问题。作为新的团队负责人，您需要推动团队文化融合。',
                    'challenges': [
                        '如何识别和理解不同团队成员的文化背景和工作风格？',
                        '如何建立共同的团队价值观和目标？',
                        '如何促进团队成员之间的相互理解和信任？'
                    ],
                    'expected_actions': [
                        '组织团队建设活动，促进成员之间的了解和沟通',
                        '与团队成员共同制定团队规则和目标',
                        '鼓励团队成员分享各自的经验和专业知识',
                        '建立开放、包容的团队文化氛围'
                    ],
                    'case_type': 'collaborative'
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
                },
                {
                    'title': '利益相关者管理：项目变革中的沟通与说服',
                    'description': '在推动一项可能影响多个利益相关者的变革时，您需要制定有效的沟通策略，说服各方接受变革。',
                    'scenario': '您负责的一项流程优化项目需要调整多个部门的工作方式，可能会影响部分员工的工作内容和利益。您需要与各利益相关者进行沟通，获得他们的支持。',
                    'challenges': [
                        '如何识别关键的利益相关者及其关注点？',
                        '如何针对不同利益相关者制定个性化的沟通策略？',
                        '如何处理反对意见和阻力？'
                    ],
                    'expected_actions': [
                        '进行利益相关者分析，识别关键人物和团体',
                        '针对不同利益相关者的需求和关注点准备沟通材料',
                        '选择合适的沟通渠道和时机',
                        '倾听反馈，及时调整沟通策略和项目方案'
                    ],
                    'case_type': 'influential'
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
                },
                {
                    'title': '资源分配：有限资源下的优先决策',
                    'description': '在资源有限的情况下，您需要在多个项目和需求之间做出优先级决策，确保资源的最优配置。',
                    'scenario': '您所在的部门同时接到了多个重要项目的需求，但可用的人力和财力资源有限。您需要评估各项目的重要性和紧急程度，做出资源分配决策。',
                    'challenges': [
                        '如何客观评估各项目的战略价值和紧急程度？',
                        '如何平衡短期收益和长期发展的需求？',
                        '如何向未获得足够资源的项目负责人解释决策？'
                    ],
                    'expected_actions': [
                        '建立项目评估框架，考虑战略价值、紧急程度、资源需求等因素',
                        '与相关利益方沟通，了解各项目的具体需求和限制',
                        '制定资源分配方案，并准备应对可能的挑战',
                        '向各项目负责人解释决策依据和考虑因素'
                    ],
                    'case_type': 'strategic'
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
                },
                {
                    'title': '团队效能提升：优化团队工作流程与绩效管理',
                    'description': '面对团队效率低下、目标达成困难等问题，您需要分析根本原因，优化工作流程，并建立有效的绩效管理机制。',
                    'scenario': '您新接管的团队存在工作效率低下、任务延期、团队成员积极性不高等问题。您需要通过分析现状，找出问题所在，并采取措施提升团队效能。',
                    'challenges': [
                        '如何全面了解团队现状和存在的问题？',
                        '如何识别影响团队效能的关键因素？',
                        '如何设计并实施有效的改进措施？',
                        '如何建立持续监控和优化的机制？'
                    ],
                    'expected_actions': [
                        '通过问卷调查、访谈等方式收集团队成员的反馈',
                        '分析团队工作流程和绩效管理体系，识别问题和瓶颈',
                        '与团队成员共同制定改进计划和具体措施',
                        '建立定期评估和反馈机制，持续优化团队效能'
                    ],
                    'case_type': 'process'
                }
            ]
        }
    
    def generate_case(self, assessment_data, difficulty=None, length=None):
        """
        根据评估数据生成定制化案例
        
        参数:
            assessment_data: 评估数据，包含维度得分、优势劣势等信息
            difficulty: 案例难度 (low, medium, high)，默认使用配置文件中的设置
            length: 案例长度 (short, medium, long)，默认使用配置文件中的设置
        
        返回:
            生成的案例对象
        """
        try:
            logger.info(f'开始生成定制化案例，用户ID: {assessment_data.get("user_id")}')
            
            # 使用配置的默认值或传入的值
            actual_difficulty = difficulty or self.case_config['default_difficulty']
            actual_length = length or self.case_config['default_length']
            
            # 验证难度和长度参数
            if actual_difficulty not in self.case_config['available_difficulties']:
                raise ValueError(f'无效的难度级别: {actual_difficulty}')
            if actual_length not in self.case_config['available_lengths']:
                raise ValueError(f'无效的长度级别: {actual_length}')
            
            if self.simulation_mode:
                # 使用模拟模式
                case = self._generate_case_simulation(assessment_data, actual_difficulty, actual_length)
            else:
                # 使用实际AI模型
                case = self._generate_case_with_ai(assessment_data, actual_difficulty, actual_length)
            
            logger.info(f'案例生成成功，用户ID: {assessment_data.get("user_id")}')
            return case
            
        except Exception as e:
            logger.error(f'生成案例失败: {str(e)}')
            raise
    
    def _generate_case_simulation(self, assessment_data, difficulty, length):
        """
        模拟AI案例生成
        当没有实际AI API访问权限时使用
        """
        # 模拟AI思考时间
        time.sleep(1.5)
        
        # 获取最需要提升的维度
        weakest_dimension = assessment_data.get('weakest_dimension')
        
        # 如果没有明确的最弱维度，随机选择一个维度
        if not weakest_dimension:
            import random
            weakest_dimension = random.choice(list(assessment_data['dimension_scores'].keys()))
        
        # 从模板库中获取相应维度的案例模板
        templates = self.case_templates.get(weakest_dimension, [])
        
        # 如果该维度没有模板，使用默认模板
        if not templates:
            # 获取第一个有模板的维度
            templates = next(iter(self.case_templates.values()))
        
        # 随机选择一个模板
        import random
        case_template = random.choice(templates)
        
        # 根据难度和长度调整案例内容
        adjusted_case = self._adjust_case_difficulty_and_length(
            case_template, difficulty, length
        )
        
        # 构建完整案例
        case = {
            'title': adjusted_case['title'],
            'description': adjusted_case['description'],
            'scenario': adjusted_case['scenario'],
            'challenges': adjusted_case['challenges'],
            'expected_actions': adjusted_case['expected_actions'],
            'case_type': adjusted_case['case_type'],
            'difficulty': difficulty,
            'length': length,
            'generated_for': assessment_data['user_id'],
            'based_on_assessment': assessment_data.get('assessment_id'),
            'target_dimension': weakest_dimension,
            'generation_method': 'simulation',
            'generated_at': datetime.now().isoformat()
        }
        
        return case
    
    def _generate_case_with_ai(self, assessment_data, difficulty, length):
        """
        使用DeepSeek AI模型生成案例
        """
        logger.info(f"开始使用DeepSeek模型生成AI案例，难度: {difficulty}, 长度: {length}")
        
        start_time = time.time()
        
        # 调用DeepSeek模型生成案例
        # 默认使用沉浸式案例类型
        case_data = self.deepseek.generate_case(
            assessment_data,
            'immersive',  # 默认案例类型
            difficulty,
            length
        )
        
        # 如果模型生成失败或返回空结果，使用备用策略
        if not case_data or len(case_data) < 3:  # 简单检查是否包含基本字段
            logger.warning("DeepSeek模型生成的案例数据不完整，使用备用策略")
            weakest_dimension = assessment_data.get('weakest_dimension')
            case_content = self._simulate_ai_response(weakest_dimension)
            case = self._parse_ai_case_response(case_content, assessment_data, difficulty, length)
            return case
        
        # 转换为符合原有结构的案例对象
        case = {
            'title': case_data.get('title', 'AI生成案例'),
            'description': case_data.get('description', ''),
            'scenario': case_data.get('scenario', ''),
            'challenges': case_data.get('challenges', []),
            'expected_actions': case_data.get('expected_actions', []),
            'case_type': case_data.get('case_type', 'immersive'),
            'difficulty': difficulty,
            'length': length,
            'generated_for': assessment_data.get('user_id'),
            'based_on_assessment': assessment_data.get('assessment_id'),
            'target_dimension': assessment_data.get('weakest_dimension'),
            'generation_method': 'ai',
            'generated_at': datetime.now().isoformat(),
            'raw_response': json.dumps(case_data)
        }
        
        logger.info(f"DeepSeek模型案例生成成功，耗时: {time.time() - start_time:.2f}秒")
        
        return case
            
    def _validate_case_data(self, case_data):
        """
        验证生成的案例数据是否完整
        
        参数:
            case_data: 案例数据字典
        
        返回:
            布尔值，表示数据是否有效
        """
        required_fields = ['title', 'description', 'scenario', 'challenges', 'expected_actions']
        
        for field in required_fields:
            if field not in case_data or not case_data[field]:
                return False
                
        # 检查挑战和预期行动是否有足够的数量
        if len(case_data['challenges']) < 2 or len(case_data['expected_actions']) < 3:
            return False
            
        return True
    
    def _build_case_generation_prompt(self, assessment_data, difficulty, length):
        """
        构建用于生成案例的提示词
        """
        # 获取最需要提升的维度
        weakest_dimension = assessment_data.get('weakest_dimension')
        
        # 获取难度和长度描述
        difficulty_descriptions = {
            'low': '初级，适合初学者，挑战相对简单明确',
            'medium': '中级，适合有一定经验的学习者，挑战有一定难度',
            'high': '高级，适合经验丰富的学习者，挑战复杂多变'
        }
        
        length_descriptions = {
            'short': '简短，场景和挑战较为集中，完成时间较短',
            'medium': '适中，场景和挑战较为丰富，完成时间适中',
            'long': '详细，场景和挑战复杂多样，完成时间较长'
        }
        
        # 构建提示词
        prompt = f"""
我需要你为一位学员设计一个定制化的领导力培训案例。以下是该学员的评估信息：

1. 总体得分: {assessment_data.get('total_score', '未知')}/100

2. 各维度得分情况:
"""
        
        # 添加各维度得分
        for dim_name, score in assessment_data['dimension_scores'].items():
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

案例难度要求：{difficulty_descriptions[difficulty]}
案例长度要求：{length_descriptions[length]}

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
    
    def _parse_ai_case_response(self, text_response, assessment_data, difficulty, length):
        """
        解析AI生成的文本响应，转换为结构化的案例对象
        """
        # 这里是一个简化的解析实现
        # 在实际应用中可能需要更复杂的解析逻辑
        # 或者调整提示词，使AI输出结构化的JSON格式
        case = {
            'title': 'AI生成案例',
            'description': '',
            'scenario': '',
            'challenges': [],
            'expected_actions': [],
            'case_type': 'custom',
            'difficulty': difficulty,
            'length': length,
            'generated_for': assessment_data['user_id'],
            'based_on_assessment': assessment_data.get('assessment_id'),
            'target_dimension': assessment_data.get('weakest_dimension'),
            'generation_method': 'ai',
            'generated_at': datetime.now().isoformat(),
            'raw_response': text_response
        }
        
        # 简单解析标题
        if '1. 案例标题：' in text_response:
            title_part = text_response.split('1. 案例标题：')[1].split('\n')[0].strip()
            case['title'] = title_part
        
        # 简单解析描述
        if '2. 案例描述：' in text_response:
            desc_part = text_response.split('2. 案例描述：')[1].split('\n')[0].strip()
            case['description'] = desc_part
        
        # 简单解析场景
        if '3. 案例场景：' in text_response:
            scenario_part = text_response.split('3. 案例场景：')[1].split('4.')[0].strip()
            case['scenario'] = scenario_part
        
        # 在实际应用中，可能需要更复杂的解析逻辑
        # 或者调整提示词，使AI输出结构化的JSON格式
        
        return case
    
    def _adjust_case_difficulty_and_length(self, case_template, difficulty, length):
        """
        根据难度和长度调整案例内容
        
        参数:
            case_template: 原始案例模板
            difficulty: 目标难度
            length: 目标长度
            
        返回:
            调整后的案例模板
        """
        # 创建模板副本
        adjusted_case = case_template.copy()
        
        # 根据难度调整挑战和预期行动
        if difficulty == 'high':
            # 高级难度：增加挑战复杂性
            challenges_modifiers = {
                '前瞻力': '需要考虑更多不确定性因素和长期影响',
                '感召力': '团队面临多重复杂问题和冲突',
                '影响力': '需要说服多个利益诉求不同的群体',
                '决断力': '时间紧迫且信息严重不完整',
                '控制力': '项目高度复杂且存在多个相互依赖的风险'
            }
            
            # 为挑战添加修饰词
            for i in range(len(adjusted_case['challenges'])):
                dim = adjusted_case.get('target_dimension', '未知')
                modifier = challenges_modifiers.get(dim, '情况更为复杂')
                adjusted_case['challenges'][i] += f'（{modifier}）'
                
            # 增加预期行动的数量
            if len(adjusted_case['expected_actions']) < 6:
                adjusted_case['expected_actions'].extend([
                    '考虑多种备选方案并进行全面评估',
                    '制定详细的风险应对计划'
                ])
        elif difficulty == 'low':
            # 初级难度：简化挑战和预期行动
            adjusted_case['challenges'] = adjusted_case['challenges'][:2]
            adjusted_case['expected_actions'] = adjusted_case['expected_actions'][:3]
        
        # 根据长度调整场景描述
        if length == 'long':
            # 长案例：扩展场景描述，增加更多细节
            scenario_extensions = {
                'immersive': '\n你需要深入了解组织的历史背景、文化特点和利益相关者的期望，以便更好地制定解决方案。',
                'adversarial': '\n团队成员来自不同背景，有着不同的工作风格和沟通方式，这增加了解决问题的复杂性。',
                'high-pressure': '\n除了时间压力外，还有来自上级的高期望和外部环境的不确定性，需要你保持冷静并做出明智决策。',
                'strategic': '\n这个决策将影响组织未来3-5年的发展方向，需要考虑短期和长期的平衡。',
                'collaborative': '\n你需要协调多个部门的资源和利益，建立有效的沟通机制，促进团队协作。',
                'process': '\n这个流程优化项目涉及多个系统和流程的整合，需要你具备系统思维和细致的执行力。',
                'influential': '\n你需要通过专业知识和沟通技巧影响他人的决策，而不是依靠职权。'
            }
            
            case_type = adjusted_case.get('case_type', 'default')
            extension = scenario_extensions.get(case_type, '')
            adjusted_case['scenario'] += extension
        elif length == 'short':
            # 短案例：简化场景描述
            adjusted_case['scenario'] = adjusted_case['scenario'].split('，')[0] + '。'
        
        return adjusted_case

# 创建服务实例（在实际应用中，应该通过依赖注入方式创建）
# ai_case_service = AICaseGeneratorService(db.session, simulation_mode=True)