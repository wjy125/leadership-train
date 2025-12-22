from flask import Blueprint

# 创建AI对话模块蓝图
ai_chat_blueprint = Blueprint('ai_chat', __name__)

# 导入视图函数，确保路由被注册
from app.ai_chat import views