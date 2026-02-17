const API_BASE_URL = 'http://127.0.0.1:8000';
let currentPage = 0;
const LIMIT = 10;
let allPokemon = [];
let filteredPokemon = [];

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.dataset.tab;
        
        // Remove active class from all buttons and contents
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        // Add active class to clicked button and corresponding content
        btn.classList.add('active');
        document.getElementById(tabName).classList.add('active');
        
        // Load pokemon list if switching to list tab
        if (tabName === 'list') {
            loadPokemon();
        }
    });
});

// Load Pokemon
async function loadPokemon() {
    try {
        console.log('Fetching from:', `${API_BASE_URL}/pokemon?skip=0&limit=100`);
        const response = await fetch(`${API_BASE_URL}/pokemon?skip=0&limit=100`);
        console.log('Response status:', response.status);
        
        if (!response.ok) throw new Error(`Failed to fetch Pokemon: ${response.status}`);
        
        const data = await response.json();
        console.log('Data received:', data);
        
        allPokemon = data.pokemon || [];
        console.log('All Pokemon:', allPokemon);
        currentPage = 0;
        
        // Apply filters and display
        applyFilters();
    } catch (error) {
        console.error('Error loading Pokemon:', error);
        showPokemonList([]);
        document.getElementById('pokemonList').innerHTML = 
            '<p class="loading">❌ Failed to load Pokemon. Error: ' + error.message + '</p>';
    }
}

// Apply filters
function applyFilters() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const selectedType = document.getElementById('typeFilter').value;
    
    filteredPokemon = allPokemon.filter(pokemon => {
        const matchesSearch = pokemon.name.toLowerCase().includes(searchTerm);
        const matchesType = !selectedType || pokemon.pokemon_type === selectedType;
        return matchesSearch && matchesType;
    });
    
    currentPage = 0;
    displayPokemonPage();
}

// Display Pokemon page
function displayPokemonPage() {
    const startIdx = currentPage * LIMIT;
    const endIdx = startIdx + LIMIT;
    const pagePokemon = filteredPokemon.slice(startIdx, endIdx);
    
    showPokemonList(pagePokemon);
    updatePaginationInfo();
}

// Show Pokemon list
function showPokemonList(pokemon) {
    const container = document.getElementById('pokemonList');
    
    if (pokemon.length === 0) {
        container.innerHTML = '<p class="empty-state">🔍 No Pokemon found</p>';
        return;
    }
    
    container.innerHTML = pokemon.map(p => `
        <div class="pokemon-card">
            <div class="pokemon-header">
                <div>
                    <div class="pokemon-name">${p.name}</div>
                    <div style="margin-top: 8px;">
                        <span class="pokemon-type">${p.pokemon_type}</span>
                        ${p.secondary_type ? `<span class="pokemon-type secondary">${p.secondary_type}</span>` : ''}
                    </div>
                </div>
            </div>
            
            <div class="pokemon-stats">
                <div class="stat">
                    <span class="stat-label">HP:</span>
                    <span class="stat-value">${p.hp}</span>
                </div>
                <div class="stat">
                    <span class="stat-label">Attack:</span>
                    <span class="stat-value">${p.attack}</span>
                </div>
                <div class="stat">
                    <span class="stat-label">Defense:</span>
                    <span class="stat-value">${p.defense}</span>
                </div>
                <div class="stat">
                    <span class="stat-label">Speed:</span>
                    <span class="stat-value">${p.speed}</span>
                </div>
            </div>
            
            ${p.description ? `<div class="pokemon-description">${p.description}</div>` : ''}
            
            <div class="pokemon-actions">
                <button class="btn-edit" onclick="editPokemon(${p.id}, ${JSON.stringify(p).replace(/"/g, '&quot;')})">✏️ Edit</button>
                <button class="btn-delete" onclick="deletePokemon(${p.id})">🗑️ Delete</button>
            </div>
        </div>
    `).join('');
}

// Update pagination info
function updatePaginationInfo() {
    const totalPages = Math.ceil(filteredPokemon.length / LIMIT);
    const pageInfo = document.getElementById('pageInfo');
    
    pageInfo.textContent = totalPages === 0 
        ? 'No results'
        : `Page ${currentPage + 1} of ${totalPages} (${filteredPokemon.length} total)`;
    
    document.getElementById('prevBtn').disabled = currentPage === 0;
    document.getElementById('nextBtn').disabled = currentPage >= totalPages - 1;
}

// Pagination buttons
document.getElementById('prevBtn').addEventListener('click', () => {
    if (currentPage > 0) {
        currentPage--;
        displayPokemonPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
});

document.getElementById('nextBtn').addEventListener('click', () => {
    const totalPages = Math.ceil(filteredPokemon.length / LIMIT);
    if (currentPage < totalPages - 1) {
        currentPage++;
        displayPokemonPage();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
});

// Search and filter
document.getElementById('searchInput').addEventListener('input', applyFilters);
document.getElementById('typeFilter').addEventListener('change', applyFilters);
document.getElementById('refreshBtn').addEventListener('click', loadPokemon);

// Create form
document.getElementById('createForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('name').value,
        pokemon_type: document.getElementById('type').value,
        secondary_type: document.getElementById('secondaryType').value || null,
        hp: parseInt(document.getElementById('hp').value),
        attack: parseInt(document.getElementById('attack').value),
        defense: parseInt(document.getElementById('defense').value),
        speed: parseInt(document.getElementById('speed').value),
        description: document.getElementById('description').value || null
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/pokemon`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const messageBox = document.getElementById('messageBox');
        
        if (response.ok) {
            messageBox.textContent = '✅ Pokemon added successfully!';
            messageBox.className = 'message-box success';
            document.getElementById('createForm').reset();
            
            // Reload list after success
            setTimeout(() => {
                loadPokemon();
                document.querySelector('[data-tab="list"]').click();
            }, 1500);
        } else {
            const error = await response.json();
            messageBox.textContent = `❌ Error: ${error.detail || 'Failed to add Pokemon'}`;
            messageBox.className = 'message-box error';
        }
    } catch (error) {
        const messageBox = document.getElementById('messageBox');
        messageBox.textContent = `❌ Error: ${error.message}`;
        messageBox.className = 'message-box error';
        console.error('Error:', error);
    }
});

// Delete Pokemon
async function deletePokemon(id) {
    if (!confirm('Are you sure you want to delete this Pokemon?')) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/pokemon/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadPokemon();
        } else {
            alert('Failed to delete Pokemon');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error deleting Pokemon');
    }
}

// Edit Pokemon
function editPokemon(id, pokemon) {
    document.getElementById('editId').value = id;
    document.getElementById('editName').value = pokemon.name;
    document.getElementById('editType').value = pokemon.pokemon_type;
    document.getElementById('editSecondaryType').value = pokemon.secondary_type || '';
    document.getElementById('editHp').value = pokemon.hp;
    document.getElementById('editAttack').value = pokemon.attack;
    document.getElementById('editDefense').value = pokemon.defense;
    document.getElementById('editSpeed').value = pokemon.speed;
    document.getElementById('editDescription').value = pokemon.description || '';
    
    document.getElementById('editModal').classList.add('show');
}

// Close modal
document.querySelector('.close').addEventListener('click', () => {
    document.getElementById('editModal').classList.remove('show');
});

// Close modal when clicking outside
window.addEventListener('click', (e) => {
    const modal = document.getElementById('editModal');
    if (e.target === modal) {
        modal.classList.remove('show');
    }
});

// Update Pokemon
document.getElementById('editForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const id = document.getElementById('editId').value;
    const formData = {
        name: document.getElementById('editName').value,
        pokemon_type: document.getElementById('editType').value,
        secondary_type: document.getElementById('editSecondaryType').value || null,
        hp: parseInt(document.getElementById('editHp').value),
        attack: parseInt(document.getElementById('editAttack').value),
        defense: parseInt(document.getElementById('editDefense').value),
        speed: parseInt(document.getElementById('editSpeed').value),
        description: document.getElementById('editDescription').value || null
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/pokemon/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const messageBox = document.getElementById('editMessageBox');
        
        if (response.ok) {
            messageBox.textContent = '✅ Pokemon updated successfully!';
            messageBox.className = 'message-box success';
            
            setTimeout(() => {
                loadPokemon();
                document.getElementById('editModal').classList.remove('show');
            }, 1500);
        } else {
            const error = await response.json();
            messageBox.textContent = `❌ Error: ${error.detail || 'Failed to update Pokemon'}`;
            messageBox.className = 'message-box error';
        }
    } catch (error) {
        const messageBox = document.getElementById('editMessageBox');
        messageBox.textContent = `❌ Error: ${error.message}`;
        messageBox.className = 'message-box error';
        console.error('Error:', error);
    }
});

// Initial load
loadPokemon();
