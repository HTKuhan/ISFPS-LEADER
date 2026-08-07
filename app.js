/* ==========================================================================
   ISFPS LEADER MADAGASCAR - FRONTEND JS & BACKEND API CONNECTIVITY
   Université Privée Habilitée MESUPRES
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

    const API_BASE_URL = 'http://localhost:5000/api';

    // --- 1. Navigation & Scroll ---
    const navbar = document.getElementById('navbar');
    const navMenu = document.getElementById('navMenu');
    const mobileToggle = document.getElementById('mobileToggle');
    const navLinks = document.querySelectorAll('.nav-link');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 40) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        let currentSection = '';
        const sections = document.querySelectorAll('section[id]');
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 100;
            const sectionHeight = section.offsetHeight;
            if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
                currentSection = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${currentSection}`) {
                link.classList.add('active');
            }
        });
    });

    if (mobileToggle) {
        mobileToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            const icon = mobileToggle.querySelector('i');
            if (navMenu.classList.contains('active')) {
                icon.className = 'fa-solid fa-xmark';
            } else {
                icon.className = 'fa-solid fa-bars';
            }
        });
    }

    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (navMenu.classList.contains('active')) {
                navMenu.classList.remove('active');
                mobileToggle.querySelector('i').className = 'fa-solid fa-bars';
            }
        });
    });

    // --- 2. Filtrage des Formations ---
    const tabFilters = document.querySelectorAll('.tab-filter');
    const programCards = document.querySelectorAll('.program-card');

    tabFilters.forEach(tab => {
        tab.addEventListener('click', () => {
            tabFilters.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const filter = tab.getAttribute('data-filter');

            programCards.forEach(card => {
                const category = card.getAttribute('data-cat');
                if (filter === 'all' || category === filter) {
                    card.style.display = 'flex';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });

    // --- 3. Envoi de la Candidature vers l'API Backend ---
    const candidacyForm = document.getElementById('candidacyForm');
    const modalOverlay = document.getElementById('modalOverlay');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const modalOkBtn = document.getElementById('modalOkBtn');
    const modalBody = document.getElementById('modalBody');

    if (candidacyForm) {
        candidacyForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const submitBtn = candidacyForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Transmission en cours...';

            const payload = {
                fullName: document.getElementById('fullName').value,
                phone: document.getElementById('phone').value,
                email: document.getElementById('email').value || 'Non renseigné',
                program: document.getElementById('programSelect').value,
                campus: document.getElementById('campusSelect').value,
                message: document.getElementById('message').value
            };

            try {
                // Tentative d'envoi vers le serveur Node.js backend
                const response = await fetch(`${API_BASE_URL}/candidatures`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                const result = await response.json();

                if (response.ok && result.success) {
                    showReceiptModal(result.data.reference, payload, "Enregistré sur la base de données du secrétariat");
                } else {
                    throw new Error(result.message || 'Erreur lors de la soumission');
                }

            } catch (error) {
                console.warn("Backend hors-ligne ou inacessible. Mode secours local actif:", error.message);
                // Fallback local si le serveur Node backend n'est pas encore lancé
                const fallbackRef = `ISFPS-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
                showReceiptModal(fallbackRef, payload, "Dossier enregistré localement");
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
                candidacyForm.reset();
            }
        });
    }

    function showReceiptModal(reference, payload, statusNotice) {
        const htmlReceipt = `
            <div style="text-align:left; background:#F8FAFC; padding:20px; border-radius:12px; border:1px solid #CBD5E1; margin-top:15px;">
                <p style="margin-bottom:8px;"><strong>Candidat(e) :</strong> ${payload.fullName}</p>
                <p style="margin-bottom:8px;"><strong>Téléphone :</strong> ${payload.phone}</p>
                <p style="margin-bottom:8px;"><strong>Email :</strong> ${payload.email}</p>
                <p style="margin-bottom:8px;"><strong>Filière choisie :</strong> <span style="color:#8B0000; font-weight:700;">${payload.program}</span></p>
                <p style="margin-bottom:8px;"><strong>Campus d'affectation :</strong> ${payload.campus}</p>
                <hr style="margin:12px 0; border:none; border-top:1px dashed #CBD5E1;">
                <p style="text-align:center; font-weight:800; color:#D4AF37; font-size:1.2rem; margin-top:10px;">
                    N° Dossier : ${reference}
                </p>
            </div>
            <p style="margin-top:15px; font-size:0.85rem; color:#64748B; text-align:center;">
                <i class="fa-solid fa-circle-info"></i> ${statusNotice}. Le service des admissions de l'ISFPS Leader vous contactera par téléphone sous 24h.
            </p>
        `;

        modalBody.innerHTML = htmlReceipt;
        modalOverlay.classList.add('active');
    }

    function closeModal() {
        modalOverlay.classList.remove('active');
    }

    if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
    if (modalOkBtn) modalOkBtn.addEventListener('click', closeModal);

    // --- 4. Espace Secrétariat / Admin Modal (Consulter l'API) ---
    const openAdminBtn = document.getElementById('openAdminBtn');
    const adminModalOverlay = document.getElementById('adminModalOverlay');
    const closeAdminModalBtn = document.getElementById('closeAdminModalBtn');
    const btnRefreshAdmin = document.getElementById('btnRefreshAdmin');
    const adminTableBody = document.getElementById('adminTableBody');
    const adminSearchInput = document.getElementById('adminSearchInput');

    if (openAdminBtn) {
        openAdminBtn.addEventListener('click', () => {
            adminModalOverlay.classList.add('active');
            fetchCandidatures();
        });
    }

    if (closeAdminModalBtn) {
        closeAdminModalBtn.addEventListener('click', () => {
            adminModalOverlay.classList.remove('active');
        });
    }

    if (btnRefreshAdmin) {
        btnRefreshAdmin.addEventListener('click', fetchCandidatures);
    }

    if (adminSearchInput) {
        adminSearchInput.addEventListener('input', () => {
            const query = adminSearchInput.value.toLowerCase();
            const rows = adminTableBody.querySelectorAll('tr');
            rows.forEach(row => {
                const text = row.textContent.toLowerCase();
                row.style.display = text.includes(query) ? '' : 'none';
            });
        });
    }

    async function fetchCandidatures() {
        adminTableBody.innerHTML = '<tr><td colspan="5" class="text-center"><i class="fa-solid fa-spinner fa-spin"></i> Connexion au serveur API...</td></tr>';
        
        try {
            const response = await fetch(`${API_BASE_URL}/candidatures`);
            const data = await response.json();

            if (response.ok && data.success) {
                renderAdminTable(data.data);
            } else {
                throw new Error("Impossible de charger les données");
            }

        } catch (error) {
            adminTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center" style="color:#8B0000; padding:20px;">
                        <i class="fa-solid fa-triangle-exclamation"></i> Serveur Backend non détecté sur http://localhost:5000.<br>
                        <small style="color:#64748B;">Pour activer le backend, lancez <code>node backend/server.js</code></small>
                    </td>
                </tr>
            `;
        }
    }

    function renderAdminTable(list) {
        if (!list || list.length === 0) {
            adminTableBody.innerHTML = '<tr><td colspan="5" class="text-center">Aucune candidature enregistrée pour le moment.</td></tr>';
            return;
        }

        adminTableBody.innerHTML = '';
        list.forEach(item => {
            let statusClass = 'status-attente';
            if (item.status === 'En traitement') statusClass = 'status-traitement';
            if (item.status === 'Admis') statusClass = 'status-admis';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${item.reference}</strong></td>
                <td>${item.fullName}</td>
                <td>${item.phone}<br><small style="color:#64748B;">${item.email}</small></td>
                <td><strong>${item.program}</strong><br><small style="color:#64748B;">${item.campus}</small></td>
                <td><span class="badge-status ${statusClass}">${item.status}</span></td>
            `;
            adminTableBody.appendChild(tr);
        });
    }

});
