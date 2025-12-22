from flask import Blueprint

# 创建案例蓝图
cases = Blueprint('cases', __name__)

# 导入视图
from app.cases import views