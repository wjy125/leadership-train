# DeepSeek模型集成模块
# 此模块负责与DeepSeek开源模型的集成，提供文本生成、评估等功能
import requests
import json
import time
import logging
import re
from typing import Dict, Optional, List

# 配置日志
handler = logging.StreamHandler()
formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
handler.setFormatter(formatter)
logger = logging.getLogger('deepseek_integration')
logger.addHandler(handler)
logger.setLevel(logging.INFO)

class DeepSeekIntegration:
    """
    DeepSeek模型集成类，提供与DeepSeek开源模型交互的方法
    """
    def __init__(self, base_url: str = "http://localhost:8000", timeout: int = 60):
        """
        初始化DeepSeek集成模块
        
        参数:
            base_url: DeepSeek模型服务的基础URL
            timeout: 请求超时时间（秒）
        """
        self.base_url = base_url
        self.timeout = timeout
        self.headers = {
            "Content-Type": "application/json"
        }
        
    def generate_text(self, prompt: str, max_tokens: int = 2000, temperature: float = 0.7, 
                     top_p: float = 0.9, stop: Optional[List[str]] = None) -> Optional[str]:
        """
        使用DeepSeek模型生成文本
        
        参数:
            prompt: 提示词文本
            max_tokens: 生成的最大token数量
            temperature: 控制生成文本的随机性（值越高越随机）
            top_p: 控制生成文本的多样性
            stop: 停止生成的标记列表
        
        返回:
            生成的文本，如果失败则返回None
        """
        url = f"{self.base_url}/v1/completions"
        
        payload = {
            "model": "deepseek-chat",
            "prompt": prompt,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "top_p": top_p,
            "stop": stop or []
        }
        
        try:
            logger.info(f"开始调用DeepSeek模型生成文本，提示词长度: {len(prompt)}字符")
            start_time = time.time()
            
            response = requests.post(url, headers=self.headers, json=payload, timeout=self.timeout)
            response.raise_for_status()
            
            result = response.json()
            
            if result and "choices" in result and len(result["choices"]) > 0:
                generated_text = result["choices"][0].get("text", "")
                logger.info(f"DeepSeek模型文本生成成功，生成文本长度: {len(generated_text)}字符，耗时: {time.time() - start_time:.2f}秒")
                return generated_text.strip()
            else:
                logger.warning("DeepSeek模型返回了空的结果")
                return None
                
        except requests.RequestException as e:
            logger.error(f"DeepSeek模型调用失败: {str(e)}")
            return None
        except json.JSONDecodeError as e:
            logger.error(f"DeepSeek模型响应解析失败: {str(e)}")
            return None
    
    def generate_case(self, assessment_data: Dict, case_type: str, difficulty: str, length: str) -> Optional[Dict]:
        """
        基于评估数据生成定制化案例
        
        参数:
            assessment_data: 评估数据，包含用户得分、维度等信息
            case_type: 案例类型
            difficulty: 案例难度
            length: 案例长度
        
        返回:
            生成的案例数据字典，如果失败则返回None
        """
        # 构建详细的提示词
        prompt = self._build_case_generation_prompt(assessment_data, case_type, difficulty, length)
        
        # 调用模型生成文本
        raw_text = self.generate_text(prompt, max_tokens=3000, temperature=0.8)
        
        if raw_text:
            # 解析生成的案例文本为结构化数据
            return self._parse_case_text(raw_text)
        
        return None
    
    def _build_case_generation_prompt(self, assessment_data: Dict, case_type: str, difficulty: str, length: str) -> str:
        """
        构建案例生成的提示词
        """
        # 获取用户的维度得分信息
        dimension_scores = assessment_data.get('dimension_scores', {})
        total_score = assessment_data.get('total_score', 0)
        
        # 找出优势和劣势维度
        strengths = []
        weaknesses = []
        for dimension, score in dimension_scores.items():
            if score >= 80:
                strengths.append(f"{dimension}({score}分)")
            elif score < 60:
                weaknesses.append(f"{dimension}({score}分)")
        
        # 转换案例类型为中文
        case_type_map = {
            'immersive': '沉浸式',
            'adversarial': '对抗式',
            'high-pressure': '高压式',
            'strategic': '战略型',
            'collaborative': '协作型'
        }
        
        # 转换难度为中文描述
        difficulty_map = {
            'easy': '简单',
            'medium': '中等',
            'hard': '困难'
        }
        
        # 转换长度为中文描述
        length_map = {
            'short': '简短（约500字）',
            'medium': '适中（约1000字）',
            'long': '详细（约2000字）'
        }
        
        # 构建提示词
        prompt = f"""你是一个专业的领导力培训案例设计师。请根据以下用户的领导力评估数据，为其生成一个定制化的培训案例。

用户评估数据：
- 综合得分：{total_score}分
- 各维度得分：{', '.join([f'{d}({s}分)' for d, s in dimension_scores.items()])}
- 优势维度：{', '.join(strengths) if strengths else '无明显优势'}
- 劣势维度：{', '.join(weaknesses) if weaknesses else '无明显劣势'}

生成要求：
- 案例类型：{case_type_map.get(case_type, case_type)}
- 案例难度：{difficulty_map.get(difficulty, difficulty)}
- 案例长度：{length_map.get(length, length)}

请按照以下格式生成案例：
标题：[案例标题]
描述：[案例简短描述]
场景：[详细的案例背景和情境描述]
挑战：[案例中领导者面临的主要挑战，至少3点]
预期行动：[解决案例的建议行动步骤，至少4点]

请确保案例内容与用户的评估结果高度相关，特别是针对其劣势维度进行训练和提升。"""
        
        return prompt
    
    def _parse_case_text(self, raw_text: str) -> Dict:
        """
        解析生文本为结构化的案例数据
        """
        case_data = {}
        
        # 尝试从文本中提取各个部分
        try:
            # 提取标题
            title_match = re.search(r'标题：(.+)', raw_text)
            if title_match:
                case_data['title'] = title_match.group(1).strip()
            
            # 提取描述
            desc_match = re.search(r'描述：(.+)', raw_text)
            if desc_match:
                case_data['description'] = desc_match.group(1).strip()
            
            # 提取场景
            scenario_match = re.search(r'场景：(.+?)(?=挑战：|预期行动：|$)', raw_text, re.DOTALL)
            if scenario_match:
                case_data['scenario'] = scenario_match.group(1).strip()
            
            # 提取挑战
            challenges_match = re.search(r'挑战：(.+?)(?=预期行动：|$)', raw_text, re.DOTALL)
            if challenges_match:
                challenges_text = challenges_match.group(1).strip()
                challenges = [c.strip() for c in challenges_text.split('\n') if c.strip()]
                # 移除数字序号
                challenges = [re.sub(r'^\d+\.\s*', '', c) for c in challenges]
                case_data['challenges'] = challenges
            
            # 提取预期行动
            actions_match = re.search(r'预期行动：(.+)', raw_text, re.DOTALL)
            if actions_match:
                actions_text = actions_match.group(1).strip()
                actions = [a.strip() for a in actions_text.split('\n') if a.strip()]
                # 移除数字序号
                actions = [re.sub(r'^\d+\.\s*', '', a) for a in actions]
                case_data['expected_actions'] = actions
        except Exception as e:
            logger.error(f"解析案例文本失败: {str(e)}")
        
        return case_data
    
    def assess_leadership(self, user_responses: List[Dict]) -> Dict:
        """
        评估用户的领导力水平
        
        参数:
            user_responses: 用户对问卷的回答列表
        
        返回:
            评估结果字典
        """
        # 构建评估提示词
        responses_text = "\n".join([f"问题{idx+1}: {r['question']}\n回答: {r['answer']}" for idx, r in enumerate(user_responses)])
        
        prompt = f"""你是一个专业的领导力评估师。请根据用户对以下问题的回答，从前瞻力、感召力、影响力、决断力、控制力五个维度评估其领导力水平，并给出综合得分和建议。

{responses_text}

请按照以下格式输出评估结果：
综合得分：[0-5的数字]
前瞻力：[0-5的数字]
感召力：[0-5的数字]
影响力：[0-5的数字]
决断力：[0-5的数字]
控制力：[0-5的数字]
评估建议：[根据评估结果给出的具体建议]"""
        
        # 调用模型生成评估结果
        raw_text = self.generate_text(prompt, max_tokens=1000, temperature=0.5)
        
        if raw_text:
            # 解析评估结果
            return self._parse_assessment_result(raw_text)
        
        return {
            'overall_score': 0,
            'dimensions': {},
            'suggestions': '评估失败，请重试'
        }
    
    def _parse_assessment_result(self, raw_text: str) -> Dict:
        """
        解析评估结果文本
        """
        result = {
            'overall_score': 0,
            'dimensions': {
                '前瞻力': 0,
                '感召力': 0,
                '影响力': 0,
                '决断力': 0,
                '控制力': 0
            },
            'suggestions': ''
        }
        
        try:
            # 提取综合得分
            overall_match = re.search(r'综合得分：(\d+)', raw_text)
            if overall_match:
                result['overall_score'] = int(overall_match.group(1))
            
            # 提取各维度得分
            for dimension in result['dimensions'].keys():
                match = re.search(f'{dimension}：(\d+)', raw_text)
                if match:
                    result['dimensions'][dimension] = int(match.group(1))
            
            # 提取建议
            suggestions_match = re.search(r'评估建议：(.+)', raw_text, re.DOTALL)
            if suggestions_match:
                result['suggestions'] = suggestions_match.group(1).strip()
        except Exception as e:
            logger.error(f"解析评估结果失败: {str(e)}")
        
        return result

# 添加缺失的re模块导入
import re

# 创建一个全局的DeepSeek集成实例
# 默认使用本地部署的DeepSeek模型服务
deepseek_integration = DeepSeekIntegration()

# 配置模块导出
export = {
    'DeepSeekIntegration': DeepSeekIntegration,
    'deepseek_integration': deepseek_integration
}