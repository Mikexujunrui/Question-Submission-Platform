import os
import json
import yaml
from flask import Flask, render_template, jsonify, request, send_from_directory
from werkzeug.utils import secure_filename

app = Flask(__name__)

# 定义题库目录
QUESTION_BANK_DIR = './题库'

@app.route('/')
def index():
    return '''
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>MATVER 题库管理系统</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                margin: 0;
                padding: 20px;
                background-color: #f5f5f5;
            }
            .container {
                max-width: 1200px;
                margin: 0 auto;
                background: white;
                border-radius: 10px;
                padding: 30px;
                box-shadow: 0 0 20px rgba(0,0,0,0.1);
            }
            h1 {
                color: #333;
                text-align: center;
                margin-bottom: 30px;
            }
            .nav-buttons {
                text-align: center;
                margin-bottom: 30px;
            }
            .nav-button {
                display: inline-block;
                margin: 0 10px;
                padding: 12px 24px;
                background: #4CAF50;
                color: white;
                text-decoration: none;
                border-radius: 5px;
                transition: background 0.3s;
            }
            .nav-button:hover {
                background: #45a049;
            }
            .file-list {
                margin-bottom: 30px;
            }
            .file-item {
                padding: 10px;
                border: 1px solid #ddd;
                margin-bottom: 10px;
                border-radius: 5px;
                background: #f9f9f9;
            }
            .file-name {
                font-weight: bold;
                color: #333;
                cursor: pointer;
            }
            .file-name:hover {
                color: #4CAF50;
            }
            .question-list {
                margin-top: 20px;
            }
            .question-item {
                padding: 15px;
                border: 1px solid #eee;
                margin-bottom: 15px;
                border-radius: 5px;
                background: #fafafa;
            }
            .question-id {
                font-weight: bold;
                color: #2196F3;
                margin-bottom: 10px;
            }
            .question-detail {
                margin-bottom: 8px;
            }
            .hidden {
                display: none;
            }
            .yaml-content {
                background: #f4f4f4;
                padding: 15px;
                border-radius: 5px;
                font-family: monospace;
                white-space: pre-wrap;
                max-height: 400px;
                overflow-y: auto;
                margin-top: 15px;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>MATVER 题库管理系统</h1>
            <div class="nav-buttons">
                <a href="/browse" class="nav-button">浏览题库</a>
                <a href="/submit" class="nav-button">提交新题目</a>
            </div>

            <div id="main-content">
                <h2>题库文件</h2>
                <div id="file-list" class="file-list">
                    <!-- Files will be loaded here -->
                </div>

                <div id="question-display" class="hidden">
                    <h3>题目详情</h3>
                    <div id="questions-container" class="question-list">
                        <!-- Questions will be displayed here -->
                    </div>
                </div>
            </div>
        </div>

        <script>
            // Load file list on page load
            window.onload = function() {
                loadFileList();
            };

            function loadFileList() {
                fetch('/api/files')
                    .then(response => response.json())
                    .then(files => {
                        const fileListDiv = document.getElementById('file-list');

                        if (files.length === 0) {
                            fileListDiv.innerHTML = '<p>题库目录中没有找到YAML文件。</p>';
                            return;
                        }

                        let html = '<h3>可用的题目文件</h3>';
                        files.forEach(file => {
                            html += `
                                <div class="file-item">
                                    <div class="file-name" onclick="loadFile('${file}')">${file}</div>
                                </div>
                            `;
                        });

                        fileListDiv.innerHTML = html;
                    })
                    .catch(error => {
                        console.error('Error loading file list:', error);
                        document.getElementById('file-list').innerHTML = '<p>加载文件列表时出错。</p>';
                    });
            }

            function loadFile(filename) {
                fetch(`/api/file/${encodeURIComponent(filename)}`)
                    .then(response => response.json())
                    .then(data => {
                        displayQuestions(data, filename);
                    })
                    .catch(error => {
                        console.error('Error loading file:', error);
                        alert('加载文件时出错');
                    });
            }

            function displayQuestions(fileData, filename) {
                const questionDisplay = document.getElementById('question-display');
                const questionsContainer = document.getElementById('questions-container');

                questionDisplay.classList.remove('hidden');

                let html = `<h4>文件: ${filename}</h4>`;

                if (!fileData.questions || fileData.questions.length === 0) {
                    html += '<p>此文件中没有找到题目。</p>';
                    questionsContainer.innerHTML = html;
                    return;
                }

                html += '<div class="question-list">';
                fileData.questions.forEach((question, index) => {
                    html += `
                        <div class="question-item">
                            <div class="question-id">题目 ${index + 1}: ${question.id || '无ID'}</div>
                            <div class="question-detail"><strong>能力分类:</strong> ${question.capability || '无'}</div>
                            <div class="question-detail"><strong>领域分类:</strong> ${question.domain || '无'}</div>
                            <div class="question-detail"><strong>题目意图:</strong> ${question.intent || '无'}</div>
                            <div class="question-detail"><strong>标签:</strong> ${(question.tags || []).join(', ') || '无'}</div>
                            <div class="question-detail"><strong>人类提示种子:</strong><br> ${question.human_prompt_seed || '无'}</div>
                            <button onclick="toggleYaml(${index}, '${filename}', this)">查看完整YAML</button>
                            <div id="yaml-${index}" class="yaml-content hidden"></div>
                        </div>
                    `;
                });
                html += '</div>';

                questionsContainer.innerHTML = html;
            }

            function toggleYaml(index, filename, button) {
                const yamlDiv = document.getElementById(`yaml-${index}`);

                if (yamlDiv.classList.contains('hidden')) {
                    // Load the full YAML content
                    fetch(`/api/file/${encodeURIComponent(filename)}`)
                        .then(response => response.json())
                        .then(data => {
                            // Extract only this question to display
                            const singleQuestionData = {
                                version: data.version,
                                capability: data.capability,
                                domain: data.domain,
                                questions: [data.questions[index]]
                            };

                            yamlDiv.textContent = formatYAML(singleQuestionData);
                            yamlDiv.classList.remove('hidden');
                            button.textContent = '隐藏YAML';
                        })
                        .catch(error => {
                            console.error('Error loading YAML:', error);
                            yamlDiv.textContent = '加载YAML内容时出错';
                            yamlDiv.classList.remove('hidden');
                        });
                } else {
                    yamlDiv.classList.add('hidden');
                    button.textContent = '查看完整YAML';
                }
            }

            function formatYAML(obj, indent = 0) {
                const indentStr = '  '.repeat(indent);
                let yaml = '';

                for (const [key, value] of Object.entries(obj)) {
                    yaml += `${indentStr}${key}: `;

                    if (value === null || value === undefined) {
                        yaml += 'null\n';
                    } else if (typeof value === 'string') {
                        if (value.includes('\n')) {
                            yaml += '|\n' + value.split('\n').map(line => `${indentStr}  ${line}`).join('\n') + '\n';
                        } else {
                            yaml += `${value}\n`;
                        }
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
                                        const [subKey, subValue] = itemEntries[0];
                                        yaml += `${subKey}: ${subValue}\n`;
                                    } else {
                                        yaml += '\n';
                                        for (const [subKey, subValue] of itemEntries) {
                                            yaml += `${indentStr}  ${subKey}: ${subValue}\n`;
                                        }
                                    }
                                } else {
                                    yaml += `${indentStr}- ${item}\n`;
                                }
                            }
                        }
                    } else if (typeof value === 'object') {
                        yaml += '\n';
                        yaml += formatYAML(value, indent + 1);
                    } else {
                        yaml += `${value}\n`;
                    }
                }

                return yaml;
            }
        </script>
    </body>
    </html>
    '''

@app.route('/browse')
def browse():
    return index()

@app.route('/api/files')
def get_files():
    """获取题库目录下的所有YAML文件"""
    yaml_files = []
    for filename in os.listdir(QUESTION_BANK_DIR):
        if filename.lower().endswith(('.yaml', '.yml')):
            yaml_files.append(filename)

    return jsonify(yaml_files)

@app.route('/api/file/<filename>')
def get_file_content(filename):
    """获取指定YAML文件的内容"""
    filepath = os.path.join(QUESTION_BANK_DIR, secure_filename(filename))

    if not os.path.exists(filepath) or not filepath.endswith(('.yaml', '.yml')):
        return jsonify({'error': 'File not found'}), 404

    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
            data = yaml.safe_load(content)
            return jsonify(data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/import')
def import_tool():
    return send_from_directory('.', 'import-tool.html')

if __name__ == '__main__':
    app.run(debug=True, port=5000)