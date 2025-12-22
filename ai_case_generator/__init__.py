# AI案例生成器模块
from flask import Blueprint

# 创建蓝图
sai_case_generator = Blueprint('ai_case_generator', __name__)

# 导入视图
from app.ai_case_generator import views