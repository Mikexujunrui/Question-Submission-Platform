// 通用辅助函数

// 将对象转换为YAML格式（简化版）
function objectToYAML(obj, indent = 0) {
    const indentStr = '  '.repeat(indent);
    let yaml = '';

    for (const [key, value] of Object.entries(obj)) {
        yaml += `${indentStr}${key}: `;

        if (value === null || value === undefined) {
            yaml += 'null\n';
        } else if (typeof value === 'string') {
            // 如果字符串包含换行符，则使用块文字标量
            if (value.includes('\n')) {
                yaml += '|\n' + value.split('\n').map(line => `${indentStr}  ${line}`).join('\n') + '\n';
            } else {
                // 简单字符串，如果包含特殊字符则用引号括起来
                if (value.match(/[!@#$%^&*(),.?":{}|<>[\]\\;'`~]/) && !value.match(/^[\w\s]+$/)) {
                    yaml += `"${value}"\n`;
                } else {
                    yaml += `${value}\n`;
                }
            }
        } else if (typeof value === 'number' || typeof value === 'boolean') {
            yaml += `${value}\n`;
        } else if (Array.isArray(value)) {
            if (value.length === 0) {
                yaml += '[]\n';
            } else {
                yaml += '\n';
                for (const item of value) {
                    if (typeof item === 'object' && item !== null) {
                        yaml += `${indentStr}- `;
                        const itemEntries = Object.entries(item);
                        if (itemEntries.length === 1) {
                            // 单个属性的对象
                            const [subKey, subValue] = itemEntries[0];
                            yaml += `${subKey}: ${subValue}\n`;
                        } else {
                            // 多个属性的对象
                            yaml += '\n';
                            for (const [subKey, subValue] of itemEntries) {
                                if (typeof subValue === 'object' && subValue !== null && !Array.isArray(subValue)) {
                                    yaml += `${indentStr}  ${subKey}:\n`;
                                    for (const [subSubKey, subSubValue] of Object.entries(subValue)) {
                                        yaml += `${indentStr}    ${subSubKey}: ${subSubValue}\n`;
                                    }
                                } else if (Array.isArray(subValue)) {
                                    yaml += `${indentStr}  ${subKey}: []\n`;
                                } else {
                                    yaml += `${indentStr}  ${subKey}: ${subValue}\n`;
                                }
                            }
                        }
                    } else {
                        yaml += `${indentStr}- ${item}\n`;
                    }
                }
            }
        } else if (typeof value === 'object') {
            yaml += '\n';
            yaml += objectToYAML(value, indent + 1);
        } else {
            yaml += `${value}\n`;
        }
    }

    return yaml;
}

// 更精确的YAML转换函数（用于复杂嵌套结构）
function toYAML(obj) {
    return objectToYAML(obj);
}

// 使用localStorage来模拟存储已提交的题目
const SUBMITTED_QUESTIONS_KEY = 'submittedQuestions';

// 保存题目到本地存储
function saveQuestionsToFile(questionsData) {
    try {
        // 从本地存储获取现有的题目集合
        let existingData = JSON.parse(localStorage.getItem(SUBMITTED_QUESTIONS_KEY) || '[]');

        // 为数据添加时间戳作为唯一标识
        const newData = {
            timestamp: Date.now(),
            filename: `${questionsData.capability}_${questionsData.domain}_${Date.now()}.yaml`,
            data: questionsData
        };

        // 添加新数据到数组
        existingData.push(newData);

        // 保存回本地存储
        localStorage.setItem(SUBMITTED_QUESTIONS_KEY, JSON.stringify(existingData));

        return true;
    } catch (error) {
        console.error('保存题目时出错:', error);
        return false;
    }
}

// 从本地存储获取所有已提交的题目
function getAllSubmittedQuestions() {
    try {
        const storedData = localStorage.getItem(SUBMITTED_QUESTIONS_KEY);
        if (!storedData) {
            return [];
        }

        const parsedData = JSON.parse(storedData);
        return parsedData.map(item => item.data);
    } catch (error) {
        console.error('获取题目时出错:', error);
        return [];
    }
}

// 格式化YAML以提高可读性
function formatYAML(yamlString) {
    // 简单的格式化，保留主要结构
    return yamlString.trim();
}

// 模拟从提交题库文件夹加载YAML文件（实际应用中需要后端支持）
function loadQuestionsFromFolder() {
    // 这个函数在浏览器环境中无法直接访问文件系统
    // 实际应用中需要后端API来读取"提交题库"文件夹中的文件
    // 这里返回localStorage中的数据作为模拟

    const storedData = localStorage.getItem(SUBMITTED_QUESTIONS_KEY);
    if (!storedData) {
        return [];
    }

    const parsedData = JSON.parse(storedData);
    return parsedData.map(item => ({
        ...item.data,
        originalFileName: item.filename,
        submittedTime: new Date(item.timestamp).toLocaleString()
    }));
}