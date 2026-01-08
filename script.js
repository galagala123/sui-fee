/**
 * Sui Yield Aggregator - DefiLlama Direct Version
 * 核心修改：
 * 1. 路由逻辑简化：所有链接统一跳转到 DefiLlama 详情页。
 * 2. 文案修改：按钮改为 "查看详情"。
 */

// ==========================================
// 1. 全局配置与状态
// ==========================================
let allPoolsData = []; 
let currentData = [];

const API_CONFIG = {
    DEFILLAMA: 'https://yields.llama.fi/pools'
};

// ==========================================
// 2. 核心：统一路由生成器
// ==========================================
function getSafeLink(project, poolId) {
    // 不再进行复杂判断，全部指向 DefiLlama
    return `https://defillama.com/yields/pool/${poolId}`;
}

// ==========================================
// 3. 数据获取与处理
// ==========================================
async function fetchYieldData() {
    toggleLoading(true);
    try {
        const response = await fetch(API_CONFIG.DEFILLAMA);
        const json = await response.json();
        
        const suiPools = json.data
            .filter(pool => pool.chain === 'Sui' && pool.tvlUsd > 10000 && pool.apy > 0)
            .map(pool => transformApiData(pool));

        allPoolsData = suiPools;
        
        // 默认按 TVL 降序排列
        allPoolsData.sort((a, b) => b.tvl - a.tvl);
        
        // 渲染页面各部分
        filterAndSortData();
        updateFeesSection(suiPools);
        createTokenAprSection(suiPools);
        
        const now = new Date();
        document.getElementById('lastUpdate').textContent = now.toLocaleString('zh-CN');

    } catch (error) {
        console.error("Data Fetch Error:", error);
        document.getElementById('yieldGrid').innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; color: #ef4444;">
                <h3>⚠️ 数据加载失败</h3>
                <p>无法连接到 DefiLlama 数据源，请稍后刷新重试。</p>
            </div>
        `;
    } finally {
        toggleLoading(false);
    }
}

function transformApiData(pool) {
    let category = 'defi';
    const projectLower = pool.project.toLowerCase();
    
    if (['scallop', 'navi', 'suilend', 'bucket', 'haedal', 'volo', 'mole'].some(k => projectLower.includes(k))) {
        category = 'lending';
    } else if (['turbos', 'cetus', 'flowx', 'kriya', 'aftermath', 'bluemove', 'deepbook'].some(k => projectLower.includes(k))) {
        category = 'dex';
    } else if (projectLower.includes('nft')) {
        category = 'nft';
    }

    return {
        id: pool.pool,
        name: pool.project,
        symbol: pool.symbol,
        category: category,
        apy: pool.apy,
        apyBase: pool.apyBase,
        apyReward: pool.apyReward,
        tvl: pool.tvlUsd,
        url: getSafeLink(pool.project, pool.pool)
    };
}

// ==========================================
// 4. UI 渲染与交互
// ==========================================

function renderCards(data) {
    const grid = document.getElementById('yieldGrid');
    if (!data || data.length === 0) {
        grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><h3>无匹配数据</h3><p>请调整搜索条件</p></div>`;
        return;
    }
    grid.innerHTML = data.slice(0, 100).map(token => createYieldCard(token)).join('');
}

function createYieldCard(token) {
    const displaySymbol = token.symbol.split('-')[0];
    const isLending = token.category === 'lending';
    const riskColor = isLending ? '#10b981' : '#f59e0b';
    const riskLabel = isLending ? '单币生息 (Lending)' : '流动性挖矿 (LP)';
    
    // 修改文案
    const btnText = "查看详情 ↗";

    let apyDetailHtml = '';
    if (token.apyReward > 0) {
        apyDetailHtml = `
            <div style="font-size: 0.75rem; color: #666; margin-top: 4px; display: flex; justify-content: space-between;">
                <span>基础: ${formatApy(token.apyBase)}</span>
                <span>奖励: ${formatApy(token.apyReward)}</span>
            </div>
        `;
    }

    return `
        <div class="yield-card" onclick="window.open('${token.url}', '_blank')">
            <div class="card-header">
                <div class="token-icon" style="background: ${getTokenColor(token.symbol)}">
                    ${displaySymbol.substring(0, 2).toUpperCase()}
                </div>
                <div class="token-info">
                    <h3>${token.symbol}</h3>
                    <div class="token-symbol">
                        ${token.name} 
                        <span class="category-badge">${token.category.toUpperCase()}</span>
                    </div>
                </div>
            </div>
            <div class="card-stats">
                <div class="stat-box">
                    <div class="stat-label">总 APY</div>
                    <div class="stat-value highlight">${formatApy(token.apy)}</div>
                    ${apyDetailHtml}
                </div>
                <div class="stat-box">
                    <div class="stat-label">TVL</div>
                    <div class="stat-value">$${formatNumber(token.tvl)}</div>
                </div>
            </div>
            <div class="card-footer">
                <div class="trend-up" style="color: ${riskColor}; font-size: 0.8rem;">${riskLabel}</div>
                <button class="action-btn" onclick="event.stopPropagation(); window.open('${token.url}', '_blank')">${btnText}</button>
            </div>
        </div>
    `;
}

function filterAndSortData() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const categoryFilter = document.getElementById('categoryFilter').value;
    const sortBy = document.getElementById('sortBy').value;
    
    let filteredData = [...allPoolsData];
    
    if (searchTerm) {
        filteredData = filteredData.filter(token => 
            token.name.toLowerCase().includes(searchTerm) || 
            token.symbol.toLowerCase().includes(searchTerm)
        );
    }
    
    if (categoryFilter !== 'all') {
        filteredData = filteredData.filter(token => token.category === categoryFilter);
    }
    
    switch (sortBy) {
        case 'apy-desc': filteredData.sort((a, b) => b.apy - a.apy); break;
        case 'apy-asc': filteredData.sort((a, b) => a.apy - b.apy); break;
        case 'tvl-desc': filteredData.sort((a, b) => b.tvl - a.tvl); break;
        case 'tvl-asc': filteredData.sort((a, b) => a.tvl - b.tvl); break;
    }
    
    currentData = filteredData;
    renderCards(currentData);
}

function updateFeesSection(pools) {
    const totalTvl = pools.reduce((sum, p) => sum + p.tvl, 0);
    const el = document.getElementById('totalFees');
    if(el) el.textContent = '$' + formatNumber(totalTvl);
    
    const topPoolsList = document.getElementById('topPoolsList');
    if(topPoolsList) {
        const topTvlPools = [...pools].sort((a, b) => b.tvl - a.tvl).slice(0, 5);
        topPoolsList.innerHTML = topTvlPools.map((pool, index) => `
            <a href="${pool.url}" target="_blank" class="top-pool-row">
                <div class="rank">#${index + 1}</div>
                <div class="info">
                    <div class="name">${pool.name}</div>
                    <div class="pair">${pool.symbol}</div>
                </div>
                <div class="apr">${formatApy(pool.apy)}</div>
            </a>
        `).join('');
    }
}

function createTokenAprSection(pools) {
    const container = document.getElementById('tokenAprContainer');
    if(!container) return;
    
    const targetTokens = ['SUI', 'USDC', 'USDT', 'CETUS', 'DEEP', 'FUD'];
    let htmlContent = '';

    targetTokens.forEach(tokenSymbol => {
        let relatedPools = pools.filter(p => p.symbol.toUpperCase().includes(tokenSymbol));
        relatedPools.sort((a, b) => b.apy - a.apy);
        const topPools = relatedPools.slice(0, 5); 

        if (topPools.length > 0) {
            htmlContent += `
                <div class="token-group">
                    <div class="token-head">${tokenSymbol}</div>
                    ${topPools.slice(0,3).map(p => `
                        <a href="${p.url}" target="_blank" class="apr-row">
                            <span>${p.name}</span>
                            <span class="apr-val">${formatApy(p.apy)}</span>
                        </a>
                    `).join('')}
                </div>
            `;
        }
    });
    container.innerHTML = htmlContent;
}

// ==========================================
// 5. 工具函数
// ==========================================
function formatNumber(num) {
    if (!num) return '0';
    if (num >= 1000000000) return (num / 1000000000).toFixed(2) + 'B';
    if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(2) + 'K';
    return num.toFixed(2);
}

function formatApy(apy) {
    if (apy === null || apy === undefined) return '0.00%';
    return apy.toFixed(2) + '%';
}

function getTokenColor(symbol) {
    const colors = [
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
        'linear-gradient(135deg, #FF6B6B 0%, #556270 100%)', 
        'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'
    ];
    let hash = 0;
    for (let i = 0; i < symbol.length; i++) hash = symbol.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
}

function toggleLoading(show) {
    const loading = document.getElementById('loading');
    const grid = document.getElementById('yieldGrid');
    if (loading) loading.style.display = show ? 'flex' : 'none';
    if (grid) grid.style.display = show ? 'none' : 'grid';
}

// ==========================================
// 6. 初始化入口
// ==========================================
function init() {
    const searchInput = document.getElementById('searchInput');
    if(searchInput) searchInput.addEventListener('input', filterAndSortData);
    
    const categoryFilter = document.getElementById('categoryFilter');
    if(categoryFilter) categoryFilter.addEventListener('change', filterAndSortData);
    
    const sortBy = document.getElementById('sortBy');
    if(sortBy) sortBy.addEventListener('change', filterAndSortData);
    
    const refreshBtn = document.getElementById('refreshBtn');
    if(refreshBtn) refreshBtn.addEventListener('click', fetchYieldData);
    
    fetchYieldData();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
