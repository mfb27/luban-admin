// 全局状态
const state = {
    token: localStorage.getItem('admin_token'),
    users: [],
    models: [],
    apiProviders: [],
    selectedUserIds: new Set(),
    selectedAPIProviders: new Set(),
    currentTab: 'dashboard',
    theme: localStorage.getItem('admin_theme') || 'light',
    selectedModels: new Set()
};

// 确认弹框配置
let confirmCallback = null;

// 显示自定义确认弹框
function showConfirmModal(options, callback) {
    const {
        title = '确认操作',
        message = '确定要执行此操作吗？',
        type = 'warning' // 'warning', 'danger', 'info'
    } = options;

    const modal = document.getElementById('confirmModal');
    const titleEl = document.getElementById('confirmTitle');
    const messageEl = document.getElementById('confirmMessage');
    const iconEl = document.getElementById('confirmIcon');
    const cancelBtn = document.getElementById('confirmCancelBtn');
    const confirmBtn = document.getElementById('confirmConfirmBtn');

    if (!modal) return;

    // 设置内容
    titleEl.textContent = title;
    messageEl.textContent = message;

    // 设置图标
    iconEl.className = 'confirm-icon ' + type;
    let iconSvg = '';
    if (type === 'danger') {
        // 警告/删除图标
        iconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
    } else if (type === 'info') {
        // 信息图标
        iconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
    } else {
        // 默认警告图标
        iconSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
    }
    iconEl.innerHTML = iconSvg;

    // 设置按钮文本（如果是危险操作）
    if (type === 'danger') {
        confirmBtn.textContent = '删除';
        confirmBtn.classList.add('btn-danger');
    } else {
        confirmBtn.textContent = '确定';
        confirmBtn.classList.remove('btn-danger');
    }

    confirmCallback = callback;

    // 显示弹框
    modal.classList.add('active');

    // 绑定事件
    cancelBtn.onclick = () => {
        closeModal();
    };

    confirmBtn.onclick = () => {
        if (confirmCallback) confirmCallback(true);
        closeModal();
    };

    function closeModal() {
        modal.classList.remove('active');
        confirmCallback = null;
    }

    // ESC 键关闭
    function handleKeydown(e) {
        if (e.key === 'Escape') {
            closeModal();
            document.removeEventListener('keydown', handleKeydown);
        }
    }
    document.addEventListener('keydown', handleKeydown);

    // 点击遮罩关闭
    modal.onclick = (e) => {
        if (e.target === modal) {
            closeModal();
        }
    };
}

// API 基础 URL
const API_BASE_URL = getApiBaseUrl();

// API URL 检测
function getApiBaseUrl() {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return 'http://localhost:8080';
    }
    return '';
}

// 应用主题
function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('admin_theme', theme);
    state.theme = theme;
}

// 初始化表格事件
function initTableEvents() {
    // 只有表格存在时才初始化
    if (document.getElementById('userTable')) {
        initUserTableEvents();
    }
    if (document.getElementById('modelTable')) {
        initModelTableEvents();
    }
}

// 初始化用户表格事件（使用事件委托）
function initUserTableEvents() {
    const userTable = document.getElementById('userTable');
    if (!userTable) return;

    console.log('初始化用户表格事件，行数:', userTable.rows.length);

    // 先移除所有旧的事件监听器
    const newTable = userTable.cloneNode(true);
    userTable.parentNode.replaceChild(newTable, userTable);

    const finalTable = document.getElementById('userTable');
    if (!finalTable) return;

    // 为新表格添加事件委托
    console.log('添加用户表格 change 事件监听器');
    finalTable.addEventListener('change', function(e) {
        const target = e.target;
        console.log('用户表格 change 事件触发:', {
            targetId: target.id,
            targetClasses: target.className,
            targetType: target.type
        });

        // 处理全选复选框
        if (target.id === 'selectAllUsers') {
            const isChecked = target.checked;
            console.log('处理用户全选复选框, checked:', isChecked, '点击次数:', e.detail || 1);

            // 只选中数据行的复选框，排除表头的全选复选框
            const allCheckboxes = document.querySelectorAll('.user-checkbox');
            console.log('找到所有用户复选框数量:', allCheckboxes.length);

            allCheckboxes.forEach(checkbox => {
                // 跳过表头的全选复选框
                if (checkbox.id === 'selectAllUsers') return;

                checkbox.checked = isChecked;
                const userId = checkbox.value;
                if (isChecked && userId) {
                    state.selectedUserIds.add(userId);
                } else if (!isChecked && userId) {
                    state.selectedUserIds.delete(userId);
                }
            });
            updateUserFloatingActionBar();
            return;
        }

        // 处理行复选框
        const checkboxes = finalTable.querySelectorAll('.user-checkbox');
        if (checkboxes.length > 0) {
            for (let i = 0; i < checkboxes.length; i++) {
                const cb = checkboxes[i];
                if (cb === target) {
                    const userId = cb.value;
                    if (userId) {
                        console.log('匹配到用户复选框, userId:', userId, 'checked:', cb.checked);
                        if (cb.checked) {
                            state.selectedUserIds.add(userId);
                        } else {
                            state.selectedUserIds.delete(userId);
                        }

                        // 更新全选框状态
                        const checkedCount = finalTable.querySelectorAll('.user-checkbox:checked').length;
                        const totalCount = finalTable.querySelectorAll('.user-checkbox').length;
                        const selectAll = document.getElementById('selectAllUsers');
                        if (selectAll) {
                            selectAll.checked = totalCount > 0 && checkedCount === totalCount;
                            selectAll.indeterminate = checkedCount > 0 && checkedCount < totalCount;
                        }

                        updateUserFloatingActionBar();
                        console.log('state.selectedUserIds:', Array.from(state.selectedUserIds));
                    }
                    break;
                }
            }
        }
    });

    // 绑定浮动操作栏按钮事件
    const batchActivateBtn = document.getElementById('batchActivateUsersBtn');
    const batchDeactivateBtn = document.getElementById('batchDeactivateUsersBtn');
    const batchDeleteBtn = document.getElementById('batchDeleteUsersBtn');
    const clearSelectionBtn = document.getElementById('clearUserSelectionBtn');

    if (batchActivateBtn) {
        batchActivateBtn.addEventListener('click', () => batchUpdateStatus('active'));
    }

    if (batchDeactivateBtn) {
        batchDeactivateBtn.addEventListener('click', () => batchUpdateStatus('inactive'));
    }

    if (batchDeleteBtn) {
        batchDeleteBtn.addEventListener('click', batchDeleteUsers);
    }

    if (clearSelectionBtn) {
        clearSelectionBtn.addEventListener('click', clearUserSelection);
    }
}



// 更新浮动操作栏
function updateFloatingActionBar() {
    const floatingActionBar = document.getElementById('floatingActionBar');
    const selectedCount = state.selectedModels.size;

    if (selectedCount > 0) {
        floatingActionBar.style.display = 'flex';
        floatingActionBar.querySelector('.selected-count').textContent =
            `已选择 ${selectedCount} 个模型`;
    } else {
        floatingActionBar.style.display = 'none';
    }
}

// 更新用户浮动操作栏
function updateUserFloatingActionBar() {
    const floatingActionBar = document.getElementById('userFloatingActionBar');
    const selectedCount = state.selectedUserIds.size;

    if (selectedCount > 0) {
        floatingActionBar.style.display = 'flex';
        document.getElementById('selectedUserCount').textContent = selectedCount;
    } else {
        floatingActionBar.style.display = 'none';
    }
}

// 清除选择
function clearSelection() {
    const selectAllCheckbox = document.getElementById('selectAllModels');
    const modelCheckboxes = document.querySelectorAll('.model-checkbox');

    selectAllCheckbox.checked = false;
    selectAllCheckbox.indeterminate = false;

    modelCheckboxes.forEach(checkbox => {
        checkbox.checked = false;
    });

    state.selectedModels.clear();
    updateFloatingActionBar();
}

// 清除用户选择
function clearUserSelection() {
    document.querySelectorAll('.user-checkbox').forEach(cb => cb.checked = false);
    document.getElementById('selectAllUsers').checked = false;
    document.getElementById('selectAllUsers').indeterminate = false;
    state.selectedUserIds.clear();
    updateUserFloatingActionBar();
}

// 处理批量操作
async function handleBatchOperation(operation) {
    const selectedCount = state.selectedModels.size;

    if (selectedCount === 0) {
        showAlert('model', 'error', '请先选择要操作的模型');
        return;
    }

    const operationNames = {
        delete: '删除',
        activate: '激活',
        deactivate: '禁用'
    };

    const operationName = operationNames[operation];

    // 使用自定义确认弹框
    const isDelete = operation === 'delete';
    showConfirmModal({
        title: `确认${operationName}`,
        message: `确定要${operationName}选中的 ${selectedCount} 个模型吗？`,
        type: isDelete ? 'danger' : 'warning'
    }, async (confirmed) => {
        if (!confirmed) return;

        showLoadingOverlay();

        try {
            const modelIds = Array.from(state.selectedModels);

            if (operation === 'delete') {
                await api('/api/admin/models/batch/delete', {
                    method: 'POST',
                    body: JSON.stringify({ model_ids: modelIds })
                });
                showAlert('model', 'success', `成功删除 ${selectedCount} 个模型`);
            } else if (operation === 'activate' || operation === 'deactivate') {
                const newStatus = operation === 'activate' ? 'active' : 'inactive';
                const endpoint = operation === 'activate' ? 'activate' : 'deactivate';
                await api(`/api/admin/models/batch/${endpoint}`, {
                    method: 'POST',
                    body: JSON.stringify({ model_ids: modelIds })
                });
                const actionName = operation === 'activate' ? '激活' : '禁用';
                showAlert('model', 'success', `成功${actionName} ${selectedCount} 个模型`);
            }

            clearSelection();
            loadModels();
        } catch (error) {
            showAlert('model', 'error', `批量${operationNames[operation]}失败: ${error.message}`);
        } finally {
            hideLoadingOverlay();
            // 临时注释：initTableEvents()导致批量操作被重复调用
            // TODO: 重构事件处理，避免每次操作后重新初始化
            // initTableEvents();
        }
    });
}

// 显示加载遮罩
function showLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.add('active');
    }
}

// 隐藏加载遮罩
function hideLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.remove('active');
    }
}

// 初始化主题
applyTheme(state.theme);

// 通用 fetch 函数
async function api(path, options = {}) {
    const token = state.token;
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const url = API_BASE_URL + path;

    try {
        const response = await fetch(url, {
            ...options,
            headers,
        });

        const isJSON = (response.headers.get('content-type') || '').includes('application/json');
        const body = isJSON ? await response.json() : await response.text();

        if (response.status >= 200 && response.status < 300) {

            // 处理业务错误码 30000002（需要重新登录）
            if (body?.code === 30000002) {
                console.error('code=30000002');
                logout();
                window.location.href = 'login.html';
                throw new Error('登录已过期，请重新登录');
            }

            // Check for non-zero error codes in response body
            if (body && body.code !== undefined && body.code !== 0) {
                throw new Error(body.message || '请求失败');
            }

            // Extract data from APIResponse structure if present
            if (body && body.data !== undefined) {
                return body.data;
            }
            return body;
        }

        // 处理 401 未授权
        if (response.status === 401) {
            logout();
            throw new Error('登录已过期，请重新登录');
        }


        // 检查是否是 APIResponse 错误格式
        if (body?.message) {
            throw new Error(body.message);
        }
        throw new Error(body?.error || body || `HTTP ${response.status}`);
        } catch (error) {
        console.error('API请求失败:', error);
        throw error;
    }
}

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    // 检查登录状态
    if (!state.token) {
        window.location.href = 'login.html';
        return;
    }

    try {
        // 验证 token 并获取管理员信息
        const me = await api('/api/admin/me');
        const userAvatar = document.querySelector('.user-avatar');
        const userName = document.querySelector('.user-name');
        if (userAvatar) userAvatar.textContent = (me.name || 'A')[0].toUpperCase();
        if (userName) userName.textContent = me.name || '管理员';
        console.log('管理员信息:', me);

        // 加载初始数据
        await loadDashboard();
        await loadUsers();
        await loadModels();

        // 数据加载完成后初始化表格事件
        initTableEvents();
        } catch (error) {
        console.error('初始化失败:', error);
        if (error.message.includes('登录已过期')) {
            logout();
        }
    }
});

// 切换标签页
async function switchTab(tabName) {
    state.currentTab = tabName;

    // 更新导航样式
    document.querySelectorAll('.nav-item').forEach(nav => {
        nav.classList.remove('active');
        if (nav.dataset.tab === tabName) {
            nav.classList.add('active');
        }
    });

    // 显示对应内容
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(tabName).classList.add('active');

    // 根据标签加载数据
    switch (tabName) {
        case 'dashboard':
            await loadDashboard();
            break;
        case 'users':
            await loadUsers();
            break;
        case 'models':
            await loadModels();
            break;
        case 'api-providers':
            await loadAPIProviders();
            break;
    }
}

// 加载仪表板
async function loadDashboard() {
    try {
        console.log('开始加载仪表板数据...');
        // 并行加载数据
        const [usersData, modelsData] = await Promise.all([
            api('/api/admin/users'),
            api('/api/admin/models')
        ]);

        console.log('仪表板用户数据:', usersData);
        console.log('仪表板模型数据:', modelsData);

        // api() 函数已自动提取 data 字段，直接使用
        const users = usersData.users || [];
        const models = modelsData.models || [];

        console.log('提取的用户数组:', users);
        console.log('提取的模型数组:', models);
        console.log('用户数组长度:', users.length);
        console.log('模型数组长度:', models.length);

        const totalUsers = users.length;
        const activeUsers = users.filter(u => u.status === 'active').length;
        const inactiveUsers = totalUsers - activeUsers;

        console.log('统计数据 - 总用户:', totalUsers, '活跃用户:', activeUsers, '禁用用户:', inactiveUsers);

        // 更新统计数据
        document.getElementById('totalUsers').textContent = totalUsers;
        document.getElementById('activeUsers').textContent = activeUsers;
        document.getElementById('inactiveUsers').textContent = inactiveUsers;
        document.getElementById('totalModels').textContent = models.length;

        // 加载最近活动（模拟数据）
        const recentActivityEl = document.getElementById('recentActivity');

        if (users.length === 0 && models.length === 0) {
            recentActivityEl.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <circle cx="12" cy="12" r="10"/>
                        <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    <div class="empty-state-title">暂无活动记录</div>
                </div>
            `;
        } else {
            let activities = [];
            if (users.length > 0) {
                activities.push(`
                    <div class="activity-item" style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid var(--border);">
                        <span>用户 ${users[0]?.name || 'Unknown'} 创建了新会话</span>
                        <span style="color: var(--text-secondary); font-size: 12px;">刚刚</span>
                    </div>
                `);
            }
            if (models.length > 0) {
                activities.push(`
                    <div class="activity-item" style="display: flex; justify-content: space-between; padding: 12px; border-bottom: 1px solid var(--border);">
                        <span>模型 ${models[0]?.name || 'Unknown'} 已更新</span>
                        <span style="color: var(--text-secondary); font-size: 12px;">5分钟前</span>
                    </div>
                `);
            }
            activities.push(`
                <div class="activity-item" style="display: flex; justify-content: space-between; padding: 12px;">
                    <span>系统正常运行中</span>
                    <span style="color: var(--text-secondary); font-size: 12px;">1小时前</span>
                </div>
            `);

            recentActivityEl.innerHTML = `<div style="display: flex; flex-direction: column;">${activities.join('')}</div>`;
        }

        } catch (error) {
        console.error('加载仪表板失败:', error);
        document.getElementById('recentActivity').innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <div class="empty-state-title">加载失败</div>
            </div>
        `;
    }
}

// 刷新仪表板
async function refreshDashboard() {
    const btn = event.target.closest('.btn');
    btn.disabled = true;
    btn.innerHTML = `
        <svg class="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
        刷新中
    `;

    try {
        await loadDashboard();
    } finally {
        btn.disabled = false;
        btn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M23 4v6h-6"/>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
            </svg>
            刷新
        `;
    }
}

// 加载用户列表
async function loadUsers() {
    try {
        console.log('开始加载用户数据...');
        const userData = await api('/api/admin/users');
        console.log('用户API返回数据:', userData);

        // 检查数据结构
        if (!userData || typeof userData !== 'object') {
            console.error('用户数据结构错误:', userData);
            showAlert('user', 'error', '数据格式错误: 期望对象，但得到 ' + typeof userData);
            return;
        }

        // api() 函数已自动提取 data 字段，直接使用
        const users = userData.users || [];
        console.log('提取的用户数组:', users);
        console.log('用户数组长度:', users.length);

        // 检查用户数据
        if (!Array.isArray(users)) {
            console.error('用户数据不是数组:', users);
            showAlert('user', 'error', '数据格式错误: 期望数组，但得到 ' + typeof users);
            return;
        }

        if (users.length === 0) {
            console.log('没有用户数据');
            renderUsers([]);
            return;
        }

        // 验证第一个用户的数据结构
        if (users[0]) {
            console.log('第一个用户数据:', users[0]);
            console.log('用户ID:', users[0].id);
            console.log('用户名:', users[0].name);
            console.log('邮箱:', users[0].email);
            console.log('状态:', users[0].status);
            console.log('创建时间:', users[0].created_at);
            console.log('最后登录:', users[0].last_login_at);
            console.log('消息数量:', users[0].message_count);
            console.log('会话数量:', users[0].session_count);
        }

        state.users = users;
        renderUsers(users);
        } catch (error) {
        console.error('加载用户列表失败:', error);
        showAlert('user', 'error', '加载用户列表失败: ' + error.message);
    }
}

// 渲染用户列表
function renderUsers(users) {
    console.log('开始渲染用户列表，用户数量:', users.length);
    const tbody = document.getElementById('userTableBody');

    if (users.length === 0) {
        console.log('没有用户数据，显示空状态');
        tbody.innerHTML = `
            <tr>
                <td colspan="7">
                    <div class="empty-state">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                            <circle cx="9" cy="7" r="4"/>
                        </svg>
                        <div class="empty-state-title">暂无用户数据</div>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    console.log('渲染用户数据...');
    tbody.innerHTML = users.map(user => {
        console.log('渲染单个用户:', user);
        const statusClass = user.status === 'active' ? 'active' : 'inactive';
        const statusText = user.status === 'active' ? '激活' : user.status === 'inactive' ? '禁用' : '未知';
        const statusLabel = user.status === 'active' ? '禁用' : '启用';
        const statusBtnClass = user.status === 'active' ? 'danger' : 'success';

        const isSelected = state.selectedUserIds.has(user.id);
        const rowClass = isSelected ? 'selected' : '';

        return `
        <tr class="${rowClass}" data-user-id="${user.id}">
            <td>
                <input type="checkbox" class="user-checkbox"
                       value="${user.id}"
                       ${isSelected ? 'checked' : ''}>
            </td>
            <td>${user.id || 'N/A'}</td>
            <td>${user.name || 'N/A'}</td>
            <td>${user.email || 'N/A'}</td>
            <td>${user.daily_chat_limit ?? 10}</td>
            <td>
                <span class="status-badge ${statusClass}">
                    <span class="status-dot"></span>
                    ${statusText}
                </span>
            </td>
            <td>${user.created_at ? formatDate(user.created_at) : 'N/A'}</td>
            <td>${user.last_login_at ? formatDate(user.last_login_at) : '-'}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-secondary btn-icon" onclick="editUser('${user.id}')" title="编辑">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                    </button>
                    <button class="btn btn-${statusBtnClass} btn-icon" onclick="toggleUserStatus('${user.id}', '${user.status}')" title="${statusLabel}">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                            ${user.status === 'active'
                                ? '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/>'
                                : '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'}
                        </svg>
                    </button>
                    <button class="btn btn-danger btn-icon" onclick="deleteUser('${user.id}')" title="删除">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                    </button>
                </div>
            </td>
        </tr>
    `;
}).join('');
}

// 加载模型列表
async function loadModels() {
    try {
        console.log('开始加载模型数据...');
        const modelData = await api('/api/admin/models');
        console.log('模型API返回数据:', modelData);

        // 检查数据结构
        if (!modelData || typeof modelData !== 'object') {
            console.error('模型数据结构错误:', modelData);
            showAlert('model', 'error', '数据格式错误: 期望对象，但得到 ' + typeof modelData);
            return;
        }

        // api() 函数已自动提取 data 字段，直接使用
        const models = modelData.models || [];
        console.log('提取的模型数组:', models);
        console.log('模型数组长度:', models.length);

        // 检查模型数据
        if (!Array.isArray(models)) {
            console.error('模型数据不是数组:', models);
            showAlert('model', 'error', '数据格式错误: 期望数组，但得到 ' + typeof models);
            return;
        }

        if (models.length === 0) {
            console.log('没有模型数据');
            renderModels([]);
            return;
        }

        // 验证第一个模型的数据结构
        if (models[0]) {
            console.log('第一个模型数据:', models[0]);
            console.log('模型ID:', models[0].id);
            console.log('模型名称:', models[0].name);
            console.log('模型ID:', models[0].model_id);
            console.log('状态:', models[0].status);
            console.log('描述:', models[0].description);
            console.log('创建时间:', models[0].created_at);
            console.log('消息数量:', models[0].message_count);
        }

        state.models = models;
        renderModels(models);
        } catch (error) {
        console.error('加载模型列表失败:', error);
        showAlert('model', 'error', '加载模型列表失败: ' + error.message);
    }
}

// 渲染模型列表
function renderModels(models) {
    console.log('开始渲染模型列表，模型数量:', models.length);
    const tbody = document.getElementById('modelTableBody');

    if (models.length === 0) {
        console.log('没有模型数据，显示空状态');
        tbody.innerHTML = `
            <tr>
                <td colspan="8">
                    <div class="empty-state">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <circle cx="12" cy="12" r="10"/>
                            <line x1="12" y1="8" x2="12" y2="12"/>
                            <line x1="12" y1="16" x2="12.01" y2="16"/>
                        </svg>
                        <div class="empty-state-title">暂无模型数据</div>
                    </div>
                </td>
            </tr>
        `;
        return;
    }

    console.log('渲染模型数据...');
    try {
        tbody.innerHTML = models.map(model => {
            console.log('渲染单个模型:', model);

            // 安全处理可能为null或undefined的值
            const id = model.id || 'N/A';
            const name = model.name || 'N/A';
            const modelId = model.model_id || 'N/A';
            const provider = state.apiProviders.find(p => p.id === model.provider_id);
            const providerName = provider ? `${provider.name} (${provider.provider_type})` : 'N/A';
            const status = model.status || 'unknown';
            const description = model.description || '-';
            const createdAt = model.created_at ? formatDate(model.created_at) : 'N/A';

            const statusClass = status === 'active' ? 'active' : 'inactive';
            const statusText = status === 'active' ? '激活' : status === 'inactive' ? '禁用' : '未知';
            const statusLabel = status === 'active' ? '禁用' : '启用';
            const statusBtnClass = status === 'active' ? 'danger' : 'success';

            return `
            <tr>
                <td>
                    <input type="checkbox" class="model-checkbox" data-model-id="${id}" title="选择此模型">
                </td>
                <td>${id}</td>
                <td>${name}</td>
                <td>${modelId}</td>
                <td><span class="badge badge-info">${providerName}</span></td>
                <td>
                    <span class="status-badge ${statusClass}">
                        <span class="status-dot"></span>
                        ${statusText}
                    </span>
                </td>
                <td>${description}</td>
                <td>${createdAt}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-secondary btn-icon" onclick="editModel('${id}')" title="编辑">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="btn btn-${statusBtnClass} btn-icon" onclick="toggleModelStatus('${id}', '${status}')" title="${statusLabel}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                                ${status === 'active'
                                    ? '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/>'
                                    : '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>'}
                            </svg>
                        </button>
                        <button class="btn btn-danger btn-icon" onclick="deleteModel('${id}')" title="删除">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            </svg>
                        </button>
                    </div>
                </td>
            </tr>
        `;
        }).join('');
        } catch (error) {
        console.error('渲染模型列表失败:', error);
        showAlert('model', 'error', '渲染模型列表失败: ' + error.message);
        // 显示错误状态
        tbody.innerHTML = `
            <tr>
                <td colspan="8">
                    <div class="empty-state">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <circle cx="12" cy="12" r="10"/>
                            <line x1="12" y1="8" x2="12" y2="12"/>
                            <line x1="12" y1="16" x2="12.01" y2="16"/>
                        </svg>
                        <div class="empty-state-title">加载数据时发生错误</div>
                    </div>
                </td>
            </tr>
        `;
    }
}

// 初始化模型表格事件（使用事件委托）
function initModelTableEvents() {
    const modelTable = document.getElementById('modelTable');
    if (!modelTable) {
        console.log('模型表格不存在，跳过初始化');
        return;
    }

    console.log('初始化模型表格事件，行数:', modelTable.rows.length);

    // 先移除所有旧的事件监听器
    const newTable = modelTable.cloneNode(true);
    modelTable.parentNode.replaceChild(newTable, modelTable);

    const finalTable = document.getElementById('modelTable');
    if (!finalTable) return;

    // 为新表格添加事件委托
    console.log('添加模型表格 change 事件监听器');
    finalTable.addEventListener('change', function(e) {
        const target = e.target;
        console.log('模型表格 change 事件触发:', {
            targetId: target.id,
            targetClasses: target.className,
            targetType: target.type
        });

        // 处理全选复选框
        if (target.id === 'selectAllModels') {
            const isChecked = target.checked;
            console.log('处理全选复选框, checked:', isChecked, '点击次数:', e.detail || 1);

            // 只选中数据行的复选框，排除表头的全选复选框
            const allCheckboxes = document.querySelectorAll('.model-checkbox');
            console.log('找到所有模型复选框数量:', allCheckboxes.length);

            allCheckboxes.forEach(checkbox => {
                // 跳过表头的全选复选框
                if (checkbox.id === 'selectAllModels') return;

                checkbox.checked = isChecked;
                const modelId = checkbox.dataset.modelId;
                if (isChecked && modelId) {
                    state.selectedModels.add(modelId);
                } else if (!isChecked && modelId) {
                    state.selectedModels.delete(modelId);
                }
            });
            updateFloatingActionBar();
            return;
        }

        // 处理行复选框
        const checkboxes = finalTable.querySelectorAll('.model-checkbox');
        console.log('找到', checkboxes.length, '个行复选框');
        if (checkboxes.length > 0) {
            for (let i = 0; i < checkboxes.length; i++) {
                const cb = checkboxes[i];
                if (cb === target) {
                    const modelId = cb.dataset.modelId;
                    console.log('匹配到行复选框, modelId:', modelId, 'checked:', cb.checked);
                    if (modelId) {
                        if (cb.checked) {
                            state.selectedModels.add(modelId);
                        } else {
                            state.selectedModels.delete(modelId);
                        }

                        // 更新全选框状态
                        const checkedCount = finalTable.querySelectorAll('.model-checkbox:checked').length;
                        const totalCount = finalTable.querySelectorAll('.model-checkbox').length;
                        const selectAll = document.getElementById('selectAllModels');
                        if (selectAll) {
                            selectAll.checked = totalCount > 0 && checkedCount === totalCount;
                            selectAll.indeterminate = checkedCount > 0 && checkedCount < totalCount;
                        }

                        updateFloatingActionBar();
                        console.log('state.selectedModels:', Array.from(state.selectedModels));
                    }
                    break;
                }
            }
        }
    });

    // 绑定浮动操作栏按钮事件
    const batchDeleteBtn = document.getElementById('batchDeleteBtn');
    const batchActivateBtn = document.getElementById('batchActivateBtn');
    const batchDeactivateBtn = document.getElementById('batchDeactivateBtn');
    const clearSelectionBtn = document.getElementById('clearSelectionBtn');

    if (batchDeleteBtn) {
        batchDeleteBtn.addEventListener('click', () => handleBatchOperation('delete'));
    }

    if (batchActivateBtn) {
        batchActivateBtn.addEventListener('click', () => handleBatchOperation('activate'));
    }

    if (batchDeactivateBtn) {
        batchDeactivateBtn.addEventListener('click', () => handleBatchOperation('deactivate'));
    }

    if (clearSelectionBtn) {
        clearSelectionBtn.addEventListener('click', clearSelection);
    }
}

// 显示用户模态框
function showUserModal(userId = null) {
    const modal = document.getElementById('userModal');
    const form = document.getElementById('userForm');
    const title = document.getElementById('userModalTitle');
    const passwordGroup = document.getElementById('userPassword').closest('.form-group');
    const passwordInput = document.getElementById('userPassword');

    form.reset();

    if (userId) {
        const user = state.users.find(u => u.id === userId);
        if (user) {
            title.textContent = '编辑用户';
            document.getElementById('userId').value = user.id;
            document.getElementById('userName').value = user.name;
            document.getElementById('userEmail').value = user.email;
            document.getElementById('userDailyChatLimit').value = user.daily_chat_limit ?? 10;
            document.getElementById('userStatus').value = user.status;
            // 编辑时不显示密码输入框，并移除required属性
            passwordGroup.style.display = 'none';
            passwordInput.removeAttribute('required');
            passwordInput.removeAttribute('aria-required');
        }
    } else {
        title.textContent = '添加用户';
        document.getElementById('userId').value = '';
        document.getElementById('userDailyChatLimit').value = 10;
        // 添加用户时显示密码输入框，并添加required属性
        passwordGroup.style.display = 'block';
        passwordInput.setAttribute('required', 'true');
        passwordInput.setAttribute('aria-required', 'true');
    }

    modal.classList.add('active');
}

// 关闭用户模态框
function closeUserModal(event) {
    // 阻止事件冒泡，避免触发遮罩层的关闭逻辑
    if (event) {
        event.stopPropagation();
    }
    const modal = document.getElementById('userModal');
    modal.classList.remove('active');
    // 重置表单
    document.getElementById('userForm').reset();
    document.getElementById('userId').value = '';
}

// 编辑用户
function editUser(userId) {
    showUserModal(userId);
}

// 保存用户
async function saveUser(event) {
    event.preventDefault();

    const userId = document.getElementById('userId').value;
    const userData = {
        name: document.getElementById('userName').value,
        email: document.getElementById('userEmail').value,
        daily_chat_limit: parseInt(document.getElementById('userDailyChatLimit').value),
        status: document.getElementById('userStatus').value,
    };

    // 添加密码（仅创建时需要）
    if (!userId) {
        userData.password = document.getElementById('userPassword').value;
    }

    try {
        if (userId) {
            // 编辑用户时，根据密码字段是否为空决定是否包含密码
            const passwordInput = document.getElementById('userPassword');
            if (passwordInput && passwordInput.value.trim() !== '') {
                // 如果填写了密码，则包含密码字段
                userData.password = passwordInput.value;
                await api(`/api/admin/users/${userId}`, {
                    method: 'PUT',
                    body: JSON.stringify(userData)
                });
            } else {
                // 如果没有填写密码，则不包含密码字段
                const updateData = {
                    name: userData.name,
                    email: userData.email,
                    daily_chat_limit: userData.daily_chat_limit,
                    status: userData.status
                };
                await api(`/api/admin/users/${userId}`, {
                    method: 'PUT',
                    body: JSON.stringify(updateData)
                });
            }
            showAlert('user', 'success', '用户更新成功');
        } else {
            await api('/api/admin/users', {
                method: 'POST',
                body: JSON.stringify(userData)
            });
            showAlert('user', 'success', '用户创建成功');
        }

        closeUserModal();
        loadUsers();
        } catch (error) {
        showAlert('user', 'error', error.message);
    }
}

// 切换用户状态
async function toggleUserStatus(userId, currentStatus) {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    const action = newStatus === 'active' ? '启用' : '禁用';

    showConfirmModal({
        title: `确认${action}`,
        message: `确定要${action}该用户吗？`,
        type: 'warning'
    }, async (confirmed) => {
        if (!confirmed) return;

        try {
            await api(`/api/admin/users/${userId}`, {
                method: 'PUT',
                body: JSON.stringify({ status: newStatus })
            });

            showAlert('user', 'success', `用户${action}成功`);
            loadUsers();
        } catch (error) {
            showAlert('user', 'error', error.message);
        }
    });
}

// 批量更新用户状态
async function batchUpdateStatus(status) {
    const userIds = Array.from(state.selectedUserIds);
    const action = status === 'active' ? '激活' : '禁用';

    if (userIds.length === 0) {
        showAlert('user', 'error', '请先选择用户');
        return;
    }

    showConfirmModal({
        title: `确认${action}`,
        message: `确定要${action}选中的 ${userIds.length} 个用户吗？`,
        type: 'warning'
    }, async (confirmed) => {
        if (!confirmed) return;

        // 禁用浮动操作栏按钮防止重复点击
        const actionBar = document.getElementById('userFloatingActionBar');
    const buttons = actionBar ? actionBar.querySelectorAll('.btn') : [];
        buttons.forEach(btn => {
        btn.disabled = true;
    });

    try {
        const result = await api('/api/admin/users/batch/status', {
            method: 'PUT',
            body: JSON.stringify({
                user_ids: userIds,
                status: status
            })
        });

        showAlert('user', 'success', `成功${action} ${result.updated_count} 个用户`);
        clearUserSelection();
        loadUsers();
        } catch (error) {
        showAlert('user', 'error', error.message);
    } finally {
        // 恢复按钮状态
        buttons.forEach(btn => {
            btn.disabled = false;
        });
        // 临时注释：initTableEvents()导致批量操作被重复调用
        // TODO: 重构事件处理，避免每次操作后重新初始化
        // initTableEvents();
        }
    });
}

// 批量删除用户
async function batchDeleteUsers() {
    const userIds = Array.from(state.selectedUserIds);

    if (userIds.length === 0) {
        showAlert('user', 'error', '请先选择用户');
        return;
    }

    showConfirmModal({
        title: '确认删除',
        message: `确定要删除选中的 ${userIds.length} 个用户吗？此操作不可恢复！`,
        type: 'danger'
    }, async (confirmed) => {
        if (!confirmed) return;

        // 禁用浮动操作栏按钮防止重复点击
        const actionBar = document.getElementById('userFloatingActionBar');
        const buttons = actionBar ? actionBar.querySelectorAll('.btn') : [];
        buttons.forEach(btn => {
            btn.disabled = true;
        });

        try {
            const result = await api('/api/admin/users/batch', {
                method: 'DELETE',
                body: JSON.stringify({
                    user_ids: userIds
                })
            });

            showAlert('user', 'success', `成功删除 ${result.deleted_count} 个用户`);
            clearUserSelection();
            loadUsers();
        } catch (error) {
            showAlert('user', 'error', error.message);
        } finally {
            // 恢复按钮状态
            buttons.forEach(btn => {
                btn.disabled = false;
            });
            // 临时注释：initTableEvents()导致批量操作被重复调用
            // TODO: 重构事件处理，避免每次操作后重新初始化
            // initTableEvents();
        }
    });
}

// 删除用户
async function deleteUser(userId) {
    showConfirmModal({
        title: '确认删除',
        message: '确定要删除该用户吗？此操作不可恢复！',
        type: 'danger'
    }, async (confirmed) => {
        if (!confirmed) return;

        try {
            await api(`/api/admin/users/${userId}`, {
                method: 'DELETE'
            });

            showAlert('user', 'success', '用户删除成功');
            loadUsers();
        } catch (error) {
            showAlert('user', 'error', error.message);
        }
    });
}

// 显示模型模态框
function showModelModal(modelId = null) {
    const modal = document.getElementById('modelModal');
    const form = document.getElementById('modelForm');
    const title = document.getElementById('modelModalTitle');

    form.reset();

    // 填充提供商下拉列表
    const providerSelect = document.getElementById('modelProviderId');
    providerSelect.innerHTML = '<option value="">请选择提供商</option>';
    state.apiProviders.forEach(provider => {
        const option = document.createElement('option');
        option.value = provider.id;
        option.textContent = `${provider.name} (${provider.provider_type})`;
        providerSelect.appendChild(option);
    });

    if (modelId) {
        const model = state.models.find(m => m.id === modelId);
        if (model) {
            title.textContent = '编辑模型';
            document.getElementById('modelId').value = model.id;
            document.getElementById('modelName').value = model.name;
            document.getElementById('modelIdInput').value = model.model_id;
            document.getElementById('modelProviderId').value = model.provider_id || '';
            document.getElementById('modelStatus').value = model.status;
            document.getElementById('modelDescription').value = model.description || '';
        }
    } else {
        title.textContent = '添加模型';
        document.getElementById('modelId').value = '';
    }

    modal.classList.add('active');
}

// 关闭模型模态框
function closeModelModal(event) {
    // 阻止事件冒泡，避免触发遮罩层的关闭逻辑
    if (event) {
        event.stopPropagation();
    }
    const modal = document.getElementById('modelModal');
    modal.classList.remove('active');
    // 重置表单
    document.getElementById('modelForm').reset();
    document.getElementById('modelId').value = '';
}

// 编辑模型
function editModel(modelId) {
    showModelModal(modelId);
}

// 保存模型
async function saveModel(event) {
    event.preventDefault();

    const modelId = document.getElementById('modelId').value;
    const modelData = {
        name: document.getElementById('modelName').value,
        model_id: document.getElementById('modelIdInput').value,
        provider_id: document.getElementById('modelProviderId').value,
        status: document.getElementById('modelStatus').value,
        description: document.getElementById('modelDescription').value,
    };

    try {
        if (modelId) {
            await api(`/api/admin/models/${modelId}`, {
                method: 'PUT',
                body: JSON.stringify(modelData)
            });
            showAlert('model', 'success', '模型更新成功');
        } else {
            await api('/api/admin/models', {
                method: 'POST',
                body: JSON.stringify(modelData)
            });
            showAlert('model', 'success', '模型创建成功');
        }

        closeModelModal();
        loadModels();
        } catch (error) {
        showAlert('model', 'error', error.message);
    }
}

// 切换模型状态
async function toggleModelStatus(modelId, currentStatus) {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
    const action = newStatus === 'active' ? '启用' : '禁用';

    showConfirmModal({
        title: `确认${action}`,
        message: `确定要${action}该模型吗？`,
        type: 'warning'
    }, async (confirmed) => {
        if (!confirmed) return;

        try {
            await api(`/api/admin/models/${modelId}`, {
                method: 'PUT',
                body: JSON.stringify({ status: newStatus })
            });

            showAlert('model', 'success', `模型${action}成功`);
            loadModels();
        } catch (error) {
            showAlert('model', 'error', error.message);
        }
    });
}

// 删除模型
async function deleteModel(modelId) {
    showConfirmModal({
        title: '确认删除',
        message: '确定要删除该模型吗？此操作不可恢复！',
        type: 'danger'
    }, async (confirmed) => {
        if (!confirmed) return;

        try {
            await api(`/api/admin/models/${modelId}`, {
                method: 'DELETE'
            });

            showAlert('model', 'success', '模型删除成功');
            loadModels();
        } catch (error) {
            showAlert('model', 'error', error.message);
        }
    });
}

// 登出
function logout() {
    localStorage.removeItem('admin_token');
    window.location.href = 'login.html';
}

// 显示提示信息
function showAlert(type, severity, message) {
    const container = document.getElementById(`${type}AlertContainer`);
    if (!container) {
        console.warn(`Alert container not found: ${type}AlertContainer`);
        return;
    }

    const alertEl = document.createElement('div');
    alertEl.className = `alert alert-${severity}`;
    alertEl.innerHTML = `
        ${severity === 'success'
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
        }
        <span class="alert-message">${message}</span>
    `;

    container.innerHTML = '';
    container.appendChild(alertEl);

    // 自动消失
    setTimeout(() => {
        alertEl.style.opacity = '0';
        alertEl.style.transform = 'translateY(-10px)';
        setTimeout(() => alertEl.remove(), 200);
    }, 5000);
}

// 格式化日期
function formatDate(dateString) {
    if (!dateString) return '-';

    // 检查是否是时间戳（数字）
    if (typeof dateString === 'number') {
        const date = new Date(dateString);
        return date.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // 检查是否是ISO格式字符串
    if (typeof dateString === 'string' && dateString.includes('T')) {
        const date = new Date(dateString);
        return date.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // 默认处理
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// 点击模态框外部关闭
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            overlay.classList.remove('active');
        }
    });
});

// ESC键关闭模态框
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(overlay => {
            overlay.classList.remove('active');
        });
    }
});

// ============ API 提供商管理 ============

// 加载 API 提供商列表
async function loadAPIProviders() {
    try {
        const data = await api('/api/admin/api-providers');
        state.apiProviders = data.providers || [];
        renderAPIProviders();
    } catch (error) {
        showAlert('apiProvider', 'error', '加载 API 提供商失败: ' + error.message);
    }
}

// 渲染 API 提供商表格
function renderAPIProviders() {
    const tbody = document.getElementById('apiProviderTableBody');
    tbody.innerHTML = '';

    if (state.apiProviders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td><input type="checkbox" class="form-checkbox api-provider-checkbox" data-provider-id=""></td>
                <td colspan="10">
                    <div class="empty-state">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                            <line x1="9" y1="9" x2="15" y2="15"/>
                            <line x1="15" y1="9" x2="9" y2="15"/>
                        </svg>
                        <div class="empty-state-title">暂无 API 提供商数据</div>
                    </div>
                </td>
            </tr>`;
        return;
    }

    state.apiProviders.forEach(provider => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <input type="checkbox" class="form-checkbox api-provider-checkbox" data-provider-id="${provider.id}">
            </td>
            <td>${provider.id.substring(0, 12)}...</td>
            <td>${provider.name}</td>
            <td><span class="badge badge-info">${provider.provider_type || 'N/A'}</span></td>
            <td><span class="api-key-display">${provider.api_key}</span></td>
            <td>${provider.base_url || '-'}</td>
            <td>${provider.anthropic_base_url || '-'}</td>
            <td><span class="badge ${provider.status === 'active' ? 'badge-success' : 'badge-warning'}">${provider.status === 'active' ? '激活' : '禁用'}</span></td>
            <td>${provider.priority}</td>
            <td>${formatDate(provider.created_at)}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-ghost btn-sm" onclick="editAPIProvider('${provider.id}')">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                    </button>
                    <button class="btn btn-ghost btn-sm" onclick="deleteAPIProvider('${provider.id}')">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                    </button>
                </div>
            </td>`;
        tbody.appendChild(row);
    });

    // 绑定复选框事件
    bindAPIProviderCheckboxEvents();
}

// 绑定 API 提供商复选框事件
function bindAPIProviderCheckboxEvents() {
    const checkboxes = document.querySelectorAll('.api-provider-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', () => {
            const providerId = checkbox.dataset.provider_id;
            if (providerId) {
                if (checkbox.checked) {
                    state.selectedAPIProviders.add(providerId);
                } else {
                    state.selectedAPIProviders.delete(providerId);
                }
                updateAPIProviderFloatingBar();
            }
        });
    });

    // 全选复选框
    const selectAll = document.getElementById('selectAllAPIProviders');
    if (selectAll) {
        selectAll.checked = state.selectedAPIProviders.size === state.apiProviders.length;
        selectAll.addEventListener('change', () => {
            const checkboxes = document.querySelectorAll('.api-provider-checkbox[data-provider-id]');
            checkboxes.forEach(cb => {
                cb.checked = selectAll.checked;
                const providerId = cb.dataset.provider_id;
                if (selectAll.checked) {
                    state.selectedAPIProviders.add(providerId);
                } else {
                    state.selectedAPIProviders.delete(providerId);
                }
            });
            updateAPIProviderFloatingBar();
        });
    }
}

// 更新 API 提供商浮动操作栏
function updateAPIProviderFloatingBar() {
    const bar = document.getElementById('apiProviderFloatingActionBar');
    const countEl = document.getElementById('apiProviderSelectedCount');
    const count = state.selectedAPIProviders.size;

    if (count > 0) {
        bar.style.display = 'block';
        countEl.textContent = count;
    } else {
        bar.style.display = 'none';
    }
}

// 显示 API 提供商模态框
function showAPIProviderModal() {
    document.getElementById('apiProviderModalTitle').textContent = '添加 API 提供商';
    document.getElementById('apiProviderForm').reset();
    document.getElementById('apiProviderId').value = '';
    document.getElementById('apiProviderModal').classList.add('active');
}

// 关闭 API 提供商模态框
function closeAPIProviderModal() {
    document.getElementById('apiProviderModal').classList.remove('active');
}

// 编辑 API 提供商
async function editAPIProvider(providerId) {
    try {
        const provider = await api(`/api/admin/api-providers/${providerId}`);
        document.getElementById('apiProviderModalTitle').textContent = '编辑 API 提供商';
        document.getElementById('apiProviderId').value = provider.id;
        document.getElementById('apiProviderName').value = provider.name;
        document.getElementById('apiProviderType').value = provider.provider_type || 'openai';
        document.getElementById('apiProviderKey').value = provider.api_key || '';
        document.getElementById('apiProviderKey').placeholder = '输入 API Key';
        document.getElementById('apiProviderBaseURL').value = provider.base_url || '';
        document.getElementById('apiProviderAnthropicBaseURL').value = provider.anthropic_base_url || '';
        document.getElementById('apiProviderStatus').value = provider.status;
        document.getElementById('apiProviderPriority').value = provider.priority;
        document.getElementById('apiProviderDescription').value = provider.description || '';
        document.getElementById('apiProviderModal').classList.add('active');
    } catch (error) {
        showAlert('apiProvider', 'error', '加载提供商详情失败: ' + error.message);
    }
}

// 保存 API 提供商
async function saveAPIProvider(event) {
    event.preventDefault();
    const providerId = document.getElementById('apiProviderId').value;
    const data = {
        name: document.getElementById('apiProviderName').value,
        provider_type: document.getElementById('apiProviderType').value,
        api_key: document.getElementById('apiProviderKey').value,
        base_url: document.getElementById('apiProviderBaseURL').value || '',
        anthropic_base_url: document.getElementById('apiProviderAnthropicBaseURL').value || '',
        status: document.getElementById('apiProviderStatus').value,
        priority: parseInt(document.getElementById('apiProviderPriority').value) || 0,
        description: document.getElementById('apiProviderDescription').value || ''
    };

    try {
        if (providerId) {
            await api(`/api/admin/api-providers/${providerId}`, {
                method: 'PUT',
                body: JSON.stringify(data)
            });
            showAlert('apiProvider', 'success', '更新提供商成功');
        } else {
            await api('/api/admin/api-providers', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            showAlert('apiProvider', 'success', '添加提供商成功');
        }
        closeAPIProviderModal();
        await loadAPIProviders();
    } catch (error) {
        showAlert('apiProvider', 'error', '保存提供商失败: ' + error.message);
    }
}

// 删除 API 提供商
async function deleteAPIProvider(providerId) {
    showConfirmModal({
        title: '删除提供商',
        message: '确定要删除此 API 提供商吗？',
        type: 'danger'
    }, async () => {
        try {
            await api(`/api/admin/api-providers/${providerId}`, { method: 'DELETE' });
            showAlert('apiProvider', 'success', '删除提供商成功');
            await loadAPIProviders();
        } catch (error) {
            showAlert('apiProvider', 'error', '删除提供商失败: ' + error.message);
        }
    });
}

// 批量激活 API 提供商
async function batchActivateProviders() {
    if (state.selectedAPIProviders.size === 0) {
        showAlert('apiProvider', 'warning', '请先选择提供商');
        return;
    }

    showConfirmModal({
        title: '批量激活',
        message: `确定要激活选中的 ${state.selectedAPIProviders.size} 个提供商吗？`,
        type: 'info'
    }, async () => {
        try {
            await api('/api/admin/api-providers/batch/status', {
                method: 'PUT',
                body: JSON.stringify({
                    provider_ids: Array.from(state.selectedAPIProviders),
                    status: 'active'
                })
            });
            showAlert('apiProvider', 'success', '批量激活成功');
            state.selectedAPIProviders.clear();
            await loadAPIProviders();
        } catch (error) {
            showAlert('apiProvider', 'error', '批量激活失败: ' + error.message);
        }
    });
}

// 批量禁用 API 提供商
async function batchDeactivateProviders() {
    if (state.selectedAPIProviders.size === 0) {
        showAlert('apiProvider', 'warning', '请先选择提供商');
        return;
    }

    showConfirmModal({
        title: '批量禁用',
        message: `确定要禁用选中的 ${state.selectedAPIProviders.size} 个提供商吗？`,
        type: 'warning'
    }, async () => {
        try {
            await api('/api/admin/api-providers/batch/status', {
                method: 'PUT',
                body: JSON.stringify({
                    provider_ids: Array.from(state.selectedAPIProviders),
                    status: 'inactive'
                })
            });
            showAlert('apiProvider', 'success', '批量禁用成功');
            state.selectedAPIProviders.clear();
            await loadAPIProviders();
        } catch (error) {
            showAlert('apiProvider', 'error', '批量禁用失败: ' + error.message);
        }
    });
}

// 批量删除 API 提供商
async function batchDeleteProviders() {
    if (state.selectedAPIProviders.size === 0) {
        showAlert('apiProvider', 'warning', '请先选择提供商');
        return;
    }

    showConfirmModal({
        title: '批量删除',
        message: `确定要删除选中的 ${state.selectedAPIProviders.size} 个提供商吗？`,
        type: 'danger'
    }, async () => {
        try {
            await api('/api/admin/api-providers/batch', {
                method: 'DELETE',
                body: JSON.stringify({
                    provider_ids: Array.from(state.selectedAPIProviders)
                })
            });
            showAlert('apiProvider', 'success', '批量删除成功');
            state.selectedAPIProviders.clear();
            await loadAPIProviders();
        } catch (error) {
            showAlert('apiProvider', 'error', '批量删除失败: ' + error.message);
        }
    });
}

// 清除 API 提供商选择
function clearProviderSelection() {
    state.selectedAPIProviders.clear();
    document.querySelectorAll('.api-provider-checkbox').forEach(cb => cb.checked = false);
    document.getElementById('selectAllAPIProviders').checked = false;
    updateAPIProviderFloatingBar();
}

// 绑定 API 提供商批量操作按钮事件
document.addEventListener('DOMContentLoaded', () => {
    const activateBtn = document.getElementById('batchActivateProviderBtn');
    const deactivateBtn = document.getElementById('batchDeactivateProviderBtn');
    const deleteBtn = document.getElementById('batchDeleteProviderBtn');
    const clearBtn = document.getElementById('clearProviderSelectionBtn');

    if (activateBtn) activateBtn.addEventListener('click', batchActivateProviders);
    if (deactivateBtn) deactivateBtn.addEventListener('click', batchDeactivateProviders);
    if (deleteBtn) deleteBtn.addEventListener('click', batchDeleteProviders);
    if (clearBtn) clearBtn.addEventListener('click', clearProviderSelection);
});
