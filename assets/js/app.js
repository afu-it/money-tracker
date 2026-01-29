        // Money Tracker - Supabase Version - v3.0.1 - Cache Buster
        // Initialize Supabase
        var supabase = window.supabase.createClient(
            'https://ciagxyzhqyxwamudfxuj.supabase.co',
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNpYWd4eXpocXl4d2FtdWRmeHVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2NTQ0NjAsImV4cCI6MjA4NTIzMDQ2MH0.G0UPDAP_162vMzNwv50pgJ3FEWMy4b-6GN7HxYPWGe0'
        );

        let allData = {};
        let allDebts = [];
        let allSavings = [];
        let currentMonthKey = '';
        let currentModal = { type: '', index: null };
        let deleteTarget = { type: '', index: null, isDebt: false, isSaving: false };
        let currentSwipedItem = null;
        let currentDebtModal = { index: null };
        let currentSavingModal = { index: null };
        let worthAssets = {};
        let worthChart = null;
        let currentWorthPeriod = '1m';
        let currentUpdateAsset = null;
        let currentHistoryAsset = null;
        let confirmCallback = null;
        let currentEditEntry = null;

        // Utility function to format numbers without trailing zeros
        function formatNumber(num) {
            if (num === 0) return '0';
            if (Number.isInteger(num)) return num.toString();
            return num.toFixed(2).replace(/\.00$/, '').replace(/(\d+)\.(\d+)/, (match, int, dec) => {
                return dec === '00' ? int : match;
            });
        }
        
        // Utility function to format currency
        function formatCurrency(num) {
            if (num === 0) return '0';
            if (Number.isInteger(num)) return num.toString();
            return num.toFixed(2).replace(/\.00$/, '');
        }

        // Worth Tracker Functions
        async function loadWorthData() {
            try {
                const { data, error } = await supabase
                    .from('assets')
                    .select('*');

                if (error) {
                    console.error('Error loading assets:', error);
                    worthAssets = {};
                    return;
                }

                if (data && data.length > 0) {
                    // Convert array format back to object format
                    worthAssets = {};
                    data.forEach(asset => {
                        worthAssets[asset.asset_name] = asset.history || [];
                    });
                    console.log('Worth data loaded:', worthAssets);
                } else {
                    worthAssets = {};
                }
            } catch (error) {
                console.error('Error in loadWorthData:', error);
                worthAssets = {};
            }
        }

        async function saveWorthData() {
            try {
                // Delete all existing assets
                const { error: deleteError } = await supabase
                    .from('assets')
                    .delete()
                    .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all

                if (deleteError) {
                    console.error('Error deleting assets:', deleteError);
                }

                // Convert object format to array format for database
                const assetsToInsert = Object.keys(worthAssets).map(name => ({
                    asset_name: name,
                    history: worthAssets[name]
                }));

                // Insert all assets
                if (assetsToInsert.length > 0) {
                    const { error: insertError } = await supabase
                        .from('assets')
                        .insert(assetsToInsert);

                    if (insertError) {
                        console.error('Error saving assets:', insertError);
                    } else {
                        console.log('Worth data saved:', worthAssets);
                    }
                }
            } catch (error) {
                console.error('Error in saveWorthData:', error);
            }
        }

        function showWorthToast(message, type = 'success') {
            // Toast notifications disabled - smooth animation only
        }

        function showConfirm(title, message, callback) {
            document.getElementById('confirmTitle').textContent = title;
            document.getElementById('confirmMessage').textContent = message;
            confirmCallback = callback;
            document.getElementById('confirmModal').classList.add('active');
        }

        function closeConfirmModal() {
            document.getElementById('confirmModal').classList.remove('active');
            confirmCallback = null;
        }

        function executeConfirmAction() {
            if (confirmCallback) confirmCallback();
            closeConfirmModal();
        }

        // Custom alert function (uses confirm modal with only OK button)
        function showAlert(title, message) {
            document.getElementById('confirmTitle').textContent = title;
            document.getElementById('confirmMessage').textContent = message;
            confirmCallback = null; // No callback for alerts
            
            // Temporarily hide Cancel button and change Delete to OK
            const modal = document.getElementById('confirmModal');
            const cancelBtn = modal.querySelector('.btn-text');
            const confirmBtn = modal.querySelector('.btn');
            
            if (cancelBtn) cancelBtn.style.display = 'none';
            if (confirmBtn) {
                confirmBtn.textContent = 'OK';
                confirmBtn.style.backgroundColor = 'var(--md-sys-color-primary)';
                confirmBtn.style.color = 'var(--md-sys-color-on-primary)';
            }
            
            modal.classList.add('active');
        }

        function closeConfirmModal() {
            const modal = document.getElementById('confirmModal');
            modal.classList.remove('active');
            confirmCallback = null;
            
            // Reset buttons to default state
            const cancelBtn = modal.querySelector('.btn-text');
            const confirmBtn = modal.querySelector('.btn');
            
            if (cancelBtn) cancelBtn.style.display = 'inline-flex';
            if (confirmBtn) {
                confirmBtn.textContent = 'Delete';
                confirmBtn.style.backgroundColor = 'var(--md-sys-color-error)';
                confirmBtn.style.color = 'var(--md-sys-color-on-error)';
            }
        }

        function executeConfirmAction() {
            if (confirmCallback) confirmCallback();
            closeConfirmModal();
        }

        function openAddAssetModal() {
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('assetDate').value = today;
            document.getElementById('assetName').value = '';
            document.getElementById('assetAmount').value = '';
            document.getElementById('addAssetModal').classList.add('active');
            document.getElementById('assetName').focus();
        }

        function closeAddAssetModal() {
            document.getElementById('addAssetModal').classList.remove('active');
        }

        async function saveAsset() {
            const name = document.getElementById('assetName').value.trim();
            const amount = parseFloat(document.getElementById('assetAmount').value);
            const date = document.getElementById('assetDate').value || new Date().toISOString().split('T')[0];

            if (!name) {
                showAlert('Validation Error', 'Please enter an asset name');
                return;
            }

            if (isNaN(amount) || amount < 0) {
                showAlert('Validation Error', 'Please enter a valid amount (0 or greater)');
                return;
            }

            worthAssets[name] = worthAssets[name] || [];
            worthAssets[name].push({
                amount: amount,
                date: date
            });
            
            // Sort by date
            worthAssets[name].sort((a, b) => new Date(a.date) - new Date(b.date));
            
            await saveWorthData();
            renderWorthView();
            closeAddAssetModal();
        }

        function openUpdateAssetModal() {
            if (!currentUpdateAsset) return;
            const asset = worthAssets[currentUpdateAsset];
            if (!asset || asset.length === 0) {
                currentUpdateAsset = 'Asset';
                worthAssets[currentUpdateAsset] = [];
            }
            const latest = asset ? asset[asset.length - 1] : { amount: 0, date: new Date().toISOString().split('T')[0] };
            const today = new Date().toISOString().split('T')[0];
            
            document.getElementById('updateAssetName').textContent = currentUpdateAsset;
            document.getElementById('currentAssetValue').textContent = formatCurrency(latest.amount);
            document.getElementById('lastUpdateDate').textContent = new Date(latest.date).toLocaleDateString('en-MY');
            document.getElementById('updateAmount').value = '';
            document.getElementById('updateDate').value = today;
            document.getElementById('updateAssetModal').classList.add('active');
        }

        function openUpdateAssetModalFromHistory() {
            currentUpdateAsset = currentHistoryAsset;
            closeHistoryModal();
            setTimeout(() => openUpdateAssetModal(), 300);
        }

        function closeUpdateAssetModal() {
            document.getElementById('updateAssetModal').classList.remove('active');
        }

        async function saveUpdate() {
            let amount = parseFloat(document.getElementById('updateAmount').value);
            let date = document.getElementById('updateDate').value;

            if (isNaN(amount) || amount < 0) {
                showAlert('Validation Error', 'Please enter a valid amount');
                return;
            }
            
            if (!date) {
                date = new Date().toISOString().split('T')[0];
            }

            if (!currentUpdateAsset) {
                currentUpdateAsset = 'Asset';
            }
            if (!worthAssets[currentUpdateAsset]) {
                worthAssets[currentUpdateAsset] = [];
            }

            worthAssets[currentUpdateAsset].push({
                amount: amount,
                date: date
            });
            
            // Sort by date
            worthAssets[currentUpdateAsset].sort((a, b) => new Date(a.date) - new Date(b.date));
            
            await saveWorthData();
            renderWorthView();
            closeUpdateAssetModal();
        }

        function openHistoryModal(name) {
            currentHistoryAsset = name;
            document.getElementById('historyAssetName').textContent = name;
            refreshHistoryModal(name);
            document.getElementById('historyModal').classList.add('active');
        }

        function closeHistoryModal() {
            document.getElementById('historyModal').classList.remove('active');
            currentHistoryAsset = null;
        }

        function confirmDeleteAsset() {
            if (!currentHistoryAsset) return;
            
            showConfirm('Delete Asset', `Are you sure you want to delete "${currentHistoryAsset}" and all its history?`, async () => {
                delete worthAssets[currentHistoryAsset];
                await saveWorthData();
                renderWorthView();
                closeHistoryModal();
            });
        }

        function refreshHistoryModal(assetName) {
            const history = worthAssets[assetName] || [];
            const historyList = document.getElementById('historyList');
            if (history.length === 0) {
                historyList.innerHTML = '<div class="empty-state"><span class="material-icons">history</span><p>No history yet</p></div>';
            } else {
                historyList.innerHTML = history.slice().reverse().map((entry, index) => {
                    const originalIndex = history.length - 1 - index;
                    return `
                        <div class="history-item">
                            <span class="history-date">${new Date(entry.date).toLocaleDateString('en-MY')}</span>
                            <span class="history-value">
                                RM ${formatCurrency(entry.amount)}
                                <button class="btn btn-icon btn-text" onclick="openEditEntryModal('${assetName}', ${originalIndex})" title="Edit" style="margin-left: 8px;">
                                    <span class="material-icons" style="font-size: 16px;">edit</span>
                                </button>
                                <button class="btn btn-icon btn-text" onclick="confirmDeleteEntry('${assetName}', ${originalIndex})" title="Delete" style="color: var(--md-sys-color-error);">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                        <polyline points="3 6 5 6 21 6"></polyline>
                                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                        <line x1="10" y1="11" x2="10" y2="17"></line>
                                        <line x1="14" y1="11" x2="14" y2="17"></line>
                                    </svg>
                                </button>
                            </span>
                        </div>
                    `;
                }).join('');
            }
        }

        function openEditEntryModal(assetName, index) {
            currentEditEntry = { assetName, index };
            const history = worthAssets[assetName];
            const entry = history[index];
            
            document.getElementById('editAmount').value = entry.amount;
            document.getElementById('editDate').value = entry.date;
            document.getElementById('editEntryModal').classList.add('active');
        }

        function closeEditEntryModal() {
            document.getElementById('editEntryModal').classList.remove('active');
            currentEditEntry = null;
        }

        async function saveEditEntry() {
            if (!currentEditEntry) return;
            
            const amount = parseFloat(document.getElementById('editAmount').value) || 0;
            const date = document.getElementById('editDate').value || new Date().toISOString().split('T')[0];
            
            const { assetName, index } = currentEditEntry;
            worthAssets[assetName][index] = { amount, date };
            
            // Sort by date
            worthAssets[assetName].sort((a, b) => new Date(a.date) - new Date(b.date));
            
            await saveWorthData();
            refreshHistoryModal(assetName);
            renderWorthView();
            closeEditEntryModal();
        }

        function confirmDeleteEntry(assetName, index) {
            const entry = worthAssets[assetName][index];
            showConfirm('Delete Entry', `Delete entry from ${new Date(entry.date).toLocaleDateString('en-MY')} (RM ${formatCurrency(entry.amount)})?`, async () => {
                await deleteEntry(assetName, index);
            });
        }

        async function deleteEntry(assetName, index) {
            worthAssets[assetName].splice(index, 1);
            
            // If no more entries, delete the asset
            if (worthAssets[assetName].length === 0) {
                delete worthAssets[assetName];
            }
            
            await saveWorthData();
            refreshHistoryModal(assetName);
            renderWorthView();
        }

        function changeWorthPeriod(period) {
            currentWorthPeriod = period;
            
            document.querySelectorAll('.period-btn').forEach(btn => btn.classList.remove('active'));
            document.getElementById('period-' + period).classList.add('active');
            
            updateWorthChart();
        }

        function renderWorthView() {
            const assetsList = document.getElementById('assetsList');
            const assetNames = Object.keys(worthAssets);
            
            if (assetNames.length === 0) {
                assetsList.innerHTML = '<div class="empty-state"><span class="material-icons">savings</span><p>No assets added yet</p></div>';
            } else {
                assetsList.innerHTML = assetNames.map(name => {
                    const history = worthAssets[name];
                    if (!history || history.length === 0) return '';
                    
                    const currentValue = history[history.length - 1].amount;
                    const currentDate = history[history.length - 1].date;
                    const firstValue = history[0].amount;
                    const pnl = currentValue - firstValue;
                    const pnlPercent = firstValue > 0 ? (pnl / firstValue) * 100 : 0;
                    const isPositive = pnl >= 0;
                    
                    return `
                        <div class="asset-card" onclick="openHistoryModal('${name}')" style="cursor: pointer;">
                            <div class="asset-info">
                                <div class="asset-icon">
                                    <span class="material-icons">account_balance</span>
                                </div>
                                <div>
                                    <div class="asset-name">${name}</div>
                                    <div class="asset-value" style="font-size: 12px; color: var(--md-sys-color-on-surface-variant);">Updated: ${new Date(currentDate).toLocaleDateString('en-MY')}</div>
                                </div>
                            </div>
                            <div style="text-align: right;">
                                <div class="asset-value" style="font-size: var(--font-size-lg); font-weight: 700;">RM ${formatCurrency(currentValue)}</div>
                                <div style="font-size: 12px; font-weight: 500; color: ${isPositive ? 'var(--income-color)' : 'var(--expense-color)'};">
                                    ${isPositive ? '+' : ''}RM ${formatCurrency(Math.abs(pnl))} (${isPositive ? '+' : ''}${formatCurrency(pnlPercent)}%)
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            }
            
            updateWorthChart();
        }

        function updateWorthChart() {
            const canvas = document.getElementById('worthChart');
            if (!canvas) {
                console.error('Chart canvas not found');
                return;
            }
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                console.error('Could not get canvas context');
                return;
            }
            
            // Check if Chart.js is loaded
            if (typeof Chart === 'undefined') {
                console.error('Chart.js not loaded');
                return;
            }
            
            const assetNames = Object.keys(worthAssets);
            
            if (assetNames.length === 0) {
                document.getElementById('totalWorth').textContent = '0';
                document.getElementById('worthChangeAmount').textContent = '+RM 0';
                document.getElementById('worthChangePercent').textContent = '(+0%)';
                
                // Clear chart
                if (worthChart) {
                    worthChart.destroy();
                    worthChart = null;
                }
                
                // Draw empty chart
                ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
                ctx.font = '14px Roboto';
                ctx.fillStyle = '#938F99';
                ctx.textAlign = 'center';
                ctx.fillText('Add assets to see your net worth over time', ctx.canvas.width / 2, ctx.canvas.height / 2);
                
                return;
            }

            // Collect all unique dates
            const allDates = new Set();
            assetNames.forEach(name => {
                worthAssets[name].forEach(entry => {
                    allDates.add(entry.date);
                });
            });
            
            const sortedDates = Array.from(allDates).sort();
            
            // Filter dates based on period
            let filteredDates = sortedDates;
            const now = new Date();
            
            if (currentWorthPeriod !== 'all') {
                let monthsToGoBack = 1;
                if (currentWorthPeriod === '6m') monthsToGoBack = 6;
                if (currentWorthPeriod === '1y') monthsToGoBack = 12;
                if (currentWorthPeriod === '2y') monthsToGoBack = 24;
                if (currentWorthPeriod === '5y') monthsToGoBack = 60;
                
                const cutoffDate = new Date(now);
                cutoffDate.setMonth(cutoffDate.getMonth() - monthsToGoBack);
                filteredDates = sortedDates.filter(date => new Date(date) >= cutoffDate);
            }

            // Build data for chart
            const chartData = filteredDates.map(date => {
                let total = 0;
                assetNames.forEach(name => {
                    const history = worthAssets[name];
                    if (history && history.length > 0) {
                        // Find the most recent entry on or before this date
                        // Start from the end (most recent) and work backwards
                        for (let i = history.length - 1; i >= 0; i--) {
                            if (history[i].date <= date) {
                                total += history[i].amount;
                                break;
                            }
                        }
                    }
                });
                return { date, total };
            });
            
            // Add current date if not present
            const todayStr = new Date().toISOString().split('T')[0];
            if (!chartData.find(d => d.date === todayStr)) {
                let totalToday = 0;
                assetNames.forEach(name => {
                    const history = worthAssets[name];
                    const latestEntry = history[history.length - 1];
                    totalToday += latestEntry.amount;
                });
                chartData.push({ date: todayStr, total: totalToday });
            }

            // Calculate total worth and change from first investment
            const totalWorth = chartData[chartData.length - 1]?.total || 0;
            
            // Calculate initial investment (sum of first entries for each asset)
            let initialInvestment = 0;
            assetNames.forEach(name => {
                const history = worthAssets[name];
                if (history && history.length > 0) {
                    initialInvestment += history[0].amount;
                }
            });
            
            const change = totalWorth - initialInvestment;
            const changePercent = initialInvestment > 0 ? (change / initialInvestment) * 100 : 0;

            document.getElementById('totalWorth').textContent = formatCurrency(totalWorth);
            document.getElementById('worthChangeAmount').textContent = (change >= 0 ? '+' : '') + 'RM ' + formatCurrency(Math.abs(change));
            document.getElementById('worthChangePercent').textContent = '(' + (change >= 0 ? '+' : '') + formatCurrency(changePercent) + '%)';
            
            const worthChangeEl = document.getElementById('worthChange');
            worthChangeEl.className = 'net-worth-change ' + (change >= 0 ? 'positive' : 'negative');
            document.getElementById('worthChangeIcon').textContent = change >= 0 ? 'trending_up' : 'trending_down';

            // Create chart
            if (worthChart) {
                worthChart.destroy();
            }

            const labels = chartData.map(d => {
                const date = new Date(d.date);
                return date.toLocaleDateString('en-MY', { month: 'short', day: 'numeric' });
            });
            const dataPoints = chartData.map(d => d.total);

            // Create gradient
            const gradient = ctx.createLinearGradient(0, 0, 0, 250);
            gradient.addColorStop(0, 'rgba(208, 188, 255, 0.5)');
            gradient.addColorStop(1, 'rgba(208, 188, 255, 0.0)');

            worthChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Net Worth',
                        data: dataPoints,
                        borderColor: '#D0BCFF',
                        backgroundColor: gradient,
                        borderWidth: 3,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 0,
                        pointHoverRadius: 6,
                        pointHoverBackgroundColor: '#D0BCFF',
                        pointHoverBorderColor: '#1E1E1E',
                        pointHoverBorderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: {
                        intersect: false,
                        mode: 'index'
                    },
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            backgroundColor: '#2D2D2D',
                            titleColor: '#E6E1E5',
                            bodyColor: '#E6E1E5',
                            borderColor: '#938F99',
                            borderWidth: 1,
                            padding: 12,
                            displayColors: false,
                            callbacks: {
                                label: function(context) {
                                    return 'RM ' + formatCurrency(context.parsed.y);
                                }
                            }
                        }
                    },
                    scales: {
                        x: {
                            grid: {
                                display: false
                            },
                            ticks: {
                                color: '#938F99',
                                maxTicksLimit: 6
                            }
                        },
                        y: {
                            grid: {
                                color: 'rgba(147, 143, 153, 0.2)'
                            },
                            ticks: {
                                color: '#938F99',
                                callback: function(value) {
                                    return 'RM ' + value.toLocaleString();
                                }
                            }
                        }
                    }
                }
            });
        }

        function calculateSavingSuggestion() {
            const targetAmount = parseFloat(document.getElementById('savingTarget').value) || 0;
            const initialAmount = parseFloat(document.getElementById('savingInitial').value) || 0;
            const targetDate = document.getElementById('savingTargetDate').value;
            
            if (!targetDate || targetAmount <= 0) {
                document.getElementById('savingSuggestion').style.display = 'none';
                return;
            }
            
            const today = new Date();
            const endDate = new Date(targetDate);
            const monthsDiff = (endDate.getFullYear() - today.getFullYear()) * 12 + (endDate.getMonth() - today.getMonth());
            
            if (monthsDiff <= 0) {
                document.getElementById('savingSuggestion').style.display = 'none';
                return;
            }
            
            const remainingAmount = targetAmount - initialAmount;
            if (remainingAmount <= 0) {
                document.getElementById('savingSuggestion').style.display = 'none';
                return;
            }
            
            const suggested = remainingAmount / monthsDiff;
            document.getElementById('suggestedAmount').textContent = 'RM ' + suggested.toFixed(2);
            document.getElementById('savingSuggestion').style.display = 'flex';
        }

        function getCurrentMonthKey() {
            const month = document.getElementById('monthPicker').value;
            const year = document.getElementById('yearPicker').value;
            return `${year}-${month}`;
        }

        function updateBalanceMonth() {
            const month = document.getElementById('monthPicker').value;
            const year = document.getElementById('yearPicker').value;
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const monthIndex = parseInt(month) - 1;
            document.getElementById('balanceMonth').textContent = `${monthNames[monthIndex]} ${year}`;
        }

        function populateYearDropdowns() {
            const currentYear = new Date().getFullYear();
            const yearPicker = document.getElementById('yearPicker');
            const debtStartYear = document.getElementById('debtStartYear');
            
            for (let year = currentYear - 5; year <= currentYear + 5; year++) {
                const option1 = document.createElement('option');
                option1.value = year;
                option1.textContent = year;
                if (year === currentYear) option1.selected = true;
                yearPicker.appendChild(option1);

                const option2 = document.createElement('option');
                option2.value = year;
                option2.textContent = year;
                if (year === currentYear) option2.selected = true;
                debtStartYear.appendChild(option2);
            }
        }

        async function initializeData() {
            try {
                // Load transactions from Supabase
                const { data: transactions, error: transError } = await supabase
                    .from('transactions')
                    .select('*');

                if (transError) {
                    console.error('Error loading transactions:', transError);
                    allData = {};
                } else if (transactions && transactions.length > 0) {
                    // Group transactions by month
                    allData = {};
                    transactions.forEach(trans => {
                        if (!allData[trans.month_key]) {
                            allData[trans.month_key] = {
                                income: [],
                                expense: []
                            };
                        }
                        
                        if (trans.type === 'income') {
                            allData[trans.month_key].income.push({
                                name: trans.name,
                                amount: trans.amount
                            });
                        } else if (trans.type === 'expense') {
                            allData[trans.month_key].expense.push({
                                name: trans.name,
                                amount: trans.amount
                            });
                        }
                    });
                } else {
                    allData = {};
                }

                // Load debts from Supabase
                const { data: debts, error: debtsError } = await supabase
                    .from('debts')
                    .select('*');

                if (debtsError) {
                    console.error('Error loading debts:', debtsError);
                    allDebts = [];
                } else if (debts && debts.length > 0) {
                    allDebts = debts.map(debt => ({
                        name: debt.name,
                        platform: debt.platform,
                        includeInTotal: debt.include_in_total,
                        dueDay: debt.due_day,
                        isAdvanced: debt.is_advanced,
                        totalAmount: debt.total_amount,
                        monthlyPayment: debt.monthly_payment,
                        monthlyAmounts: debt.monthly_amounts,
                        duration: debt.duration,
                        startMonth: debt.start_month,
                        startYear: debt.start_year,
                        alreadyPaidCount: debt.already_paid_count,
                        paidMonths: debt.paid_months || []
                    }));
                } else {
                    allDebts = [];
                }

                // Load savings from Supabase
                const { data: savings, error: savingsError } = await supabase
                    .from('savings')
                    .select('*');

                if (savingsError) {
                    console.error('Error loading savings:', savingsError);
                    allSavings = [];
                } else if (savings && savings.length > 0) {
                    allSavings = savings.map(saving => ({
                        name: saving.name,
                        includeInTotal: saving.include_in_total,
                        targetAmount: saving.target_amount,
                        targetDate: saving.target_date,
                        platform: saving.platform,
                        initialAmount: saving.initial_amount,
                        monthlyAmount: saving.monthly_amount,
                        duration: saving.duration,
                        savedMonths: saving.saved_months || []
                    }));
                } else {
                    allSavings = [];
                }

                // Load worth assets
                await loadWorthData();
                
                populateYearDropdowns();
                const currentMonth = String(new Date().getMonth() + 1).padStart(2, '0');
                document.getElementById('monthPicker').value = currentMonth;
                changeMonth();
            } catch (error) {
                console.error('Error in initializeData:', error);
                allData = {};
                allDebts = [];
                allSavings = [];
                worthAssets = {};
                
                populateYearDropdowns();
                const currentMonth = String(new Date().getMonth() + 1).padStart(2, '0');
                document.getElementById('monthPicker').value = currentMonth;
                changeMonth();
            }
        }

        function changeMonth() {
            currentMonthKey = getCurrentMonthKey();

            if (!allData[currentMonthKey]) {
                allData[currentMonthKey] = {
                    income: [],
                    expense: []
                };
            }

            updateBalanceMonth();
            render();
        }

        async function saveAllData() {
            // Save transactions to Supabase
            try {
                const monthKey = currentMonthKey;
                const data = allData[monthKey];
                
                if (!data) return;

                // First, delete existing transactions for this month
                const { error: deleteError } = await supabase
                    .from('transactions')
                    .delete()
                    .eq('month_key', monthKey);

                if (deleteError) {
                    console.error('Error deleting old transactions:', deleteError);
                    return;
                }

                // Prepare all transactions
                const transactions = [];
                
                // Add income transactions
                data.income.forEach(item => {
                    transactions.push({
                        month_key: monthKey,
                        type: 'income',
                        name: item.name,
                        amount: item.amount
                    });
                });

                // Add expense transactions
                data.expense.forEach(item => {
                    transactions.push({
                        month_key: monthKey,
                        type: 'expense',
                        name: item.name,
                        amount: item.amount
                    });
                });

                // Insert all transactions
                if (transactions.length > 0) {
                    const { error: insertError } = await supabase
                        .from('transactions')
                        .insert(transactions);

                    if (insertError) {
                        console.error('Error saving transactions:', insertError);
                    }
                }
            } catch (error) {
                console.error('Error in saveAllData:', error);
            }
        }

        async function saveDebts() {
            try {
                // Delete all existing debts
                const { error: deleteError } = await supabase
                    .from('debts')
                    .delete()
                    .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all

                if (deleteError) {
                    console.error('Error deleting debts:', deleteError);
                }

                // Insert all debts
                if (allDebts.length > 0) {
                    const debtsToInsert = allDebts.map(debt => ({
                        name: debt.name,
                        platform: debt.platform || null,
                        include_in_total: debt.includeInTotal !== false,
                        due_day: debt.dueDay || null,
                        is_advanced: debt.isAdvanced || false,
                        total_amount: debt.totalAmount,
                        monthly_payment: debt.monthlyPayment || null,
                        monthly_amounts: debt.monthlyAmounts || null,
                        duration: debt.duration,
                        start_month: debt.startMonth,
                        start_year: debt.startYear,
                        already_paid_count: debt.alreadyPaidCount || 0,
                        paid_months: debt.paidMonths || []
                    }));

                    const { error: insertError } = await supabase
                        .from('debts')
                        .insert(debtsToInsert);

                    if (insertError) {
                        console.error('Error saving debts:', insertError);
                    }
                }
            } catch (error) {
                console.error('Error in saveDebts:', error);
            }
        }

        async function saveSavingsData() {
            try {
                // Delete all existing savings
                const { error: deleteError } = await supabase
                    .from('savings')
                    .delete()
                    .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all

                if (deleteError) {
                    console.error('Error deleting savings:', deleteError);
                }

                // Insert all savings
                if (allSavings.length > 0) {
                    const savingsToInsert = allSavings.map(saving => ({
                        name: saving.name,
                        include_in_total: saving.includeInTotal !== false,
                        target_amount: saving.targetAmount,
                        target_date: saving.targetDate || null,
                        platform: saving.platform || null,
                        initial_amount: saving.initialAmount || 0,
                        monthly_amount: saving.monthlyAmount,
                        duration: saving.duration,
                        saved_months: saving.savedMonths || []
                    }));

                    const { error: insertError } = await supabase
                        .from('savings')
                        .insert(savingsToInsert);

                    if (insertError) {
                        console.error('Error saving savings:', insertError);
                    }
                }
            } catch (error) {
                console.error('Error in saveSavingsData:', error);
            }
        }

        function getCurrentData() {
            return allData[currentMonthKey];
        }

        function showToast(message) {
            // Toast notifications disabled - smooth animation only
        }

        function switchView(view) {
            document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
            document.getElementById(view + 'View').classList.add('active');
            
            document.querySelectorAll('.bottom-nav-item').forEach(btn => {
                btn.classList.remove('active');
            });
            
            document.getElementById(view + 'Btn').classList.add('active');

            // Show/hide month/year picker based on view
            const monthYearPicker = document.getElementById('monthYearPicker');
            if (view === 'home') {
                monthYearPicker.style.display = 'flex';
            } else {
                monthYearPicker.style.display = 'none';
            }

            if (view === 'debt') {
                renderDebts();
            } else if (view === 'saving') {
                renderSavings();
            } else if (view === 'worth') {
                renderWorthView();
            }
        }

        function calculateTotalDebt() {
            const monthly = parseFloat(document.getElementById('debtMonthly').value) || 0;
            const duration = parseInt(document.getElementById('debtDuration').value) || 0;
            const total = monthly * duration;
            document.getElementById('debtTotal').value = total.toFixed(2);
        }

        function toggleAdvancedMode() {
            const isAdvanced = document.getElementById('advancedModeCheckbox').checked;
            document.getElementById('simpleMode').style.display = isAdvanced ? 'none' : 'block';
            document.getElementById('advancedModeContainer').style.display = isAdvanced ? 'block' : 'none';
        }

        function generateAdvancedFields() {
            const duration = parseInt(document.getElementById('advancedDuration').value) || 0;
            const container = document.getElementById('advancedFieldsContainer');

            if (duration <= 0 || duration > 120) {
                container.innerHTML = '';
                return;
            }

            container.innerHTML = Array.from({length: duration}, (_, i) => `
                <div class="form-group" style="margin-bottom: 12px;">
                    <label class="form-label">Month ${i + 1} (RM)</label>
                    <input type="number" step="0.01" class="form-input advanced-month-input" placeholder="0.00" oninput="calculateAdvancedTotal()">
                </div>
            `).join('');
        }

        function calculateAdvancedTotal() {
            const inputs = document.querySelectorAll('.advanced-month-input');
            let total = 0;
            inputs.forEach(input => {
                total += parseFloat(input.value) || 0;
            });
            document.getElementById('advancedTotal').value = total.toFixed(2);
        }

        function openAddModal(type) {
            currentModal = { type, index: null };
            document.getElementById('modalTitle').textContent = `Add ${type.charAt(0).toUpperCase() + type.slice(1)}`;
            document.getElementById('entryName').value = '';
            document.getElementById('entryAmount').value = '';
            document.getElementById('deleteEntryBtn').style.display = 'none'; // Hide delete button when adding
            document.getElementById('entryModal').classList.add('active');
            document.getElementById('entryName').focus();
        }
        
        function openEditModal(type, index) {
            currentModal = { type, index };
            const entry = getCurrentData()[type][index];
            document.getElementById('modalTitle').textContent = `Edit ${type.charAt(0).toUpperCase() + type.slice(1)}`;
            document.getElementById('entryName').value = entry.name;
            document.getElementById('entryAmount').value = entry.amount;
            document.getElementById('deleteEntryBtn').style.display = 'inline-flex'; // Show delete button when editing
            document.getElementById('entryModal').classList.add('active');
        }
        
        function closeModal() {
            document.getElementById('entryModal').classList.remove('active');
        }

        async function deleteCurrentEntry() {
            if (currentModal.index === null) return; // Can't delete if adding new
            
            // Use custom modal confirmation instead of browser confirm
            showConfirm(
                'Delete Entry',
                'Are you sure you want to delete this entry? This action cannot be undone.',
                async () => {
                    const data = getCurrentData();
                    data[currentModal.type].splice(currentModal.index, 1);
                    await saveAllData();
                    render();
                    closeModal();
                }
            );
        }

        async function saveEntry() {
            const name = document.getElementById('entryName').value.trim();
            const amount = parseFloat(document.getElementById('entryAmount').value);

            if (!name) {
                showAlert('Validation Error', 'Please enter a name');
                return;
            }

            if (isNaN(amount) || amount < 0) {
                showAlert('Validation Error', 'Please enter a valid amount (0 or greater)');
                return;
            }

            const data = getCurrentData();
            if (currentModal.index === null) {
                data[currentModal.type].push({ name, amount });
            } else {
                data[currentModal.type][currentModal.index] = { name, amount };
            }

            await saveAllData();
            render();
            closeModal();
        }

        function openDebtModal(index = null) {
            currentDebtModal.index = index;

            document.getElementById('advancedModeCheckbox').checked = false;
            document.getElementById('simpleMode').style.display = 'block';
            document.getElementById('advancedModeContainer').style.display = 'none';

            const today = new Date();
            const currentMonth = String(today.getMonth() + 1).padStart(2, '0');
            const currentYear = today.getFullYear();

            if (index !== null) {
                const debt = allDebts[index];
                document.getElementById('debtModalTitle').textContent = 'Edit Debt';
                document.getElementById('debtName').value = debt.name;
                document.getElementById('debtPlatform').value = debt.platform || '';
                document.getElementById('debtIncludeInTotal').checked = debt.includeInTotal !== false;
                document.getElementById('debtStartMonth').value = String(debt.startMonth).padStart(2, '0');
                document.getElementById('debtStartYear').value = debt.startYear;
                document.getElementById('debtDueDay').value = debt.dueDay || '';
                document.getElementById('debtAlreadyPaid').value = debt.alreadyPaidCount || 0;

                if (debt.isAdvanced) {
                    document.getElementById('advancedModeCheckbox').checked = true;
                    document.getElementById('simpleMode').style.display = 'none';
                    document.getElementById('advancedModeContainer').style.display = 'block';
                    document.getElementById('advancedDuration').value = debt.duration;
                    generateAdvancedFields();
                    setTimeout(() => {
                        const inputs = document.querySelectorAll('.advanced-month-input');
                        debt.monthlyAmounts.forEach((amount, i) => {
                            if (inputs[i]) inputs[i].value = amount;
                        });
                        calculateAdvancedTotal();
                    }, 100);
                } else {
                    document.getElementById('debtMonthly').value = debt.monthlyPayment;
                    document.getElementById('debtDuration').value = debt.duration;
                    calculateTotalDebt();
                }
            } else {
                document.getElementById('debtModalTitle').textContent = 'Add Debt';
                document.getElementById('debtName').value = '';
                document.getElementById('debtPlatform').value = '';
                document.getElementById('debtIncludeInTotal').checked = true;
                document.getElementById('debtStartMonth').value = currentMonth;
                document.getElementById('debtStartYear').value = currentYear;
                document.getElementById('debtDueDay').value = '';
                document.getElementById('debtAlreadyPaid').value = '0';
                document.getElementById('debtMonthly').value = '';
                document.getElementById('debtDuration').value = '';
                document.getElementById('debtTotal').value = '';
                document.getElementById('advancedDuration').value = '';
                document.getElementById('advancedFieldsContainer').innerHTML = '';
                document.getElementById('advancedTotal').value = '';
            }

            document.getElementById('debtModal').classList.add('active');
        }

        function closeDebtModal() {
            document.getElementById('debtModal').classList.remove('active');
        }

        async function saveDebt() {
            const name = document.getElementById('debtName').value.trim();
            const platform = document.getElementById('debtPlatform').value.trim();
            const includeInTotal = document.getElementById('debtIncludeInTotal').checked;
            const startMonth = parseInt(document.getElementById('debtStartMonth').value);
            const startYear = parseInt(document.getElementById('debtStartYear').value);
            const dueDay = parseInt(document.getElementById('debtDueDay').value);
            const alreadyPaid = parseInt(document.getElementById('debtAlreadyPaid').value) || 0;
            const isAdvanced = document.getElementById('advancedModeCheckbox').checked;

            if (!name) {
                showAlert('Validation Error', 'Please enter a debt name');
                return;
            }

            let debt;

            if (isAdvanced) {
                const duration = parseInt(document.getElementById('advancedDuration').value);
                if (!duration || duration <= 0) {
                    showAlert('Validation Error', 'Please enter a valid duration');
                    return;
                }

                const inputs = document.querySelectorAll('.advanced-month-input');
                const monthlyAmounts = Array.from(inputs).map(input => parseFloat(input.value) || 0);
                const totalAmount = monthlyAmounts.reduce((sum, val) => sum + val, 0);

                if (totalAmount <= 0) {
                    showAlert('Validation Error', 'Total debt amount must be greater than 0');
                    return;
                }

                const paidMonths = Array.from({length: Math.min(alreadyPaid, duration)}, (_, i) => i + 1);

                debt = {
                    name,
                    platform,
                    includeInTotal,
                    dueDay,
                    isAdvanced: true,
                    totalAmount,
                    monthlyAmounts,
                    duration,
                    startMonth,
                    startYear,
                    alreadyPaidCount: alreadyPaid,
                    paidMonths: currentDebtModal.index !== null ? allDebts[currentDebtModal.index].paidMonths || paidMonths : paidMonths
                };
            } else {
                const monthlyPayment = parseFloat(document.getElementById('debtMonthly').value);
                const duration = parseInt(document.getElementById('debtDuration').value);

                if (isNaN(monthlyPayment) || monthlyPayment <= 0) {
                    showAlert('Validation Error', 'Please enter a valid monthly payment greater than 0');
                    return;
                }

                if (!duration || duration <= 0) {
                    showAlert('Validation Error', 'Please enter a valid duration');
                    return;
                }

                const totalAmount = parseFloat(document.getElementById('debtTotal').value) || monthlyPayment * duration;

                const paidMonths = Array.from({length: Math.min(alreadyPaid, duration)}, (_, i) => i + 1);

                debt = {
                    name,
                    platform,
                    includeInTotal,
                    dueDay,
                    isAdvanced: false,
                    totalAmount,
                    monthlyPayment,
                    duration,
                    startMonth,
                    startYear,
                    alreadyPaidCount: alreadyPaid,
                    paidMonths: currentDebtModal.index !== null ? allDebts[currentDebtModal.index].paidMonths || paidMonths : paidMonths
                };
            }

            if (currentDebtModal.index === null) {
                allDebts.push(debt);
            } else {
                allDebts[currentDebtModal.index] = debt;
            }

            await saveDebts();
            renderDebts();
            closeDebtModal();
        }

        function openSavingModal(index = null) {
            currentSavingModal.index = index;

            if (index !== null) {
                const saving = allSavings[index];
                document.getElementById('savingModalTitle').textContent = 'Edit Saving Goal';
                document.getElementById('savingName').value = saving.name;
                document.getElementById('savingIncludeInTotal').checked = saving.includeInTotal !== false;
                document.getElementById('savingTarget').value = saving.targetAmount;
                document.getElementById('savingTargetDate').value = saving.targetDate || '';
                document.getElementById('savingPlatform').value = saving.platform || '';
                document.getElementById('savingInitial').value = saving.initialAmount || 0;
                document.getElementById('savingMonthly').value = saving.monthlyAmount;
                document.getElementById('savingDuration').value = saving.duration;
                calculateSavingSuggestion();
            } else {
                document.getElementById('savingModalTitle').textContent = 'Add Saving Goal';
                document.getElementById('savingName').value = '';
                document.getElementById('savingIncludeInTotal').checked = true;
                document.getElementById('savingTarget').value = '';
                document.getElementById('savingTargetDate').value = '';
                document.getElementById('savingPlatform').value = '';
                document.getElementById('savingInitial').value = '';
                document.getElementById('savingMonthly').value = '';
                document.getElementById('savingDuration').value = '';
                document.getElementById('savingSuggestion').style.display = 'none';
            }

            document.getElementById('savingModal').classList.add('active');
        }

        function closeSavingModal() {
            document.getElementById('savingModal').classList.remove('active');
        }

        async function saveSaving() {
            const name = document.getElementById('savingName').value.trim();
            const includeInTotal = document.getElementById('savingIncludeInTotal').checked;
            const targetAmount = parseFloat(document.getElementById('savingTarget').value);
            const targetDate = document.getElementById('savingTargetDate').value;
            const platform = document.getElementById('savingPlatform').value.trim();
            const initialAmount = parseFloat(document.getElementById('savingInitial').value) || 0;
            const monthlyAmount = parseFloat(document.getElementById('savingMonthly').value);
            const duration = parseInt(document.getElementById('savingDuration').value);

            if (!name) {
                showAlert('Validation Error', 'Please enter a saving goal name');
                return;
            }

            if (isNaN(targetAmount) || targetAmount <= 0) {
                showAlert('Validation Error', 'Please enter a valid target amount greater than 0');
                return;
            }

            if (isNaN(monthlyAmount) || monthlyAmount <= 0) {
                showAlert('Validation Error', 'Please enter a valid monthly amount greater than 0');
                return;
            }

            if (!duration || duration <= 0) {
                showAlert('Validation Error', 'Please enter a valid duration');
                return;
            }

            const saving = {
                name,
                includeInTotal,
                targetAmount,
                targetDate,
                platform,
                initialAmount,
                monthlyAmount,
                duration,
                savedMonths: currentSavingModal.index !== null ? allSavings[currentSavingModal.index].savedMonths || [] : []
            };

            if (currentSavingModal.index === null) {
                allSavings.push(saving);
            } else {
                allSavings[currentSavingModal.index] = saving;
            }

            await saveSavingsData();
            renderSavings();
            closeSavingModal();
        }

        async function toggleSavingMonth(savingIndex, month) {
            const saving = allSavings[savingIndex];

            if (!saving.savedMonths) saving.savedMonths = [];

            const index = saving.savedMonths.indexOf(month);
            if (index > -1) {
                saving.savedMonths.splice(index, 1);
            } else {
                saving.savedMonths.push(month);
            }

            await saveSavingsData();
            renderSavings();
        }

        async function toggleDebtPayment(debtIndex, month) {
            const debt = allDebts[debtIndex];

            if (!debt.paidMonths) debt.paidMonths = [];

            const index = debt.paidMonths.indexOf(month);
            if (index > -1) {
                debt.paidMonths.splice(index, 1);
            } else {
                debt.paidMonths.push(month);
            }

            await saveDebts();
            renderDebts();
        }

        function openDeleteModal(type, index, isDebt = false, isSaving = false) {
            deleteTarget = { type, index, isDebt, isSaving };
            document.getElementById('deleteModal').classList.add('active');
        }

        function closeDeleteModal() {
            document.getElementById('deleteModal').classList.remove('active');
        }

        async function confirmDelete() {
            if (deleteTarget.isSaving) {
                allSavings.splice(deleteTarget.index, 1);
                await saveSavingsData();
                renderSavings();
            } else if (deleteTarget.isDebt) {
                allDebts.splice(deleteTarget.index, 1);
                await saveDebts();
                renderDebts();
            } else {
                const data = getCurrentData();
                data[deleteTarget.type].splice(deleteTarget.index, 1);
                await saveAllData();
                render();
            }
            closeDeleteModal();
        }

        function setupSwipe(element, type, index) {
            let startX = 0;
            let currentX = 0;
            let isDragging = false;
            const content = element.querySelector('.swipe-content');
            const actionsWidth = 72; // 2 buttons × 36px

            element.addEventListener('touchstart', (e) => {
                startX = e.touches[0].clientX;
                isDragging = true;
                content.style.transition = 'none';
            });

            element.addEventListener('touchmove', (e) => {
                if (!isDragging) return;

                currentX = e.touches[0].clientX;
                const diffX = startX - currentX;

                // Only allow swiping left (diffX > 0)
                if (diffX > 0 && diffX <= actionsWidth) {
                    content.style.transform = `translateX(-${diffX}px)`;
                } else if (diffX > actionsWidth) {
                    content.style.transform = `translateX(-${actionsWidth}px)`;
                }
            });

            element.addEventListener('touchend', (e) => {
                if (!isDragging) return;
                isDragging = false;

                const diffX = startX - currentX;
                content.style.transition = 'transform 0.25s ease';

                // Close any other open swipe
                if (currentSwipedItem && currentSwipedItem !== element) {
                    const prevContent = currentSwipedItem.querySelector('.swipe-content');
                    prevContent.style.transform = 'translateX(0)';
                }

                // Threshold to show actions (40px)
                if (diffX > 40) {
                    content.style.transform = `translateX(-${actionsWidth}px)`;
                    currentSwipedItem = element;
                } else {
                    content.style.transform = 'translateX(0)';
                    if (currentSwipedItem === element) {
                        currentSwipedItem = null;
                    }
                }
            });

            // Click on content - if swiped, close swipe; if not swiped, allow click-through to edit
            content.addEventListener('click', (e) => {
                if (currentSwipedItem === element) {
                    e.stopPropagation();
                    e.preventDefault();
                    content.style.transform = 'translateX(0)';
                    currentSwipedItem = null;
                }
                // If not swiped, allow the onclick to fire for editing
            });
        }

        function renderSavings() {
            const savingList = document.getElementById('savingList');

            if (!allSavings || allSavings.length === 0) {
                savingList.innerHTML = '<div class="empty-state"><span class="material-icons">account_balance_wallet</span><p>No saving goals added</p></div>';
                document.getElementById('nextMonthSaving').textContent = '0.00';
                return;
            }

            let totalNextMonth = 0;

            savingList.innerHTML = allSavings.map((saving, savingIndex) => {
                const saved = saving.savedMonths ? saving.savedMonths.length : 0;
                const savedAmount = (saving.initialAmount || 0) + (saved * saving.monthlyAmount);
                const remaining = saving.targetAmount - savedAmount;
                const progress = (savedAmount / saving.targetAmount) * 100;
                const circumference = 2 * Math.PI * 52;
                const strokeDashoffset = circumference - (progress / 100) * circumference;

                if (saved < saving.duration && saving.includeInTotal !== false) {
                    totalNextMonth += saving.monthlyAmount;
                }

                const targetDateText = saving.targetDate ? new Date(saving.targetDate).toLocaleDateString('en-MY', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Not set';

                let suggestionText = '';
                if (saving.targetDate) {
                    const today = new Date();
                    const endDate = new Date(saving.targetDate);
                    const monthsDiff = (endDate.getFullYear() - today.getFullYear()) * 12 + (endDate.getMonth() - today.getMonth());
                    if (monthsDiff > 0) {
                        const suggested = (saving.targetAmount - savedAmount) / monthsDiff;
                        suggestionText = `<div style="display: flex; align-items: center; gap: 4px; color: var(--md-sys-color-secondary); font-weight: 500;"><span class="material-icons" style="font-size: 16px;">lightbulb</span> Suggestion: RM ${Math.max(0, suggested).toFixed(2)}/month</div>`;
                    }
                }

                const excludedBadge = saving.includeInTotal === false ? '<span style="margin-left: 8px; font-size: 10px; background-color: var(--md-sys-color-surface-variant); color: var(--md-sys-color-on-surface-variant); padding: 2px 8px; border-radius: 4px;">Excluded</span>' : '';

                return `
                    <div class="card" style="margin-bottom: 16px;">
                        <div class="card-body">
                            <div style="display: flex; gap: 16px; margin-bottom: 16px;">
                                <div class="circular-progress">
                                    <svg width="120" height="120">
                                        <circle class="circular-progress-bg" cx="60" cy="60" r="52"></circle>
                                        <circle class="circular-progress-bar" cx="60" cy="60" r="52"
                                            stroke-dasharray="${circumference}"
                                            stroke-dashoffset="${strokeDashoffset}"></circle>
                                    </svg>
                                    <div class="circular-progress-text">
                                        <div class="circular-progress-value">${Math.min(progress, 100).toFixed(0)}%</div>
                                        <div class="circular-progress-label">${saved}/${saving.duration}</div>
                                    </div>
                                </div>
                                <div style="flex: 1;">
                                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                                        <h3 style="font-weight: 500; color: var(--md-sys-color-on-surface);">${saving.name}${excludedBadge}</h3>
                                        <div style="display: flex; gap: 4px;">
                                            <button class="btn btn-icon btn-text" onclick="openSavingModal(${savingIndex})">
                                                <span class="material-icons">edit</span>
                                            </button>
                                            <button class="btn btn-icon btn-text" onclick="openDeleteModal('saving', ${savingIndex}, false, true)" style="color: var(--md-sys-color-error);">
                                                <span class="material-icons">delete</span>
                                            </button>
                                        </div>
                                    </div>
                                    <div style="font-size: 12px; color: var(--md-sys-color-on-surface-variant); display: flex; flex-direction: column; gap: 4px;">
                                        ${suggestionText}
                                        ${saving.platform ? `<div style="display: flex; align-items: center; gap: 4px;"><span class="material-icons" style="font-size: 16px;">business</span> ${saving.platform}</div>` : ''}
                                        <div style="display: flex; align-items: center; gap: 4px;"><span class="material-icons" style="font-size: 16px;">flag</span> Target: RM ${formatCurrency(saving.targetAmount)}</div>
                                        <div style="display: flex; align-items: center; gap: 4px;"><span class="material-icons" style="font-size: 16px;">event</span> ${targetDateText}</div>
                                        <div style="display: flex; align-items: center; gap: 4px;"><span class="material-icons" style="font-size: 16px;">schedule</span> RM ${formatCurrency(saving.monthlyAmount)}/month</div>
                                        <div style="display: flex; align-items: center; gap: 4px; color: var(--income-color);"><span class="material-icons" style="font-size: 16px;">check_circle</span> Saved: RM ${formatCurrency(savedAmount)}</div>
                                        <div style="display: flex; align-items: center; gap: 4px; color: var(--expense-color);"><span class="material-icons" style="font-size: 16px;">hourglass_empty</span> RM ${formatCurrency(remaining)} remaining</div>
                                    </div>
                                </div>
                            </div>

                            <div class="month-grid">
                                ${Array.from({length: saving.duration}, (_, i) => {
                                    const month = i + 1;
                                    const isSaved = saving.savedMonths && saving.savedMonths.includes(month);
                                    return `
                                        <button 
                                            onclick="toggleSavingMonth(${savingIndex}, ${month})"
                                            class="month-btn ${isSaved ? 'paid' : ''}"
                                        >
                                            <span class="month-label">${month}</span>
                                        </button>
                                    `;
                                }).join('')}
                            </div>

                            <button class="btn btn-tonal" style="width: 100%; margin-top: 12px;" onclick="addExtraMonthToSaving(${savingIndex})">
                                <span class="material-icons">add</span>
                                Add Extra Month
                            </button>
                        </div>
                    </div>
                `;
            }).join('');

            document.getElementById('nextMonthSaving').textContent = formatCurrency(totalNextMonth);
        }

        async function addExtraMonthToSaving(savingIndex) {
            const saving = allSavings[savingIndex];
            const duration = saving.duration;
            
            if (!saving.savedMonths) saving.savedMonths = [];
            
            const currentDuration = Math.max(duration, saving.savedMonths.length);
            saving.duration = currentDuration + 1;
            
            await saveSavingsData();
            renderSavings();
        }

        function renderDebts() {
            const debtList = document.getElementById('debtList');

            if (!allDebts || allDebts.length === 0) {
                debtList.innerHTML = '<div class="empty-state"><span class="material-icons">credit_card</span><p>No debts added</p></div>';
                document.getElementById('totalDebtAmount').textContent = '0.00';
                document.getElementById('nextMonthDebt').textContent = '0.00';
                return;
            }

            let totalDebt = 0;
            let totalNextMonth = 0;

            debtList.innerHTML = allDebts.map((debt, debtIndex) => {
                const paid = debt.paidMonths ? debt.paidMonths.length : 0;
                const alreadyPaidCount = debt.alreadyPaidCount || 0;
                let remaining;
                let nextMonthPayment = 0;

                if (debt.isAdvanced) {
                    const paidAmount = debt.paidMonths.reduce((sum, month) => {
                        return sum + (debt.monthlyAmounts[month - 1] || 0);
                    }, 0);
                    const alreadyPaidAmount = Array.from({length: alreadyPaidCount}, (_, i) => debt.monthlyAmounts[i] || 0).reduce((sum, val) => sum + val, 0);
                    remaining = debt.totalAmount - paidAmount - alreadyPaidAmount;

                    if (paid < debt.duration && debt.includeInTotal !== false) {
                        nextMonthPayment = debt.monthlyAmounts[paid] || 0;
                    }
                } else {
                    remaining = debt.totalAmount - (paid * debt.monthlyPayment) - (alreadyPaidCount * debt.monthlyPayment);

                    if (paid < debt.duration && debt.includeInTotal !== false) {
                        nextMonthPayment = debt.monthlyPayment;
                    }
                }

                totalDebt += Math.max(0, remaining);
                totalNextMonth += nextMonthPayment;

                const progress = (paid / debt.duration) * 100;
                const nextDue = getNextDueDate(debt.dueDay, paid, debt.startMonth || 1, debt.startYear || new Date().getFullYear());

                const excludedBadge = debt.includeInTotal === false ? '<span style="margin-left: 8px; font-size: 10px; background-color: var(--md-sys-color-surface-variant); color: var(--md-sys-color-on-surface-variant); padding: 2px 8px; border-radius: 4px;">Excluded</span>' : '';

                return `
                    <div class="card" style="margin-bottom: 16px;">
                        <div class="card-body">
                            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
                                <div style="flex: 1;">
                                    <h3 style="font-weight: 500; color: var(--md-sys-color-on-surface); margin-bottom: 4px;">${debt.name}${excludedBadge}</h3>
                                    <div style="font-size: 12px; color: var(--md-sys-color-on-surface-variant);">
                                        ${debt.platform ? `<div style="color: var(--md-sys-color-primary); margin-bottom: 4px;">📱 ${debt.platform}</div>` : ''}
                                        <div>Total: RM ${formatCurrency(debt.totalAmount)}</div>
                                        ${!debt.isAdvanced ? `<div>Monthly: RM ${formatCurrency(debt.monthlyPayment)}</div>` : '<div style="color: var(--md-sys-color-tertiary);">Advanced (Variable)</div>'}
                                        ${alreadyPaidCount > 0 ? `<div style="color: var(--income-color);">Already paid: ${alreadyPaidCount} months</div>` : ''}
                                        <div style="color: var(--expense-color); font-weight: 500;">Remaining: RM ${formatCurrency(Math.max(0, remaining))}</div>
                                        <div style="display: flex; align-items: center; gap: 4px; margin-top: 4px;"><span class="material-icons" style="font-size: 16px;">event</span> Next Due: ${nextDue}</div>
                                    </div>
                                </div>
                                <div style="display: flex; gap: 4px;">
                                    <button class="btn btn-icon btn-text" onclick="openDebtModal(${debtIndex})">
                                        <span class="material-icons">edit</span>
                                    </button>
                                    <button class="btn btn-icon btn-text" onclick="openDeleteModal('debt', ${debtIndex}, true)" style="color: var(--md-sys-color-error);">
                                        <span class="material-icons">delete</span>
                                    </button>
                                </div>
                            </div>

                            <div style="margin-bottom: 12px;">
                                <div style="display: flex; justify-content: space-between; font-size: 12px; color: var(--md-sys-color-on-surface-variant); margin-bottom: 4px;">
                                    <span>${paid} / ${debt.duration} months</span>
                                    <span>${progress.toFixed(0)}%</span>
                                </div>
                                <div class="progress-bar">
                                    <div class="progress-fill orange" style="width: ${progress}%"></div>
                                </div>
                            </div>

                            <div class="month-grid">
                                ${Array.from({length: debt.duration}, (_, i) => {
                                    const month = i + 1;
                                    const isPaid = debt.paidMonths && debt.paidMonths.includes(month);
                                    const monthYear = getMonthYearForDebtMonth(debt.startMonth || 1, debt.startYear || new Date().getFullYear(), month);
                                    return `
                                        <button 
                                            onclick="toggleDebtPayment(${debtIndex}, ${month})"
                                            class="month-btn ${isPaid ? 'paid' : ''}"
                                        >
                                            <span class="month-label">${month}</span>
                                            <span class="month-year">${monthYear}</span>
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            document.getElementById('totalDebtAmount').textContent = formatCurrency(totalDebt);
            document.getElementById('nextMonthDebt').textContent = formatCurrency(totalNextMonth);
        }

        function getNextDueDate(dueDay, paidMonths, startMonth, startYear) {
            if (!dueDay) return 'Not set';
            
            const nextPaymentIndex = paidMonths;
            const targetDate = new Date(startYear, startMonth - 1 + nextPaymentIndex, dueDay);
            
            if (targetDate < new Date()) {
                return 'Overdue';
            }
            
            return targetDate.toLocaleDateString('en-MY', { year: 'numeric', month: 'short', day: 'numeric' });
        }

        function getMonthYearForDebtMonth(startMonth, startYear, monthNumber) {
            const targetDate = new Date(startYear, startMonth - 1 + monthNumber - 1, 1);
            return targetDate.toLocaleDateString('en-MY', { month: 'short', year: '2-digit' });
        }

        function render() {
            const data = getCurrentData();
            const incomeList = document.getElementById('incomeList');
            const expenseList = document.getElementById('expenseList');

            incomeList.innerHTML = data.income.map((item, index) => `
                <div class="swipe-container" data-type="income" data-index="${index}">
                    <div class="swipe-actions">
                        <button class="swipe-action-btn edit" onclick="openEditModal('income', ${index})" title="Edit">
                            <span class="material-icons">edit_note</span>
                        </button>
                        <button class="swipe-action-btn delete" onclick="openDeleteModal('income', ${index})" title="Delete">
                            <span class="material-icons">delete</span>
                        </button>
                    </div>
                    <div class="swipe-content" onclick="openEditModal('income', ${index})" style="cursor: pointer;">
                        <div class="swipe-text">
                            <span class="swipe-name">${item.name}</span>
                            <span class="swipe-amount income">+${formatNumber(item.amount)}</span>
                        </div>
                    </div>
                </div>
            `).join('');

            expenseList.innerHTML = data.expense.map((item, index) => `
                <div class="swipe-container" data-type="expense" data-index="${index}">
                    <div class="swipe-actions">
                        <button class="swipe-action-btn edit" onclick="openEditModal('expense', ${index})" title="Edit">
                            <span class="material-icons">edit_note</span>
                        </button>
                        <button class="swipe-action-btn delete" onclick="openDeleteModal('expense', ${index})" title="Delete">
                            <span class="material-icons">delete</span>
                        </button>
                    </div>
                    <div class="swipe-content" onclick="openEditModal('expense', ${index})" style="cursor: pointer;">
                        <div class="swipe-text">
                            <span class="swipe-name">${item.name}</span>
                            <span class="swipe-amount expense">-${formatNumber(item.amount)}</span>
                        </div>
                    </div>
                </div>
            `).join('');

            document.querySelectorAll('.swipe-container').forEach(container => {
                const type = container.dataset.type;
                const index = parseInt(container.dataset.index);
                setupSwipe(container, type, index);
            });

            const incomeTotal = data.income.reduce((sum, item) => sum + item.amount, 0);
            const expenseTotal = data.expense.reduce((sum, item) => sum + item.amount, 0);
            const balance = incomeTotal - expenseTotal;

            document.getElementById('incomeTotal').textContent = formatNumber(incomeTotal);
            document.getElementById('expenseTotal').textContent = formatNumber(expenseTotal);
            document.getElementById('balance').textContent = formatNumber(balance);

            const balanceElement = document.getElementById('balance');
            if (balance >= 0) {
                balanceElement.parentElement.style.color = 'var(--income-color)';
            } else {
                balanceElement.parentElement.style.color = 'var(--expense-color)';
            }
        }

        // Initialize the app
        (async () => {
            await initializeData();
        })();
