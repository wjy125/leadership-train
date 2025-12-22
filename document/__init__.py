from flask import Blueprint

# 创建文档管理模块的蓝图
document = Blueprint('document', __name__)

# 导入视图函数
from app.document import views