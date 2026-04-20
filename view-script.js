// 查看界面的专用逻辑
document.addEventListener('DOMContentLoaded', function() {
    // 获取DOM元素
    const searchBox = document.getElementById('search-box');
    const filterCapability = document.getElementById('filter-capability');
    const filterDomain = document.getElementById('filter-domain');
    const questionsList = document.getElementById('questions-list');
    const noResults = document.getElementById('no-results');

    // 初始化页面
    loadAndDisplayQuestions();

    // 添加事件监听器
    searchBox.addEventListener('input', filterQuestions);
    filterCapability.addEventListener('change', filterQuestions);
    filterDomain.addEventListener('change', filterQuestions);

    // 加载并显示题目
    function loadAndDisplayQuestions() {
        // 清空当前内容
        questionsList.innerHTML = '';

        // 获取所有已提交的题目
        const allQuestions = loadQuestionsFromFolder();

        // 显示所有题目
        displayQuestions(allQuestions);
    }

    // 显示题目列表
    function displayQuestions(questions) {
        questionsList.innerHTML = '';

        if (questions.length === 0) {
            const emptyMessage = document.createElement('div');
            emptyMessage.style.textAlign = 'center';
            emptyMessage.style.padding = '20px';
            emptyMessage.textContent = '暂无已提交的题目，请先前往提交界面添加题目。';
            questionsList.appendChild(emptyMessage);
            noResults.style.display = 'none';
            return;
        }

        // 按照提交时间倒序排列
        const sortedQuestions = [...questions].sort((a, b) => b.data.timestamp - a.data.timestamp);

        sortedQuestions.forEach((fileData, index) => {
            // 为每个文件创建容器
            const fileCard = document.createElement('div');
            fileCard.className = 'question-card';

            const fileHeader = document.createElement('div');
            fileHeader.className = 'question-id';
            fileHeader.textContent = `文件: ${fileData.originalFileName} (提交时间: ${fileData.submittedTime})`;
            fileCard.appendChild(fileHeader);

            // 为文件中的每个题目创建卡片
            fileData.data.questions.forEach((question, qIndex) => {
                const questionCard = document.createElement('div');
                questionCard.className = 'question-card';

                const questionId = document.createElement('div');
                questionId.className = 'question-id';
                questionId.textContent = `题目 ${qIndex + 1}: ${question.id}`;
                questionCard.appendChild(questionId);

                const detailsDiv = document.createElement('div');
                detailsDiv.className = 'question-details';

                const capabilityDetail = document.createElement('div');
                capabilityDetail.className = 'question-detail';
                capabilityDetail.innerHTML = `<strong>能力分类:</strong> ${question.capability}`;

                const domainDetail = document.createElement('div');
                domainDetail.className = 'question-detail';
                domainDetail.innerHTML = `<strong>领域分类:</strong> ${question.domain}`;

                const intentDetail = document.createElement('div');
                intentDetail.className = 'question-detail';
                intentDetail.innerHTML = `<strong>题目意图:</strong> ${question.intent}`;

                const tagsDetail = document.createElement('div');
                tagsDetail.className = 'question-detail';
                tagsDetail.innerHTML = `<strong>标签:</strong> ${question.tags.join(', ')}`;

                detailsDiv.appendChild(capabilityDetail);
                detailsDiv.appendChild(domainDetail);
                detailsDiv.appendChild(intentDetail);
                detailsDiv.appendChild(tagsDetail);

                questionCard.appendChild(detailsDiv);

                // 添加展开按钮以显示完整内容
                const expandBtn = document.createElement('button');
                expandBtn.className = 'btn btn-secondary';
                expandBtn.textContent = '查看完整内容';
                expandBtn.style.marginTop = '10px';

                expandBtn.addEventListener('click', function() {
                    // 创建完整内容显示区域
                    const fullContentDiv = document.createElement('div');
                    fullContentDiv.className = 'question-content';

                    // 生成该题目的YAML内容
                    const singleQuestionData = JSON.parse(JSON.stringify(fileData.data)); // 深拷贝
                    singleQuestionData.questions = [question]; // 只保留当前题目

                    fullContentDiv.textContent = toYAML(singleQuestionData);

                    // 切换显示状态
                    if (fullContentDiv.parentNode && fullContentDiv.parentNode === questionCard) {
                        fullContentDiv.remove();
                        expandBtn.textContent = '查看完整内容';
                    } else {
                        // 关闭其他已展开的内容
                        const existingFullContent = questionCard.querySelector('.question-content');
                        if (existingFullContent) {
                            existingFullContent.remove();
                            expandBtn.textContent = '查看完整内容';
                        } else {
                            questionCard.appendChild(fullContentDiv);
                            expandBtn.textContent = '隐藏完整内容';
                        }
                    }
                });

                questionCard.appendChild(expandBtn);
                fileCard.appendChild(questionCard);
            });

            questionsList.appendChild(fileCard);
        });

        // 如果没有题目，显示无结果消息
        if (questions.length === 0) {
            noResults.style.display = 'block';
        } else {
            noResults.style.display = 'none';
        }
    }

    // 过滤题目
    function filterQuestions() {
        const searchTerm = searchBox.value.toLowerCase();
        const selectedCapability = filterCapability.value;
        const selectedDomain = filterDomain.value;

        // 获取所有题目
        const allQuestions = loadQuestionsFromFolder();

        // 过滤题目
        const filteredQuestions = allQuestions.filter(fileData => {
            // 检查文件级别的过滤条件
            const matchesCapability = !selectedCapability || fileData.data.capability === selectedCapability;
            const matchesDomain = !selectedDomain || fileData.data.domain === selectedDomain;

            // 检查文件中是否有匹配的题目
            const hasMatchingQuestion = fileData.data.questions.some(question => {
                const matchesSearch =
                    !searchTerm ||
                    question.id.toLowerCase().includes(searchTerm) ||
                    question.intent.toLowerCase().includes(searchTerm) ||
                    question.human_prompt_seed.toLowerCase().includes(searchTerm) ||
                    question.tags.some(tag => tag.toLowerCase().includes(searchTerm)) ||
                    fileData.data.capability.toLowerCase().includes(searchTerm) ||
                    fileData.data.domain.toLowerCase().includes(searchTerm);

                return matchesSearch;
            });

            return matchesCapability && matchesDomain && hasMatchingQuestion;
        });

        // 显示过滤后的题目
        displayQuestions(filteredQuestions);
    }

    // 定期刷新数据（例如，每分钟）
    setInterval(() => {
        // 检查是否有新的提交
        const currentCount = questionsList.children.length;
        const newQuestions = loadQuestionsFromFolder();

        if (newQuestions.length !== currentCount) {
            loadAndDisplayQuestions();  // 重新加载数据
        }
    }, 60000); // 每分钟检查一次
});