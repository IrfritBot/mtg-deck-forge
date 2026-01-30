const express = require('express');
const app = express();
const PORT = 3838;

app.use(express.json());

// In-memory storage for decks (persists until server restart)
const decks = {};

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>🎴 MTG Deck Forge</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        
        :root {
            --bg-dark: #1a1a2e;
            --bg-card: #16213e;
            --accent: #e94560;
            --accent-glow: #ff6b6b;
            --text: #eaeaea;
            --text-dim: #a0a0a0;
            --gold: #ffd700;
            --mana-white: #f8f6d8;
            --mana-blue: #0e68ab;
            --mana-black: #150b00;
            --mana-red: #d3202a;
            --mana-green: #00733e;
        }
        
        body {
            font-family: 'Segoe UI', system-ui, sans-serif;
            background: linear-gradient(135deg, var(--bg-dark) 0%, #0f0f23 100%);
            color: var(--text);
            min-height: 100vh;
            padding: 20px;
        }
        
        .container {
            max-width: 1400px;
            margin: 0 auto;
        }
        
        header {
            text-align: center;
            padding: 30px 0;
            margin-bottom: 30px;
        }
        
        h1 {
            font-size: 3rem;
            background: linear-gradient(90deg, var(--gold), var(--accent));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            text-shadow: 0 0 40px rgba(233, 69, 96, 0.3);
            margin-bottom: 10px;
        }
        
        .subtitle {
            color: var(--text-dim);
            font-size: 1.1rem;
        }
        
        .main-grid {
            display: grid;
            grid-template-columns: 1fr 400px;
            gap: 30px;
        }
        
        @media (max-width: 1000px) {
            .main-grid { grid-template-columns: 1fr; }
        }
        
        .panel {
            background: var(--bg-card);
            border-radius: 16px;
            padding: 24px;
            box-shadow: 0 8px 32px rgba(0,0,0,0.3);
        }
        
        .panel-title {
            font-size: 1.3rem;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        .search-box {
            display: flex;
            gap: 10px;
            margin-bottom: 20px;
        }
        
        input[type="text"] {
            flex: 1;
            padding: 14px 18px;
            border: 2px solid #333;
            border-radius: 10px;
            background: rgba(0,0,0,0.3);
            color: var(--text);
            font-size: 1rem;
            transition: all 0.3s;
        }
        
        input[type="text"]:focus {
            outline: none;
            border-color: var(--accent);
            box-shadow: 0 0 20px rgba(233, 69, 96, 0.2);
        }
        
        button {
            padding: 14px 24px;
            border: none;
            border-radius: 10px;
            background: linear-gradient(135deg, var(--accent) 0%, #c73e54 100%);
            color: white;
            font-size: 1rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s;
        }
        
        button:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(233, 69, 96, 0.4);
        }
        
        button:disabled {
            opacity: 0.5;
            cursor: not-allowed;
            transform: none;
        }
        
        .btn-secondary {
            background: linear-gradient(135deg, #4a4a6a 0%, #3a3a5a 100%);
        }
        
        .btn-small {
            padding: 8px 14px;
            font-size: 0.85rem;
        }
        
        .btn-add {
            background: linear-gradient(135deg, var(--mana-green) 0%, #005a2e 100%);
        }
        
        .results-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
            gap: 16px;
            max-height: 600px;
            overflow-y: auto;
            padding-right: 10px;
        }
        
        .results-grid::-webkit-scrollbar {
            width: 8px;
        }
        
        .results-grid::-webkit-scrollbar-track {
            background: rgba(0,0,0,0.2);
            border-radius: 4px;
        }
        
        .results-grid::-webkit-scrollbar-thumb {
            background: var(--accent);
            border-radius: 4px;
        }
        
        .card-result {
            position: relative;
            border-radius: 12px;
            overflow: hidden;
            cursor: pointer;
            transition: all 0.3s;
            aspect-ratio: 488/680;
        }
        
        .card-result:hover {
            transform: scale(1.05);
            z-index: 10;
            box-shadow: 0 10px 40px rgba(233, 69, 96, 0.4);
        }
        
        .card-result img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }
        
        .card-result .card-overlay {
            position: absolute;
            bottom: 0;
            left: 0;
            right: 0;
            padding: 10px;
            background: linear-gradient(transparent, rgba(0,0,0,0.9));
            opacity: 0;
            transition: opacity 0.3s;
        }
        
        .card-result:hover .card-overlay {
            opacity: 1;
        }
        
        .card-overlay button {
            width: 100%;
            padding: 8px;
            font-size: 0.85rem;
        }
        
        .deck-section {
            margin-bottom: 20px;
        }
        
        .deck-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
        }
        
        .deck-count {
            font-size: 2rem;
            font-weight: bold;
            color: var(--gold);
        }
        
        .deck-list {
            max-height: 400px;
            overflow-y: auto;
        }
        
        .deck-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 10px 12px;
            background: rgba(0,0,0,0.2);
            border-radius: 8px;
            margin-bottom: 8px;
            transition: all 0.2s;
        }
        
        .deck-item:hover {
            background: rgba(233, 69, 96, 0.1);
        }
        
        .deck-item-info {
            display: flex;
            align-items: center;
            gap: 10px;
            flex: 1;
            min-width: 0;
        }
        
        .deck-item-qty {
            background: var(--accent);
            color: white;
            padding: 2px 8px;
            border-radius: 4px;
            font-weight: bold;
            font-size: 0.9rem;
        }
        
        .deck-item-name {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        
        .deck-item-controls {
            display: flex;
            gap: 4px;
        }
        
        .deck-item-controls button {
            padding: 4px 10px;
            font-size: 0.8rem;
        }
        
        .mana-cost {
            display: flex;
            gap: 2px;
        }
        
        .mana-symbol {
            width: 18px;
            height: 18px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 11px;
            font-weight: bold;
            color: #000;
        }
        
        .mana-W { background: var(--mana-white); }
        .mana-U { background: var(--mana-blue); color: white; }
        .mana-B { background: var(--mana-black); color: white; }
        .mana-R { background: var(--mana-red); color: white; }
        .mana-G { background: var(--mana-green); color: white; }
        .mana-C { background: #ccc; }
        .mana-generic { background: #888; color: white; }
        
        .stats-bar {
            display: flex;
            gap: 15px;
            flex-wrap: wrap;
            margin-top: 15px;
            padding-top: 15px;
            border-top: 1px solid rgba(255,255,255,0.1);
        }
        
        .stat {
            text-align: center;
        }
        
        .stat-value {
            font-size: 1.5rem;
            font-weight: bold;
            color: var(--gold);
        }
        
        .stat-label {
            font-size: 0.75rem;
            color: var(--text-dim);
            text-transform: uppercase;
        }
        
        .random-card {
            text-align: center;
            padding: 20px;
            margin-top: 20px;
        }
        
        .random-card img {
            max-width: 250px;
            border-radius: 12px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.5);
        }
        
        .random-card h3 {
            margin: 15px 0 5px;
            color: var(--gold);
        }
        
        .loading {
            text-align: center;
            padding: 40px;
            color: var(--text-dim);
        }
        
        .loading::after {
            content: '';
            animation: dots 1.5s infinite;
        }
        
        @keyframes dots {
            0%, 20% { content: '.'; }
            40% { content: '..'; }
            60%, 100% { content: '...'; }
        }
        
        .empty-state {
            text-align: center;
            padding: 40px;
            color: var(--text-dim);
        }
        
        .modal {
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.8);
            z-index: 1000;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        
        .modal.active {
            display: flex;
        }
        
        .modal-content {
            background: var(--bg-card);
            border-radius: 16px;
            max-width: 800px;
            max-height: 90vh;
            overflow-y: auto;
            display: flex;
            gap: 24px;
            padding: 24px;
        }
        
        .modal-card-img {
            flex-shrink: 0;
        }
        
        .modal-card-img img {
            width: 300px;
            border-radius: 12px;
        }
        
        .modal-card-info {
            flex: 1;
            min-width: 0;
        }
        
        .modal-card-info h2 {
            color: var(--gold);
            margin-bottom: 10px;
        }
        
        .modal-card-info .type {
            color: var(--text-dim);
            margin-bottom: 15px;
        }
        
        .modal-card-info .oracle-text {
            background: rgba(0,0,0,0.2);
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 15px;
            line-height: 1.6;
        }
        
        .modal-card-info .flavor {
            font-style: italic;
            color: var(--text-dim);
            margin-bottom: 15px;
        }
        
        .modal-close {
            position: absolute;
            top: 20px;
            right: 20px;
            background: var(--accent);
            border: none;
            color: white;
            width: 40px;
            height: 40px;
            border-radius: 50%;
            font-size: 1.5rem;
            cursor: pointer;
        }
        
        .tabs {
            display: flex;
            gap: 10px;
            margin-bottom: 20px;
        }
        
        .tab {
            padding: 10px 20px;
            background: rgba(0,0,0,0.2);
            border: none;
            border-radius: 8px;
            color: var(--text);
            cursor: pointer;
            transition: all 0.3s;
        }
        
        .tab.active {
            background: var(--accent);
        }
        
        .tip {
            background: rgba(255, 215, 0, 0.1);
            border-left: 3px solid var(--gold);
            padding: 12px 16px;
            margin-bottom: 20px;
            border-radius: 0 8px 8px 0;
            font-size: 0.9rem;
        }
        
        footer {
            text-align: center;
            padding: 30px;
            color: var(--text-dim);
            font-size: 0.9rem;
        }
        
        footer a {
            color: var(--accent);
            text-decoration: none;
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>🎴 MTG Deck Forge</h1>
            <p class="subtitle">Search cards, build decks, dominate the battlefield</p>
        </header>
        
        <div class="main-grid">
            <div class="search-panel panel">
                <h2 class="panel-title">🔍 Card Search</h2>
                
                <div class="tip">
                    💡 <strong>Pro tips:</strong> Search by name, or use Scryfall syntax like <code>c:red cmc:3</code> or <code>t:creature o:flying</code>
                </div>
                
                <div class="search-box">
                    <input type="text" id="searchInput" placeholder="Search for cards... (e.g., 'Lightning Bolt' or 'c:blue t:instant')">
                    <button onclick="searchCards()">Search</button>
                    <button class="btn-secondary" onclick="randomCard()">🎲 Random</button>
                </div>
                
                <div id="searchResults" class="results-grid">
                    <div class="empty-state">
                        <p>Search for cards to get started!</p>
                        <p style="margin-top: 10px; font-size: 0.9rem;">Try searching for your favorite cards or click Random for inspiration</p>
                    </div>
                </div>
            </div>
            
            <div class="deck-panel panel">
                <h2 class="panel-title">📚 Your Deck</h2>
                
                <div class="deck-header">
                    <div>
                        <span class="deck-count" id="deckCount">0</span>
                        <span style="color: var(--text-dim)">/ 60 cards</span>
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button class="btn-small btn-secondary" onclick="exportDeck()">📤 Export</button>
                        <button class="btn-small btn-secondary" onclick="clearDeck()">🗑️ Clear</button>
                    </div>
                </div>
                
                <div class="deck-list" id="deckList">
                    <div class="empty-state">
                        <p>Your deck is empty</p>
                        <p style="margin-top: 10px; font-size: 0.9rem;">Click cards to add them!</p>
                    </div>
                </div>
                
                <div class="stats-bar" id="deckStats" style="display: none;">
                    <div class="stat">
                        <div class="stat-value" id="statCreatures">0</div>
                        <div class="stat-label">Creatures</div>
                    </div>
                    <div class="stat">
                        <div class="stat-value" id="statSpells">0</div>
                        <div class="stat-label">Spells</div>
                    </div>
                    <div class="stat">
                        <div class="stat-value" id="statLands">0</div>
                        <div class="stat-label">Lands</div>
                    </div>
                    <div class="stat">
                        <div class="stat-value" id="statAvgCmc">0</div>
                        <div class="stat-label">Avg CMC</div>
                    </div>
                </div>
            </div>
        </div>
        
        <footer>
            Powered by <a href="https://scryfall.com" target="_blank">Scryfall API</a> • 
            Card images © Wizards of the Coast
        </footer>
    </div>
    
    <div class="modal" id="cardModal" onclick="closeModal(event)">
        <button class="modal-close" onclick="closeModal()">×</button>
        <div class="modal-content" onclick="event.stopPropagation()">
            <div class="modal-card-img">
                <img id="modalImg" src="" alt="">
            </div>
            <div class="modal-card-info">
                <h2 id="modalName"></h2>
                <div class="mana-cost" id="modalMana"></div>
                <p class="type" id="modalType"></p>
                <div class="oracle-text" id="modalOracle"></div>
                <p class="flavor" id="modalFlavor"></p>
                <p id="modalPT" style="font-weight: bold; margin-bottom: 15px;"></p>
                <button class="btn-add" onclick="addToDeckFromModal()">➕ Add to Deck</button>
            </div>
        </div>
    </div>
    
    <script>
        let deck = {};
        let currentCard = null;
        
        // Load deck from localStorage
        const saved = localStorage.getItem('mtg-deck');
        if (saved) {
            deck = JSON.parse(saved);
            renderDeck();
        }
        
        document.getElementById('searchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') searchCards();
        });
        
        async function searchCards() {
            const query = document.getElementById('searchInput').value.trim();
            if (!query) return;
            
            const resultsDiv = document.getElementById('searchResults');
            resultsDiv.innerHTML = '<div class="loading">Searching the multiverse</div>';
            
            try {
                const response = await fetch(\`https://api.scryfall.com/cards/search?q=\${encodeURIComponent(query)}&unique=cards\`);
                const data = await response.json();
                
                if (data.object === 'error') {
                    resultsDiv.innerHTML = \`<div class="empty-state"><p>\${data.details}</p></div>\`;
                    return;
                }
                
                resultsDiv.innerHTML = data.data.slice(0, 20).map(card => {
                    const img = card.image_uris?.normal || card.card_faces?.[0]?.image_uris?.normal || '';
                    return \`
                        <div class="card-result" onclick='showCard(\${JSON.stringify(card).replace(/'/g, "\\'")})'>
                            <img src="\${img}" alt="\${card.name}" loading="lazy">
                            <div class="card-overlay">
                                <button class="btn-add btn-small" onclick="event.stopPropagation(); addToDeck('\${card.name.replace(/'/g, "\\'")}')">➕ Add</button>
                            </div>
                        </div>
                    \`;
                }).join('');
            } catch (err) {
                resultsDiv.innerHTML = '<div class="empty-state"><p>Error searching cards. Try again!</p></div>';
            }
        }
        
        async function randomCard() {
            const resultsDiv = document.getElementById('searchResults');
            resultsDiv.innerHTML = '<div class="loading">Summoning a random card</div>';
            
            try {
                const response = await fetch('https://api.scryfall.com/cards/random');
                const card = await response.json();
                
                const img = card.image_uris?.normal || card.card_faces?.[0]?.image_uris?.normal || '';
                resultsDiv.innerHTML = \`
                    <div class="random-card">
                        <img src="\${img}" alt="\${card.name}" onclick='showCard(\${JSON.stringify(card).replace(/'/g, "\\'")})'style="cursor: pointer;">
                        <h3>\${card.name}</h3>
                        <p style="color: var(--text-dim); margin-bottom: 15px;">\${card.type_line}</p>
                        <button class="btn-add" onclick="addToDeck('\${card.name.replace(/'/g, "\\'")}')">➕ Add to Deck</button>
                    </div>
                \`;
            } catch (err) {
                resultsDiv.innerHTML = '<div class="empty-state"><p>Error fetching random card. Try again!</p></div>';
            }
        }
        
        function showCard(card) {
            currentCard = card;
            const img = card.image_uris?.large || card.card_faces?.[0]?.image_uris?.large || '';
            
            document.getElementById('modalImg').src = img;
            document.getElementById('modalName').textContent = card.name;
            document.getElementById('modalType').textContent = card.type_line;
            document.getElementById('modalOracle').textContent = card.oracle_text || card.card_faces?.[0]?.oracle_text || 'No rules text';
            document.getElementById('modalFlavor').textContent = card.flavor_text || '';
            document.getElementById('modalPT').textContent = card.power ? \`\${card.power}/\${card.toughness}\` : '';
            document.getElementById('modalMana').innerHTML = formatMana(card.mana_cost || '');
            
            document.getElementById('cardModal').classList.add('active');
        }
        
        function closeModal(event) {
            if (!event || event.target.classList.contains('modal')) {
                document.getElementById('cardModal').classList.remove('active');
            }
        }
        
        function formatMana(manaCost) {
            if (!manaCost) return '';
            return manaCost.replace(/\{([^}]+)\}/g, (match, symbol) => {
                const cls = ['W','U','B','R','G','C'].includes(symbol) ? \`mana-\${symbol}\` : 'mana-generic';
                return \`<span class="mana-symbol \${cls}">\${symbol}</span>\`;
            });
        }
        
        function addToDeck(cardName) {
            if (!deck[cardName]) {
                deck[cardName] = { qty: 0, card: null };
            }
            deck[cardName].qty++;
            saveDeck();
            renderDeck();
        }
        
        function addToDeckFromModal() {
            if (currentCard) {
                if (!deck[currentCard.name]) {
                    deck[currentCard.name] = { qty: 0, card: currentCard };
                }
                deck[currentCard.name].qty++;
                deck[currentCard.name].card = currentCard;
                saveDeck();
                renderDeck();
            }
        }
        
        function removeFromDeck(cardName) {
            if (deck[cardName]) {
                deck[cardName].qty--;
                if (deck[cardName].qty <= 0) {
                    delete deck[cardName];
                }
                saveDeck();
                renderDeck();
            }
        }
        
        function saveDeck() {
            localStorage.setItem('mtg-deck', JSON.stringify(deck));
        }
        
        function clearDeck() {
            if (confirm('Clear your entire deck?')) {
                deck = {};
                saveDeck();
                renderDeck();
            }
        }
        
        function renderDeck() {
            const listDiv = document.getElementById('deckList');
            const entries = Object.entries(deck);
            
            if (entries.length === 0) {
                listDiv.innerHTML = \`
                    <div class="empty-state">
                        <p>Your deck is empty</p>
                        <p style="margin-top: 10px; font-size: 0.9rem;">Click cards to add them!</p>
                    </div>
                \`;
                document.getElementById('deckCount').textContent = '0';
                document.getElementById('deckStats').style.display = 'none';
                return;
            }
            
            let totalCards = 0;
            let creatures = 0;
            let spells = 0;
            let lands = 0;
            let totalCmc = 0;
            let nonLandCount = 0;
            
            listDiv.innerHTML = entries.map(([name, data]) => {
                totalCards += data.qty;
                
                if (data.card) {
                    const type = data.card.type_line?.toLowerCase() || '';
                    if (type.includes('creature')) creatures += data.qty;
                    else if (type.includes('land')) lands += data.qty;
                    else spells += data.qty;
                    
                    if (!type.includes('land') && data.card.cmc) {
                        totalCmc += data.card.cmc * data.qty;
                        nonLandCount += data.qty;
                    }
                }
                
                return \`
                    <div class="deck-item">
                        <div class="deck-item-info">
                            <span class="deck-item-qty">\${data.qty}</span>
                            <span class="deck-item-name">\${name}</span>
                        </div>
                        <div class="deck-item-controls">
                            <button class="btn-secondary btn-small" onclick="removeFromDeck('\${name.replace(/'/g, "\\'")}')">−</button>
                            <button class="btn-add btn-small" onclick="addToDeck('\${name.replace(/'/g, "\\'")}')">+</button>
                        </div>
                    </div>
                \`;
            }).join('');
            
            document.getElementById('deckCount').textContent = totalCards;
            document.getElementById('deckStats').style.display = 'flex';
            document.getElementById('statCreatures').textContent = creatures;
            document.getElementById('statSpells').textContent = spells;
            document.getElementById('statLands').textContent = lands;
            document.getElementById('statAvgCmc').textContent = nonLandCount > 0 ? (totalCmc / nonLandCount).toFixed(1) : '0';
        }
        
        function exportDeck() {
            const entries = Object.entries(deck);
            if (entries.length === 0) {
                alert('Deck is empty!');
                return;
            }
            
            const text = entries.map(([name, data]) => \`\${data.qty} \${name}\`).join('\\n');
            
            // Copy to clipboard
            navigator.clipboard.writeText(text).then(() => {
                alert('Deck copied to clipboard!\\n\\nFormat: MTGO/Arena compatible');
            }).catch(() => {
                // Fallback: show in prompt
                prompt('Copy your deck list:', text);
            });
        }
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeModal();
        });
    </script>
</body>
</html>`;

app.get('/', (req, res) => {
    res.send(HTML);
});

// API endpoint to search cards (proxy to avoid CORS if needed)
app.get('/api/search', async (req, res) => {
    const { q } = req.query;
    try {
        const response = await fetch(`https://api.scryfall.com/cards/search?q=${encodeURIComponent(q)}`);
        const data = await response.json();
        res.json(data);
    } catch (err) {
        res.status(500).json({ error: 'Search failed' });
    }
});

app.listen(PORT, () => {
    console.log(`🎴 MTG Deck Forge running on http://localhost:${PORT}`);
});
