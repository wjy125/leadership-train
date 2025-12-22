# AI案例生成器数据模型
from datetime import datetime
from app import db
from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, JSON, Boolean
from sqlalchemy.orm import relationship

class AIGeneratedCase(db.Model):
    """
    AI生成的定制化案例模型
    用于存储根据用户评估结果生成的定制化领导力培训案例
    """
    __tablename__ = 'ai_generated_cases'
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    assessment_id = Column(Integer, ForeignKey('assessments.id'), nullable=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    scenario = Column(Text, nullable=False)
    challenges = Column(JSON, nullable=False)  # 存储挑战列表
    expected_actions = Column(JSON, nullable=False)  # 存储预期行动列表
    case_type = Column(String(50), nullable=False)  # 案例类型：immersive, adversarial, high-pressure等
    target_dimension = Column(String(50), nullable=False)  # 目标提升维度
    generation_method = Column(String(50), nullable=False)  # 生成方法：simulation, ai
    is_used = Column(Boolean, default=False)  # 是否已被使用
    # 审核相关字段
    status = Column(String(50), default='pending')  # 审核状态：pending, approved, rejected
    reviewed_by = Column(Integer, ForeignKey('users.id'), nullable=True)  # 审核人ID
    reviewed_at = Column(DateTime, nullable=True)  # 审核时间
    rejection_reason = Column(Text, nullable=True)  # 拒绝理由
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # 关系定义
    reviewer = relationship('User', foreign_keys=[reviewed_by], backref='reviewed_ai_cases')
    
    # 关系定义
    user = relationship('User', foreign_keys=[user_id], backref='ai_generated_cases')
    assessment = relationship('Assessment', backref='ai_generated_cases')
    
    def __repr__(self):
        return f'<AIGeneratedCase {self.title} for User {self.user_id}>'
    
    def to_dict(self):
        """
        将模型对象转换为字典格式，方便前端使用
        """
        return {
            'id': self.id,
            'user_id': self.user_id,
            'assessment_id': self.assessment_id,
            'title': self.title,
            'description': self.description,
            'scenario': self.scenario,
            'challenges': self.challenges,
            'expected_actions': self.expected_actions,
            'case_type': self.case_type,
            'target_dimension': self.target_dimension,
            'generation_method': self.generation_method,
            'is_used': self.is_used,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }

class CaseGenerationLog(db.Model):
    """
    案例生成日志模型
    用于记录案例生成的详细过程和参数
    """
    __tablename__ = 'case_generation_logs'
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    assessment_id = Column(Integer, ForeignKey('assessments.id'), nullable=True)
    generated_case_id = Column(Integer, ForeignKey('ai_generated_cases.id'), nullable=True)
    generation_params = Column(JSON, nullable=False)  # 生成参数
    generation_status = Column(String(50), nullable=False)  # 生成状态：success, failed, processing
    error_message = Column(Text, nullable=True)  # 错误信息（如果生成失败）
    generation_time = Column(Integer, nullable=True)  # 生成耗时（毫秒）
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # 关系定义
    user = relationship('User', backref='case_generation_logs')
    assessment = relationship('Assessment', backref='case_generation_logs')
    generated_case = relationship('AIGeneratedCase', backref='generation_logs')
    
    def __repr__(self):
        return f'<CaseGenerationLog {self.id} for User {self.user_id}>'

class CaseTemplate(db.Model):
    """
    案例模板模型
    存储各种类型的案例模板，用于AI生成案例时参考
    """
    __tablename__ = 'case_templates'
    
    id = Column(Integer, primary_key=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    scenario_template = Column(Text, nullable=False)  # 场景模板，可能包含占位符
    challenges_template = Column(JSON, nullable=False)  # 挑战模板列表
    actions_template = Column(JSON, nullable=False)  # 行动模板列表
    case_type = Column(String(50), nullable=False)  # 案例类型
    target_dimension = Column(String(50), nullable=False)  # 目标维度
    usage_count = Column(Integer, default=0)  # 使用次数
    is_active = Column(Boolean, default=True)  # 是否激活
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def __repr__(self):
        return f'<CaseTemplate {self.title} for dimension {self.target_dimension}>'

# 确保导入User和Assessment模型
# 注意：这里需要确保User和Assessment模型已经在app/models.py中定义
# 如果遇到循环导入问题，可以考虑使用字符串引用

# 以下是常用的辅助函数

def create_ai_generated_case(user_id, assessment_id, case_data):
    """
    创建新的AI生成案例记录
    
    参数:
        user_id: 用户ID
        assessment_id: 评估ID
        case_data: 案例数据字典
    
    返回:
        创建的案例对象
    """
    case = AIGeneratedCase(
        user_id=user_id,
        assessment_id=assessment_id,
        title=case_data.get('title', ''),
        description=case_data.get('description', ''),
        scenario=case_data.get('scenario', ''),
        challenges=case_data.get('challenges', []),
        expected_actions=case_data.get('expected_actions', []),
        case_type=case_data.get('case_type', 'custom'),
        target_dimension=case_data.get('target_dimension', ''),
        generation_method=case_data.get('generation_method', 'simulation')
    )
    
    db.session.add(case)
    db.session.commit()
    
    return case

def log_case_generation(user_id, assessment_id, params, status='processing', error=None, generated_case=None):
    """
    记录案例生成过程
    
    参数:
        user_id: 用户ID
        assessment_id: 评估ID
        params: 生成参数
        status: 生成状态
        error: 错误信息
        generated_case: 生成的案例对象
    
    返回:
        创建的日志对象
    """
    log = CaseGenerationLog(
        user_id=user_id,
        assessment_id=assessment_id,
        generated_case_id=generated_case.id if generated_case else None,
        generation_params=params,
        generation_status=status,
        error_message=error
    )
    
    db.session.add(log)
    db.session.commit()
    
    return log

def get_user_generated_cases(user_id, limit=10):
    """
    获取用户生成的案例列表
    
    参数:
        user_id: 用户ID
        limit: 返回的最大案例数量
    
    返回:
        案例列表
    """
    return AIGeneratedCase.query.filter_by(user_id=user_id).order_by(AIGeneratedCase.created_at.desc()).limit(limit).all()

def get_case_by_id(case_id):
    """
    根据ID获取案例
    
    参数:
        case_id: 案例ID
    
    返回:
        案例对象，如果不存在则返回None
    """
    return AIGeneratedCase.query.get(case_id)

def get_templates_by_dimension(dimension_name):
    """
    根据维度获取案例模板
    
    参数:
        dimension_name: 维度名称
    
    返回:
        模板列表
    """
    return CaseTemplate.query.filter_by(target_dimension=dimension_name, is_active=True).order_by(CaseTemplate.usage_count.desc()).all()