/**
 * Market Dashboard Application
 */

const App = {
    // Chart instance
    chart: null,

    // Current chart data context
    currentChartItem: null,

    // Update interval (30 seconds)
    UPDATE_INTERVAL: 30000,

    // DOM Elements
    elements: {},

    /**
     * Initialize the application
     */
    async init() {
        this.cacheElements();
        this.bindEvents();
        this.showSkeletons();

        await this.updateAllData();
        this.startAutoUpdate();
    },

    /**
     * Cache DOM elements
     */
    cacheElements() {
        this.elements = {
            stockIndicesContent: document.getElementById('stockIndicesContent'),
            forexContent: document.getElementById('forexContent'),
            cryptoContent: document.getElementById('cryptoContent'),
            commoditiesContent: document.getElementById('commoditiesContent'),
            statusGrid: document.getElementById('statusGrid'),
            chartModal: document.getElementById('chartModal'),
            chartTitle: document.getElementById('chartTitle'),
            closeModal: document.getElementById('closeModal'),
            priceChart: document.getElementById('priceChart'),
            periodBtns: document.querySelectorAll('.period-btn'),
            updateIndicator: document.getElementById('updateIndicator'),
            lastUpdate: document.getElementById('lastUpdate')
        };
    },

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Close modal
        this.elements.closeModal.addEventListener('click', () => this.closeChart());
        this.elements.chartModal.addEventListener('click', (e) => {
            if (e.target === this.elements.chartModal) {
                this.closeChart();
            }
        });

        // Period selector
        this.elements.periodBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const period = e.target.dataset.period;
                this.changePeriod(period);
            });
        });

        // Keyboard events
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeChart();
            }
        });
    },

    /**
     * Show skeleton loading state
     */
    showSkeletons() {
        const skeletonItem = `
            <div class="market-item">
                <div class="market-item__info">
                    <div class="skeleton skeleton--text"></div>
                </div>
                <div class="market-item__values">
                    <div class="skeleton skeleton--price"></div>
                    <div class="skeleton skeleton--change"></div>
                </div>
            </div>
        `;

        const panels = [
            { el: this.elements.stockIndicesContent, count: 5 },
            { el: this.elements.forexContent, count: 4 },
            { el: this.elements.cryptoContent, count: 4 },
            { el: this.elements.commoditiesContent, count: 4 }
        ];

        panels.forEach(panel => {
            panel.el.innerHTML = skeletonItem.repeat(panel.count);
        });

        // Status skeleton
        const statusSkeleton = `
            <div class="status-item">
                <div class="skeleton skeleton--text" style="width: 40px;"></div>
                <div class="skeleton skeleton--text" style="width: 60px; margin-top: 0.5rem;"></div>
            </div>
        `;
        this.elements.statusGrid.innerHTML = statusSkeleton.repeat(5);
    },

    /**
     * Update all data
     */
    async updateAllData() {
        this.setUpdating(true);

        try {
            // Fetch all data in parallel
            const [stockIndices, forex, crypto, commodities, marketStatus] = await Promise.all([
                Promise.resolve(DataService.getStockIndices()),
                Promise.resolve(DataService.getForexData()),
                DataService.getCryptoData(),
                Promise.resolve(DataService.getCommoditiesData()),
                Promise.resolve(DataService.getMarketStatus())
            ]);

            // Render all panels
            this.renderStockIndices(stockIndices);
            this.renderForex(forex);
            this.renderCrypto(crypto);
            this.renderCommodities(commodities);
            this.renderMarketStatus(marketStatus);

            this.updateTimestamp();
        } catch (error) {
            console.error('Failed to update data:', error);
        } finally {
            this.setUpdating(false);
        }
    },

    /**
     * Set updating indicator state
     */
    setUpdating(isUpdating) {
        if (isUpdating) {
            this.elements.updateIndicator.classList.add('updating');
        } else {
            this.elements.updateIndicator.classList.remove('updating');
        }
    },

    /**
     * Update timestamp display
     */
    updateTimestamp() {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('ja-JP', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        this.elements.lastUpdate.textContent = `最終更新: ${timeStr}`;
    },

    /**
     * Start auto-update interval
     */
    startAutoUpdate() {
        setInterval(() => {
            this.updateAllData();
        }, this.UPDATE_INTERVAL);
    },

    /**
     * Render market items
     */
    renderMarketItem(item, type) {
        const changeClass = item.isUp ? 'market-item__change--up' : 'market-item__change--down';

        return `
            <div class="market-item" data-id="${item.id}" data-type="${type}" data-price="${item.price}">
                <div class="market-item__info">
                    <span class="market-item__name">${item.name}</span>
                    <span class="market-item__symbol">${item.symbol}</span>
                </div>
                <div class="market-item__values">
                    <span class="market-item__price">${item.priceFormatted}</span>
                    <span class="market-item__change ${changeClass}">${item.changeFormatted}</span>
                </div>
            </div>
        `;
    },

    /**
     * Render stock indices panel
     */
    renderStockIndices(data) {
        this.elements.stockIndicesContent.innerHTML = data
            .map(item => this.renderMarketItem(item, 'stock'))
            .join('');
        this.bindItemClicks(this.elements.stockIndicesContent);
    },

    /**
     * Render forex panel
     */
    renderForex(data) {
        this.elements.forexContent.innerHTML = data
            .map(item => this.renderMarketItem(item, 'forex'))
            .join('');
        this.bindItemClicks(this.elements.forexContent);
    },

    /**
     * Render crypto panel
     */
    renderCrypto(data) {
        this.elements.cryptoContent.innerHTML = data
            .map(item => this.renderMarketItem(item, 'crypto'))
            .join('');
        this.bindItemClicks(this.elements.cryptoContent);
    },

    /**
     * Render commodities panel
     */
    renderCommodities(data) {
        this.elements.commoditiesContent.innerHTML = data
            .map(item => this.renderMarketItem(item, 'commodity'))
            .join('');
        this.bindItemClicks(this.elements.commoditiesContent);
    },

    /**
     * Render market status panel
     */
    renderMarketStatus(data) {
        this.elements.statusGrid.innerHTML = data.map(market => {
            const stateClass = market.isOpen ? 'status-item__state--open' : 'status-item__state--closed';
            const indicator = market.isOpen ? '●' : '○';

            return `
                <div class="status-item">
                    <span class="status-item__name">${market.name}</span>
                    <span class="status-item__state ${stateClass}">
                        ${indicator} ${market.status}
                    </span>
                    ${market.countdown ? `<span class="status-item__countdown">${market.countdown}</span>` : ''}
                </div>
            `;
        }).join('');
    },

    /**
     * Bind click events to market items
     */
    bindItemClicks(container) {
        container.querySelectorAll('.market-item').forEach(item => {
            item.addEventListener('click', () => {
                const id = item.dataset.id;
                const type = item.dataset.type;
                const price = parseFloat(item.dataset.price);
                const name = item.querySelector('.market-item__name').textContent;

                this.openChart({ id, type, price, name });
            });
        });
    },

    /**
     * Open chart modal
     */
    openChart(item) {
        this.currentChartItem = item;
        this.elements.chartTitle.textContent = item.name;
        this.elements.chartModal.classList.add('active');

        // Reset period buttons
        this.elements.periodBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.period === '1d');
        });

        this.renderChart('1d');
    },

    /**
     * Close chart modal
     */
    closeChart() {
        this.elements.chartModal.classList.remove('active');
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }
        this.currentChartItem = null;
    },

    /**
     * Change chart period
     */
    changePeriod(period) {
        this.elements.periodBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.period === period);
        });

        this.renderChart(period);
    },

    /**
     * Render chart with Chart.js
     */
    renderChart(period) {
        if (this.chart) {
            this.chart.destroy();
        }

        const item = this.currentChartItem;
        const chartData = DataService.generateChartData(item.price, period);

        const labels = chartData.map(d => DataService.formatChartDate(d.timestamp, period));
        const prices = chartData.map(d => d.price);

        // Determine color based on price trend
        const startPrice = prices[0];
        const endPrice = prices[prices.length - 1];
        const isUp = endPrice >= startPrice;
        const lineColor = isUp ? '#3fb950' : '#f85149';
        const bgColor = isUp ? 'rgba(63, 185, 80, 0.1)' : 'rgba(248, 81, 73, 0.1)';

        const ctx = this.elements.priceChart.getContext('2d');

        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: item.name,
                    data: prices,
                    borderColor: lineColor,
                    backgroundColor: bgColor,
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHoverBackgroundColor: lineColor,
                    pointHoverBorderColor: '#fff',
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
                        backgroundColor: '#1c2128',
                        titleColor: '#e6edf3',
                        bodyColor: '#e6edf3',
                        borderColor: '#30363d',
                        borderWidth: 1,
                        padding: 12,
                        displayColors: false,
                        callbacks: {
                            title: (context) => context[0].label,
                            label: (context) => {
                                const value = context.parsed.y;
                                return DataService.formatNumber(value, value < 100 ? 4 : 2);
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        display: true,
                        grid: {
                            color: 'rgba(48, 54, 61, 0.5)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#8b949e',
                            maxTicksLimit: 6,
                            font: {
                                size: 11
                            }
                        }
                    },
                    y: {
                        display: true,
                        grid: {
                            color: 'rgba(48, 54, 61, 0.5)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#8b949e',
                            font: {
                                size: 11
                            },
                            callback: (value) => DataService.formatNumber(value, value < 100 ? 2 : 0)
                        }
                    }
                }
            }
        });
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
