from flask import Blueprint

# 创建题库管理模块的蓝图
question_bank = Blueprint('question_bank', __name__)

# 导入视图函数
from app.question_bank import views