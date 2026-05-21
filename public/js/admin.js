/* ==========================================================================
   CYBERNET ADMINISTRATIVE DASHBOARD INTERACTIVITY SCRIPT
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initFormGeneral();
  initFormSkills();
  initFormContacts();
  initProjectsManager();
  initExperienceManager();
  initFileUploaders();
});

/* --------------------------------------------------------------------------
   1. GLOBAL STATE & NOTIFICATION SYSTEM
   -------------------------------------------------------------------------- */
const portfolio = window.portfolioData;
const apiRoute = '/api/portfolio';

// Show glowing status toast messages
function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toast-message');
  
  if (!toast || !toastMsg) return;

  toastMsg.textContent = message;
  
  if (isError) {
    toast.classList.add('error-toast');
  } else {
    toast.classList.remove('error-toast');
  }
  
  toast.classList.add('active');

  setTimeout(() => {
    toast.classList.remove('active');
  }, 4000);
}

// Asynchronously push entire portfolio DB back to server JSON database
async function saveDatabase() {
  try {
    const response = await fetch(apiRoute, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(portfolio)
    });
    
    const result = await response.json();
    
    if (result.success) {
      showToast(result.message || 'Sistem sinkronisasi berhasil.');
      return true;
    } else {
      showToast(result.message || 'Sinkronisasi gagal.', true);
      return false;
    }
  } catch (error) {
    console.error('Database Sync Error:', error);
    showToast('Koneksi terputus. Gagal melakukan override.', true);
    return false;
  }
}

/* --------------------------------------------------------------------------
   2. DASHBOARD TAB NAVIGATION
   -------------------------------------------------------------------------- */
function initTabs() {
  const tabBtns = document.querySelectorAll('.admin-tab-btn');
  const tabContents = document.querySelectorAll('.admin-tab-content');
  
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.tab;
      
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      const content = document.getElementById(targetTab);
      if (content) content.classList.add('active');
    });
  });
}

/* --------------------------------------------------------------------------
   3. GENERAL & PROFILE FORM HANDLER
   -------------------------------------------------------------------------- */
function initFormGeneral() {
  const form = document.getElementById('form-general');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    portfolio.name = document.getElementById('profile-name').value;
    portfolio.role = document.getElementById('profile-role').value;
    portfolio.short_bio = document.getElementById('profile-short-bio').value;
    portfolio.about_text = document.getElementById('profile-about-text').value;
    portfolio.cv_url = document.getElementById('profile-cv-url').value;
    portfolio.profile_photo = document.getElementById('profile-photo-url').value;
    
    await saveDatabase();
  });
}

/* --------------------------------------------------------------------------
   4. CORE SKILLS DYNAMIC MANAGER (Add/Remove Category & Skills)
   -------------------------------------------------------------------------- */
function initFormSkills() {
  renderSkillsGrid();

  // Add new category button
  const btnAddCat = document.getElementById('btn-add-skill-category');
  if (btnAddCat) {
    btnAddCat.addEventListener('click', () => {
      const catName = prompt('Nama kategori baru (contoh: DevOps, AI/ML):');
      if (!catName || catName.trim() === '') return;
      const trimmed = catName.trim();
      if (portfolio.skills[trimmed]) {
        showToast(`Kategori "${trimmed}" sudah ada.`, true);
        return;
      }
      portfolio.skills[trimmed] = [];
      renderSkillsGrid();
      showToast(`Kategori "${trimmed}" ditambahkan.`);
    });
  }

  // Save skills button
  const btnSave = document.getElementById('btn-save-skills');
  if (btnSave) {
    btnSave.addEventListener('click', async () => {
      collectSkillsFromGrid();
      await saveDatabase();
    });
  }
}

// Render the full skills grid dynamically
function renderSkillsGrid() {
  const grid = document.getElementById('skills-dynamic-grid');
  if (!grid) return;

  grid.innerHTML = Object.keys(portfolio.skills).map(category => `
    <div class="skill-group-editor" data-category="${escapeHtml(category)}">
      <div class="skill-group-header">
        <h3>${escapeHtml(category)}</h3>
        <button type="button" class="btn-delete-category" onclick="deleteSkillCategory('${escapeHtml(category)}')" title="Hapus kategori ini">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
      <div class="skill-tags-container" id="tags-${slugify(category)}">
        ${portfolio.skills[category].map(skill => `
          <span class="skill-tag-chip">
            <span class="skill-tag-text">${escapeHtml(skill)}</span>
            <button type="button" class="skill-tag-remove" onclick="removeSkillTag('${escapeHtml(category)}', '${escapeHtml(skill)}')" title="Hapus skill ini">×</button>
          </span>
        `).join('')}
      </div>
      <div class="skill-add-row">
        <input type="text" class="admin-input skill-new-input" id="input-${slugify(category)}" placeholder="Tambah skill baru..." onkeydown="handleSkillInputKey(event, '${escapeHtml(category)}')">
        <button type="button" class="btn-add-skill-tag" onclick="addSkillTag('${escapeHtml(category)}')">
          <i data-lucide="plus"></i> Tambah
        </button>
      </div>
    </div>
  `).join('');

  lucide.createIcons();
}

// Collect current skills from grid back to portfolio object before saving
function collectSkillsFromGrid() {
  // Skills are already updated live in portfolio.skills via add/remove actions
  // No extra collection needed since we manage state directly
}

// Add a skill tag to a category
window.addSkillTag = function(category) {
  const input = document.getElementById(`input-${slugify(category)}`);
  if (!input) return;
  const val = input.value.trim();
  if (!val) return;
  if (!portfolio.skills[category]) portfolio.skills[category] = [];
  if (portfolio.skills[category].includes(val)) {
    showToast(`Skill "${val}" sudah ada di kategori ini.`, true);
    return;
  }
  portfolio.skills[category].push(val);
  input.value = '';
  renderSkillsGrid();
};

// Handle Enter key in skill input
window.handleSkillInputKey = function(event, category) {
  if (event.key === 'Enter') {
    event.preventDefault();
    addSkillTag(category);
  }
};

// Remove a skill tag from a category
window.removeSkillTag = function(category, skill) {
  if (!portfolio.skills[category]) return;
  portfolio.skills[category] = portfolio.skills[category].filter(s => s !== skill);
  renderSkillsGrid();
};

// Delete an entire category
window.deleteSkillCategory = function(category) {
  if (!confirm(`Hapus seluruh kategori "${category}" dan semua skill di dalamnya?`)) return;
  delete portfolio.skills[category];
  renderSkillsGrid();
  showToast(`Kategori "${category}" dihapus.`);
};

// Helper: slugify for safe DOM IDs
function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '-');
}

// Helper: escape HTML to prevent XSS
function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

/* --------------------------------------------------------------------------
   5. CONTACT & SOCIAL NETWORKS EDITOR
   -------------------------------------------------------------------------- */
function initFormContacts() {
  const form = document.getElementById('form-contacts');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    portfolio.contacts.email = document.getElementById('contact-email').value;
    portfolio.contacts.whatsapp = document.getElementById('contact-whatsapp').value;
    portfolio.contacts.instagram = document.getElementById('contact-instagram').value;
    portfolio.contacts.linkedin = document.getElementById('contact-linkedin').value;
    
    await saveDatabase();
  });
}

/* --------------------------------------------------------------------------
   6. PROJECTS PORTFOLIO CRUD MANAGER
   -------------------------------------------------------------------------- */
function initProjectsManager() {
  const btnAdd = document.getElementById('btn-add-project');
  const btnCancel = document.getElementById('btn-cancel-project');
  const editorBox = document.getElementById('project-editor-box');
  const formProject = document.getElementById('form-project');
  
  if (!btnAdd || !formProject) return;

  // Show empty editor for a brand new project record
  btnAdd.addEventListener('click', () => {
    document.getElementById('editor-project-title').textContent = "Tambah Project Baru";
    document.getElementById('project-edit-index').value = "-1";
    document.getElementById('project-edit-id').value = `project-${Date.now()}`;
    
    // Reset inputs
    document.getElementById('project-title').value = "";
    document.getElementById('project-category').value = "Frontend";
    document.getElementById('project-description').value = "";
    document.getElementById('project-image').value = "";
    document.getElementById('project-tech').value = "";
    document.getElementById('project-demo').value = "";
    document.getElementById('project-github').value = "";
    
    editorBox.classList.remove('hidden');
    editorBox.scrollIntoView({ behavior: 'smooth' });
  });

  btnCancel.addEventListener('click', () => {
    editorBox.classList.add('hidden');
  });

  // Submit and save project item
  formProject.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const index = parseInt(document.getElementById('project-edit-index').value);
    
    const projectData = {
      id: document.getElementById('project-edit-id').value,
      title: document.getElementById('project-title').value,
      category: document.getElementById('project-category').value,
      description: document.getElementById('project-description').value,
      image: document.getElementById('project-image').value,
      tech: document.getElementById('project-tech').value.split(',').map(t => t.trim()).filter(t => t.length > 0),
      demo_url: document.getElementById('project-demo').value || null,
      github_url: document.getElementById('project-github').value || null
    };

    if (index === -1) {
      // Append new project
      portfolio.projects.push(projectData);
    } else {
      // Edit existing
      portfolio.projects[index] = projectData;
    }

    const ok = await saveDatabase();
    if (ok) {
      renderProjectsList();
      editorBox.classList.add('hidden');
    }
  });
}

// Edit project callback triggered by HTML inline onclick
window.editProject = function(index) {
  const editorBox = document.getElementById('project-editor-box');
  const project = portfolio.projects[index];
  
  if (!project || !editorBox) return;

  document.getElementById('editor-project-title').textContent = `Sunting Project: ${project.title}`;
  document.getElementById('project-edit-index').value = index;
  document.getElementById('project-edit-id').value = project.id || `project-${Date.now()}`;
  
  // Populate form
  document.getElementById('project-title').value = project.title || "";
  document.getElementById('project-category').value = project.category || "Frontend";
  document.getElementById('project-description').value = project.description || "";
  document.getElementById('project-image').value = project.image || "";
  document.getElementById('project-tech').value = (project.tech || []).join(', ');
  document.getElementById('project-demo').value = project.demo_url || "";
  document.getElementById('project-github').value = project.github_url || "";
  
  editorBox.classList.remove('hidden');
  editorBox.scrollIntoView({ behavior: 'smooth' });
};

// Delete project callback
window.deleteProject = async function(index) {
  if (confirm("Apakah Anda yakin ingin menghapus project ini dari basis data?")) {
    portfolio.projects.splice(index, 1);
    const ok = await saveDatabase();
    if (ok) {
      renderProjectsList();
      document.getElementById('project-editor-box').classList.add('hidden');
    }
  }
};

// Re-render HTML dynamic list of projects inside admin dashboard
function renderProjectsList() {
  const container = document.getElementById('projects-list-container');
  if (!container) return;

  container.innerHTML = portfolio.projects.map((project, index) => `
    <div class="admin-project-item-card" data-index="${index}">
      <div class="project-item-img">
        <img src="${project.image}" alt="" onerror="this.src='https://placehold.co/100x100/0b0b0f/00ff66?text=ABS'">
      </div>
      <div class="project-item-info">
        <h4>${project.title}</h4>
        <span class="project-item-cat">${project.category}</span>
        <p class="project-item-desc">${project.description.substring(0, 100)}...</p>
      </div>
      <div class="project-item-actions">
        <button class="btn-item-edit" onclick="editProject(${index})">
          <i data-lucide="edit"></i> Sunting
        </button>
        <button class="btn-item-delete" onclick="deleteProject(${index})">
          <i data-lucide="trash-2"></i> Hapus
        </button>
      </div>
    </div>
  `).join('');
  
  // Re-run icons loader
  lucide.createIcons();
}

/* --------------------------------------------------------------------------
   7. JOURNEY & EXPERIENCE CRUD MANAGER
   -------------------------------------------------------------------------- */
function initExperienceManager() {
  const btnAdd = document.getElementById('btn-add-experience');
  const btnCancel = document.getElementById('btn-cancel-experience');
  const editorBox = document.getElementById('experience-editor-box');
  const formExp = document.getElementById('form-experience');
  
  if (!btnAdd || !formExp) return;

  btnAdd.addEventListener('click', () => {
    document.getElementById('editor-experience-title').textContent = "Tambah Journey Baru";
    document.getElementById('experience-edit-index').value = "-1";
    
    // Reset inputs
    document.getElementById('exp-period').value = "";
    document.getElementById('exp-role').value = "";
    document.getElementById('exp-company').value = "";
    document.getElementById('exp-description').value = "";
    
    editorBox.classList.remove('hidden');
    editorBox.scrollIntoView({ behavior: 'smooth' });
  });

  btnCancel.addEventListener('click', () => {
    editorBox.classList.add('hidden');
  });

  formExp.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const index = parseInt(document.getElementById('experience-edit-index').value);
    
    const expData = {
      period: document.getElementById('exp-period').value,
      role: document.getElementById('exp-role').value,
      company: document.getElementById('exp-company').value,
      description: document.getElementById('exp-description').value
    };

    if (index === -1) {
      portfolio.experience.push(expData);
    } else {
      portfolio.experience[index] = expData;
    }

    const ok = await saveDatabase();
    if (ok) {
      renderExperienceList();
      editorBox.classList.add('hidden');
    }
  });
}

// Edit experience callback
window.editExperience = function(index) {
  const editorBox = document.getElementById('experience-editor-box');
  const exp = portfolio.experience[index];
  
  if (!exp || !editorBox) return;

  document.getElementById('editor-experience-title').textContent = `Sunting Journey: ${exp.role}`;
  document.getElementById('experience-edit-index').value = index;
  
  // Populate form
  document.getElementById('exp-period').value = exp.period || "";
  document.getElementById('exp-role').value = exp.role || "";
  document.getElementById('exp-company').value = exp.company || "";
  document.getElementById('exp-description').value = exp.description || "";
  
  editorBox.classList.remove('hidden');
  editorBox.scrollIntoView({ behavior: 'smooth' });
};

// Delete experience callback
window.deleteExperience = async function(index) {
  if (confirm("Apakah Anda yakin ingin menghapus riwayat karir ini?")) {
    portfolio.experience.splice(index, 1);
    const ok = await saveDatabase();
    if (ok) {
      renderExperienceList();
      document.getElementById('experience-editor-box').classList.add('hidden');
    }
  }
};

// Re-render HTML dynamic list of experiences inside admin dashboard
function renderExperienceList() {
  const container = document.getElementById('experience-list-container');
  if (!container) return;

  container.innerHTML = portfolio.experience.map((exp, index) => `
    <div class="admin-project-item-card" data-index="${index}">
      <div class="project-item-info no-img">
        <h4>${exp.role}</h4>
        <span class="project-item-cat">${exp.company} | ${exp.period}</span>
        <p class="project-item-desc">${exp.description}</p>
      </div>
      <div class="project-item-actions">
        <button class="btn-item-edit" onclick="editExperience(${index})">
          <i data-lucide="edit"></i> Sunting
        </button>
        <button class="btn-item-delete" onclick="deleteExperience(${index})">
          <i data-lucide="trash-2"></i> Hapus
        </button>
      </div>
    </div>
  `).join('');
  
  lucide.createIcons();
}

/* --------------------------------------------------------------------------
   8. REAL-TIME FILE UPLOADS GATEWAY
   -------------------------------------------------------------------------- */
function initFileUploaders() {
  // 0. Profile Photo Uploader
  const photoInput = document.getElementById('upload-profile-photo');
  if (photoInput) {
    photoInput.addEventListener('change', async () => {
      const file = photoInput.files[0];
      if (!file) return;

      const formData = new FormData();
      formData.append('imageFile', file);

      showToast("Mengunggah foto profil...");

      try {
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        });

        const result = await response.json();
        if (result.success) {
          document.getElementById('profile-photo-url').value = result.fileUrl;
          document.getElementById('profile-photo-preview').src = result.fileUrl;
          showToast("Foto profil berhasil diunggah!");
        } else {
          showToast(result.message || "Gagal mengunggah foto.", true);
        }
      } catch (err) {
        console.error(err);
        showToast("Error saat mengunggah foto.", true);
      }
    });
  }

  // 1. PDF Resume Uploader
  const pdfInput = document.getElementById('upload-cv-file');
  if (pdfInput) {
    pdfInput.addEventListener('change', async () => {
      const file = pdfInput.files[0];
      if (!file) return;

      const formData = new FormData();
      formData.append('imageFile', file); // API expects 'imageFile' field

      showToast("Mengunggah PDF Resume...");

      try {
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        });

        const result = await response.json();
        if (result.success) {
          document.getElementById('profile-cv-url').value = result.fileUrl;
          showToast("Resume PDF berhasil diunggah!");
        } else {
          showToast(result.message || "Gagal mengunggah resume.", true);
        }
      } catch (err) {
        console.error(err);
        showToast("Error saat mengunggah resume.", true);
      }
    });
  }

  // 2. Project Preview Image Uploader
  const imgInput = document.getElementById('upload-project-image');
  if (imgInput) {
    imgInput.addEventListener('change', async () => {
      const file = imgInput.files[0];
      if (!file) return;

      const formData = new FormData();
      formData.append('imageFile', file);

      showToast("Mengunggah Preview Project...");

      try {
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        });

        const result = await response.json();
        if (result.success) {
          document.getElementById('project-image').value = result.fileUrl;
          showToast("Gambar preview berhasil diunggah!");
        } else {
          showToast(result.message || "Gagal mengunggah gambar.", true);
        }
      } catch (err) {
        console.error(err);
        showToast("Error saat mengunggah gambar.", true);
      }
    });
  }
}
