// 问卷设计相关功能
const Questionnaire = {
    // 创建新问卷
    createQuestionnaire: async (questionnaireData) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(questionnaireData)
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess('问卷创建成功');
                return data;
            } else {
                throw new Error(data.message || '创建问卷失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 获取问卷列表
    getQuestionnaires: async (params = {}) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            // 构建查询参数
            const queryParams = new URLSearchParams();
            if (params.page) queryParams.append('page', params.page);
            if (params.page_size) queryParams.append('page_size', params.page_size);
            if (params.search) queryParams.append('search', params.search);
            if (params.status) queryParams.append('status', params.status);
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/?${queryParams}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (response.ok) {
                return data;
            } else {
                throw new Error(data.message || '获取问卷列表失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 获取单个问卷详情
    getQuestionnaireById: async (questionnaireId) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/${questionnaireId}/`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (response.ok) {
                return data;
            } else {
                throw new Error(data.message || '获取问卷详情失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 更新问卷
    updateQuestionnaire: async (questionnaireId, questionnaireData) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/${questionnaireId}/`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(questionnaireData)
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess('问卷更新成功');
                return data;
            } else {
                throw new Error(data.message || '更新问卷失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 删除问卷
    deleteQuestionnaire: async (questionnaireId) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/${questionnaireId}/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess('问卷已删除');
                return data;
            } else {
                throw new Error(data.message || '删除问卷失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 发布问卷
    publishQuestionnaire: async (questionnaireId) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/${questionnaireId}/publish/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess('问卷已发布');
                return data;
            } else {
                throw new Error(data.message || '发布问卷失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 取消发布问卷
    unpublishQuestionnaire: async (questionnaireId) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/${questionnaireId}/unpublish/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess('问卷已取消发布');
                return data;
            } else {
                throw new Error(data.message || '取消发布问卷失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 添加题目到问卷
    addQuestionToQuestionnaire: async (questionnaireId, questionData) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/${questionnaireId}/questions/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(questionData)
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess('题目添加成功');
                return data;
            } else {
                throw new Error(data.message || '添加题目失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 从问卷中移除题目
    removeQuestionFromQuestionnaire: async (questionnaireId, questionId) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/${questionnaireId}/questions/${questionId}/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess('题目已移除');
                return data;
            } else {
                throw new Error(data.message || '移除题目失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 更新问卷中的题目顺序
    reorderQuestions: async (questionnaireId, orderedQuestionIds) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/${questionnaireId}/reorder-questions/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ question_ids: orderedQuestionIds })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess('题目顺序已更新');
                return data;
            } else {
                throw new Error(data.message || '更新题目顺序失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 克隆问卷
    cloneQuestionnaire: async (questionnaireId) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/${questionnaireId}/clone/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess('问卷克隆成功');
                return data;
            } else {
                throw new Error(data.message || '克隆问卷失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 导出问卷
    exportQuestionnaire: async (questionnaireId) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/${questionnaireId}/export/`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                // 创建下载链接
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `questionnaire_${questionnaireId}.xlsx`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                
                showSuccess('问卷导出成功');
                return true;
            } else {
                const data = await response.json();
                throw new Error(data.message || '导出问卷失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    },
    
    // 导入问卷
    importQuestionnaire: async (file) => {
        try {
            // 获取用户Token
            const token = Auth.getToken();
            
            const formData = new FormData();
            formData.append('file', file);
            
            const response = await fetch(`${API_BASE_URL}/questionnaires/import/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            const data = await response.json();
            
            if (response.ok) {
                showSuccess('问卷导入成功');
                return data;
            } else {
                throw new Error(data.message || '导入问卷失败');
            }
        } catch (error) {
            showError(error.message);
            throw error;
        }
    }
};

// 问卷预览功能
const QuestionnairePreview = {
    // 预览问卷
    previewQuestionnaire: (questionnaireId) => {
        try {
            // 打开新窗口进行预览
            const previewUrl = `${window.location.origin}/frontend/questionnaire_preview.html?id=${questionnaireId}`;
            window.open(previewUrl, '_blank', 'width=800,height=600');
            
            return true;
        } catch (error) {
            console.error('预览问卷失败:', error);
            showError('预览问卷失败');
            return false;
        }
    }
};