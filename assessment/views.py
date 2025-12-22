from flask import request, jsonify
from flask_login import login_required, current_user
from app import db
from app.models import Assessment, Dimension, Question, Answer, PeerAssessment, PeerAssessmentAnswer, DimensionScore, Suggestion
from datetime import datetime
from app.assessment import assessment
from flask import jsonify, request
import json

# 获取所有领导力维度
@assessment.route('/dimensions', methods=['GET'])
@login_required
def get_dimensions():
    dimensions = Dimension.query.all()
    result = []
    for dim in dimensions:
        result.append({
            'id': dim.id,
            'name': dim.name,
            'description': dim.description
        })
    
    return jsonify(result), 200

# 获取指定维度的问题
@assessment.route('/dimensions/<int:dimension_id>/questions', methods=['GET'])
@login_required
def get_dimension_questions(dimension_id):
    questions = Question.query.filter_by(dimension_id=dimension_id).all()
    result = []
    for q in questions:
        result.append({
            'id': q.id,
            'content': q.content,
            'question_type': q.question_type
        })
    
    return jsonify(result), 200

# 开始新的评估
@assessment.route('/start', methods=['POST'])
@login_required
def start_assessment():
    # 创建新的评估记录
    new_assessment = Assessment(user_id=current_user.id)
    
    try:
        db.session.add(new_assessment)
        db.session.commit()
        return jsonify({
            'message': '评估开始成功',
            'assessment_id': new_assessment.id
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'创建评估失败: {str(e)}'}), 500

# 提交答案
@assessment.route('/answers', methods=['POST'])
@login_required
def submit_answer():
    data = request.get_json()
    
    # 检查必填字段
    if not all(key in data for key in ['assessment_id', 'question_id']):
        return jsonify({'message': '缺少必要字段'}), 400
    
    # 检查评估是否属于当前用户
    assessment = Assessment.query.get_or_404(data['assessment_id'])
    if assessment.user_id != current_user.id:
        return jsonify({'message': '无权访问此评估'}), 403
    
    # 检查问题是否存在
    question = Question.query.get_or_404(data['question_id'])
    
    # 检查是否已存在该问题的答案
    existing_answer = Answer.query.filter_by(
        assessment_id=data['assessment_id'],
        question_id=data['question_id']
    ).first()
    
    if existing_answer:
        # 更新现有答案
        existing_answer.score = data.get('score')
        existing_answer.text_answer = data.get('text_answer')
    else:
        # 创建新答案
        new_answer = Answer(
            assessment_id=data['assessment_id'],
            question_id=data['question_id'],
            score=data.get('score'),
            text_answer=data.get('text_answer')
        )
        db.session.add(new_answer)
    
    try:
        db.session.commit()
        return jsonify({'message': '答案提交成功'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'提交失败: {str(e)}'}), 500

# 批量提交答案
@assessment.route('/answers/batch', methods=['POST'])
@login_required
def submit_answers_batch():
    data = request.get_json()
    
    # 检查必填字段
    if not all(key in data for key in ['assessment_id', 'answers']):
        return jsonify({'message': '缺少必要字段'}), 400
    
    if not isinstance(data['answers'], list):
        return jsonify({'message': 'answers必须是数组'}), 400
    
    # 检查评估是否属于当前用户
    assessment = Assessment.query.get_or_404(data['assessment_id'])
    if assessment.user_id != current_user.id:
        return jsonify({'message': '无权访问此评估'}), 403
    
    try:
        for answer_data in data['answers']:
            # 检查单个答案的必要字段
            if 'question_id' not in answer_data:
                continue
            
            # 检查问题是否存在
            question = Question.query.get(answer_data['question_id'])
            if not question:
                continue
            
            # 检查是否已存在该问题的答案
            existing_answer = Answer.query.filter_by(
                assessment_id=data['assessment_id'],
                question_id=answer_data['question_id']
            ).first()
            
            if existing_answer:
                # 更新现有答案
                existing_answer.score = answer_data.get('score')
                existing_answer.text_answer = answer_data.get('text_answer')
            else:
                # 创建新答案
                new_answer = Answer(
                    assessment_id=data['assessment_id'],
                    question_id=answer_data['question_id'],
                    score=answer_data.get('score'),
                    text_answer=answer_data.get('text_answer')
                )
                db.session.add(new_answer)
        
        db.session.commit()
        return jsonify({'message': '批量答案提交成功'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'批量提交失败: {str(e)}'}), 500

# 完成评估
@assessment.route('/<int:assessment_id>/complete', methods=['POST'])
@login_required
def complete_assessment(assessment_id):
    # 检查评估是否属于当前用户
    assessment = Assessment.query.get_or_404(assessment_id)
    if assessment.user_id != current_user.id:
        return jsonify({'message': '无权访问此评估'}), 403
    
    # 检查是否已经完成
    if assessment.is_completed:
        return jsonify({'message': '评估已完成'}), 400
    
    # 计算总分
    answers = Answer.query.filter_by(assessment_id=assessment_id).all()
    scale_answers = [a for a in answers if a.score is not None]
    
    if scale_answers:
        total_score = sum(a.score for a in scale_answers) / len(scale_answers)
    else:
        total_score = None
    
    # 更新评估状态
    assessment.is_completed = True
    assessment.end_time = datetime.utcnow()
    assessment.total_score = total_score
    
    try:
        db.session.commit()
        return jsonify({
            'message': '评估完成成功',
            'total_score': total_score
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'完成评估失败: {str(e)}'}), 500

# 获取用户的评估历史
@assessment.route('/history', methods=['GET'])
@login_required
def get_assessment_history():
    assessments = Assessment.query.filter_by(user_id=current_user.id).order_by(Assessment.start_time.desc()).all()
    result = []
    
    for assess in assessments:
        result.append({
            'id': assess.id,
            'start_time': assess.start_time.strftime('%Y-%m-%d %H:%M:%S'),
            'end_time': assess.end_time.strftime('%Y-%m-%d %H:%M:%S') if assess.end_time else None,
            'is_completed': assess.is_completed,
            'total_score': assess.total_score
        })
    
    return jsonify(result), 200

# 获取评估详情
@assessment.route('/<int:assessment_id>', methods=['GET'])
@login_required
def get_assessment_details(assessment_id):
    # 检查评估是否属于当前用户
    assessment = Assessment.query.get_or_404(assessment_id)
    
    # 学员只能查看自己的评估，教员和管理员可以查看所有评估
    if (not current_user.has_role('instructor') and not current_user.has_role('admin')) and \
       assessment.user_id != current_user.id:
        return jsonify({'message': '无权访问此评估'}), 403
    
    # 获取所有答案
    answers = Answer.query.filter_by(assessment_id=assessment_id).all()
    answer_details = []
    
    # 按维度分组统计分数
    dimension_scores = {}
    
    for ans in answers:
        question = ans.question
        dimension_name = question.dimension.name
        
        answer_details.append({
            'question_id': ans.question_id,
            'question_content': question.content,
            'question_type': question.question_type,
            'dimension_id': question.dimension_id,
            'dimension_name': dimension_name,
            'score': ans.score,
            'text_answer': ans.text_answer,
            'answered_at': ans.created_at.strftime('%Y-%m-%d %H:%M:%S')
        })
        
        # 统计维度分数（只计算量表题）
        if ans.score is not None:
            if dimension_name not in dimension_scores:
                dimension_scores[dimension_name] = {'sum': 0, 'count': 0}
            dimension_scores[dimension_name]['sum'] += ans.score
            dimension_scores[dimension_name]['count'] += 1
    
    # 计算各维度平均分
    for dim_name, scores in dimension_scores.items():
        dimension_scores[dim_name] = scores['sum'] / scores['count']
    
    # 构建评估报告
    report = {
        'assessment_id': assessment.id,
        'start_time': assessment.start_time.strftime('%Y-%m-%d %H:%M:%S'),
        'end_time': assessment.end_time.strftime('%Y-%m-%d %H:%M:%S') if assessment.end_time else None,
        'is_completed': assessment.is_completed,
        'total_score': assessment.total_score,
        'dimension_scores': dimension_scores,
        'answers': answer_details
    }
    
    return jsonify(report), 200

# 获取指定用户的评估历史（仅教员和管理员可见）
@assessment.route('/users/<int:user_id>/history', methods=['GET'])
@login_required
def get_user_assessment_history(user_id):
    # 只有教员和管理员可以查看其他用户的评估历史
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    assessments = Assessment.query.filter_by(user_id=user_id).order_by(Assessment.start_time.desc()).all()
    result = []
    
    for assess in assessments:
        result.append({
            'id': assess.id,
            'start_time': assess.start_time.strftime('%Y-%m-%d %H:%M:%S'),
            'end_time': assess.end_time.strftime('%Y-%m-%d %H:%M:%S') if assess.end_time else None,
            'is_completed': assess.is_completed,
            'total_score': assess.total_score
        })
    
    return jsonify(result), 200

# 创建360°同行评估
@assessment.route('/peer-assessment/create', methods=['POST'])
@login_required
def create_peer_assessment():
    """
    创建360°同行评估（仅教员和管理员可见）
    """
    # 只有教员和管理员可以创建同行评估
    if not current_user.has_role('instructor') and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取请求数据
    data = request.get_json()
    assessment_id = data.get('assessment_id')
    assessor_ids = data.get('assessor_ids')  # 评估人ID列表
    assesse_id = data.get('assesse_id')  # 被评估人ID
    
    if not all([assessment_id, assessor_ids, assesse_id]):
        return jsonify({'message': '缺少必要字段'}), 400
    
    # 检查评估是否存在
    assessment = Assessment.query.get_or_404(assessment_id)
    
    # 检查被评估人是否存在
    from app.models import User
    assesse = User.query.get_or_404(assesse_id)
    
    # 为每个评估人创建同行评估记录
    created_count = 0
    for assessor_id in assessor_ids:
        # 检查评估人是否存在
        assessor = User.query.get(assessor_id)
        if not assessor:
            continue
        
        # 检查是否已存在该评估的同行评估记录
        existing_assessment = PeerAssessment.query.filter_by(
            assessment_id=assessment_id,
            assessor_id=assessor_id,
            assesse_id=assesse_id
        ).first()
        
        if existing_assessment:
            continue
        
        # 创建新的同行评估记录
        peer_assessment = PeerAssessment(
            assessment_id=assessment_id,
            assessor_id=assessor_id,
            assesse_id=assesse_id
        )
        
        db.session.add(peer_assessment)
        created_count += 1
    
    try:
        db.session.commit()
        return jsonify({
            'message': '同行评估创建成功',
            'created_count': created_count
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'创建同行评估失败: {str(e)}'}), 500

# 获取用户需要完成的同行评估
@assessment.route('/peer-assessment/pending', methods=['GET'])
@login_required
def get_pending_peer_assessments():
    """
    获取当前用户需要完成的同行评估
    """
    # 获取所有需要当前用户完成的同行评估
    peer_assessments = PeerAssessment.query.filter_by(
        assessor_id=current_user.id,
        is_completed=False
    ).all()
    
    result = []
    for pa in peer_assessments:
        # 获取被评估人信息
        from app.models import User
        assesse = User.query.get(pa.assesse_id)
        
        result.append({
            'id': pa.id,
            'assessment_id': pa.assessment_id,
            'assesse_id': pa.assesse_id,
            'assesse_name': assesse.full_name if assesse else '未知',
            'assesse_department': assesse.department if assesse else '',
            'created_at': pa.created_at.strftime('%Y-%m-%d %H:%M:%S')
        })
    
    return jsonify(result), 200

# 提交同行评估答案
@assessment.route('/peer-assessment/<int:peer_assessment_id>/submit', methods=['POST'])
@login_required
def submit_peer_assessment(peer_assessment_id):
    """
    提交同行评估答案
    """
    # 获取同行评估记录
    peer_assessment = PeerAssessment.query.get_or_404(peer_assessment_id)
    
    # 检查是否是当前用户需要完成的评估
    if peer_assessment.assessor_id != current_user.id:
        return jsonify({'message': '无权访问此同行评估'}), 403
    
    # 检查是否已经完成
    if peer_assessment.is_completed:
        return jsonify({'message': '同行评估已完成'}), 400
    
    # 获取请求数据
    data = request.get_json()
    answers = data.get('answers', [])
    
    if not answers:
        return jsonify({'message': '缺少答案数据'}), 400
    
    # 提交答案
    total_score = 0
    score_count = 0
    
    for answer_data in answers:
        question_id = answer_data.get('question_id')
        score = answer_data.get('score')
        text_answer = answer_data.get('text_answer', '')
        
        if not question_id:
            continue
        
        # 检查问题是否存在
        question = Question.query.get(question_id)
        if not question:
            continue
        
        # 创建同行评估答案
        peer_answer = PeerAssessmentAnswer(
            peer_assessment_id=peer_assessment_id,
            question_id=question_id,
            score=score,
            text_answer=text_answer
        )
        
        db.session.add(peer_answer)
        
        # 计算总分
        if score is not None:
            total_score += score
            score_count += 1
    
    # 更新同行评估状态
    peer_assessment.is_completed = True
    peer_assessment.completed_at = datetime.utcnow()
    
    if score_count > 0:
        peer_assessment.overall_score = total_score / score_count
    
    try:
        db.session.commit()
        return jsonify({
            'message': '同行评估提交成功',
            'peer_assessment_id': peer_assessment_id,
            'overall_score': peer_assessment.overall_score
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'提交同行评估失败: {str(e)}'}), 500

# 获取同行评估结果
@assessment.route('/peer-assessment/<int:assessment_id>/results', methods=['GET'])
@login_required
def get_peer_assessment_results(assessment_id):
    """
    获取指定评估的同行评估结果
    """
    # 获取评估
    assessment = Assessment.query.get_or_404(assessment_id)
    
    # 检查权限：只有被评估人、教员和管理员可以查看
    if (not current_user.has_role('instructor') and not current_user.has_role('admin')) and \
       assessment.user_id != current_user.id:
        return jsonify({'message': '权限不足'}), 403
    
    # 获取所有同行评估记录
    peer_assessments = PeerAssessment.query.filter_by(
        assessment_id=assessment_id,
        is_completed=True
    ).all()
    
    result = {
        'assessment_id': assessment_id,
        'peer_assessments': [],
        'average_score': 0
    }
    
    total_score = 0
    completed_count = 0
    
    for pa in peer_assessments:
        # 获取评估人信息
        from app.models import User
        assessor = User.query.get(pa.assessor_id)
        
        # 获取同行评估答案
        peer_answers = PeerAssessmentAnswer.query.filter_by(
            peer_assessment_id=pa.id
        ).all()
        
        answers = []
        for answer in peer_answers:
            question = Question.query.get(answer.question_id)
            answers.append({
                'question_id': answer.question_id,
                'question_content': question.content if question else '',
                'score': answer.score,
                'text_answer': answer.text_answer
            })
        
        result['peer_assessments'].append({
            'id': pa.id,
            'assessor_id': pa.assessor_id,
            'assessor_name': assessor.full_name if assessor else '未知',
            'assessor_department': assessor.department if assessor else '',
            'overall_score': pa.overall_score,
            'completed_at': pa.completed_at.strftime('%Y-%m-%d %H:%M:%S'),
            'answers': answers
        })
        
        if pa.overall_score is not None:
            total_score += pa.overall_score
            completed_count += 1
    
    # 计算平均分数
    if completed_count > 0:
        result['average_score'] = total_score / completed_count
    
    return jsonify(result), 200

# 生成综合评估报告
@assessment.route('/<int:assessment_id>/generate-report', methods=['POST'])
@login_required
def generate_comprehensive_report(assessment_id):
    """
    生成综合评估报告（包括自评、同行评估和AI分析）
    """
    # 获取评估
    assessment = Assessment.query.get_or_404(assessment_id)
    
    # 检查权限：只有被评估人、教员和管理员可以生成报告
    if (not current_user.has_role('instructor') and not current_user.has_role('admin')) and \
       assessment.user_id != current_user.id:
        return jsonify({'message': '权限不足'}), 403
    
    # 获取自评数据
    self_answers = Answer.query.filter_by(assessment_id=assessment_id).all()
    
    # 获取同行评估数据
    peer_assessments = PeerAssessment.query.filter_by(
        assessment_id=assessment_id,
        is_completed=True
    ).all()
    
    # 计算各维度得分
    dimension_scores = {}
    
    # 处理自评维度得分
    for answer in self_answers:
        if answer.score is not None:
            question = answer.question
            dimension_name = question.dimension.name
            
            if dimension_name not in dimension_scores:
                dimension_scores[dimension_name] = {
                    'self_score': 0,
                    'self_count': 0,
                    'peer_score': 0,
                    'peer_count': 0
                }
            
            dimension_scores[dimension_name]['self_score'] += answer.score
            dimension_scores[dimension_name]['self_count'] += 1
    
    # 处理同行评估维度得分
    for pa in peer_assessments:
        peer_answers = PeerAssessmentAnswer.query.filter_by(
            peer_assessment_id=pa.id
        ).all()
        
        for answer in peer_answers:
            if answer.score is not None:
                question = Question.query.get(answer.question_id)
                if question:
                    dimension_name = question.dimension.name
                    
                    if dimension_name not in dimension_scores:
                        dimension_scores[dimension_name] = {
                            'self_score': 0,
                            'self_count': 0,
                            'peer_score': 0,
                            'peer_count': 0
                        }
                    
                    dimension_scores[dimension_name]['peer_score'] += answer.score
                    dimension_scores[dimension_name]['peer_count'] += 1
    
    # 计算各维度平均分
    for dim_name, scores in dimension_scores.items():
        self_avg = scores['self_score'] / scores['self_count'] if scores['self_count'] > 0 else 0
        peer_avg = scores['peer_score'] / scores['peer_count'] if scores['peer_count'] > 0 else 0
        
        # 综合得分：自评占60%，同行评估占40%
        comprehensive_score = self_avg * 0.6 + peer_avg * 0.4
        
        dimension_scores[dim_name] = {
            'self_score': self_avg,
            'peer_score': peer_avg,
            'comprehensive_score': comprehensive_score
        }
    
    # 生成AI分析和建议
    ai_analysis = "基于您的评估结果，我们发现您在某些维度上表现出色，同时也存在一些需要改进的地方。建议您针对薄弱环节进行有针对性的训练。"
    suggestions = [
        {
            'title': '领导力提升建议',
            'description': '根据您的评估结果，建议您参加相关的领导力培训课程，提升自己的领导能力。'
        }
    ]
    
    # 保存维度得分
    for dim_name, scores in dimension_scores.items():
        dimension = Dimension.query.filter_by(name=dim_name).first()
        if dimension:
            # 检查是否已存在该维度得分
            existing_score = DimensionScore.query.filter_by(
                assessment_id=assessment_id,
                dimension_id=dimension.id
            ).first()
            
            if existing_score:
                # 更新现有得分
                existing_score.score = scores['comprehensive_score']
                existing_score.analysis = f"自评得分：{scores['self_score']:.2f}，同行评估得分：{scores['peer_score']:.2f}"
            else:
                # 创建新的维度得分
                new_score = DimensionScore(
                    assessment_id=assessment_id,
                    dimension_id=dimension.id,
                    score=scores['comprehensive_score'],
                    analysis=f"自评得分：{scores['self_score']:.2f}，同行评估得分：{scores['peer_score']:.2f}"
                )
                db.session.add(new_score)
    
    # 保存AI分析结果
    assessment.ai_analysis = ai_analysis
    
    # 保存建议
    for suggestion_data in suggestions:
        suggestion = Suggestion(
            assessment_id=assessment_id,
            title=suggestion_data['title'],
            description=suggestion_data['description']
        )
        db.session.add(suggestion)
    
    try:
        db.session.commit()
        
        # 构建综合评估报告
        report = {
            'assessment_id': assessment_id,
            'user_id': assessment.user_id,
            'total_score': assessment.total_score,
            'dimension_scores': dimension_scores,
            'ai_analysis': ai_analysis,
            'suggestions': suggestions,
            'peer_assessment_count': len(peer_assessments),
            'generated_at': datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')
        }
        
        return jsonify(report), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'生成报告失败: {str(e)}'}), 500