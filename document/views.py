from flask import request, jsonify, send_file, current_app
from flask_login import login_required, current_user
from app import db
from app.models import Document, DocumentTag
from datetime import datetime
import os
import uuid
import PyPDF2
from docx import Document as DocxDocument
import io
from app.document import document

# 确保上传目录存在
UPLOAD_FOLDER = 'uploads/documents'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

# 上传文档
@document.route('/upload', methods=['POST'])
@login_required
def upload_document():
    # 检查是否有文件上传
    if 'file' not in request.files:
        return jsonify({'message': '没有文件上传'}), 400
    
    file = request.files['file']
    
    # 检查文件名是否为空
    if file.filename == '':
        return jsonify({'message': '文件名不能为空'}), 400
    
    # 检查文件类型
    allowed_extensions = {'pdf', 'doc', 'docx', 'xls', 'xlsx'}
    file_ext = file.filename.rsplit('.', 1)[1].lower() if '.' in file.filename else ''
    if file_ext not in allowed_extensions:
        return jsonify({'message': '不支持的文件格式'}), 400
    
    # 获取其他表单数据
    document_type = request.form.get('type', 'case')  # case, standard, question
    title = request.form.get('title', file.filename)
    description = request.form.get('description', '')
    tags = request.form.getlist('tags[]') or []
    
    # 生成唯一文件名
    unique_filename = f"{uuid.uuid4().hex}.{file_ext}"
    file_path = os.path.join(UPLOAD_FOLDER, unique_filename)
    
    # 保存文件
    file.save(file_path)
    
    # 创建文档记录
    new_document = Document(
        title=title,
        description=description,
        file_path=file_path,
        file_name=file.filename,
        file_type=file_ext,
        document_type=document_type,
        uploader_id=current_user.id,
        uploaded_at=datetime.utcnow()
    )
    
    try:
        db.session.add(new_document)
        db.session.flush()  # 获取新文档的ID
        
        # 添加标签
        for tag_name in tags:
            tag = DocumentTag(name=tag_name, document_id=new_document.id)
            db.session.add(tag)
        
        db.session.commit()
        return jsonify({'message': '文档上传成功', 'document_id': new_document.id}), 201
    except Exception as e:
        db.session.rollback()
        # 删除已保存的文件
        if os.path.exists(file_path):
            os.remove(file_path)
        return jsonify({'message': f'文档上传失败: {str(e)}'}), 500

# 获取文档列表
@document.route('/list', methods=['GET'])
@login_required
def get_documents():
    # 获取查询参数
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    document_type = request.args.get('type')
    search = request.args.get('search', '')
    tag = request.args.get('tag', '')
    
    # 构建查询
    query = Document.query
    
    # 根据类型筛选
    if document_type:
        query = query.filter_by(document_type=document_type)
    
    # 根据关键词搜索
    if search:
        query = query.filter(Document.title.like(f'%{search}%') | Document.description.like(f'%{search}%'))
    
    # 根据标签筛选
    if tag:
        query = query.join(DocumentTag).filter(DocumentTag.name == tag)
    
    # 分页查询
    pagination = query.order_by(Document.uploaded_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
    documents = pagination.items
    
    # 构建响应
    result = {
        'documents': [],
        'total': pagination.total,
        'pages': pagination.pages,
        'current_page': pagination.page
    }
    
    for doc in documents:
        # 获取标签
        doc_tags = [tag.name for tag in doc.tags]
        
        result['documents'].append({
            'id': doc.id,
            'title': doc.title,
            'description': doc.description,
            'file_name': doc.file_name,
            'file_type': doc.file_type,
            'document_type': doc.document_type,
            'uploaded_at': doc.uploaded_at.strftime('%Y-%m-%d %H:%M:%S'),
            'uploader_name': doc.uploader.full_name if doc.uploader else '未知',
            'tags': doc_tags
        })
    
    return jsonify(result), 200

# 获取文档详情
@document.route('/<int:document_id>', methods=['GET'])
@login_required
def get_document_detail(document_id):
    # 获取文档
    doc = Document.query.get_or_404(document_id)
    
    # 获取标签
    doc_tags = [tag.name for tag in doc.tags]
    
    # 构建响应
    result = {
        'id': doc.id,
        'title': doc.title,
        'description': doc.description,
        'file_name': doc.file_name,
        'file_type': doc.file_type,
        'document_type': doc.document_type,
        'file_path': doc.file_path,
        'uploaded_at': doc.uploaded_at.strftime('%Y-%m-%d %H:%M:%S'),
        'uploader_id': doc.uploader_id,
        'uploader_name': doc.uploader.full_name if doc.uploader else '未知',
        'ai_keywords': doc.ai_keywords,
        'ai_summary': doc.ai_summary,
        'tags': doc_tags
    }
    
    return jsonify(result), 200

# 下载文档
@document.route('/<int:document_id>/download', methods=['GET'])
@login_required
def download_document(document_id):
    # 获取文档
    doc = Document.query.get_or_404(document_id)
    
    # 检查文件是否存在
    if not os.path.exists(doc.file_path):
        return jsonify({'message': '文件不存在'}), 404
    
    # 发送文件
    return send_file(
        doc.file_path,
        as_attachment=True,
        download_name=doc.file_name
    )

# 更新文档信息
@document.route('/<int:document_id>', methods=['PUT'])
@login_required
def update_document(document_id):
    # 获取文档
    doc = Document.query.get_or_404(document_id)
    
    # 检查权限（只有上传者和管理员可以更新）
    if current_user.id != doc.uploader_id and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 获取请求数据
    data = request.get_json()
    
    # 更新文档信息
    if 'title' in data:
        doc.title = data['title']
    if 'description' in data:
        doc.description = data['description']
    if 'document_type' in data:
        doc.document_type = data['document_type']
    
    # 更新标签
    if 'tags' in data:
        # 删除旧标签
        DocumentTag.query.filter_by(document_id=document_id).delete()
        # 添加新标签
        for tag_name in data['tags']:
            tag = DocumentTag(name=tag_name, document_id=document_id)
            db.session.add(tag)
    
    try:
        db.session.commit()
        return jsonify({'message': '文档信息更新成功'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'文档信息更新失败: {str(e)}'}), 500

# 删除文档
@document.route('/<int:document_id>', methods=['DELETE'])
@login_required
def delete_document(document_id):
    # 获取文档
    doc = Document.query.get_or_404(document_id)
    
    # 检查权限（只有上传者和管理员可以删除）
    if current_user.id != doc.uploader_id and not current_user.has_role('admin'):
        return jsonify({'message': '权限不足'}), 403
    
    # 保存文件路径以便删除
    file_path = doc.file_path
    
    try:
        # 删除文档记录
        db.session.delete(doc)
        db.session.commit()
        
        # 删除文件
        if os.path.exists(file_path):
            os.remove(file_path)
        
        return jsonify({'message': '文档删除成功'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'文档删除失败: {str(e)}'}), 500

# 获取文档标签列表
@document.route('/tags', methods=['GET'])
@login_required
def get_tags():
    # 获取所有标签
    tags = db.session.query(DocumentTag.name).distinct().all()
    
    # 构建响应
    result = [tag[0] for tag in tags]
    
    return jsonify(result), 200

# 获取文档分类统计
@document.route('/stats', methods=['GET'])
@login_required
def get_document_stats():
    # 获取按类型统计的数据
    type_stats = db.session.query(
        Document.document_type,
        db.func.count(Document.id).label('count')
    ).group_by(Document.document_type).all()
    
    # 获取热门标签
    popular_tags = db.session.query(
        DocumentTag.name,
        db.func.count(DocumentTag.id).label('count')
    ).group_by(DocumentTag.name).order_by(db.func.count(DocumentTag.id).desc()).limit(10).all()
    
    # 构建响应
    result = {
        'type_stats': [{'type': stat[0], 'count': stat[1]} for stat in type_stats],
        'popular_tags': [{'tag': tag[0], 'count': tag[1]} for tag in popular_tags]
    }
    
    return jsonify(result), 200