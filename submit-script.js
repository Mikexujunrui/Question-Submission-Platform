// 提交界面的专用逻辑
document.addEventListener('DOMContentLoaded', function() {
    // 获取DOM元素
    const form = document.getElementById('question-form');
    const addQuestionBtn = document.getElementById('add-question');
    const questionsContainer = document.getElementById('questions-container');
    const yamlPreview = document.getElementById('yaml-preview');

    // 添加题目按钮事件
    addQuestionBtn.addEventListener('click', addQuestion);

    // 表单提交事件
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        submitQuestions();
    });

    // 初始化第一个题目
    if (questionsContainer.children.length === 0) {
        addQuestion();
    }

    // 更新YAML预览
    function updateYAMLPreview() {
        const formData = collectFormData();
        if (formData.questions.length > 0) {
            const yamlContent = toYAML(formData);
            yamlPreview.value = yamlContent;
        } else {
            yamlPreview.value = '';
        }
    }

    // 收集表单数据
    function collectFormData() {
        const version = document.getElementById('version').value;
        const capability = document.getElementById('capability').value;
        const domain = document.getElementById('domain').value;

        const questions = [];
        const questionElements = questionsContainer.querySelectorAll('.question-item');

        questionElements.forEach(questionEl => {
            const question = {
                id: questionEl.querySelector('.question-id').value,
                capability: capability,  // 题目的capability应该与整体保持一致
                domain: domain,         // 题目的domain应该与整体保持一致
                intent: questionEl.querySelector('.question-intent').value,
                human_prompt_seed: questionEl.querySelector('.human-prompt-seed').value,
                tags: questionEl.querySelector('.question-tags').value.split(',').map(tag => tag.trim()).filter(tag => tag),
                data_files: [],
                reference_answers: [],
                scoring_checklist: []
            };

            // 收集数据文件
            const dataFileElements = questionEl.querySelectorAll('.data-files-container .sub-item');
            dataFileElements.forEach(dfEl => {
                const dataFile = {
                    key: dfEl.querySelector('.data-file-key').value,
                    path: dfEl.querySelector('.data-file-path').value,
                    oss_url: dfEl.querySelector('.data-file-oss-url').value || undefined,
                    description: dfEl.querySelector('.data-file-description').value
                };

                // 只有当至少有一个字段不为空时才添加
                if (dataFile.key || dataFile.path || dataFile.description) {
                    if (!dataFile.oss_url) delete dataFile.oss_url; // 如果oss_url为空则删除该字段
                    question.data_files.push(dataFile);
                }
            });

            // 收集参考答案
            const refAnswerElements = questionEl.querySelectorAll('.reference-answers-container .sub-item');
            refAnswerElements.forEach(raEl => {
                const refAnswer = {
                    key: raEl.querySelector('.reference-answer-key').value,
                    value: raEl.querySelector('.reference-answer-value').value,
                    tolerance: parseFloat(raEl.querySelector('.reference-answer-tolerance').value) || undefined
                };

                // 只有当key和value都不为空时才添加
                if (refAnswer.key && refAnswer.value) {
                    if (!refAnswer.tolerance) delete refAnswer.tolerance; // 如果tolerance未定义则删除该字段
                    question.reference_answers.push(refAnswer);
                }
            });

            // 收集评分清单
            const scoringElements = questionEl.querySelectorAll('.scoring-checklist-container .sub-item');
            scoringElements.forEach(sEl => {
                const scoringItem = {
                    id: sEl.querySelector('.scoring-id').value,
                    criterion: sEl.querySelector('.scoring-criterion').value,
                    axis: sEl.querySelector('.scoring-axis').value,
                    verify: sEl.querySelector('.scoring-verify').value,
                    weight: parseFloat(sEl.querySelector('.scoring-weight').value) || undefined
                };

                // 只有当必要字段不为空时才添加
                if (scoringItem.id && scoringItem.criterion) {
                    if (!scoringItem.weight) delete scoringItem.weight; // 如果weight未定义则删除该字段
                    question.scoring_checklist.push(scoringItem);
                }
            });

            // 只有当ID不为空时才添加题目
            if (question.id) {
                questions.push(question);
            }
        });

        return {
            version,
            capability,
            domain,
            questions
        };
    }

    // 添加新题目
    function addQuestion() {
        const template = document.getElementById('question-template');
        const newQuestion = template.content.cloneNode(true);

        // 添加事件监听器到新的题目元素
        const questionItem = newQuestion.querySelector('.question-item');
        const removeBtn = newQuestion.querySelector('.remove-question');
        const addDataFileBtn = newQuestion.querySelector('.add-data-file');
        const addRefAnswerBtn = newQuestion.querySelector('.add-reference-answer');
        const addScoringItemBtn = newQuestion.querySelector('.add-scoring-item');

        removeBtn.addEventListener('click', function() {
            questionItem.remove();
            updateYAMLPreview();
        });

        addDataFileBtn.addEventListener('click', function() {
            addDataFile(this.closest('.question-item'));
        });

        addRefAnswerBtn.addEventListener('click', function() {
            addReferenceAnswer(this.closest('.question-item'));
        });

        addScoringItemBtn.addEventListener('click', function() {
            addScoringItem(this.closest('.question-item'));
        });

        questionsContainer.appendChild(newQuestion);

        // 为新添加的输入框添加事件监听器以更新预览
        const inputs = questionItem.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            input.addEventListener('input', updateYAMLPreview);
        });

        updateYAMLPreview();
    }

    // 为题目添加数据文件项
    function addDataFile(questionItem) {
        const template = document.getElementById('data-file-template');
        const newDataFile = template.content.cloneNode(true);

        const container = questionItem.querySelector('.data-files-container');
        const dataFileItem = newDataFile.querySelector('.sub-item');
        const removeBtn = newDataFile.querySelector('.remove-data-file');

        removeBtn.addEventListener('click', function() {
            dataFileItem.remove();
            updateYAMLPreview();
        });

        // 为新添加的输入框添加事件监听器以更新预览
        const inputs = dataFileItem.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('input', updateYAMLPreview);
        });

        container.appendChild(newDataFile);
        updateYAMLPreview();
    }

    // 为题目添加参考答案项
    function addReferenceAnswer(questionItem) {
        const template = document.getElementById('reference-answer-template');
        const newRefAnswer = template.content.cloneNode(true);

        const container = questionItem.querySelector('.reference-answers-container');
        const refAnswerItem = newRefAnswer.querySelector('.sub-item');
        const removeBtn = newRefAnswer.querySelector('.remove-reference-answer');

        removeBtn.addEventListener('click', function() {
            refAnswerItem.remove();
            updateYAMLPreview();
        });

        // 为新添加的输入框添加事件监听器以更新预览
        const inputs = refAnswerItem.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('input', updateYAMLPreview);
        });

        container.appendChild(newRefAnswer);
        updateYAMLPreview();
    }

    // 为题目添加评分项
    function addScoringItem(questionItem) {
        const template = document.getElementById('scoring-item-template');
        const newScoringItem = template.content.cloneNode(true);

        const container = questionItem.querySelector('.scoring-checklist-container');
        const scoringItem = newScoringItem.querySelector('.sub-item');
        const removeBtn = newScoringItem.querySelector('.remove-scoring-item');

        removeBtn.addEventListener('click', function() {
            scoringItem.remove();
            updateYAMLPreview();
        });

        // 为新添加的输入框添加事件监听器以更新预览
        const inputs = scoringItem.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            input.addEventListener('input', updateYAMLPreview);
        });

        container.appendChild(newScoringItem);
        updateYAMLPreview();
    }

    // 提交题目
    function submitQuestions() {
        const formData = collectFormData();

        // 验证必要字段
        if (!formData.version || !formData.capability || !formData.domain) {
            alert('请填写所有必填的基本信息');
            return;
        }

        if (formData.questions.length === 0) {
            alert('请至少添加一道题目');
            return;
        }

        // 验证每个题目都有必要的字段
        for (let i = 0; i < formData.questions.length; i++) {
            const question = formData.questions[i];
            if (!question.id) {
                alert(`第${i + 1}道题目缺少ID`);
                return;
            }
            if (!question.intent) {
                alert(`第${i + 1}道题目缺少题目意图`);
                return;
            }
            if (!question.human_prompt_seed) {
                alert(`第${i + 1}道题目缺少人类提示种子`);
                return;
            }
        }

        // 生成YAML内容
        const yamlContent = toYAML(formData);

        // 保存到本地存储（模拟保存到"提交题库"文件夹）
        const saveSuccess = saveQuestionsToFile(formData);
        if (!saveSuccess) {
            alert('保存题目时出现错误，请重试');
            return;
        }

        // 创建Blob对象
        const blob = new Blob([yamlContent], { type: 'application/yaml' });

        // 生成文件名
        const fileName = `${formData.capability}_${formData.domain}_${Date.now()}.yaml`;

        // 创建下载链接
        const downloadLink = document.createElement('a');
        downloadLink.href = URL.createObjectURL(blob);
        downloadLink.download = fileName;

        // 触发下载
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);

        alert(`题目已成功提交！YAML文件 "${fileName}" 已经下载，并已保存到提交题库中。`);

        // 重置表单
        questionsContainer.innerHTML = '';
        addQuestion(); // 添加一个新的空白题目
        yamlPreview.value = '';
    }

    // 为基本表单字段添加事件监听器以更新预览
    document.getElementById('version').addEventListener('input', updateYAMLPreview);
    document.getElementById('capability').addEventListener('change', updateYAMLPreview);
    document.getElementById('domain').addEventListener('change', updateYAMLPreview);
});