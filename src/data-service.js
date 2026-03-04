/**
 * Data Service for Market Dashboard
 * Handles mock data generation and CoinGecko API calls
 */

const DataService = {
    // CoinGecko API base URL
    COINGECKO_API: 'https://api.coingecko.com/api/v3',

    // Cache for API responses
    cache: {
        crypto: null,
        lastFetch: null
    },

    // Stock indices mock data with realistic values
    stockIndices: [
        { id: 'nikkei', name: '日経平均', symbol: 'N225', basePrice: 38500, currency: 'JPY' },
        { id: 'topix', name: 'TOPIX', symbol: 'TPX', basePrice: 2680, currency: 'JPY' },
        { id: 'dow', name: 'ダウ平均', symbol: 'DJI', basePrice: 43200, currency: 'USD' },
        { id: 'sp500', name: 'S&P 500', symbol: 'SPX', basePrice: 5950, currency: 'USD' },
        { id: 'nasdaq', name: 'NASDAQ', symbol: 'IXIC', basePrice: 19200, currency: 'USD' }
    ],

    // Forex pairs mock data
    forexPairs: [
        { id: 'usdjpy', name: 'USD/JPY', symbol: 'ドル円', basePrice: 149.50 },
        { id: 'eurjpy', name: 'EUR/JPY', symbol: 'ユーロ円', basePrice: 162.30 },
        { id: 'gbpjpy', name: 'GBP/JPY', symbol: 'ポンド円', basePrice: 188.70 },
        { id: 'eurusd', name: 'EUR/USD', symbol: 'ユーロドル', basePrice: 1.0856 }
    ],

    // Commodities mock data
    commodities: [
        { id: 'gold', name: '金 (Gold)', symbol: 'XAU', basePrice: 2650, currency: 'USD', unit: '/oz' },
        { id: 'silver', name: '銀 (Silver)', symbol: 'XAG', basePrice: 31.50, currency: 'USD', unit: '/oz' },
        { id: 'wti', name: '原油 (WTI)', symbol: 'CL', basePrice: 71.80, currency: 'USD', unit: '/bbl' },
        { id: 'brent', name: '原油 (Brent)', symbol: 'BZ', basePrice: 75.40, currency: 'USD', unit: '/bbl' }
    ],

    // Crypto IDs for CoinGecko
    cryptoIds: ['bitcoin', 'ethereum', 'ripple', 'solana'],

    // Market hours (in UTC)
    markets: [
        {
            id: 'tokyo',
            name: '東京',
            timezone: 'Asia/Tokyo',
            openHour: 9,
            closeHour: 15,
            openMinute: 0,
            closeMinute: 0,
            days: [1, 2, 3, 4, 5] // Mon-Fri
        },
        {
            id: 'newyork',
            name: 'NY',
            timezone: 'America/New_York',
            openHour: 9,
            openMinute: 30,
            closeHour: 16,
            closeMinute: 0,
            days: [1, 2, 3, 4, 5]
        },
        {
            id: 'london',
            name: 'ロンドン',
            timezone: 'Europe/London',
            openHour: 8,
            openMinute: 0,
            closeHour: 16,
            closeMinute: 30,
            days: [1, 2, 3, 4, 5]
        },
        {
            id: 'crypto',
            name: '仮想通貨',
            timezone: 'UTC',
            is24h: true
        },
        {
            id: 'forex',
            name: '為替',
            timezone: 'UTC',
            // Forex: Sun 5pm ET to Fri 5pm ET
            openDay: 0, // Sunday
            openHour: 22, // UTC
            closeDay: 5, // Friday
            closeHour: 22 // UTC
        }
    ],

    /**
     * Generate random price variation
     */
    generateVariation(basePrice, maxPercent = 2) {
        const change = (Math.random() - 0.5) * 2 * (maxPercent / 100) * basePrice;
        return basePrice + change;
    },

    /**
     * Generate change percentage
     */
    generateChange(maxPercent = 3) {
        return (Math.random() - 0.5) * 2 * maxPercent;
    },

    /**
     * Format number with locale
     */
    formatNumber(num, decimals = 2, locale = 'ja-JP') {
        return num.toLocaleString(locale, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        });
    },

    /**
     * Get stock indices data (mock)
     */
    getStockIndices() {
        return this.stockIndices.map(stock => {
            const price = this.generateVariation(stock.basePrice);
            const change = this.generateChange();
            const decimals = stock.currency === 'JPY' ? 2 : 2;

            return {
                id: stock.id,
                name: stock.name,
                symbol: stock.symbol,
                price: price,
                priceFormatted: this.formatNumber(price, decimals),
                change: change,
                changeFormatted: (change >= 0 ? '+' : '') + change.toFixed(2) + '%',
                isUp: change >= 0,
                currency: stock.currency
            };
        });
    },

    /**
     * Get forex data (mock)
     */
    getForexData() {
        return this.forexPairs.map(pair => {
            const price = this.generateVariation(pair.basePrice, 0.5);
            const change = this.generateChange(1);
            const decimals = pair.id === 'eurusd' ? 4 : 2;

            return {
                id: pair.id,
                name: pair.name,
                symbol: pair.symbol,
                price: price,
                priceFormatted: price.toFixed(decimals),
                change: change,
                changeFormatted: (change >= 0 ? '+' : '') + change.toFixed(2) + '%',
                isUp: change >= 0
            };
        });
    },

    /**
     * Get commodities data (mock)
     */
    getCommoditiesData() {
        return this.commodities.map(commodity => {
            const price = this.generateVariation(commodity.basePrice, 1.5);
            const change = this.generateChange(2);
            const decimals = commodity.basePrice < 100 ? 2 : 2;

            return {
                id: commodity.id,
                name: commodity.name,
                symbol: commodity.symbol,
                price: price,
                priceFormatted: '$' + this.formatNumber(price, decimals, 'en-US') + commodity.unit,
                change: change,
                changeFormatted: (change >= 0 ? '+' : '') + change.toFixed(2) + '%',
                isUp: change >= 0
            };
        });
    },

    /**
     * Fetch crypto data from CoinGecko API
     */
    async getCryptoData() {
        // Check cache (1 minute)
        const now = Date.now();
        if (this.cache.crypto && this.cache.lastFetch && (now - this.cache.lastFetch) < 60000) {
            return this.cache.crypto;
        }

        try {
            const ids = this.cryptoIds.join(',');
            const response = await fetch(
                `${this.COINGECKO_API}/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
            );

            if (!response.ok) {
                throw new Error('CoinGecko API error');
            }

            const data = await response.json();

            const cryptoNames = {
                bitcoin: { name: 'ビットコイン', symbol: 'BTC' },
                ethereum: { name: 'イーサリアム', symbol: 'ETH' },
                ripple: { name: 'XRP', symbol: 'XRP' },
                solana: { name: 'ソラナ', symbol: 'SOL' }
            };

            const result = this.cryptoIds.map(id => {
                const crypto = data[id];
                const price = crypto.usd;
                const change = crypto.usd_24h_change || 0;

                return {
                    id: id,
                    name: cryptoNames[id].name,
                    symbol: cryptoNames[id].symbol,
                    price: price,
                    priceFormatted: '$' + this.formatNumber(price, price < 10 ? 4 : 2, 'en-US'),
                    change: change,
                    changeFormatted: (change >= 0 ? '+' : '') + change.toFixed(2) + '%',
                    isUp: change >= 0
                };
            });

            this.cache.crypto = result;
            this.cache.lastFetch = now;

            return result;
        } catch (error) {
            console.warn('CoinGecko API failed, using fallback data:', error);
            return this.getCryptoFallback();
        }
    },

    /**
     * Fallback crypto data when API fails
     */
    getCryptoFallback() {
        const fallbackData = [
            { id: 'bitcoin', name: 'ビットコイン', symbol: 'BTC', basePrice: 95000 },
            { id: 'ethereum', name: 'イーサリアム', symbol: 'ETH', basePrice: 3400 },
            { id: 'ripple', name: 'XRP', symbol: 'XRP', basePrice: 2.35 },
            { id: 'solana', name: 'ソラナ', symbol: 'SOL', basePrice: 195 }
        ];

        return fallbackData.map(crypto => {
            const price = this.generateVariation(crypto.basePrice, 3);
            const change = this.generateChange(5);

            return {
                id: crypto.id,
                name: crypto.name,
                symbol: crypto.symbol,
                price: price,
                priceFormatted: '$' + this.formatNumber(price, price < 10 ? 4 : 2, 'en-US'),
                change: change,
                changeFormatted: (change >= 0 ? '+' : '') + change.toFixed(2) + '%',
                isUp: change >= 0
            };
        });
    },

    /**
     * Get market status for each exchange
     */
    getMarketStatus() {
        const now = new Date();

        return this.markets.map(market => {
            if (market.is24h) {
                return {
                    id: market.id,
                    name: market.name,
                    isOpen: true,
                    status: '24時間',
                    countdown: null
                };
            }

            if (market.id === 'forex') {
                return this.getForexStatus(market, now);
            }

            return this.getExchangeStatus(market, now);
        });
    },

    /**
     * Get status for regular exchange
     */
    getExchangeStatus(market, now) {
        const formatter = new Intl.DateTimeFormat('en-US', {
            timeZone: market.timezone,
            hour: 'numeric',
            minute: 'numeric',
            weekday: 'short',
            hour12: false
        });

        const parts = formatter.formatToParts(now);
        const hour = parseInt(parts.find(p => p.type === 'hour').value);
        const minute = parseInt(parts.find(p => p.type === 'minute').value);
        const weekday = parts.find(p => p.type === 'weekday').value;

        const dayMap = { 'Sun': 0, 'Mon': 1, 'Tue': 2, 'Wed': 3, 'Thu': 4, 'Fri': 5, 'Sat': 6 };
        const day = dayMap[weekday];

        const currentMinutes = hour * 60 + minute;
        const openMinutes = market.openHour * 60 + (market.openMinute || 0);
        const closeMinutes = market.closeHour * 60 + (market.closeMinute || 0);

        const isTradeDay = market.days.includes(day);
        const isOpen = isTradeDay && currentMinutes >= openMinutes && currentMinutes < closeMinutes;

        let countdown = null;
        if (isOpen) {
            // Time until close
            const remainingMinutes = closeMinutes - currentMinutes;
            countdown = this.formatCountdown(remainingMinutes, '閉場まで');
        } else if (isTradeDay && currentMinutes < openMinutes) {
            // Time until open today
            const remainingMinutes = openMinutes - currentMinutes;
            countdown = this.formatCountdown(remainingMinutes, '開場まで');
        } else {
            // Next trading day
            countdown = '次の営業日';
        }

        return {
            id: market.id,
            name: market.name,
            isOpen: isOpen,
            status: isOpen ? '開場中' : '閉場中',
            countdown: countdown
        };
    },

    /**
     * Get forex market status
     */
    getForexStatus(market, now) {
        const utcDay = now.getUTCDay();
        const utcHour = now.getUTCHours();

        // Forex is closed from Friday 22:00 UTC to Sunday 22:00 UTC
        const isClosed = (utcDay === 6) ||
                        (utcDay === 5 && utcHour >= 22) ||
                        (utcDay === 0 && utcHour < 22);

        let countdown = null;
        if (isClosed) {
            countdown = '日曜22:00(UTC)開場';
        }

        return {
            id: market.id,
            name: market.name,
            isOpen: !isClosed,
            status: isClosed ? '閉場中' : '開場中',
            countdown: countdown
        };
    },

    /**
     * Format countdown time
     */
    formatCountdown(minutes, prefix) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        if (hours > 0) {
            return `${prefix} ${hours}時間${mins}分`;
        }
        return `${prefix} ${mins}分`;
    },

    /**
     * Generate chart data for a given period
     */
    generateChartData(basePrice, period) {
        const now = new Date();
        const data = [];
        let points, intervalMs;

        switch (period) {
            case '1d':
                points = 48; // 30-minute intervals
                intervalMs = 30 * 60 * 1000;
                break;
            case '1w':
                points = 56; // 3-hour intervals
                intervalMs = 3 * 60 * 60 * 1000;
                break;
            case '1m':
                points = 30; // Daily
                intervalMs = 24 * 60 * 60 * 1000;
                break;
            default:
                points = 48;
                intervalMs = 30 * 60 * 1000;
        }

        let currentPrice = basePrice * (0.95 + Math.random() * 0.1);

        for (let i = points - 1; i >= 0; i--) {
            const timestamp = new Date(now.getTime() - i * intervalMs);
            // Random walk with mean reversion
            const change = (Math.random() - 0.5) * 0.02 * basePrice;
            const meanReversion = (basePrice - currentPrice) * 0.1;
            currentPrice += change + meanReversion;

            data.push({
                timestamp: timestamp,
                price: currentPrice
            });
        }

        return data;
    },

    /**
     * Format date for chart tooltip
     */
    formatChartDate(date, period) {
        const options = {
            '1d': { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' },
            '1w': { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' },
            '1m': { year: 'numeric', month: 'numeric', day: 'numeric' }
        };

        return date.toLocaleDateString('ja-JP', options[period] || options['1d']);
    }
};
