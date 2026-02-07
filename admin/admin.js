(function() {
    let authToken = null;
    let currentChart1 = null;
    let currentChart2 = null;
    
    // DOM Elements
    const loginScreen = document.getElementById('loginScreen');
    const dashboard = document.getElementById('dashboard');
    const passwordInput = document.getElementById('passwordInput');
    const loginBtn = document.getElementById('loginBtn');
    const loginError = document.getElementById('loginError');
    const logoutBtn = document.getElementById('logoutBtn');
    const statsGrid = document.getElementById('statsGrid');
    const ordersBody = document.getElementById('ordersBody');
    const saveSettingsBtn = document.getElementById('saveSettingsBtn');
    const filterBtns = document.querySelectorAll('.filter-btn');
    
    // Login Function
    loginBtn.addEventListener('click', async () => {
        const password = passwordInput.value.trim();
        
        try {
            const response = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                authToken = data.token;
                localStorage.setItem('adminToken', authToken);
                showDashboard();
                loadDashboardData();
            } else {
                loginError.style.display = 'block';
            }
        } catch (error) {
            console.error('Login error:', error);
            loginError.style.display = 'block';
        }
    });
    
    // Check existing token
    function checkAuth() {
        const savedToken = localStorage.getItem('adminToken');
        if (savedToken) {
            authToken = savedToken;
            showDashboard();
            loadDashboardData();
        }
    }
    
    // Show Dashboard
    function showDashboard() {
        loginScreen.style.display = 'none';
        dashboard.style.display = 'block';
    }
    
    // Logout
    logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        authToken = null;
        localStorage.removeItem('adminToken');
        location.reload();
    });
    
    // Load Dashboard Data
    async function loadDashboardData() {
        if (!authToken) return;
        
        try {
            const [analyticsRes, ordersRes, settingsRes] = await Promise.all([
                fetch('/api/analytics', {
                    headers: { 'Authorization': `Bearer ${authToken}` }
                }),
                fetch('/api/orders?limit=100', {
                    headers: { 'Authorization': `Bearer ${authToken}` }
                }),
                fetch('/api/settings')
            ]);
            
            const analytics = await analyticsRes.json();
            const orders = await ordersRes.json();
            const settings = await settingsRes.json();
            
            updateStats(analytics, orders);
            updateCharts(analytics);
            updateOrdersTable(orders);
            updateSettingsForm(settings);
        } catch (error) {
            console.error('Error loading dashboard:', error);
        }
    }
    
    // Update Statistics
    function updateStats(analytics, orders) {
        const totalClicks = analytics.analytics.total_clicks || '0';
        const totalOrders = orders.length;
        const newOrders = orders.filter(o => o.status === 'new').length;
        const completedOrders = orders.filter(o => o.status === 'completed').length;
        
        // Calculate today's stats
        const today = new Date().toISOString().split('T')[0];
        const todayOrders = orders.filter(o => o.timestamp.startsWith(today)).length;
        const todayClicks = todayOrders; // Simplified
        
        document.getElementById('totalClicks').textContent = parseInt(totalClicks).toLocaleString();
        document.getElementById('totalOrders').textContent = totalOrders.toLocaleString();
        document.getElementById('newOrders').textContent = newOrders.toLocaleString();
        document.getElementById('completedOrders').textContent = completedOrders.toLocaleString();
        
        document.getElementById('clicksChange').textContent = `+${todayClicks} اليوم`;
        document.getElementById('ordersChange').textContent = `+${todayOrders} اليوم`;
        document.getElementById('newOrdersChange').textContent = newOrders > 0 ? `+${newOrders} جديد` : 'لا يوجد جديد';
        document.getElementById('completedChange').textContent = completedOrders > 0 ? `+${completedOrders} مكتمل` : 'لا يوجد';
    }
    
    // Update Charts
    function updateCharts(analytics) {
        // Destroy existing charts
        if (currentChart1) currentChart1.destroy();
        if (currentChart2) currentChart2.destroy();
        
        // Plans Distribution Chart
        const plansCtx = document.getElementById('plansChart').getContext('2d');
        const planLabels = analytics.planStats.map(p => {
            const planName = p.plan.split('–')[0].trim();
            return planName;
        });
        const planData = analytics.planStats.map(p => p.count);
        const planColors = ['#e50914', '#46d369', '#e87c03'];
        
        currentChart1 = new Chart(plansCtx, {
            type: 'doughnut',
            data: {
                labels: planLabels,
                datasets: [{
                    data: planData,
                    backgroundColor: planColors,
                    borderWidth: 2,
                    borderColor: '#1a1a1a'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: '#ffffff',
                            padding: 20
                        }
                    }
                }
            }
        });
        
        // Hourly Distribution Chart
        const hoursCtx = document.getElementById('hoursChart').getContext('2d');
        const hourLabels = Array.from({length: 24}, (_, i) => `${i}:00`);
        const hourData = Array(24).fill(0);
        
        analytics.hourStats.forEach(hour => {
            hourData[parseInt(hour.hour)] = hour.count;
        });
        
        currentChart2 = new Chart(hoursCtx, {
            type: 'line',
            data: {
                labels: hourLabels,
                datasets: [{
                    label: 'الطلبات',
                    data: hourData,
                    borderColor: '#e50914',
                    backgroundColor: 'rgba(229, 9, 20, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: { color: 'rgba(255,255,255,0.1)' },
                        ticks: { color: '#ffffff' }
                    },
                    y: {
                        grid: { color: 'rgba(255,255,255,0.1)' },
                        ticks: { color: '#ffffff' }
                    }
                },
                plugins: {
                    legend: {
                        labels: { color: '#ffffff' }
                    }
                }
            }
        });
    }
    
    // Update Orders Table
    function updateOrdersTable(orders) {
        ordersBody.innerHTML = '';
        
        orders.forEach(order => {
            const row = document.createElement('tr');
            
            // Format date
            const orderDate = new Date(order.timestamp);
            const formattedDate = orderDate.toLocaleString('ar-EG', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            // Status badge
            const statusMap = {
                'new': { text: 'جديد', class: 'status-new' },
                'contacted': { text: 'تم التواصل', class: 'status-contacted' },
                'completed': { text: 'مكتمل', class: 'status-completed' }
            };
            
            const statusInfo = statusMap[order.status] || statusMap.new;
            
            row.innerHTML = `
                <td>${order.id}</td>
                <td>${order.plan}</td>
                <td>${parseInt(order.price).toLocaleString()} د.ج</td>
                <td>
                    <select class="status-select" data-id="${order.id}" onchange="updateOrderStatus(${order.id}, this.value)">
                        <option value="new" ${order.status === 'new' ? 'selected' : ''}>جديد</option>
                        <option value="contacted" ${order.status === 'contacted' ? 'selected' : ''}>تم التواصل</option>
                        <option value="completed" ${order.status === 'completed' ? 'selected' : ''}>مكتمل</option>
                    </select>
                </td>
                <td>${formattedDate}</td>
                <td><input type="text" class="order-notes" data-id="${order.id}" value="${order.notes || ''}" placeholder="أضف ملاحظة..."></td>
            `;
            
            ordersBody.appendChild(row);
        });
        
        // Add event listeners for notes
        document.querySelectorAll('.order-notes').forEach(input => {
            input.addEventListener('change', async function() {
                await saveOrderNote(this.dataset.id, this.value);
            });
        });
    }
    
    // Update Order Status
    window.updateOrderStatus = async function(orderId, status) {
        try {
            const response = await fetch(`/api/orders/${orderId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status })
            });
            
            if (response.ok) {
                loadDashboardData(); // Refresh data
            }
        } catch (error) {
            console.error('Error updating order:', error);
        }
    };
    
    // Save Order Note
    async function saveOrderNote(orderId, note) {
        try {
            // Note: You would need to implement this endpoint
            console.log('Saving note for order', orderId, ':', note);
        } catch (error) {
            console.error('Error saving note:', error);
        }
    }
    
    // Update Settings Form
    function updateSettingsForm(settings) {
        document.getElementById('price30').value = parseInt(settings.price_30).toLocaleString();
        document.getElementById('price60').value = parseInt(settings.price_60).toLocaleString();
        document.getElementById('price90').value = parseInt(settings.price_90).toLocaleString();
        document.getElementById('warningText').value = settings.warning_text;
        document.getElementById('offersEnabled').value = settings.offer_enabled;
    }
    
    // Save Settings
    saveSettingsBtn.addEventListener('click', async () => {
        const settings = {
            price_30: document.getElementById('price30').value.replace(/,/g, ''),
            price_60: document.getElementById('price60').value.replace(/,/g, ''),
            price_90: document.getElementById('price90').value.replace(/,/g, ''),
            warning_text: document.getElementById('warningText').value,
            offer_enabled: document.getElementById('offersEnabled').value
        };
        
        try {
            for (const [key, value] of Object.entries(settings)) {
                await fetch('/api/settings', {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${authToken}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ key, value })
                });
            }
            
            alert('تم حفظ الإعدادات بنجاح');
        } catch (error) {
            console.error('Error saving settings:', error);
            alert('حدث خطأ في حفظ الإعدادات');
        }
    });
    
    // Filter Orders
    filterBtns.forEach(btn => {
        btn.addEventListener('click', async () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            const status = btn.dataset.status;
            let url = '/api/orders?limit=100';
            
            if (status !== 'all') {
                url += `&status=${status}`;
            }
            
            try {
                const response = await fetch(url, {
                    headers: { 'Authorization': `Bearer ${authToken}` }
                });
                const orders = await response.json();
                updateOrdersTable(orders);
            } catch (error) {
                console.error('Error filtering orders:', error);
            }
        });
    });
    
    // Auto-refresh every 30 seconds
    setInterval(() => {
        if (authToken) {
            loadDashboardData();
        }
    }, 30000);
    
    // Initialize
    checkAuth();
    
    // Allow Enter key for login
    passwordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            loginBtn.click();
        }
    });
})();