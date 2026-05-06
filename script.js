// 通用辅助函数

// 将对象转换为YAML格式（优化版，更适合题库格式）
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
                        // 对象数组项目使用破折号缩进格式
                        yaml += `${indentStr}- `;

                        // 如果对象只有一个键值对，使用内联格式
                        const itemEntries = Object.entries(item);
                        if (itemEntries.length === 1) {
                            const [subKey, subValue] = itemEntries[0];
                            yaml += `${subKey}: `;

                            // 处理子值的格式
                            if (typeof subValue === 'object' && subValue !== null && !Array.isArray(subValue)) {
                                yaml += '\n';
                                for (const [subSubKey, subSubValue] of Object.entries(subValue)) {
                                    yaml += `${indentStr}  ${subSubKey}: ${subSubValue}\n`;
                                }
                            } else {
                                yaml += `${subValue}\n`;
                            }
                        } else {
                            // 多个键值对的对象，每个键值对占一行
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

// 数据库相关变量
let db;
const DB_NAME = 'QuestionSubmissionDB';
const DB_VERSION = 1;
const STORE_NAME = 'submittedQuestions';

// 初始化IndexedDB
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            console.error('数据库打开失败:', request.error);
            // 不要在这里reject，而是继续使用localStorage
            resolve(null);
        };

        request.onsuccess = () => {
            db = request.result;
            console.log('数据库打开成功');
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                const objectStore = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
                objectStore.createIndex('timestamp', 'timestamp', { unique: false });
                objectStore.createIndex('filename', 'filename', { unique: false });
                console.log('对象仓库创建成功');
            }
        };
    });
}

// 保存题目到IndexedDB
function saveQuestionsToFile(questionsData) {
    return new Promise((resolve, reject) => {
        // 确保数据库已初始化，否则等待一段时间
        if (!db) {
            console.warn('数据库尚未初始化，等待...');
            setTimeout(() => {
                if (!db) {
                    console.error('数据库初始化失败，使用localStorage');
                    // 回退到localStorage
                    try {
                        let existingData = JSON.parse(localStorage.getItem('submittedQuestions') || '[]');
                        const newData = {
                            id: Date.now(),
                            timestamp: Date.now(),
                            filename: `${questionsData.capability}_${questionsData.domain}_${Date.now()}.yaml`,
                            data: questionsData
                        };
                        existingData.push(newData);
                        localStorage.setItem('submittedQuestions', JSON.stringify(existingData));
                        resolve(true);
                    } catch (e) {
                        console.error('保存到localStorage也失败:', e);
                        reject(new Error('无法保存数据，数据库和localStorage均失败'));
                    }
                    return;
                }

                // 如果此时数据库已初始化，再次尝试保存
                const transaction = db.transaction([STORE_NAME], 'readwrite');
                const objectStore = transaction.objectStore(STORE_NAME);

                const submission = {
                    timestamp: Date.now(),
                    filename: `${questionsData.capability}_${questionsData.domain}_${Date.now()}.yaml`,
                    data: questionsData,
                    yamlContent: toYAML(questionsData)
                };

                const request = objectStore.add(submission);

                request.onsuccess = () => {
                    console.log('题目保存成功', request.result);
                    resolve(true);
                };

                request.onerror = () => {
                    console.error('题目保存失败', request.error);
                    reject(request.error);
                };
            }, 100);
            return;
        }

        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const objectStore = transaction.objectStore(STORE_NAME);

        const submission = {
            timestamp: Date.now(),
            filename: `${questionsData.capability}_${questionsData.domain}_${Date.now()}.yaml`,
            data: questionsData,
            yamlContent: toYAML(questionsData)
        };

        const request = objectStore.add(submission);

        request.onsuccess = () => {
            console.log('题目保存成功', request.result);
            resolve(true);
        };

        request.onerror = () => {
            console.error('题目保存失败', request.error);
            reject(request.error);
        };
    });
}

// 从IndexedDB获取所有已提交的题目
function getAllSubmittedQuestions() {
    return new Promise((resolve, reject) => {
        if (!db) {
            console.error('数据库未初始化');
            // 回退到localStorage
            try {
                const storedData = localStorage.getItem('submittedQuestions');
                const parsedData = storedData ? JSON.parse(storedData) : [];
                // 直接返回题目数据而不是包装过的对象
                resolve(parsedData.map(item => item.data).filter(data => data !== undefined));
            } catch (e) {
                console.error('从localStorage获取数据失败:', e);
                resolve([]);
            }
            return;
        }

        const transaction = db.transaction([STORE_NAME], 'readonly');
        const objectStore = transaction.objectStore(STORE_NAME);
        const request = objectStore.getAll();

        request.onsuccess = () => {
            // 直接返回题目数据而不是包装过的对象
            resolve(request.result.map(item => item.data).filter(data => data !== undefined));
        };

        request.onerror = () => {
            console.error('获取数据失败', request.error);
            // 如果IndexedDB失败，回退到localStorage
            try {
                const storedData = localStorage.getItem('submittedQuestions');
                const parsedData = storedData ? JSON.parse(storedData) : [];
                resolve(parsedData.map(item => item.data).filter(data => data !== undefined));
            } catch (e) {
                console.error('回退到localStorage也失败:', e);
                reject(request.error);
            }
        };
    }).catch(() => {
        // 错误处理，回退到localStorage
        try {
            const storedData = localStorage.getItem('submittedQuestions');
            const parsedData = storedData ? JSON.parse(storedData) : [];
            return parsedData.map(item => item.data).filter(data => data !== undefined);
        } catch (e) {
            console.error('从localStorage获取数据也失败:', e);
            return [];
        }
    });
}

// 获取提交的文件列表
function getSubmittedFiles() {
    return new Promise((resolve, reject) => {
        if (!db) {
            // 如果数据库未初始化，从localStorage获取数据
            console.warn('数据库未初始化，从localStorage获取数据');
            try {
                const storedData = localStorage.getItem('submittedQuestions');
                const parsedData = storedData ? JSON.parse(storedData) : [];
                resolve(parsedData.map(item => ({
                    id: item.id,
                    filename: item.filename,
                    timestamp: item.timestamp,
                    data: item.data
                })));
            } catch (e) {
                console.error('从localStorage获取文件列表失败:', e);
                resolve([]);
            }
            return;
        }

        const transaction = db.transaction([STORE_NAME], 'readonly');
        const objectStore = transaction.objectStore(STORE_NAME);
        const request = objectStore.getAll();

        request.onsuccess = () => {
            const files = request.result.map(item => ({
                id: item.id,
                filename: item.filename,
                timestamp: item.timestamp,
                data: item.data
            }));
            resolve(files);
        };

        request.onerror = () => {
            console.error('获取文件列表失败', request.error);
            // 如果IndexedDB失败，回退到localStorage
            try {
                const storedData = localStorage.getItem('submittedQuestions');
                const parsedData = storedData ? JSON.parse(storedData) : [];
                resolve(parsedData.map(item => ({
                    id: item.id,
                    filename: item.filename,
                    timestamp: item.timestamp,
                    data: item.data
                })));
            } catch (e) {
                console.error('回退到localStorage也失败:', e);
                reject(request.error);
            }
        };
    }).catch(() => {
        // 如果IndexedDB操作失败，尝试从localStorage获取数据
        try {
            const storedData = localStorage.getItem('submittedQuestions');
            const parsedData = storedData ? JSON.parse(storedData) : [];
            return parsedData.map(item => ({
                id: item.id,
                filename: item.filename,
                timestamp: item.timestamp,
                data: item.data
            }));
        } catch (e) {
            console.error('从localStorage获取数据也失败:', e);
            return [];
        }
    });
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
    // 这里返回IndexedDB或localStorage中的数据作为模拟

    return new Promise((resolve) => {
        getSubmittedFiles().then(files => {
            // 返回包含完整数据结构的文件数组
            resolve(files.map(file => {
                // 如果文件数据中有完整的题目数据，使用它
                if (file.data) {
                    return {
                        ...file.data,  // 展开原数据中的题目数据
                        id: file.id,
                        timestamp: file.timestamp,
                        filename: file.filename,
                        originalFileName: file.filename,
                        submittedTime: new Date(file.timestamp).toLocaleString('zh-CN')
                    };
                } else {
                    // 否则返回文件本身的信息
                    return {
                        id: file.id,
                        timestamp: file.timestamp,
                        filename: file.filename,
                        originalFileName: file.filename,
                        submittedTime: new Date(file.timestamp).toLocaleString('zh-CN')
                    };
                }
            }));
        }).catch(() => {
            resolve([]);
        });
    });
}

// 页面加载完成后初始化数据库
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await initDB();
        console.log('数据库初始化完成');
    } catch (err) {
        console.warn('初始化数据库时出现错误，将使用localStorage作为备选方案:', err);
    }
});

// 确保在页面卸载前关闭数据库连接
window.addEventListener('beforeunload', () => {
    if (db) {
        db.close();
    }
});