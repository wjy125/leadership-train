from flask import request, jsonify
from flask_login import login_required, current_user
from app import db
from app.models import Case, UserCase, User, Dimension, Assessment, Answer
from datetime import datetime
from app.cases import cases
from flask import jsonify, request

# 获取所有案例（仅教员和管理员可见）
@cases.route('/', methods=['GET'])
@login_required
def get_all_cases():
    # 只有教员和管理员可以查看所有案例
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    cases = Case.query.all()
    result = []
    for c in cases:
        result.append({
            'id': c.id,
            'title': c.title,
            'description': c.description,
            'case_type': c.case_type,
            'content_url': c.content_url,
            'recommended_dimension_id': c.recommended_dimension_id,
            'recommended_dimension_name': c.dimension.name if c.dimension else None,
            'created_at': c.created_at.strftime('%Y-%m-%d %H:%M:%S')
        })
    
    return jsonify(result), 200

# 获取用户的案例（学员可见自己的，教员和管理员可见所有）
@cases.route('/user-cases', methods=['GET'])
@login_required
def get_user_cases():
    if current_user.has_role('student'):
        # 学员只能查看自己的案例
        user_cases = UserCase.query.filter_by(user_id=current_user.id).all()
    else:
        # 教员和管理员可以查看所有用户的案例
        user_cases = UserCase.query.all()
    
    result = []
    for uc in user_cases:
        result.append({
            'id': uc.id,
            'user_id': uc.user_id,
            'user_name': User.query.get(uc.user_id).full_name,
            'case_id': uc.case_id,
            'case_title': uc.case.title,
            'case_description': uc.case.description,
            'case_type': uc.case.case_type,
            'case_content_url': uc.case.content_url,
            'assigned_at': uc.assigned_at.strftime('%Y-%m-%d %H:%M:%S'),
            'completed_at': uc.completed_at.strftime('%Y-%m-%d %H:%M:%S') if uc.completed_at else None,
            'is_completed': uc.is_completed,
            'score': uc.score
        })
    
    return jsonify(result), 200

# 创建新案例（仅管理员可见）
@cases.route('/', methods=['POST'])
@login_required
def create_case():
    # 只有管理员可以创建案例
    if not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    data = request.get_json()
    
    # 检查必填字段
    if not all(key in data for key in ['title', 'description', 'case_type']):
        return jsonify({'message': '缺少必要字段'}), 400
    
    # 创建新案例
    new_case = Case(
        title=data['title'],
        description=data['description'],
        case_type=data['case_type'],
        content_url=data.get('content_url', ''),
        recommended_dimension_id=data.get('recommended_dimension_id')
    )
    
    try:
        db.session.add(new_case)
        db.session.commit()
        return jsonify({
            'message': '案例创建成功',
            'case_id': new_case.id
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'创建失败: {str(e)}'}), 500

# 推送案例给学员（仅教员和管理员可见）
@cases.route('/assign', methods=['POST'])
@login_required
def assign_case():
    # 只有教员和管理员可以推送案例
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    data = request.get_json()
    
    # 检查必填字段
    if not all(key in data for key in ['user_ids', 'case_id']):
        return jsonify({'message': '缺少必要字段'}), 400
    
    # 检查案例是否存在
    case = Case.query.get_or_404(data['case_id'])
    
    # 为每个用户分配案例
    assigned_count = 0
    for user_id in data['user_ids']:
        # 检查用户是否存在
        user = User.query.get(user_id)
        if not user or not user.has_role('student'):
            continue
        
        # 检查是否已经分配过该案例
        existing_assignment = UserCase.query.filter_by(user_id=user_id, case_id=data['case_id']).first()
        if existing_assignment:
            continue
        
        # 创建新的用户案例关系
        user_case = UserCase(user_id=user_id, case_id=data['case_id'])
        db.session.add(user_case)
        assigned_count += 1
    
    try:
        db.session.commit()
        return jsonify({
            'message': '案例推送成功',
            'assigned_count': assigned_count
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'推送失败: {str(e)}'}), 500

# 标记案例为已完成（仅学员可见）
@cases.route('/user-cases/<int:user_case_id>/complete', methods=['POST'])
@login_required
def complete_user_case(user_case_id):
    # 查找用户案例关系
    user_case = UserCase.query.get_or_404(user_case_id)
    
    # 只有对应的学员可以标记完成
    if user_case.user_id != current_user.id:
        return jsonify({'message': '无权操作'}), 403
    
    # 检查是否已经完成
    if user_case.is_completed:
        return jsonify({'message': '案例已完成'}), 400
    
    # 更新状态
    user_case.is_completed = True
    user_case.completed_at = datetime.utcnow()
    
    # 获取请求中的分数（如果有）
    data = request.get_json()
    if data and 'score' in data:
        user_case.score = data['score']
    
    try:
        db.session.commit()
        return jsonify({'message': '案例标记为已完成'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'操作失败: {str(e)}'}), 500

# 获取推荐案例（根据评估结果）
@cases.route('/recommended', methods=['GET'])
@login_required
def get_recommended_cases():
    # 只针对学员
    if not current_user.has_role('student'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取最近一次的完整评估
    latest_assessment = Assessment.query.filter_by(
        user_id=current_user.id,
        is_completed=True
    ).order_by(Assessment.end_time.desc()).first()
    
    if not latest_assessment:
        return jsonify({'message': '没有找到评估记录'}), 404
    
    # 直接计算维度分数，不调用get_assessment_details函数
    answers = Answer.query.filter_by(assessment_id=latest_assessment.id).all()
    
    # 按维度分组统计分数
    dimension_scores = {}
    
    for ans in answers:
        if ans.score is not None:
            question = ans.question
            dimension_name = question.dimension.name
            
            if dimension_name not in dimension_scores:
                dimension_scores[dimension_name] = {'sum': 0, 'count': 0}
            dimension_scores[dimension_name]['sum'] += ans.score
            dimension_scores[dimension_name]['count'] += 1
    
    # 计算各维度平均分
    for dim_name, scores in dimension_scores.items():
        dimension_scores[dim_name] = scores['sum'] / scores['count']
    
    # 找出分数最低的维度（需要提升的维度）
    if not dimension_scores:
        return jsonify({'message': '没有维度分数数据'}), 404
    
    lowest_dimension = min(dimension_scores.items(), key=lambda x: x[1])[0]
    
    # 查找该维度的维度ID
    dimension = Dimension.query.filter_by(name=lowest_dimension).first()
    if not dimension:
        return jsonify({'message': '维度信息不存在'}), 404
    
    # 查找推荐给该维度的案例
    recommended_cases = Case.query.filter_by(recommended_dimension_id=dimension.id).all()
    
    # 如果没有找到推荐案例，返回所有案例
    if not recommended_cases:
        recommended_cases = Case.query.limit(5).all()
    
    result = []
    for c in recommended_cases:
        result.append({
            'id': c.id,
            'title': c.title,
            'description': c.description,
            'case_type': c.case_type,
            'content_url': c.content_url,
            'recommended_dimension_id': c.recommended_dimension_id
        })
    
    return jsonify(result), 200

# 删除案例（仅管理员可见）
@cases.route('/<int:case_id>', methods=['DELETE'])
@login_required
def delete_case(case_id):
    # 只有管理员可以删除案例
    if not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取案例
    case = Case.query.get_or_404(case_id)
    
    try:
        db.session.delete(case)
        db.session.commit()
        return jsonify({'message': '案例删除成功'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'删除失败: {str(e)}'}), 500

# 分享案例给全班学员
@cases.route('/<int:case_id>/share', methods=['POST'])
@login_required
def share_case_to_class(case_id):
    """
    将案例分享给全班学员（仅教员和管理员可见）
    """
    # 只有教员和管理员可以分享案例
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取案例
    case = Case.query.get_or_404(case_id)
    
    # 获取请求数据
    data = request.get_json()
    class_department = data.get('department')  # 要分享的班级部门
    
    if not class_department:
        return jsonify({'message': '缺少班级部门参数'}), 400
    
    # 获取该部门的所有学员
    students = User.query.filter_by(department=class_department, role='student').all()
    
    if not students:
        return jsonify({'message': '该部门没有学员'}), 404
    
    # 为每个学员分配案例
    assigned_count = 0
    for student in students:
        # 检查是否已经分配过该案例
        existing_assignment = UserCase.query.filter_by(user_id=student.id, case_id=case_id).first()
        if existing_assignment:
            continue
        
        # 创建新的用户案例关系
        user_case = UserCase(user_id=student.id, case_id=case_id)
        db.session.add(user_case)
        assigned_count += 1
    
    try:
        db.session.commit()
        return jsonify({
            'message': '案例分享成功',
            'assigned_count': assigned_count,
            'department': class_department
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'分享失败: {str(e)}'}), 500