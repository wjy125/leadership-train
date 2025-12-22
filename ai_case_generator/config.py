# AI案例生成器配置文件
# 此文件包含AI案例生成器模块的所有配置参数

# 是否启用模拟模式（用于开发和测试）
# 当设置为True时，系统将使用模拟数据而不是实际调用AI模型
SIMULATION_MODE = False

# AI模型设置
AI_MODEL_CONFIG = {
    # 使用的AI模型名称
    'model_name': 'deepseek-chat',
    # 生成文本的最大长度
    'max_tokens': 2000,
    # 生成文本的温度参数（控制随机性）
    'temperature': 0.7,
    # 停用词列表
    'stop_words': ['\n\n###', '\n\n---'],
    # API调用超时时间（秒）
    'timeout': 60,
    # 重试次数
    'retry_count': 3,
    # 重试间隔（秒）
    'retry_interval': 2
}

# 案例生成设置
CASE_GENERATION_CONFIG = {
    # 默认案例类型
    'default_case_types': ['immersive', 'adversarial'],
    # 案例难度级别
    'difficulty_levels': {
        'easy': {'name': '简单', 'description': '适合入门级学习者的基础案例'},
        'medium': {'name': '中等', 'description': '适合有一定经验的学习者'},
        'hard': {'name': '困难', 'description': '适合高级学习者的复杂案例'}
    },
    # 案例长度设置
    'case_lengths': {
        'short': {'name': '简短', 'description': '案例内容简短精炼（约500字）'},
        'medium': {'name': '适中', 'description': '案例内容适中详尽（约1000字）'},
        'long': {'name': '详细', 'description': '案例内容非常详细全面（约2000字）'}
    },
    # 案例评分阈值（用于筛选高质量案例）
    'quality_threshold': 8.0,
    # 案例缓存有效期（秒）
    'cache_ttl': 3600
}

# 领导力维度映射
LEADERSHIP_DIMENSIONS = {
    '前瞻力': {
        'description': '预测未来趋势、制定战略规划的能力',
        'keywords': ['战略', '规划', '预测', '创新', '愿景']
    },
    '感召力': {
        'description': '激发团队热情、建立信任关系的能力',
        'keywords': ['沟通', '激励', '信任', '团队建设', '文化']
    },
    '影响力': {
        'description': '说服他人、推动变革的能力',
        'keywords': ['说服', '谈判', '协作', '冲突解决', '变革']
    },
    '决断力': {
        'description': '快速做出决策、承担责任的能力',
        'keywords': ['决策', '风险', '问题解决', '责任', '执行']
    },
    '控制力': {
        'description': '管理执行过程、确保目标达成的能力',
        'keywords': ['管理', '监督', '效率', '质量', '目标管理']
    }
}

# 案例类型定义
CASE_TYPES = {
    'immersive': {
        'name': '沉浸式',
        'description': '让学习者完全融入场景的案例',
        'suitable_for': ['所有维度', '需要深度体验的场景']
    },
    'adversarial': {
        'name': '对抗式',
        'description': '包含对立观点和冲突的案例',
        'suitable_for': ['影响力', '决断力', '冲突解决']
    },
    'high-pressure': {
        'name': '高压式',
        'description': '在时间紧迫、资源有限条件下的决策案例',
        'suitable_for': ['决断力', '控制力', '压力管理']
    },
    'strategic': {
        'name': '战略型',
        'description': '关注长期规划和战略决策的案例',
        'suitable_for': ['前瞻力', '影响力', '战略思维']
    },
    'collaborative': {
        'name': '协作型',
        'description': '强调团队协作和跨部门合作的案例',
        'suitable_for': ['感召力', '影响力', '团队管理']
    },
    'process': {
        'name': '流程型',
        'description': '关注流程优化和效率提升的案例',
        'suitable_for': ['控制力', '问题解决', '运营管理']
    },
    'influential': {
        'name': '影响型',
        'description': '聚焦于说服和影响他人的案例',
        'suitable_for': ['影响力', '感召力', '沟通技巧']
    },
    'custom': {
        'name': '定制型',
        'description': '根据评估结果定制的个性化案例',
        'suitable_for': ['所有维度', '个性化发展']
    }
}

# 数据库设置
DATABASE_CONFIG = {
    # 案例生成日志保留天数
    'log_retention_days': 90,
    # 自动清理间隔（小时）
    'auto_clean_interval': 24,
    # 批量处理大小
    'batch_size': 100
}

# 评分标准配置
SCORING_CONFIG = {
    # 分数等级区间
    'score_levels': {
        'low': {'min': 0, 'max': 60, 'color': 'text-danger', 'description': '待提升'},
        'medium': {'min': 60, 'max': 80, 'color': 'text-warning', 'description': '良好'},
        'high': {'min': 80, 'max': 100, 'color': 'text-success', 'description': '优秀'}
    },
    # 维度权重配置
    'dimension_weights': {
        '前瞻力': 0.2,
        '感召力': 0.2,
        '影响力': 0.2,
        '决断力': 0.2,
        '控制力': 0.2
    }
}

# API端点配置
API_ENDPOINTS = {
    # AI模型API端点
    'ai_model': {
        'base_url': 'http://localhost:8000',
        'completions': '/v1/completions',
        'embeddings': '/embeddings'
    },
    # 内部API端点
    'internal': {
        'base_url': '/api/ai_case_generator',
        'generate': '/generate',
        'history': '/history',
        'case': '/case',
        'download': '/download',
        'assessments': '/assessments',
        'assessment_detail': '/assessment_detail'
    }
}

# 缓存设置
CACHE_CONFIG = {
    # 是否启用缓存
    'enabled': True,
    # 缓存类型 (memory, redis)
    'type': 'memory',
    # 缓存前缀
    'prefix': 'ai_case_generator:',
    # 缓存键分隔符
    'separator': '::',
    # Redis配置（当type为redis时使用）
    'redis': {
        'host': 'localhost',
        'port': 6379,
        'db': 0,
        'password': None
    }
}

# 日志配置
LOG_CONFIG = {
    # 日志级别 (DEBUG, INFO, WARNING, ERROR, CRITICAL)
    'level': 'INFO',
    # 日志格式
    'format': '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    # 日志文件路径
    'file_path': 'logs/ai_case_generator.log',
    # 日志文件最大大小（字节）
    'max_bytes': 10485760,  # 10MB
    # 备份文件数量
    'backup_count': 5,
    # 是否在控制台显示日志
    'console': True
}

# 安全配置
SECURITY_CONFIG = {
    # 是否启用API密钥验证
    'enable_api_key': False,
    # 允许的请求来源
    'allowed_origins': ['*'],
    # 允许的HTTP方法
    'allowed_methods': ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    # 允许的HTTP头
    'allowed_headers': ['*'],
    # 是否允许凭证
    'allow_credentials': True,
    # 防止XSS攻击
    'xss_protection': True,
    # 内容安全策略
    'content_security_policy': 'default-src \'self\''
}

# 性能监控配置
PERFORMANCE_CONFIG = {
    # 是否启用性能监控
    'enabled': True,
    # 监控采样率
    'sampling_rate': 0.1,
    # 慢请求阈值（毫秒）
    'slow_request_threshold': 1000,
    # 性能指标保留天数
    'metrics_retention_days': 7
}