// 测试领导力评估平台的语音助手功能
// 这个脚本会检查语音助手的初始化和基本功能

document.addEventListener('DOMContentLoaded', function() {
    // 等待Assessment对象可用
    function waitForAssessment() {
        if (typeof window.Assessment !== 'undefined') {
            // Assessment对象已定义，继续执行测试
            initTest();
        } else {
            // Assessment对象尚未定义，等待一段时间后重试
            setTimeout(waitForAssessment, 100);
        }
    }
    
    // 初始化测试
    function initTest() {
        // 创建一个测试容器
        createTestContainer();
        addTestResult('测试容器创建完成');
        
        // 检查Assessment对象是否可用
        if (window.Assessment) {
            addTestResult('Assessment对象已加载完成');
            // 可以在这里添加更多测试逻辑
        }
    }
    
    // 创建一个测试容器
    function createTestContainer() {
        const container = document.createElement('div');
        container.id = 'voice-assistant-test';
        container.style.position = 'fixed';
        container.style.top = '20px';
        container.style.left = '20px';
        container.style.padding = '20px';
        container.style.backgroundColor = 'white';
        container.style.border = '1px solid #ddd';
        container.style.borderRadius = '8px';
        container.style.zIndex = '9999';
        container.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
        container.style.maxWidth = '400px';
        container.style.fontFamily = 'Arial, sans-serif';
        
        // 添加标题
        const title = document.createElement('h3');
        title.textContent = '语音助手测试';
        title.style.marginTop = '0';
        title.style.marginBottom = '15px';
        container.appendChild(title);
        
        // 添加测试结果区域
        const results = document.createElement('div');
        results.id = 'test-results';
        results.style.marginBottom = '15px';
        results.style.maxHeight = '200px';
        results.style.overflowY = 'auto';
        container.appendChild(results);
        
        // 添加控制按钮
        const buttonsContainer = document.createElement('div');
        buttonsContainer.style.display = 'flex';
        buttonsContainer.style.gap = '10px';
        
        const initButton = document.createElement('button');
        initButton.id = 'test-init-voice';
        initButton.textContent = '初始化语音助手';
        initButton.className = 'btn btn-primary';
        buttonsContainer.appendChild(initButton);
        
        const testReadButton = document.createElement('button');
        testReadButton.id = 'test-read-question';
        testReadButton.textContent = '测试朗读问题';
        testReadButton.className = 'btn btn-secondary';
        testReadButton.disabled = true;
        buttonsContainer.appendChild(testReadButton);
        
        const testStopButton = document.createElement('button');
        testStopButton.id = 'test-stop-voice';
        testStopButton.textContent = '停止朗读';
        testStopButton.className = 'btn btn-secondary';
        testStopButton.disabled = true;
        buttonsContainer.appendChild(testStopButton);
        
        container.appendChild(buttonsContainer);
        
        // 添加关闭按钮
        const closeButton = document.createElement('button');
        closeButton.textContent = '关闭测试';
        closeButton.className = 'btn btn-danger';
        closeButton.style.marginTop = '10px';
        closeButton.addEventListener('click', function() {
            container.remove();
        });
        container.appendChild(closeButton);
        
        document.body.appendChild(container);
    }

    // 添加测试结果日志
    function addTestResult(message, isError = false) {
        const results = document.getElementById('test-results');
        const log = document.createElement('div');
        log.style.padding = '5px 0';
        log.style.borderBottom = '1px solid #eee';
        log.style.color = isError ? 'red' : 'green';
        log.textContent = message;
        results.appendChild(log);
        results.scrollTop = results.scrollHeight;
    }

    // 创建测试容器
    createTestContainer();
    addTestResult('测试容器创建完成');

    // 检查SpeechSynthesis API是否可用
    function checkSpeechSynthesis() {
        if ('speechSynthesis' in window) {
            addTestResult('SpeechSynthesis API 可用');
            return true;
        } else {
            addTestResult('SpeechSynthesis API 不可用，浏览器不支持语音朗读功能', true);
            return false;
        }
    }

    // 检查是否存在语音助手元素
    function checkVoiceAssistantElements() {
        const voiceAssistantButton = document.getElementById('voice-assistant-button');
        const voicePanel = document.getElementById('voice-panel');
        
        let result = true;
        
        if (voiceAssistantButton) {
            addTestResult('找到语音助手按钮');
        } else {
            addTestResult('未找到语音助手按钮', true);
            result = false;
        }
        
        if (voicePanel) {
            addTestResult('找到语音助手面板');
        } else {
            addTestResult('未找到语音助手面板', true);
            result = false;
        }
        
        return result;
    }

    // 初始化测试
    let testAssessment = null;

    document.getElementById('test-init-voice').addEventListener('click', function() {
        addTestResult('开始初始化语音助手测试...');
        
        // 检查SpeechSynthesis API
        if (!checkSpeechSynthesis()) {
            return;
        }
        
        // 创建Assessment实例（如果不存在）
        if (!testAssessment) {
            try {
                // 创建一个模拟的Assessment实例进行测试
                testAssessment = new Assessment();
                addTestResult('Assessment实例创建成功');
            } catch (error) {
                addTestResult('创建Assessment实例失败: ' + error.message, true);
                return;
            }
        }
        
        // 检查语音助手元素
        if (!checkVoiceAssistantElements()) {
            addTestResult('尝试手动初始化语音助手UI...');
            try {
                if (typeof testAssessment.initVoiceUI === 'function') {
                    testAssessment.initVoiceUI();
                    addTestResult('语音助手UI初始化成功');
                    
                    // 再次检查元素
                    checkVoiceAssistantElements();
                } else {
                    addTestResult('Assessment实例中未找到initVoiceUI方法', true);
                    return;
                }
            } catch (error) {
                addTestResult('手动初始化语音助手UI失败: ' + error.message, true);
                return;
            }
        }
        
        // 启用测试按钮
        document.getElementById('test-read-question').disabled = false;
        document.getElementById('test-stop-voice').disabled = false;
        addTestResult('语音助手初始化测试完成，可以开始测试功能');
    });

    // 测试朗读问题功能
    document.getElementById('test-read-question').addEventListener('click', function() {
        if (!testAssessment) {
            addTestResult('请先初始化语音助手', true);
            return;
        }
        
        try {
            // 检查是否有readCurrentQuestion方法
            if (typeof testAssessment.readCurrentQuestion === 'function') {
                // 调用朗读功能
                testAssessment.readCurrentQuestion();
                addTestResult('调用readCurrentQuestion方法，尝试朗读当前问题');
            } else {
                // 手动创建一个简单的问题并朗读
                addTestResult('Assessment实例中未找到readCurrentQuestion方法，尝试直接使用SpeechSynthesis API朗读文本');
                
                const utterance = new SpeechSynthesisUtterance('这是一段测试文本，用于验证语音朗读功能是否正常工作。');
                utterance.lang = 'zh-CN';
                speechSynthesis.speak(utterance);
                addTestResult('使用SpeechSynthesis API朗读测试文本');
            }
        } catch (error) {
            addTestResult('测试朗读功能失败: ' + error.message, true);
        }
    });

    // 测试停止朗读功能
    document.getElementById('test-stop-voice').addEventListener('click', function() {
        try {
            // 检查是否有stopVoice方法
            if (testAssessment && typeof testAssessment.stopVoice === 'function') {
                testAssessment.stopVoice();
                addTestResult('调用stopVoice方法，停止朗读');
            } else {
                // 直接使用SpeechSynthesis API停止朗读
                speechSynthesis.cancel();
                addTestResult('使用SpeechSynthesis API停止朗读');
            }
        } catch (error) {
            addTestResult('测试停止朗读功能失败: ' + error.message, true);
        }
    });

    // 额外的系统检查
    function runSystemChecks() {
        addTestResult('正在进行系统检查...');
        
        // 检查浏览器兼容性
        const isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor);
        const isFirefox = /Firefox/.test(navigator.userAgent);
        const isSafari = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
        const isEdge = /Edge/.test(navigator.userAgent);
        
        let browser = '未知浏览器';
        if (isChrome) browser = 'Chrome';
        else if (isFirefox) browser = 'Firefox';
        else if (isSafari) browser = 'Safari';
        else if (isEdge) browser = 'Edge';
        
        addTestResult(`浏览器: ${browser}`);
        addTestResult(`浏览器版本: ${navigator.userAgent}`);
        
        // 检查语音合成的可用语音
        if ('speechSynthesis' in window) {
            speechSynthesis.onvoiceschanged = function() {
                const voices = speechSynthesis.getVoices();
                const chineseVoices = voices.filter(voice => 
                    voice.lang.includes('zh') || 
                    voice.name.includes('Chinese') || 
                    voice.name.includes('中文')
                );
                
                addTestResult(`找到 ${chineseVoices.length} 个中文语音合成引擎`);
                chineseVoices.forEach((voice, index) => {
                    addTestResult(`${index + 1}. ${voice.name} (${voice.lang})`);
                });
            };
            
            // 触发语音列表加载
            speechSynthesis.getVoices();
        }
        
        addTestResult('系统检查完成');
    }

    // 运行系统检查
    runSystemChecks();
    
    // 开始等待Assessment对象可用
    waitForAssessment();
});