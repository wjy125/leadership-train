from flask import Blueprint

# 创建评估蓝图
assessment = Blueprint('assessment', __name__)

# 导入视图
from app.assessment import views