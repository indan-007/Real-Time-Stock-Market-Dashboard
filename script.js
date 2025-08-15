document.addEventListener('DOMContentLoaded', () => {
    const stockSearchInput = document.getElementById('stock-search-input');
    const searchButton = document.getElementById('search-button');
    const stockName = document.getElementById('stock-name');
    const stockSymbol = document.getElementById('stock-symbol');
    const stockPrice = document.getElementById('stock-price');
    const stockChange = document.getElementById('stock-change');
    const addToWatchlistBtn = document.getElementById('add-to-watchlist-btn');
    const watchlistItems = document.getElementById('watchlist-items');
    const stockChartCanvas = document.getElementById('stock-chart');

    let currentStock = null;
    let chart = null;
    let watchlist = JSON.parse(localStorage.getItem('watchlist')) || [];

    // --- MOCK DATA & API SIMULATION ---
    const mockStockData = {
        'AAPL': { name: 'Apple Inc.', symbol: 'AAPL', price: 145.11, change: 2.33, changePercent: 1.64, history: [142, 143, 141, 144, 145, 147, 146, 148, 149, 145] },
        'GOOGL': { name: 'Alphabet Inc.', symbol: 'GOOGL', price: 2755.12, change: -12.45, changePercent: -0.45, history: [2750, 2760, 2740, 2755, 2735, 2765, 2770, 2755, 2758, 2755] },
        'TSLA': { name: 'Tesla, Inc.', symbol: 'TSLA', price: 730.91, change: 15.67, changePercent: 2.19, history: [720, 725, 715, 730, 735, 728, 732, 740, 735, 730] },
        'AMZN': { name: 'Amazon.com, Inc.', symbol: 'AMZN', price: 3450.77, change: 25.10, changePercent: 0.73, history: [3400, 3420, 3410, 3430, 3450, 3440, 3460, 3470, 3455, 3450] },
        'MSFT': { name: 'Microsoft Corporation', symbol: 'MSFT', price: 300.55, change: -1.89, changePercent: -0.62, history: [300, 302, 299, 301, 303, 304, 302, 305, 301, 300] }
    };

    async function fetchStockData(symbol) {
        // !!! IMPORTANT: REPLACE THIS MOCK LOGIC WITH A REAL API CALL !!!
        // Example with a free API like Alpha Vantage:
        // const API_KEY = 'YOUR_ALPHA_VANTAGE_API_KEY';
        // const url = `https://www.alphavantage.co/query?function=TIME_SERIES_INTRADAY&symbol=${symbol}&interval=5min&apikey=${API_KEY}`;
        // try {
        //     const response = await fetch(url);
        //     const data = await response.json();
        //     // Process the real API data here to fit the dashboard's needs
        //     // const latestTime = Object.keys(data['Time Series (5min)'])[0];
        //     // const latestData = data['Time Series (5min)'][latestTime];
        //     // return {
        //     //     name: data['Meta Data']['2. Symbol'], // You might need another API for the full name
        //     //     symbol: data['Meta Data']['2. Symbol'],
        //     //     price: parseFloat(latestData['4. close']),
        //     //     ... and so on
        //     // };
        // } catch (error) {
        //     console.error('Error fetching stock data:', error);
        //     alert('Could not fetch stock data. Please try again.');
        //     return null;
        // }

        // Mock implementation:
        const upperSymbol = symbol.toUpperCase();
        if (mockStockData[upperSymbol]) {
            return Promise.resolve(mockStockData[upperSymbol]);
        } else {
            return Promise.reject('Stock symbol not found');
        }
    }

    // --- UI RENDERING ---
    function renderStockDetails(data) {
        currentStock = data;
        stockName.textContent = data.name;
        stockSymbol.textContent = data.symbol;
        updatePriceDisplay(data.price, data.change);

        if (!watchlist.some(s => s.symbol === data.symbol)) {
            addToWatchlistBtn.classList.remove('hidden');
        } else {
            addToWatchlistBtn.classList.add('hidden');
        }

        renderChart(data.history);
    }

    function updatePriceDisplay(price, change) {
        stockPrice.textContent = `$${price.toFixed(2)}`;
        stockChange.textContent = `${change.toFixed(2)} (${(change / (price - change) * 100).toFixed(2)}%)`;
        stockChange.className = change >= 0 ? 'text-green-400 text-lg text-right' : 'text-red-400 text-lg text-right';
    }

    function renderChart(history) {
        const chartData = {
            labels: Array(history.length).fill(''),
            datasets: [{
                label: 'Stock Price',
                data: history,
                borderColor: '#22d3ee',
                backgroundColor: 'rgba(34, 211, 238, 0.1)',
                fill: true,
                tension: 0.4,
                borderWidth: 2,
                pointRadius: 0
            }]
        };

        if (chart) {
            chart.destroy();
        }

        chart = new Chart(stockChartCanvas, {
            type: 'line',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: false,
                        ticks: { color: '#9ca3af' },
                        grid: { color: '#374151' }
                    },
                    x: {
                        ticks: { color: '#9ca3af' },
                        grid: { color: '#374151' }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }

    function renderWatchlist() {
        watchlistItems.innerHTML = '';
        if (watchlist.length === 0) {
            watchlistItems.innerHTML = `<p class="text-gray-500">Your watchlist is empty.</p>`;
            return;
        }
        watchlist.forEach(stock => {
            const item = document.createElement('div');
            item.className = 'flex justify-between items-center bg-gray-700 p-3 rounded-lg cursor-pointer hover:bg-gray-600 transition duration-300';
            item.innerHTML = `
                <div>
                    <p class="font-bold">${stock.symbol}</p>
                    <p class="text-sm text-gray-400">${stock.name}</p>
                </div>
                <div>
                    <p class="font-bold text-right">$${stock.price.toFixed(2)}</p>
                    <p class="text-sm ${stock.change >= 0 ? 'text-green-400' : 'text-red-400'} text-right">${stock.change.toFixed(2)}</p>
                </div>
            `;
            item.addEventListener('click', () => handleSearch(stock.symbol));

            const removeBtn = document.createElement('button');
            removeBtn.innerHTML = '&times;';
            removeBtn.className = 'ml-4 text-red-400 hover:text-red-600 font-bold text-xl';
            removeBtn.onclick = (e) => {
                e.stopPropagation();
                removeFromWatchlist(stock.symbol);
            };
            item.appendChild(removeBtn);
            watchlistItems.appendChild(item);
        });
    }

    // --- EVENT HANDLERS & LOGIC ---
    async function handleSearch(symbol) {
        if (!symbol) return;
        try {
            const data = await fetchStockData(symbol);
            renderStockDetails(data);
        } catch (error) {
            alert(error);
        }
    }

    function addToWatchlist() {
        if (currentStock && !watchlist.some(s => s.symbol === currentStock.symbol)) {
            watchlist.push(currentStock);
            saveWatchlist();
            renderWatchlist();
            addToWatchlistBtn.classList.add('hidden');
        }
    }

    function removeFromWatchlist(symbol) {
        watchlist = watchlist.filter(s => s.symbol !== symbol);
        saveWatchlist();
        renderWatchlist();
        if (currentStock && currentStock.symbol === symbol) {
            addToWatchlistBtn.classList.remove('hidden');
        }
    }

    function saveWatchlist() {
        localStorage.setItem('watchlist', JSON.stringify(watchlist));
    }

    // --- INITIALIZATION & INTERVALS ---
    searchButton.addEventListener('click', () => handleSearch(stockSearchInput.value));
    stockSearchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch(stockSearchInput.value);
        }
    });
    addToWatchlistBtn.addEventListener('click', addToWatchlist);

    // Live update simulation (every 30 seconds)
    setInterval(() => {
        // Update current stock view
        if (currentStock) {
            const priceChange = (Math.random() - 0.5) * 2; // Simulate price fluctuation
            const newPrice = currentStock.price + priceChange;
            const newChange = currentStock.change + priceChange;
            currentStock.price = newPrice;
            currentStock.change = newChange;
            currentStock.history.shift();
            currentStock.history.push(newPrice);
            updatePriceDisplay(newPrice, newChange);
            renderChart(currentStock.history);
        }

        // Update watchlist data
        watchlist.forEach(stock => {
            const priceChange = (Math.random() - 0.5);
            stock.price += priceChange;
            stock.change += priceChange;
        });
        saveWatchlist();
        renderWatchlist();

    }, 30000);

    // Initial load
    renderWatchlist();
});
