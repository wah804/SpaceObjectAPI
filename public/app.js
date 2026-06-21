// State management
let state = {
  galaxies: [],
  stars: [],
  planets: []
};

// Base URL for API requests (uses relative paths since dashboard is co-served)
const API_BASE = '/api';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  setupFormHandlers();
  setupLightDismissFallback();
  refreshData();
});

// Theme Management
function initTheme() {
  const themeToggle = document.getElementById('themeToggle');
  const savedTheme = localStorage.getItem('color-scheme') || 'dark';
  setTheme(savedTheme);

  themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  });
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('color-scheme', theme);
  document.querySelector('meta[name="color-scheme"]').content = theme === 'dark' ? 'dark' : 'light';
}

// Fallback for dialog light-dismiss
function setupLightDismissFallback() {
  document.querySelectorAll('dialog').forEach(dialog => {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isDialogContent = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (isDialogContent) return;
        dialog.close();
      });
    }
  });
}

// Toast Notifications
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let emoji = 'ℹ️';
  if (type === 'success') emoji = '✅';
  if (type === 'error') emoji = '❌';

  toast.innerHTML = `
    <span>${emoji} ${message}</span>
    <button class="toast-close">&times;</button>
  `;

  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.remove();
  });

  container.appendChild(toast);

  // Auto-remove after 4 seconds
  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) reverse';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Fetch & State Sync
async function refreshData() {
  try {
    const [galaxiesRes, starsRes, planetsRes] = await Promise.all([
      fetch(`${API_BASE}/galaxies?include=stars`),
      fetch(`${API_BASE}/stars`),
      fetch(`${API_BASE}/planets`)
    ]);

    if (!galaxiesRes.ok || !starsRes.ok || !planetsRes.ok) {
      throw new Error('Failed to load resources from API');
    }

    state.galaxies = await galaxiesRes.json();
    state.stars = await starsRes.json();
    state.planets = await planetsRes.json();

    updateCounters();
    populateSelectDropdowns();
    renderGalaxies();
    renderStars();
    renderPlanets();
    
    document.getElementById('apiStatus').className = 'status-indicator online';
    document.getElementById('apiStatus').textContent = 'API Online';
  } catch (error) {
    console.error('Error refreshing data:', error);
    showToast(error.message, 'error');
    document.getElementById('apiStatus').className = 'status-indicator offline';
    document.getElementById('apiStatus').textContent = 'API Offline';
  }
}

function updateCounters() {
  document.getElementById('galaxyCount').textContent = state.galaxies.length;
  document.getElementById('starCount').textContent = state.stars.length;
  document.getElementById('planetCount').textContent = state.planets.length;
}

// Populating Form dropdown selects
function populateSelectDropdowns() {
  const starGalaxySelect = document.getElementById('starGalaxyId');
  const assocStarSelect = document.getElementById('associateStarId');
  const assocPlanetSelect = document.getElementById('associatePlanetId');

  // Populate Galaxies in Star Modal
  starGalaxySelect.innerHTML = state.galaxies.length === 0 
    ? '<option value="">No Galaxies Available</option>'
    : state.galaxies.map(g => `<option value="${g.id}">${g.name}</option>`).join('');

  // Populate Stars in Association Modal
  assocStarSelect.innerHTML = state.stars.length === 0
    ? '<option value="">No Stars Available</option>'
    : state.stars.map(s => `<option value="${s.id}">${s.name}</option>`).join('');

  // Populate Planets in Association Modal
  assocPlanetSelect.innerHTML = state.planets.length === 0
    ? '<option value="">No Planets Available</option>'
    : state.planets.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
}

// Modal open/close helpers
function openModal(id) {
  const dialog = document.getElementById(id);
  dialog.showModal();
}

function closeModal(id) {
  const dialog = document.getElementById(id);
  dialog.close();
}

// Handle Form Submissions
function setupFormHandlers() {
  // Galaxy Form
  document.getElementById('galaxyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('galaxyId').value;
    const name = document.getElementById('galaxyName').value;
    const type = document.getElementById('galaxyType').value;
    const distanceLightYears = parseFloat(document.getElementById('galaxyDistance').value);

    const payload = { name, type, distanceLightYears };
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API_BASE}/galaxies/${id}` : `${API_BASE}/galaxies`;

    await submitResourceForm(url, method, payload, 'galaxyModal', 'Galaxy');
  });

  // Star Form
  document.getElementById('starForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('starId').value;
    const name = document.getElementById('starName').value;
    const spectralType = document.getElementById('starSpectral').value;
    const luminosity = parseFloat(document.getElementById('starLuminosity').value);
    const galaxyId = parseInt(document.getElementById('starGalaxyId').value);

    const payload = { name, spectralType, luminosity, galaxyId };
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API_BASE}/stars/${id}` : `${API_BASE}/stars`;

    await submitResourceForm(url, method, payload, 'starModal', 'Star');
  });

  // Planet Form
  document.getElementById('planetForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('planetId').value;
    const name = document.getElementById('planetName').value;
    const type = document.getElementById('planetType').value;
    const mass = parseFloat(document.getElementById('planetMass').value);

    const payload = { name, type, mass };
    const method = id ? 'PUT' : 'POST';
    const url = id ? `${API_BASE}/planets/${id}` : `${API_BASE}/planets`;

    await submitResourceForm(url, method, payload, 'planetModal', 'Planet');
  });

  // Association Form
  document.getElementById('associateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const starId = document.getElementById('associateStarId').value;
    const planetId = document.getElementById('associatePlanetId').value;

    try {
      const response = await fetch(`${API_BASE}/stars/${starId}/planets/${planetId}`, {
        method: 'POST'
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ? data.error.join(', ') : 'Association failed');
      }
      showToast('Orbit association established successfully!', 'success');
      closeModal('associateModal');
      refreshData();
    } catch (error) {
      showToast(error.message, 'error');
    }
  });
}

// Submit Utility
async function submitResourceForm(url, method, payload, modalId, resourceName) {
  try {
    const response = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();

    if (!response.ok) {
      const errorMsg = Array.isArray(data.error) ? data.error.join(', ') : data.error;
      throw new Error(errorMsg || `Failed to save ${resourceName}`);
    }

    showToast(`${resourceName} saved successfully!`, 'success');
    closeModal(modalId);
    refreshData();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// Edit Form Openers
function editGalaxy(id) {
  const g = state.galaxies.find(item => item.id === id);
  if (!g) return;
  document.getElementById('galaxyId').value = g.id;
  document.getElementById('galaxyName').value = g.name;
  document.getElementById('galaxyType').value = g.type;
  document.getElementById('galaxyDistance').value = g.distanceLightYears;
  document.getElementById('galaxyModalTitle').textContent = 'Edit Galaxy';
  document.getElementById('btnSubmitGalaxy').textContent = 'Update Galaxy';
  openModal('galaxyModal');
}

function editStar(id) {
  const s = state.stars.find(item => item.id === id);
  if (!s) return;
  document.getElementById('starId').value = s.id;
  document.getElementById('starName').value = s.name;
  document.getElementById('starSpectral').value = s.spectralType;
  document.getElementById('starLuminosity').value = s.luminosity;
  document.getElementById('starGalaxyId').value = s.galaxyId;
  document.getElementById('starModalTitle').textContent = 'Edit Star';
  document.getElementById('btnSubmitStar').textContent = 'Update Star';
  openModal('starModal');
}

function editPlanet(id) {
  const p = state.planets.find(item => item.id === id);
  if (!p) return;
  document.getElementById('planetId').value = p.id;
  document.getElementById('planetName').value = p.name;
  document.getElementById('planetType').value = p.type;
  document.getElementById('planetMass').value = p.mass;
  document.getElementById('planetModalTitle').textContent = 'Edit Planet';
  document.getElementById('btnSubmitPlanet').textContent = 'Update Planet';
  openModal('planetModal');
}

function openAssociateModal() {
  document.getElementById('associateForm').reset();
  openModal('associateModal');
}

// Reset form functions on modal open to clear "edit" traces
window.openModal = function(id) {
  const form = document.querySelector(`#${id} form`);
  if (form) {
    form.reset();
    const hiddenId = form.querySelector('input[type="hidden"]');
    if (hiddenId) hiddenId.value = '';
    
    // Reset Titles
    const title = document.getElementById(`${id}Title`);
    const submitBtn = form.querySelector('button[type="submit"]');
    if (id === 'galaxyModal') {
      title.textContent = 'Add Galaxy';
      submitBtn.textContent = 'Save Galaxy';
    } else if (id === 'starModal') {
      title.textContent = 'Add Star';
      submitBtn.textContent = 'Save Star';
    } else if (id === 'planetModal') {
      title.textContent = 'Add Planet';
      submitBtn.textContent = 'Save Planet';
    }
  }
  const dialog = document.getElementById(id);
  dialog.showModal();
};

// Delete Helpers
async function deleteGalaxy(id) {
  if (!confirm('Are you sure you want to delete this galaxy? This will delete all associated stars due to cascade constraints.')) return;
  await deleteResource(`${API_BASE}/galaxies/${id}`, 'Galaxy');
}

async function deleteStar(id) {
  if (!confirm('Are you sure you want to delete this star?')) return;
  await deleteResource(`${API_BASE}/stars/${id}`, 'Star');
}

async function deletePlanet(id) {
  if (!confirm('Are you sure you want to delete this planet?')) return;
  await deleteResource(`${API_BASE}/planets/${id}`, 'Planet');
}

async function deleteResource(url, resourceName) {
  try {
    const response = await fetch(url, { method: 'DELETE' });
    if (!response.ok) {
      throw new Error(`Failed to delete ${resourceName}`);
    }
    showToast(`${resourceName} deleted successfully.`, 'success');
    refreshData();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// Disassociation
async function removeOrbit(starId, planetId) {
  try {
    const response = await fetch(`${API_BASE}/stars/${starId}/planets/${planetId}`, {
      method: 'DELETE'
    });
    if (!response.ok) {
      throw new Error('Failed to remove orbit association');
    }
    showToast('Orbit association dissolved.', 'success');
    refreshData();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// Renderers
function renderGalaxies() {
  const container = document.getElementById('galaxiesList');
  if (state.galaxies.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span>🌌</span>
        <p>No galaxies in catalog</p>
      </div>
    `;
    return;
  }

  container.innerHTML = state.galaxies.map(g => {
    const starsCount = g.stars ? g.stars.length : 0;
    return `
      <div class="card card-galaxy" data-id="${g.id}">
        <div class="card-header">
          <span class="card-title">${g.name}</span>
          <div class="card-actions">
            <button class="btn-card-action btn-edit-galaxy" onclick="editGalaxy(${g.id})" title="Edit">&nbsp;✏️&nbsp;</button>
            <button class="btn-card-action btn-delete-galaxy" onclick="deleteGalaxy(${g.id})" title="Delete">&nbsp;🗑️&nbsp;</button>
          </div>
        </div>
        <div class="card-metadata">
          <div class="meta-item">
            <span class="meta-label">Type</span>
            <span class="meta-value">${g.type}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Distance</span>
            <span class="meta-value">${g.distanceLightYears.toLocaleString()} LY</span>
          </div>
        </div>
        <div class="card-relations">
          <div class="relations-title">Stars inside Galaxy <span>(${starsCount})</span></div>
          <div class="relations-list">
            ${starsCount === 0 
              ? '<span class="text-muted" style="font-size: 0.8rem;">No star clusters cataloged</span>' 
              : g.stars.map(s => `<span class="relation-tag">☀️ ${s.name}</span>`).join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderStars() {
  const container = document.getElementById('starsList');
  if (state.stars.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span>☀️</span>
        <p>No stars in catalog</p>
      </div>
    `;
    return;
  }

  container.innerHTML = state.stars.map(s => {
    const galaxyName = s.galaxy ? s.galaxy.name : 'Unknown Galaxy';
    const planetsCount = s.planets ? s.planets.length : 0;
    return `
      <div class="card card-star" data-id="${s.id}">
        <div class="card-header">
          <span class="card-title">${s.name}</span>
          <div class="card-actions">
            <button class="btn-card-action btn-edit-star" onclick="editStar(${s.id})" title="Edit">&nbsp;✏️&nbsp;</button>
            <button class="btn-card-action btn-delete-star" onclick="deleteStar(${s.id})" title="Delete">&nbsp;🗑️&nbsp;</button>
          </div>
        </div>
        <div class="card-metadata">
          <div class="meta-item">
            <span class="meta-label">Spectral Class</span>
            <span class="meta-value">${s.spectralType}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Luminosity</span>
            <span class="meta-value">${s.luminosity} L☉</span>
          </div>
          <div class="meta-item" style="grid-column: span 2;">
            <span class="meta-label">Galaxy</span>
            <span class="meta-value">🌌 ${galaxyName}</span>
          </div>
        </div>
        <div class="card-relations">
          <div class="relations-title">Orbiting Planets <span>(${planetsCount})</span></div>
          <div class="relations-list">
            ${planetsCount === 0 
              ? '<span class="text-muted" style="font-size: 0.8rem;">No orbiting planets detected</span>' 
              : s.planets.map(p => `
                  <span class="relation-tag">
                    🪐 ${p.name}
                    <button onclick="removeOrbit(${s.id}, ${p.id})" class="btn-danger-link" title="Remove Orbit" style="margin-left: 0.2rem; cursor: pointer;">&times;</button>
                  </span>
                `).join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderPlanets() {
  const container = document.getElementById('planetsList');
  if (state.planets.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <span>🪐</span>
        <p>No planets in catalog</p>
      </div>
    `;
    return;
  }

  container.innerHTML = state.planets.map(p => {
    const starsCount = p.stars ? p.stars.length : 0;
    return `
      <div class="card card-planet" data-id="${p.id}">
        <div class="card-header">
          <span class="card-title">${p.name}</span>
          <div class="card-actions">
            <button class="btn-card-action btn-edit-planet" onclick="editPlanet(${p.id})" title="Edit">&nbsp;✏️&nbsp;</button>
            <button class="btn-card-action btn-delete-planet" onclick="deletePlanet(${p.id})" title="Delete">&nbsp;🗑️&nbsp;</button>
          </div>
        </div>
        <div class="card-metadata">
          <div class="meta-item">
            <span class="meta-label">Classification</span>
            <span class="meta-value">${p.type}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">Mass (M⊕)</span>
            <span class="meta-value">${p.mass} M⊕</span>
          </div>
        </div>
        <div class="card-relations">
          <div class="relations-title">Orbits Stars <span>(${starsCount})</span></div>
          <div class="relations-list">
            ${starsCount === 0 
              ? '<span class="text-muted" style="font-size: 0.8rem;">Rogue planet (no host star)</span>' 
              : p.stars.map(s => `<span class="relation-tag">☀️ ${s.name} (${s.galaxy ? s.galaxy.name : 'Unknown'})</span>`).join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
}
