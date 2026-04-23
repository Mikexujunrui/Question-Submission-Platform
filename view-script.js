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
        loadQuestionsFromFolder().then(allQuestions => {
            // 显示所有题目
            displayQuestions(allQuestions);
        });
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
        const sortedQuestions = [...questions].sort((a, b) => (b.timestamp || b.data?.timestamp || 0) - (a.timestamp || a.data?.timestamp || 0));

        sortedQuestions.forEach((fileData, index) => {
            // 为每个文件创建容器
            const fileCard = document.createElement('div');
            fileCard.className = 'question-card';

            const fileHeader = document.createElement('div');
            fileHeader.className = 'question-id';

            // 确保正确访问文件信息
            const fileName = fileData.originalFileName || fileData.filename || `${fileData.capability || 'unknown'}_${fileData.domain || 'unknown'}_${Date.now()}.yaml`;
            const submittedTime = fileData.submittedTime || new Date(fileData.timestamp || Date.now()).toLocaleString('zh-CN');

            fileHeader.textContent = `文件: ${fileName} (提交时间: ${submittedTime})`;
            fileCard.appendChild(fileHeader);

            // 正确处理题目数据
            const questionsToDisplay = fileData.questions || (fileData.data ? fileData.data.questions : []);

            if (!questionsToDisplay || questionsToDisplay.length === 0) {
                const noQuestionsMsg = document.createElement('div');
                noQuestionsMsg.className = 'question-content';
                noQuestionsMsg.textContent = '该文件中没有有效的题目数据';
                fileCard.appendChild(noQuestionsMsg);
            } else {
                // 为文件中的每个题目创建卡片
                questionsToDisplay.forEach((question, qIndex) => {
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
                    tagsDetail.innerHTML = `<strong>标签:</strong> ${question.tags?.join(', ') || '无'}`;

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

                        // 根据数据结构生成YAML内容
                        let singleQuestionData;
                        if (fileData.data) {
                            // 如果原始数据包含在 .data 属性中
                            singleQuestionData = JSON.parse(JSON.stringify(fileData.data));
                            singleQuestionData.questions = [question];
                        } else {
                            // 否则直接使用 fileData
                            singleQuestionData = JSON.parse(JSON.stringify(fileData));
                            singleQuestionData.questions = [question];
                        }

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
            }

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
        loadQuestionsFromFolder().then(allQuestions => {
            // 过滤题目
            const filteredQuestions = allQuestions.filter(fileData => {
                // 确定能力和领域值
                const capability = fileData.capability || (fileData.data ? fileData.data.capability : null);
                const domain = fileData.domain || (fileData.data ? fileData.data.domain : null);

                const matchesCapability = !selectedCapability || capability === selectedCapability;
                const matchesDomain = !selectedDomain || domain === selectedDomain;

                // 检查文件中是否有匹配的题目
                const questionsToSearch = fileData.questions || (fileData.data ? fileData.data.questions : []);

                if (!questionsToSearch || questionsToSearch.length === 0) {
                    // 如果没有题目，检查文件级搜索词匹配
                    const matchesSearch = !searchTerm ||
                        (fileData.originalFileName && fileData.originalFileName.toLowerCase().includes(searchTerm)) ||
                        (fileData.filename && fileData.filename.toLowerCase().includes(searchTerm)) ||
                        (capability && capability.toLowerCase().includes(searchTerm)) ||
                        (domain && domain.toLowerCase().includes(searchTerm));

                    return matchesCapability && matchesDomain && matchesSearch;
                }

                const hasMatchingQuestion = questionsToSearch.some(question => {
                    const matchesSearch =
                        !searchTerm ||
                        question.id.toLowerCase().includes(searchTerm) ||
                        question.intent.toLowerCase().includes(searchTerm) ||
                        question.human_prompt_seed.toLowerCase().includes(searchTerm) ||
                        question.tags?.some(tag => tag.toLowerCase().includes(searchTerm)) ||
                        capability?.toLowerCase().includes(searchTerm) ||
                        domain?.toLowerCase().includes(searchTerm);

                    return matchesSearch;
                });

                return matchesCapability && matchesDomain && hasMatchingQuestion;
            });

            // 显示过滤后的题目
            displayQuestions(filteredQuestions);
        });
    }

    // 定期刷新数据（例如，每分钟）
    setInterval(async () => {
        // 检查是否有新的提交
        const currentCount = questionsList.children.length;
        // 等待一小段时间以确保数据写入完成
        await new Promise(resolve => setTimeout(resolve, 100));
        loadQuestionsFromFolder().then(newQuestions => {
            if (newQuestions.length !== currentCount) {
                loadAndDisplayQuestions();  // 重新加载数据
            }
        });
    }, 60000); // 每分钟检查一次
});