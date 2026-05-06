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
                    oss_url: dfEl.querySelector('.data-file-oss-url').value || '',
                    description: dfEl.querySelector('.data-file-description').value
                };

                // 只有当至少有一个字段不为空时才添加
                if (dataFile.key || dataFile.path || dataFile.description) {
                    // 如果oss_url为空则设置为空字符串
                    if (!dataFile.oss_url) dataFile.oss_url = '';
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

            // 收集预算约束
            const budgetElements = questionEl.querySelectorAll('.budget-constraints-container .sub-item');
            budgetElements.forEach(bEl => {
                const budgetKey = bEl.querySelector('.budget-key').value;
                const maxValue = parseFloat(bEl.querySelector('.budget-max').value);

                if (budgetKey && !isNaN(maxValue)) {
                    // 预算约束通常是作为一个特殊的参考答案添加的
                    const budgetConstraint = {
                        key: budgetKey,
                        value: {
                            max: maxValue
                        }
                    };

                    // 如果有单位值，也添加到value中
                    const unitValue = bEl.querySelector('.budget-unit').value;
                    if (unitValue) {
                        budgetConstraint.value.unit = unitValue;
                    }

                    question.reference_answers.push(budgetConstraint);
                }
            });

            // 只有当ID不为空时才添加题目
            if (question.id) {
                questions.push(question);
            }
        });

        // 构建符合题库格式的数据结构
        const formattedData = {
            version: version,
            capability: capability,
            domain: domain,
            questions: questions
        };

        return formattedData;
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
        const addBudgetConstraintBtn = newQuestion.querySelector('.add-budget-constraint');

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

        addBudgetConstraintBtn.addEventListener('click', function() {
            addBudgetConstraint(this.closest('.question-item'));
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

    // 为题目添加预算约束项
    function addBudgetConstraint(questionItem) {
        const template = document.getElementById('budget-constraint-template');
        const newBudgetConstraint = template.content.cloneNode(true);

        const container = questionItem.querySelector('.budget-constraints-container');
        const budgetConstraintItem = newBudgetConstraint.querySelector('.sub-item');
        const removeBtn = newBudgetConstraint.querySelector('.remove-budget-constraint');

        removeBtn.addEventListener('click', function() {
            budgetConstraintItem.remove();
            updateYAMLPreview();
        });

        // 为新添加的输入框添加事件监听器以更新预览
        const inputs = budgetConstraintItem.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('input', updateYAMLPreview);
        });

        container.appendChild(newBudgetConstraint);
        updateYAMLPreview();
    }

    // 提交题目
    async function submitQuestions() {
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

        // 确保数据库已准备好，稍作延时以确保初始化完成
        if (!window.db) {
            console.log("等待数据库初始化...");
            await new Promise(resolve => setTimeout(resolve, 200));
        }

        // 生成YAML内容
        const yamlContent = toYAML(formData);

        // 保存到本地存储（模拟保存到"提交题库"文件夹）
        let saveSuccess;
        try {
            saveSuccess = await saveQuestionsToFile(formData);
        } catch (error) {
            console.error("保存失败:", error);
            saveSuccess = false;
        }

        if (!saveSuccess) {
            alert('保存题目时出现错误，请重试');
            return;
        }

        // 为确保数据写入完成，添加一点延迟
        await new Promise(resolve => setTimeout(resolve, 100));

        // 提示用户文件已保存到本地存储
        alert(`题目已成功提交并自动保存到本地数据库！您可以在"已保存文件"页面查看和管理您的题目。`);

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