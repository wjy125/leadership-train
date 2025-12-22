from flask import request, jsonify, send_file
from flask_login import login_required, current_user
from app import db
from app.models import Question, Dimension, MediaFile
from datetime import datetime
import os
import pandas as pd
from io import BytesIO
import json
from app.question_bank import question_bank

# 获取题目列表（支持分页和搜索）
@question_bank.route('/questions', methods=['GET'])
@login_required
def get_questions():
    # 获取查询参数
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    dimension_id = request.args.get('dimension_id', type=int)
    difficulty = request.args.get('difficulty')
    search = request.args.get('search', '')
    
    # 构建查询
    query = Question.query
    
    # 根据维度筛选
    if dimension_id:
        query = query.filter_by(dimension_id=dimension_id)
    
    # 根据难度筛选
    if difficulty:
        query = query.filter_by(difficulty=difficulty)
    
    # 根据关键词搜索
    if search:
        query = query.filter(Question.content.like(f'%{search}%'))
    
    # 分页查询
    pagination = query.order_by(Question.id.desc()).paginate(page=page, per_page=per_page, error_out=False)
    questions = pagination.items
    
    # 构建响应
    result = {
        'questions': [],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': pagination.page
    }
    
    for question in questions:
        result['questions'].append({
            'id': question.id,
            'content': question.content,
            'question_type': question.question_type,
            'dimension_id': question.dimension_id,
            'dimension_name': question.dimension.name,
            'difficulty': question.difficulty,
            'version': question.version,
            'created_at': question.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            'updated_at': question.updated_at.strftime('%Y-%m-%d %H:%M:%S') if question.updated_at else None
        })
    
    return jsonify(result), 200

# 获取题目详情
@question_bank.route('/questions/<int:question_id>', methods=['GET'])
@login_required
def get_question_detail(question_id):
    # 获取题目
    question = Question.query.get_or_404(question_id)
    
    # 获取媒体文件
    media_files = []
    for media in question.media_files:
        media_files.append({
            'file_name': media.file_name,
            'file_path': media.file_path,
            'file_type': media.file_type,
            'uploaded_at': media.uploaded_at.strftime('%Y-%m-%d %H:%M:%S')
        })
    
    # 构建响应
    result = {
        'id': question.id,
        'content': question.content,
        'question_type': question.question_type,
        'dimension_id': question.dimension_id,
        'dimension_name': question.dimension.name,
        'options': question.options,
        'difficulty': question.difficulty,
        'version': question.version,
        'created_at': question.created_at.strftime('%Y-%m-%d %H:%M:%S'),
        'updated_at': question.updated_at.strftime('%Y-%m-%d %H:%M:%S') if question.updated_at else None,
        'media_files': media_files
    }
    
    return jsonify(result), 200

# 添加题目
@question_bank.route('/questions', methods=['POST'])
@login_required
def add_question():
    # 只有教员和管理员可以添加题目
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取请求数据
    data = request.get_json()
    if not data or 'content' not in data or 'dimension_id' not in data:
        return jsonify({'message': '缺少必要字段'}), 400
    
    # 创建题目
    question = Question(
        content=data['content'],
        question_type=data.get('question_type', 'single_choice'),
        dimension_id=data['dimension_id'],
        options=json.dumps(data.get('options', [])),
        difficulty=data.get('difficulty', 'medium'),
        version=1,
        created_at=datetime.utcnow()
    )
    
    try:
        db.session.add(question)
        db.session.commit()
        return jsonify({'message': '题目添加成功', 'question_id': question.id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'题目添加失败: {str(e)}'}), 500

# 更新题目
@question_bank.route('/questions/<int:question_id>', methods=['PUT'])
@login_required
def update_question(question_id):
    # 只有教员和管理员可以更新题目
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取题目
    question = Question.query.get_or_404(question_id)
    
    # 获取请求数据
    data = request.get_json()
    if not data:
        return jsonify({'message': '缺少更新数据'}), 400
    
    # 更新题目信息
    if 'content' in data:
        question.content = data['content']
    if 'question_type' in data:
        question.question_type = data['question_type']
    if 'dimension_id' in data:
        question.dimension_id = data['dimension_id']
    if 'options' in data:
        question.options = json.dumps(data['options'])
    if 'difficulty' in data:
        question.difficulty = data['difficulty']
    
    # 增加版本号
    question.version += 1
    question.updated_at = datetime.utcnow()
    
    try:
        db.session.commit()
        return jsonify({'message': '题目更新成功', 'version': question.version}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'题目更新失败: {str(e)}'}), 500

# 删除题目
@question_bank.route('/questions/<int:question_id>', methods=['DELETE'])
@login_required
def delete_question(question_id):
    # 只有管理员可以删除题目
    if not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取题目
    question = Question.query.get_or_404(question_id)
    
    try:
        db.session.delete(question)
        db.session.commit()
        return jsonify({'message': '题目删除成功'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'题目删除失败: {str(e)}'}), 500

# 批量导出题目（Excel格式）
@question_bank.route('/questions/export', methods=['GET'])
@login_required
def export_questions():
    # 只有教员和管理员可以导出题目
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取所有题目
    questions = Question.query.all()
    
    # 准备数据
    data = []
    for question in questions:
        data.append({
            'ID': question.id,
            '题目内容': question.content,
            '题目类型': question.question_type,
            '维度': question.dimension.name,
            '难度': question.difficulty,
            '版本': question.version,
            '创建时间': question.created_at.strftime('%Y-%m-%d %H:%M:%S')
        })
    
    # 创建Excel文件
    df = pd.DataFrame(data)
    output = BytesIO()
    writer = pd.ExcelWriter(output, engine='openpyxl')
    df.to_excel(writer, index=False, sheet_name='题库')
    writer.close()
    output.seek(0)
    
    # 发送文件
    return send_file(
        output,
        mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        as_attachment=True,
        download_name=f'领导力题库_{datetime.now().strftime("%Y%m%d_%H%M%S")}.xlsx'
    )

# 获取题目分类统计
@question_bank.route('/stats', methods=['GET'])
@login_required
def get_question_stats():
    # 获取按维度和难度的统计数据
    dimension_stats = db.session.query(
        Dimension.name,
        db.func.count(Question.id).label('count')
    ).join(Question, Dimension.id == Question.dimension_id).group_by(Dimension.name).all()
    
    difficulty_stats = db.session.query(
        Question.difficulty,
        db.func.count(Question.id).label('count')
    ).group_by(Question.difficulty).all()
    
    # 构建响应
    result = {
        'dimension_stats': [{'name': stat[0], 'count': stat[1]} for stat in dimension_stats],
        'difficulty_stats': [{'name': stat[0], 'count': stat[1]} for stat in difficulty_stats]
    }
    
    return jsonify(result), 200