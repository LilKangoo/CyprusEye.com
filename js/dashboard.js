import { getMyProfile, updateMyUsername, updateMyName, uploadAvatar, removeAvatar } from './profile.js';
import { supabase } from './supabaseClient.js';
import { getUserPhotos } from './community/photos.js';
import { TASKS_DATA } from './tasks-data-module.js';
import { buildReferralLink, getProfileReferralCode } from './referral-ui.js';
import {receiptCopy,language as receiptLanguage,localized as hotelLocalized,orderPresentation,checkoutFromOrder,downloadHotelReceipt,formatMoney as hotelMoney,safePhoto} from './hotels-v2-customer-receipt.js?v=20261210_customer_flow';

// --- State ---
let currentUser = null;
let currentProfile = null;
let ordersData = [];
let reservationFilter='all',reservationLoad=0,hotelRefreshBusy=false,focusedBooking=null;
const hotelBookingReference=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const hotelCopy=()=>receiptCopy[receiptLanguage(window.getCurrentLanguage?.()||document.documentElement.lang)];
const htmlSafe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let carPricingData = []; // Cache for car offers

// --- Constants ---
const SECTIONS = ['overview', 'reservations', 'content', 'achievements', 'settings'];
const INSURANCE_RATE = 17;

function buildDashboardReferralTarget() {
  const origin = window.location.origin || 'https://cypruseye.com';
  const lang = String(document.documentElement.lang || window.appI18n?.language || 'en').trim().toLowerCase();
  const base = new URL('/', origin);
  if (lang && lang !== 'en') base.searchParams.set('lang', lang);
  return base.toString();
}

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
});

async function initDashboard() {
  console.log('🚀 Initializing Dashboard...');
  
  try {
    // Check Auth
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      const params=new URLSearchParams(location.search),ref=params.get('booking'),lang=receiptLanguage(params.get('lang'));
      if(params.get('section')==='reservations'&&hotelBookingReference.test(ref||'')){
        const redirect='/achievements.html?'+new URLSearchParams({section:'reservations',booking:ref,lang});
        location.assign('/auth/?'+new URLSearchParams({tab:'login',redirect,lang}));
      }else window.location.href = '/index.html'; // Redirect if not logged in
      return;
    }
    currentUser = session.user;
    console.log('👤 User:', currentUser.email);

    // Load Pricing Data (in parallel with profile)
    const pricingPromise = fetchCarPricing();

    // Load Profile
    await refreshProfileData();
    
    updateSidebarProfile();
    
    // Wait for pricing
    await pricingPromise;

    // Setup Navigation
    setupNavigation();
    setupMobileMenu();
    setupSettingsListeners(); // New listeners for settings
    setupSOS(); // Initialize SOS modal logic

    // Load Section based on URL or default
    const urlParams = new URLSearchParams(window.location.search);
    const requestedSection=urlParams.get('section');
    const section = SECTIONS.includes(requestedSection)?requestedSection:'overview';
    
    // Activate correct sidebar item
    const activeBtn = document.querySelector(`.nav-item[data-section="${section}"]`);
    if (activeBtn) {
      document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
      activeBtn.classList.add('active');
    }
    
    switchSection(section);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshHotelOrderStates();});
    window.setInterval(()=>void refreshHotelOrderStates(),30000);

  } catch (err) {
    console.error('Init error:', err);
  }
}

async function refreshProfileData() {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', currentUser.id)
    .single();

  if (error && error.code !== 'PGRST116') console.error('Profile error:', error);
  currentProfile = profile || { email: currentUser.email, level: 1, xp: 0 };
  updateSidebarProfile();
}

async function fetchCarPricing() {
  try {
    const { data, error } = await supabase
      .from('car_offers')
      .select('*')
      .eq('is_available', true)
      .eq('is_published', true);
    if (!error) carPricingData = data || [];
    console.log('🚗 Pricing loaded:', carPricingData.length);
  } catch (e) {
    console.warn('Pricing load error:', e);
  }
}

function updateSidebarProfile() {
   // Sidebar elements
   const avatarEl = document.getElementById('sidebarAvatar');
   const usernameEl = document.getElementById('sidebarUsername');
   const levelEl = document.getElementById('sidebarLevel');
   
   const displayName = currentProfile?.username || currentProfile?.name || currentUser.email.split('@')[0];
   const avatarUrl = currentProfile?.avatar_url || 'assets/cyprus_logo-1000x1054.png';
   const level = currentProfile?.level || 1;
   const xp = currentProfile?.xp || 0;

   if (avatarEl) avatarEl.src = avatarUrl;
   if (usernameEl) usernameEl.textContent = displayName;
   if (levelEl) levelEl.textContent = `Level ${level}`;

   // Header elements (from index.html structure)
   const headerAvatar = document.getElementById('headerUserAvatar');
   const headerLevel = document.getElementById('headerLevelNumber');
   const headerXp = document.getElementById('headerXpPoints');
   const headerXpFill = document.getElementById('headerXpFill');
   const headerBadges = document.getElementById('headerBadgesCount');

   if (headerAvatar) headerAvatar.src = avatarUrl;
   if (headerLevel) headerLevel.textContent = level;
   if (headerXp) headerXp.textContent = xp;

   // Calculate Badges Count
   let badgeCount = 0;
   if (currentProfile?.visited_places && Array.isArray(currentProfile.visited_places)) {
     badgeCount += currentProfile.visited_places.length;
   }
   if (currentProfile?.completed_tasks && Array.isArray(currentProfile.completed_tasks)) {
     // Filter unique valid tasks if needed, or just count
     badgeCount += currentProfile.completed_tasks.length;
   }
   if (headerBadges) headerBadges.textContent = badgeCount;

   // XP Progress (Simple logic for visualization)
   // Assuming 1000 XP per level for visualization if no config
   const progress = Math.min(100, Math.max(0, (xp % 1000) / 10)); 
   if (headerXpFill) {
      headerXpFill.style.width = `${progress}%`;
      headerXpFill.classList.remove('is-width-zero');
   }
}

function calculateEstimatedPrice(booking) {
  try {
    if (booking.type !== 'car' || !booking.pickup_date || !booking.return_date) return 0;
    
    const bookingLocation = String(booking.location || 'paphos').toLowerCase();
    const bookingCarModel = booking.car_model || '';
    
    // Filter by location first, then find matching car
    const locationOffers = carPricingData.filter(c => 
      String(c.location || '').toLowerCase() === bookingLocation
    );
    
    // Find car by matching car_model (supports both string and JSONB i18n format)
    const offer = locationOffers.find(car => {
      if (!car.car_model) return false;
      
      if (typeof car.car_model === 'string') {
        // Legacy: direct string comparison
        return car.car_model === bookingCarModel;
      } else if (typeof car.car_model === 'object') {
        // i18n JSONB: check all language variants
        return car.car_model.pl === bookingCarModel ||
               car.car_model.en === bookingCarModel ||
               car.car_model.el === bookingCarModel ||
               car.car_model.he === bookingCarModel;
      }
      return false;
    });
    
    if (!offer) return 0;

    const start = new Date(booking.pickup_date);
    const end = new Date(booking.return_date);
    const diffTime = Math.abs(end - start);
    const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (days <= 0) return 0;

    let basePrice = 0;

    if (bookingLocation === 'larnaca') {
      // Larnaca: simple per-day pricing
      const dailyRate = offer.price_per_day || offer.price_10plus_days || 35;
      basePrice = dailyRate * days;
    } else {
      // Paphos: tiered pricing
      if (days <= 3) {
        basePrice = offer.price_3days || 130;
      } else if (days <= 6) {
        basePrice = days * (offer.price_4_6days || 34);
      } else if (days <= 10) {
        basePrice = days * (offer.price_7_10days || 32);
      } else {
        basePrice = days * (offer.price_10plus_days || 30);
      }
    }

    // Add insurance cost (€17/day)
    if (booking.full_insurance) {
      basePrice += (days * INSURANCE_RATE);
    }
    
    const storedYoungDriverCost = Number(booking.young_driver_cost || 0);
    if (Number.isFinite(storedYoungDriverCost) && storedYoungDriverCost > 0) {
      basePrice += storedYoungDriverCost;
    } else if (booking.young_driver) {
      basePrice += (days * 10);
    }
    
    // Add passenger surcharge (€5 per extra passenger above 2)
    const numPassengers = booking.people || booking.num_passengers || 1;
    if (numPassengers > 2) {
      basePrice += (numPassengers - 2) * 5;
    }

    return basePrice;
  } catch (err) {
    console.warn('calculateEstimatedPrice error:', err);
    return 0;
  }
}

// --- Navigation ---
function setupNavigation() {
  const navButtons = document.querySelectorAll('.sidebar-nav .nav-item[data-section]');
  
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const sectionId = btn.dataset.section;
      
      navButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      switchSection(sectionId);
      
      document.querySelector('.dashboard-sidebar').classList.remove('open');
    });
  });

  const logoutBtns = document.querySelectorAll('[data-auth="logout"]');
  logoutBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      await supabase.auth.signOut();
      window.location.href = '/index.html';
    });
  });
}

function setupMobileMenu() {
  const toggle = document.getElementById('dashboardSidebarToggle');
  const sidebar = document.querySelector('.dashboard-sidebar');
  
  if (toggle && sidebar) {
    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
    
    document.addEventListener('click', (e) => {
      if (sidebar.classList.contains('open') && 
          !sidebar.contains(e.target) && 
          !toggle.contains(e.target)) {
        sidebar.classList.remove('open');
      }
    });
  }
}

function setupSOS() {
  const sosBtn = document.getElementById('sosToggle');
  const sosModal = document.getElementById('sosModal');
  const sosClose = document.getElementById('sosClose');

  if (!sosBtn || !sosModal) return;

  const openSOS = () => {
    sosModal.hidden = false;
    sosModal.style.display = 'flex'; // Ensure flex display for centering
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
  };

  const closeSOS = () => {
    sosModal.hidden = true;
    sosModal.style.display = 'none';
    document.body.style.overflow = '';
  };

  sosBtn.addEventListener('click', openSOS);

  if (sosClose) {
    sosClose.addEventListener('click', closeSOS);
  }

  // Close when clicking outside the dialog content
  sosModal.addEventListener('click', (e) => {
    if (e.target === sosModal) {
      closeSOS();
    }
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !sosModal.hidden) {
      closeSOS();
    }
  });
}

function switchSection(sectionId) {
  SECTIONS.forEach(id => {
    const el = document.getElementById(`section-${id}`);
    if (el) el.classList.remove('active');
  });
  
  const target = document.getElementById(`section-${sectionId}`);
  if (target) {
    target.classList.add('active');
    loadSection(sectionId);
  }
}

// --- Section Loaders ---
async function loadSection(sectionId) {
  console.log('📂 Loading section:', sectionId);
  
  switch (sectionId) {
    case 'overview':
      await loadOverviewStats();
      break;
    case 'reservations':
      await loadReservations();
      break;
    case 'content':
      await loadUserContent();
      break;
    case 'achievements':
      await loadAchievements();
      break;
    case 'settings':
      loadSettings();
      break;
  }
}

// --- Settings Logic ---
function loadSettings() {
  if (!currentProfile) return;

  // Avatar
  const avatarEl = document.getElementById('settingsAvatarPreview');
  if (avatarEl) {
    avatarEl.src = currentProfile.avatar_url || 'assets/cyprus_logo-1000x1054.png';
  }

  // Username
  const usernameInput = document.getElementById('settingsUsername');
  if (usernameInput) usernameInput.value = currentProfile.username || '';

  // Name
  const nameInput = document.getElementById('settingsName');
  if (nameInput) nameInput.value = currentProfile.name || '';

  // Email
  const emailInput = document.getElementById('settingsEmail');
  if (emailInput) emailInput.value = currentUser.email || '';

  // Referral link - use immutable referral_code with username as legacy fallback
  const referralInput = document.getElementById('referralLink');
  if (referralInput) {
    const referralCode = getProfileReferralCode(currentProfile || null);
    if (referralCode) {
      referralInput.value = buildReferralLink(buildDashboardReferralTarget(), referralCode);
    } else {
      referralInput.value = 'Referral code unavailable';
    }
  }
  
  // Load referral stats
  loadReferralStats();
}

function buildAccountDeleteImpactSummary(preview) {
  const counts = preview && typeof preview === 'object' ? (preview.counts || {}) : {};
  const labels = [
    ['profiles', 'profile'],
    ['shop_orders_user', 'shop orders'],
    ['service_deposit_requests', 'service deposits'],
    ['car_bookings', 'car bookings'],
    ['trip_bookings', 'trip bookings'],
    ['hotel_bookings', 'hotel bookings'],
    ['poi_comments', 'comments'],
    ['poi_ratings', 'ratings'],
    ['completed_tasks', 'completed tasks'],
    ['referrals_as_referred', 'referrals'],
  ];

  const rows = labels
    .map(([key, label]) => ({ label, value: Number(counts[key] || 0) }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const lines = [];
  lines.push(`Linked records found: ${Number(preview?.total_records || 0)}`);
  rows.forEach((row) => lines.push(`- ${row.label}: ${row.value}`));
  if (!rows.length) lines.push('- no tracked linked records');
  return lines.join('\n');
}

async function getDashboardAccessToken() {
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

async function accountApiRequest(path, options = {}) {
  const token = await getDashboardAccessToken();
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(path, { ...options, headers });
  if (!response.ok) {
    let message = 'Request failed';
    try {
      const payload = await response.json();
      message = payload.error || payload.message || message;
    } catch (_e) {
    }
    throw new Error(message);
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return null;
}

async function loadReferralStats() {
  const countEl = document.getElementById('referralCount');
  const xpEl = document.getElementById('referralXpEarned');
  
  if (!countEl || !xpEl) return;
  
  try {
    const supabase = window.getSupabase();
    if (!supabase || !currentUser) return;
    
    // Get referral count and XP from referrals table
    const { data: referrals, error } = await supabase
      .from('referrals')
      .select('id, xp_awarded, status')
      .eq('referrer_id', currentUser.id);
    
    if (error) {
      console.warn('Could not load referral stats:', error);
      return;
    }
    
    const totalCount = referrals?.length || 0;
    const confirmedReferrals = referrals?.filter(r => r.status === 'confirmed') || [];
    const totalXp = confirmedReferrals.reduce((sum, r) => sum + (r.xp_awarded || 0), 0);
    
    countEl.textContent = totalCount;
    xpEl.textContent = `${totalXp} XP`;
    
  } catch (err) {
    console.warn('Error loading referral stats:', err);
  }
}

function setupSettingsListeners() {
  // Avatar Upload
  const uploadBtn = document.getElementById('uploadAvatarBtn');
  const fileInput = document.getElementById('avatarInput');
  
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', () => fileInput.click());
    
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      
      try {
        uploadBtn.disabled = true;
        uploadBtn.textContent = '...';
        
        await uploadAvatar(file);
        await refreshProfileData();
        loadSettings(); // Refresh UI
        showToast('Avatar updated!', 'success');
      } catch (err) {
        console.error(err);
        showToast(err.message, 'error');
      } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = 'Change';
        fileInput.value = '';
      }
    });
  }

  // Edit Username
  setupInlineEdit('editUsernameBtn', 'saveUsernameBtn', 'settingsUsername', async (newVal) => {
    await updateMyUsername(newVal);
    await refreshProfileData();
  });

  // Edit Name
  setupInlineEdit('editNameBtn', 'saveNameBtn', 'settingsName', async (newVal) => {
    await updateMyName(newVal);
    await refreshProfileData();
  });

  // Copy Referral
  const copyBtn = document.getElementById('copyReferralBtn');
  const referralInput = document.getElementById('referralLink');
  if (copyBtn && referralInput) {
    copyBtn.addEventListener('click', () => {
      if (!referralInput.value || referralInput.value === 'Referral code unavailable') {
        const originalText = copyBtn.textContent;
        copyBtn.textContent = 'Unavailable';
        setTimeout(() => copyBtn.textContent = originalText, 2000);
        return;
      }
      referralInput.select();
      navigator.clipboard.writeText(referralInput.value);
      const originalText = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      setTimeout(() => copyBtn.textContent = originalText, 2000);
    });
  }

  // Modals
  setupModalTrigger('changePasswordBtn', 'changePasswordModal');
  setupModalTrigger('changeEmailBtn', 'changeEmailModal');
  setupModalTrigger('deleteAccountBtn', 'deleteAccountModal');

  // Change Password Submit
  const pwdBtn = document.getElementById('submitPasswordBtn');
  if (pwdBtn) {
    pwdBtn.addEventListener('click', async () => {
      const newPwd = document.getElementById('newPasswordInput').value;
      const confirmPwd = document.getElementById('confirmPasswordInput').value;
      const errEl = document.getElementById('pwdError');
      
      if (newPwd !== confirmPwd) {
        errEl.textContent = 'Passwords do not match';
        errEl.hidden = false;
        return;
      }
      if (newPwd.length < 6) {
        errEl.textContent = 'Password too short (min 6 chars)';
        errEl.hidden = false;
        return;
      }

      try {
        pwdBtn.disabled = true;
        const { error } = await supabase.auth.updateUser({ password: newPwd });
        if (error) throw error;
        
        showToast('Password updated successfully', 'success');
        closeAllModals();
      } catch (err) {
        errEl.textContent = normalizeDashboardInlineError(err, 'Failed to update password.');
        errEl.hidden = false;
      } finally {
        pwdBtn.disabled = false;
      }
    });
  }

  // Change Email Submit
  const emailBtn = document.getElementById('submitEmailBtn');
  if (emailBtn) {
    emailBtn.addEventListener('click', async () => {
      const newEmail = document.getElementById('newEmailInput').value;
      const errEl = document.getElementById('emailError');
      
      if (!newEmail || !newEmail.includes('@')) {
        errEl.textContent = 'Invalid email address';
        errEl.hidden = false;
        return;
      }

      try {
        emailBtn.disabled = true;
        const { error } = await supabase.auth.updateUser({ email: newEmail });
        if (error) throw error;
        
        showToast('Confirmation link sent to ' + newEmail, 'success');
        closeAllModals();
      } catch (err) {
        errEl.textContent = normalizeDashboardInlineError(err, 'Failed to update email.');
        errEl.hidden = false;
      } finally {
        emailBtn.disabled = false;
      }
    });
  }

  // Delete Account Submit
  const delBtn = document.getElementById('confirmDeleteBtn');
  if (delBtn) {
    delBtn.addEventListener('click', async () => {
      if (!confirm('LAST WARNING: This cannot be undone. Are you sure?')) return;
      
      const originalLabel = delBtn.textContent;
      try {
        delBtn.disabled = true;
        delBtn.textContent = 'Deleting...';

        const preview = await accountApiRequest('/api/account/delete', {
          method: 'POST',
          body: JSON.stringify({ action: 'preview' }),
        });

        const expectedEmail = String(preview?.email || currentUser?.email || '').trim().toLowerCase();
        const impactSummary = buildAccountDeleteImpactSummary(preview);

        if (expectedEmail) {
          const typedEmail = String(prompt(`${impactSummary}\n\nType your email to confirm:\n${expectedEmail}`) || '').trim().toLowerCase();
          if (typedEmail !== expectedEmail) {
            showToast('Deletion cancelled (email mismatch).', 'info');
            return;
          }
        }

        const typedDelete = String(prompt('Type DELETE to permanently erase your account:') || '').trim();
        if (typedDelete !== 'DELETE') {
          showToast('Deletion cancelled.', 'info');
          return;
        }

        await accountApiRequest('/api/account/delete', {
          method: 'POST',
          body: JSON.stringify({
            action: 'execute',
            confirm_text: 'DELETE',
            expected_email: expectedEmail || null,
          }),
        });

        try {
          await supabase.auth.signOut();
        } catch (_e) {
        }

        localStorage.clear();
        showToast('Account deleted permanently.', 'success');
        window.location.href = '/index.html';
      } catch (err) {
        console.error(err);
        showToast('Failed to delete account: ' + err.message, 'error');
      } finally {
        delBtn.disabled = false;
        delBtn.textContent = originalLabel || 'Delete Account';
      }
    });
  }
}

function setupInlineEdit(editBtnId, saveBtnId, inputId, saveCallback) {
  const editBtn = document.getElementById(editBtnId);
  const saveBtn = document.getElementById(saveBtnId);
  const input = document.getElementById(inputId);

  if (!editBtn || !saveBtn || !input) return;

  editBtn.addEventListener('click', () => {
    input.disabled = false;
    input.focus();
    editBtn.hidden = true;
    saveBtn.hidden = false;
  });

  saveBtn.addEventListener('click', async () => {
    try {
      saveBtn.disabled = true;
      await saveCallback(input.value);
      showToast('Saved successfully', 'success');
      
      input.disabled = true;
      editBtn.hidden = false;
      saveBtn.hidden = true;
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      saveBtn.disabled = false;
    }
  });
}

function setupModalTrigger(btnId, modalId) {
  const btn = document.getElementById(btnId);
  const modal = document.getElementById(modalId);
  if (btn && modal) {
    btn.addEventListener('click', () => modal.hidden = false);
    
    // Find close buttons inside
    modal.querySelectorAll('.close-modal-btn, .btn-secondary').forEach(b => {
      b.addEventListener('click', () => modal.hidden = true);
    });
  }
}

function closeAllModals() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.hidden = true);
}

// --- Overview Logic ---
async function loadOverviewStats() {
  try {
    const orders = await fetchAllBookings(5);
    ordersData = orders;

    // --- XP & Level ---
    const levelVal = (currentProfile && currentProfile.level) || 1;
    const xpVal = (currentProfile && currentProfile.xp) || 0;
    const nextLevelXp = levelVal * 1000;
    const xpPercent = nextLevelXp > 0 ? Math.min(100, (xpVal / nextLevelXp) * 100) : 0;

    const levelEl = document.getElementById('overviewLevel');
    const xpEl = document.getElementById('overviewXP');
    const xpBarEl = document.getElementById('overviewXPBar');

    if (levelEl) levelEl.textContent = levelVal;
    if (xpEl) xpEl.textContent = `${xpVal} XP`;
    if (xpBarEl) xpBarEl.style.width = `${xpPercent}%`;

    // --- Visited places ---
    const places = (currentProfile && currentProfile.visited_places
      ? currentProfile.visited_places.length
      : 0);
    const visitedEl = document.getElementById('overviewVisited');
    if (visitedEl) visitedEl.textContent = places;

    // --- Active bookings ---
    const activeBookings = orders.filter(o =>
      o.status === 'confirmed' || o.status === 'pending'
    ).length;
    const bookingsEl = document.getElementById('overviewActiveBookings');
    if (bookingsEl) bookingsEl.textContent = activeBookings;

    // --- Recent Activity List ---
    const listEl = document.getElementById('recentActivityList');
    if (listEl) {
      if (orders.length === 0) {
        listEl.innerHTML = '<p class="empty-state" data-i18n="dashboard.activity.empty">No recent activity.</p>';
      } else {
        listEl.innerHTML = orders
          .slice(0, 3)
          .map(o => createBookingCard(o, true))
          .join('');
      }
    }

  } catch (e) {
    console.error('Error loading overview:', e);
  }
}

// --- Reservations Logic ---
async function loadReservations() {
  try {
    const listEl = document.getElementById('reservationsList');
    listEl.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading...</p></div>';
    
    const generation=++reservationLoad;
    const bookings=await fetchAllBookings(100);
    if(generation!==reservationLoad)return;
    ordersData=bookings;
    reservationFilter='all';renderReservations('all');
    const requested=new URLSearchParams(location.search).get('booking');
    if(hotelBookingReference.test(requested||'')){
      const target=ordersData.find(b=>b.type==='hotel'&&b.v2?.order_id===requested);
      if(target)window.openBookingDetails(target.id,'hotel');
    }
    let refresh=document.querySelector('[data-hotel-account-refresh]');
    if(!refresh){refresh=document.createElement('button');refresh.type='button';refresh.dataset.hotelAccountRefresh='';refresh.className='hotel-account-refresh';refresh.textContent=hotelCopy().refresh;refresh.addEventListener('click',()=>void loadReservations());listEl.before(refresh);}
    
    // Update Badge
    const count = ordersData.length;
    const badge = document.getElementById('reservationsCount');
    if (badge) {
      badge.textContent = count;
      badge.hidden = count === 0;
    }
  } catch (e) { /* ignore */ }
}

async function fetchAllBookings(limit = 100) {
  console.log('📦 Fetching bookings for:', currentUser.email);
  
  // Fetch Trip Bookings
  const { data: tripBookings, error: tripError } = await supabase
    .from('trip_bookings')
    .select('*')
    .ilike('customer_email', currentUser.email)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (tripError) console.warn('Trip bookings fetch error (RLS?):', tripError);

  // Fetch Hotel bookings through the scoped customer bridge. New bookings are
  // owned by user_id; historical guest rows are matched only to the verified
  // JWT email inside the server-side function.
  let hotelBookings = [];
  try {
    const { data, error } = await supabase
      .rpc('customer_get_hotel_bookings', { p_limit: limit });
    
    if (error) console.warn('Hotel bookings fetch error:', error);
    if (data) hotelBookings = data;
  } catch (e) {
    console.warn('Hotel bookings table not found or error:', e);
  }

  const hotelOrders=await fetchV2HotelOrders(hotelBookings.map(b=>b.id));
  // Fetch Car Bookings
  let carBookings = [];
  try {
    const { data, error } = await supabase
      .from('car_bookings')
      .select('*')
      .ilike('email', currentUser.email)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) console.warn('Car bookings fetch error:', error);
    if (data) carBookings = data;
  } catch (e) {
    console.warn('Car bookings table not found or error:', e);
  }

  // Fetch Transport Bookings
  let transportBookings = [];
  try {
    const { data, error } = await supabase
      .from('transport_bookings')
      .select('*')
      .ilike('customer_email', currentUser.email)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) console.warn('Transport bookings fetch error:', error);
    if (data) transportBookings = data;
  } catch (e) {
    console.warn('Transport bookings table not found or error:', e);
  }

  // Fetch Hotels data for name lookup (for bookings without hotel_name)
  let hotelsMap = {};
  if (hotelBookings.length > 0) {
    try {
      const hotelIds = [...new Set(hotelBookings.map(h => h.hotel_id).filter(Boolean))];
      if (hotelIds.length > 0) {
        const { data: hotelsData } = await supabase
          .from('hotels')
          .select('id, title, slug, cover_image_url')
          .in('id', hotelIds);
        if (hotelsData) {
          hotelsData.forEach(h => { hotelsMap[h.id] = h; });
        }
      }
    } catch (e) {
      console.warn('Could not fetch hotels for name lookup:', e);
    }
  }

  const transportFinancialSummaryById = transportBookings.length
    ? await fetchTransportFinancialSummaries(transportBookings)
    : {};

  let transportRoutesMap = {};
  let transportLocationsMap = {};
  if (transportBookings.length > 0) {
    try {
      const routeIds = [...new Set(
        transportBookings.flatMap((booking) => [booking.route_id, booking.return_route_id]).filter(Boolean),
      )];

      if (routeIds.length > 0) {
        const { data: transportRoutes, error: transportRoutesError } = await supabase
          .from('transport_routes')
          .select('id, origin_location_id, destination_location_id')
          .in('id', routeIds);

        if (transportRoutesError) console.warn('Transport routes fetch error:', transportRoutesError);
        if (transportRoutes) {
          transportRoutes.forEach((route) => {
            transportRoutesMap[route.id] = route;
          });
        }
      }

      const locationIds = [...new Set(
        transportBookings.flatMap((booking) => [
          booking.origin_location_id,
          booking.destination_location_id,
          booking.return_origin_location_id,
          booking.return_destination_location_id,
          transportRoutesMap[booking.route_id]?.origin_location_id,
          transportRoutesMap[booking.route_id]?.destination_location_id,
          transportRoutesMap[booking.return_route_id]?.origin_location_id,
          transportRoutesMap[booking.return_route_id]?.destination_location_id,
        ]).filter(Boolean),
      )];

      if (locationIds.length > 0) {
        const { data: transportLocations, error: transportLocationsError } = await supabase
          .from('transport_locations')
          .select('id, name, name_local, code')
          .in('id', locationIds);

        if (transportLocationsError) console.warn('Transport locations fetch error:', transportLocationsError);
        if (transportLocations) {
          transportLocations.forEach((location) => {
            transportLocationsMap[location.id] = getTransportLocationLabel(location);
          });
        }
      }
    } catch (e) {
      console.warn('Could not fetch transport route labels:', e);
    }
  }

  // Normalize Data
  const trips = (tripBookings || []).map(t => ({
    type: 'trip',
    id: t.id,
    title: t.trip_slug || 'Trip Booking', 
    date: t.trip_date || t.start_date,
    created_at: t.created_at,
    status: t.status || 'pending',
    price: t.total_price,
    people: (t.num_adults || 0) + (t.num_children || 0)
  }));

  const hotels = hotelBookings.map(h => {
    // Get translated hotel name
    const lang = window.getCurrentLanguage ? window.getCurrentLanguage() : 'pl';
    let hotelName = h.hotel_slug || 'Hotel';
    
    // First try from hotel_name field in booking
    if (h.hotel_name) {
      try {
        const nameObj = typeof h.hotel_name === 'string' ? JSON.parse(h.hotel_name) : h.hotel_name;
        hotelName = nameObj[lang] || nameObj.en || nameObj.pl || hotelName;
      } catch (e) {}
    }
    // Fallback: look up from hotels table
    else if (h.hotel_id && hotelsMap[h.hotel_id]) {
      const hotel = hotelsMap[h.hotel_id];
      if (hotel.title) {
        const titleObj = typeof hotel.title === 'string' ? JSON.parse(hotel.title) : hotel.title;
        hotelName = titleObj[lang] || titleObj.en || titleObj.pl || hotel.slug || hotelName;
      }
    }
    
    return {
      type: 'hotel',
      id: h.id,
      title: hotelName,
      date: h.arrival_date,
      created_at: h.created_at,
      status: h.status || 'pending',
      price: h.total_price,
      people: (h.num_adults || 0) + (h.num_children || 0),
      nights: h.nights,
      departure_date:h.departure_date,
      guest_name:h.customer_name,guest_email:h.customer_email,
      room_name:(hotelOrders?.[h.id]?.room_names||[]).map(r=>hotelLocalized(r,lang)).filter(Boolean).join(' · ')||hotelLocalized(h.room_type_name,lang),
      photo:hotelsMap[h.hotel_id]?.cover_image_url||null,
      v2:hotelOrders?.[h.id]||null,
      v2Unavailable:hotelOrders===null
    };
  });

  const cars = carBookings.map(c => {
    // Calculate price if missing
    const carObj = {
      type: 'car',
      id: c.id,
      title: c.car_model || 'Car Rental',
      date: c.pickup_date,
      created_at: c.created_at,
      status: c.status || 'pending',
      price: c.final_price || c.quoted_price || 0,
      people: c.num_passengers || 0,
      pickup_location: c.pickup_location,
      return_location: c.return_location,
      pickup_date: c.pickup_date,
      return_date: c.return_date,
      car_model: c.car_model,
      location: c.location,
      full_insurance: c.full_insurance,
      young_driver: c.young_driver
    };
    
    if (!carObj.price || carObj.price == 0) {
      try {
        carObj.price = calculateEstimatedPrice(carObj);
      } catch (err) {
        console.warn('Price calc error for booking', c.id, err);
        carObj.price = 0;
      }
    }
    
    return carObj;
  });

  const transports = transportBookings.map((booking) => {
    const outboundRouteLabel = buildTransportRouteLabel(booking, transportRoutesMap, transportLocationsMap, 'outbound');
    const returnRouteLabel = buildTransportRouteLabel(booking, transportRoutesMap, transportLocationsMap, 'return');
    const financialSummary = transportFinancialSummaryById[String(booking.id || '').trim()] || null;
    const effectivePrice = financialSummary?.effective_total ?? getTransportEffectivePrice(booking);

    return {
      type: 'transport',
      id: booking.id,
      title: outboundRouteLabel || 'Transport Booking',
      date: booking.travel_date,
      created_at: booking.created_at,
      status: booking.status || 'pending',
      payment_status: booking.payment_status || 'pending',
      price: effectivePrice,
      financial_summary: financialSummary,
      financial_summary_unavailable: !financialSummary,
      currency: financialSummary?.currency || booking.currency || 'EUR',
      people: booking.num_passengers || 0,
      trip_type: booking.trip_type || (booking.return_route_id ? 'round_trip' : 'one_way'),
      route_label: outboundRouteLabel,
      return_route_label: returnRouteLabel,
      pickup_address: booking.pickup_address,
      dropoff_address: booking.dropoff_address,
      flight_number: booking.flight_number,
      return_date: booking.return_travel_date,
      return_pickup_address: booking.return_pickup_address,
      return_dropoff_address: booking.return_dropoff_address,
      return_flight_number: booking.return_flight_number
    };
  });

  return [...trips, ...hotels, ...cars, ...transports]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, limit);
}

function getTransportLocationLabel(location) {
  if (!location) return '';

  const preferredName = String(location.name || '').trim();
  if (preferredName) return preferredName;

  const localName = String(location.name_local || '').trim();
  if (localName) return localName;

  return String(location.code || '').trim();
}

function buildTransportRouteLabel(booking, transportRoutesMap = {}, transportLocationsMap = {}, leg = 'outbound') {
  const isReturn = leg === 'return';
  const routeId = String(isReturn ? booking.return_route_id || '' : booking.route_id || '').trim();
  const route = routeId ? transportRoutesMap[routeId] : null;
  const originId = String(
    isReturn
      ? booking.return_origin_location_id || route?.origin_location_id || ''
      : booking.origin_location_id || route?.origin_location_id || '',
  ).trim();
  const destinationId = String(
    isReturn
      ? booking.return_destination_location_id || route?.destination_location_id || ''
      : booking.destination_location_id || route?.destination_location_id || '',
  ).trim();

  const originLabel = transportLocationsMap[originId] || '';
  const destinationLabel = transportLocationsMap[destinationId] || '';
  if (originLabel && destinationLabel) {
    return `${originLabel} → ${destinationLabel}`;
  }

  return originLabel || destinationLabel || '';
}

function formatBookingPrice(booking, pendingLabel = 'Pending') {
  const numericPrice = Number.parseFloat(booking?.price);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    return `<span style="font-size: 0.9em; color: #ea580c;">${pendingLabel}</span>`;
  }

  const currency = String(booking?.currency || 'EUR').trim().toUpperCase() || 'EUR';
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericPrice);
  } catch (error) {
    console.warn('Price formatting failed:', error);
    const prefix = currency === 'EUR' ? '€' : `${currency} `;
    return `${prefix}${numericPrice.toFixed(2)}`;
  }
}

function normalizeTransportMoney(value) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : null;
}

function getTransportEffectivePrice(booking) {
  const adjusted = normalizeTransportMoney(booking?.adjusted_total_price);
  if (adjusted != null && adjusted > 0) return adjusted;
  const total = normalizeTransportMoney(booking?.total_price ?? booking?.price);
  return total == null ? 0 : total;
}

function normalizeTransportFinancialSummary(row) {
  if (!row || typeof row !== 'object') return null;
  const num = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
  };
  return {
    effective_total: num(row.effective_total),
    currency: String(row.currency || 'EUR').trim().toUpperCase() || 'EUR',
    confirmed_paid_gross: num(row.confirmed_paid_gross),
    balance_due: num(row.balance_due),
    derived_payment_state: String(row.derived_payment_state || '').trim(),
  };
}

async function fetchTransportFinancialSummaries(bookings) {
  const rows = Array.isArray(bookings) ? bookings : [];
  const out = {};
  await Promise.all(rows.map(async (booking) => {
    const id = String(booking?.id || '').trim();
    if (!id) return;
    try {
      const { data, error } = await supabase.rpc('get_transport_booking_financial_summary', { p_booking_id: id });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      const summary = normalizeTransportFinancialSummary(row);
      if (summary) out[id] = summary;
    } catch (_e) {
      out[id] = null;
    }
  }));
  return out;
}

async function fetchV2HotelOrders(ids){
  if(!ids.length)return {};
  try{const {data,error}=await supabase.rpc('customer_get_hotel_v2_orders',{p_booking_ids:ids.slice(0,100)});if(error)throw error;
    return Object.fromEntries((Array.isArray(data)?data:[]).filter(row=>ids.includes(row.booking_id)&&hotelBookingReference.test(row.order_id||'')).map(row=>[row.booking_id,row]));
  }catch(_){return null;}
}
async function refreshHotelOrderStates(){
  if(hotelRefreshBusy||document.hidden||!document.getElementById('section-reservations')?.classList.contains('active')||!currentUser)return;
  const hotels=ordersData.filter(b=>b.type==='hotel');if(!hotels.length)return;
  const generation=reservationLoad;hotelRefreshBusy=true;
  try{
    const rows=await fetchV2HotelOrders(hotels.map(b=>b.id));
    if(generation!==reservationLoad)return;
    for(const b of hotels){if(rows){b.v2=rows[b.id]||null;b.v2Unavailable=false;const names=b.v2?.room_names;if(Array.isArray(names)&&names.length)b.room_name=names.map(r=>hotelLocalized(r,receiptLanguage(document.documentElement.lang))).filter(Boolean).join(' · ');}else if(b.v2){b.v2={...b.v2,checkout_url:null};b.v2Unavailable=true;}}
    renderReservations(reservationFilter);
    const modal=document.getElementById('bookingDetailsModal');if(modal&&!modal.hidden&&focusedBooking?.type==='hotel')window.openBookingDetails(focusedBooking.id,'hotel');
  }finally{hotelRefreshBusy=false;}
}
function renderReservations(filter) {
  reservationFilter=filter;
  const listEl = document.getElementById('reservationsList');
  const filtered = filter === 'all' ? ordersData : ordersData.filter(o => o.type==='hotel'&&o.v2?orderPresentation(o.v2,receiptLanguage(document.documentElement.lang)).filter===filter:o.status===filter);

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="empty-state"><p>No ${filter !== 'all' ? filter : ''} bookings found.</p></div>`;
    return;
  }

  listEl.innerHTML = filtered.map(b => createBookingCard(b)).join('');
}

function createBookingCard(booking, simple = false) {
  if(booking.type==='hotel'&&booking.v2){
    const lang=receiptLanguage(window.getCurrentLanguage?.()||document.documentElement.lang),p=orderPresentation(booking.v2,lang),c=receiptCopy[lang];
    const photo=safePhoto(booking.photo),checkout=!booking.v2Unavailable&&checkoutFromOrder(booking.v2);
    return '<div class="reservation-card hotel-v2-account-card" data-hotel-order="'+htmlSafe(booking.v2.order_id)+'" onclick="window.openBookingDetails(\''+htmlSafe(booking.id)+'\',\'hotel\')">'+
      (photo?'<img class="hotel-v2-account-photo" src="'+htmlSafe(photo)+'" alt="" referrerpolicy="no-referrer" loading="lazy">':'')+
      '<div class="res-info"><h4>'+htmlSafe(booking.title)+'</h4><div class="res-meta"><span>'+htmlSafe(booking.date)+' – '+htmlSafe(booking.departure_date)+'</span><span>'+htmlSafe(booking.people)+' · '+htmlSafe(hotelMoney(booking.price,lang))+'</span></div><small>'+htmlSafe(booking.v2.order_id)+'</small></div>'+
      '<div class="hotel-v2-account-actions"><span class="res-status '+p.className+'">'+htmlSafe(p.label)+'</span>'+(checkout?'<button type="button" class="hotel-account-pay" data-hotel-pay="'+htmlSafe(booking.id)+'">'+htmlSafe(c.pay)+'</button>':'')+'</div></div>';
  }
  const date = new Date(booking.date || booking.created_at).toLocaleDateString();
  const icon = booking.type === 'trip'
    ? '🚤'
    : (booking.type === 'car' ? '🚗' : (booking.type === 'transport' ? '🚕' : '🏨'));
  const statusClass = booking.status.toLowerCase();
  
  const statusText = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    awaiting_payment: 'Awaiting Payment',
    completed: 'Completed',
    cancelled: 'Cancelled'
  }[statusClass] || booking.status;

  const priceDisplay = formatBookingPrice(booking);

  return `
    <div class="reservation-card" onclick="window.openBookingDetails('${booking.id}', '${booking.type}')">
      <div class="res-info">
        <h4>${icon} ${booking.title}</h4>
        <div class="res-meta">
          <span>📅 ${date}</span>
          <span>👥 ${booking.people}</span>
          <span>💰 ${priceDisplay}</span>
        </div>
      </div>
      <div class="res-status ${statusClass}">
        ${statusText.toUpperCase()}
      </div>
    </div>
  `;
}

// --- i18n Labels for Booking Details ---
function getBookingLabels() {
  const lang = (typeof window.getCurrentLanguage === 'function') ? window.getCurrentLanguage() : 'pl';
  
  const labels = {
    pl: {
      status: 'Status',
      date: 'Data',
      createdAt: 'Utworzono',
      pickupLocation: 'Miejsce odbioru',
      returnLocation: 'Miejsce zwrotu',
      route: 'Trasa',
      outboundRoute: 'Trasa tam',
      returnRoute: 'Trasa powrotna',
      pickupAddress: 'Adres odbioru',
      dropoffAddress: 'Adres docelowy',
      flightNumber: 'Numer lotu',
      returnPickupAddress: 'Adres odbioru na powrót',
      returnDropoffAddress: 'Adres docelowy na powrót',
      returnFlightNumber: 'Numer lotu na powrót',
      returnDate: 'Data powrotu',
      tripType: 'Typ przejazdu',
      paymentStatus: 'Status płatności',
      passengers: 'Pasażerowie',
      guests: 'Goście',
      nights: 'Noce',
      people: 'Osoby',
      totalPrice: 'Całkowita cena',
      confirmedPaid: 'Zapłacono',
      amountRemaining: 'Pozostało do zapłaty',
      paidInFull: 'Opłacone w całości',
      financialSummaryUnavailable: 'Podsumowanie finansowe niedostępne',
      pendingPrice: 'Oczekuje na wycenę',
      estimatedPrice: 'Szacunkowa cena na podstawie aktualnych stawek.',
      duration: 'Czas trwania',
      days: 'dni',
      insurance: 'Pełne ubezpieczenie',
      youngDriver: 'Młody kierowca',
      oneWay: 'W jedną stronę',
      roundTrip: 'W dwie strony',
      yes: 'Tak',
      no: 'Nie'
    },
    en: {
      status: 'Status',
      date: 'Date',
      createdAt: 'Created At',
      pickupLocation: 'Pickup Location',
      returnLocation: 'Return Location',
      route: 'Route',
      outboundRoute: 'Outbound Route',
      returnRoute: 'Return Route',
      pickupAddress: 'Pickup Address',
      dropoffAddress: 'Drop-off Address',
      flightNumber: 'Flight Number',
      returnPickupAddress: 'Return Pickup Address',
      returnDropoffAddress: 'Return Drop-off Address',
      returnFlightNumber: 'Return Flight Number',
      returnDate: 'Return Date',
      tripType: 'Trip Type',
      paymentStatus: 'Payment Status',
      passengers: 'Passengers',
      guests: 'Guests',
      nights: 'Nights',
      people: 'People',
      totalPrice: 'Total Price',
      confirmedPaid: 'Paid',
      amountRemaining: 'Amount remaining',
      paidInFull: 'Paid in full',
      financialSummaryUnavailable: 'Financial summary unavailable',
      pendingPrice: 'Pending quote',
      estimatedPrice: 'Estimated price based on current rates.',
      duration: 'Duration',
      days: 'days',
      insurance: 'Full Insurance',
      youngDriver: 'Young Driver',
      oneWay: 'One way',
      roundTrip: 'Round trip',
      yes: 'Yes',
      no: 'No'
    },
    el: {
      status: 'Κατάσταση',
      date: 'Ημερομηνία',
      createdAt: 'Δημιουργήθηκε',
      pickupLocation: 'Τοποθεσία παραλαβής',
      returnLocation: 'Τοποθεσία επιστροφής',
      route: 'Διαδρομή',
      outboundRoute: 'Διαδρομή αναχώρησης',
      returnRoute: 'Διαδρομή επιστροφής',
      pickupAddress: 'Διεύθυνση παραλαβής',
      dropoffAddress: 'Διεύθυνση προορισμού',
      flightNumber: 'Αριθμός πτήσης',
      returnPickupAddress: 'Διεύθυνση παραλαβής επιστροφής',
      returnDropoffAddress: 'Διεύθυνση προορισμού επιστροφής',
      returnFlightNumber: 'Αριθμός πτήσης επιστροφής',
      returnDate: 'Ημερομηνία επιστροφής',
      tripType: 'Τύπος διαδρομής',
      paymentStatus: 'Κατάσταση πληρωμής',
      passengers: 'Επιβάτες',
      guests: 'Επισκέπτες',
      nights: 'Νύχτες',
      people: 'Άτομα',
      totalPrice: 'Συνολική τιμή',
      confirmedPaid: 'Πληρώθηκε',
      amountRemaining: 'Υπόλοιπο',
      paidInFull: 'Εξοφλήθηκε',
      financialSummaryUnavailable: 'Η οικονομική σύνοψη δεν είναι διαθέσιμη',
      pendingPrice: 'Αναμονή τιμής',
      estimatedPrice: 'Εκτιμώμενη τιμή βάσει τρεχουσών τιμών.',
      duration: 'Διάρκεια',
      days: 'ημέρες',
      insurance: 'Πλήρης ασφάλιση',
      youngDriver: 'Νέος οδηγός',
      oneWay: 'Μονή διαδρομή',
      roundTrip: 'Με επιστροφή',
      yes: 'Ναι',
      no: 'Όχι'
    },
    he: {
      status: 'סטטוס',
      date: 'תאריך',
      createdAt: 'נוצר ב',
      pickupLocation: 'מיקום איסוף',
      returnLocation: 'מיקום החזרה',
      route: 'מסלול',
      outboundRoute: 'מסלול הלוך',
      returnRoute: 'מסלול חזור',
      pickupAddress: 'כתובת איסוף',
      dropoffAddress: 'כתובת יעד',
      flightNumber: 'מספר טיסה',
      returnPickupAddress: 'כתובת איסוף לחזור',
      returnDropoffAddress: 'כתובת יעד לחזור',
      returnFlightNumber: 'מספר טיסת חזור',
      returnDate: 'תאריך חזור',
      tripType: 'סוג נסיעה',
      paymentStatus: 'סטטוס תשלום',
      passengers: 'נוסעים',
      guests: 'אורחים',
      nights: 'לילות',
      people: 'אנשים',
      totalPrice: 'מחיר כולל',
      confirmedPaid: 'שולם',
      amountRemaining: 'יתרה לתשלום',
      paidInFull: 'שולם במלואו',
      financialSummaryUnavailable: 'סיכום כספי אינו זמין',
      pendingPrice: 'ממתין להצעת מחיר',
      estimatedPrice: 'מחיר משוער על פי תעריפים נוכחיים.',
      duration: 'משך',
      days: 'ימים',
      insurance: 'ביטוח מלא',
      youngDriver: 'נהג צעיר',
      oneWay: 'כיוון אחד',
      roundTrip: 'הלוך ושוב',
      yes: 'כן',
      no: 'לא'
    }
  };
  
  return labels[lang] || labels.pl;
}

// Format location names nicely
function formatLocationName(location) {
  if (!location) return '-';
  
  const lang = (typeof window.getCurrentLanguage === 'function') ? window.getCurrentLanguage() : 'pl';
  
  // Location mappings
  const locationNames = {
    'airport_pfo': { pl: 'Lotnisko Pafos (PFO)', en: 'Paphos Airport (PFO)', el: 'Αεροδρόμιο Πάφου (PFO)', he: 'נמל תעופה פאפוס (PFO)' },
    'airport_lca': { pl: 'Lotnisko Larnaka (LCA)', en: 'Larnaca Airport (LCA)', el: 'Αεροδρόμιο Λάρνακας (LCA)', he: 'נמל תעופה לרנקה (LCA)' },
    'paphos': { pl: 'Pafos', en: 'Paphos', el: 'Πάφος', he: 'פאפוס' },
    'larnaca': { pl: 'Larnaka', en: 'Larnaca', el: 'Λάρνακα', he: 'לרנקה' },
    'limassol': { pl: 'Limassol', en: 'Limassol', el: 'Λεμεσός', he: 'לימסול' },
    'nicosia': { pl: 'Nikozja', en: 'Nicosia', el: 'Λευκωσία', he: 'ניקוסיה' },
    'ayia_napa': { pl: 'Ayia Napa', en: 'Ayia Napa', el: 'Αγία Νάπα', he: 'איה נאפה' },
    'protaras': { pl: 'Protaras', en: 'Protaras', el: 'Πρωταράς', he: 'פרוטראס' }
  };
  
  const key = location.toLowerCase().trim();
  if (locationNames[key]) {
    return locationNames[key][lang] || locationNames[key].en;
  }
  
  // Fallback: format nicely (replace underscores, capitalize)
  return location
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

// Format status with translation
function formatStatus(status, lang) {
  const statusLabels = {
    pending: { pl: 'Oczekujące', en: 'Pending', el: 'Εκκρεμεί', he: 'ממתין' },
    confirmed: { pl: 'Potwierdzone', en: 'Confirmed', el: 'Επιβεβαιωμένο', he: 'מאושר' },
    awaiting_payment: { pl: 'Oczekuje na płatność', en: 'Awaiting payment', el: 'Αναμονή πληρωμής', he: 'ממתין לתשלום' },
    completed: { pl: 'Zakończone', en: 'Completed', el: 'Ολοκληρώθηκε', he: 'הושלם' },
    cancelled: { pl: 'Anulowane', en: 'Cancelled', el: 'Ακυρώθηκε', he: 'בוטל' },
    paid: { pl: 'Opłacone', en: 'Paid', el: 'Πληρώθηκε', he: 'שולם' },
    failed: { pl: 'Płatność nieudana', en: 'Payment failed', el: 'Αποτυχία πληρωμής', he: 'התשלום נכשל' },
    refunded: { pl: 'Zwrot wykonany', en: 'Refunded', el: 'Επιστράφηκε', he: 'הוחזר' },
    not_required: { pl: 'Nie wymagana', en: 'Not required', el: 'Δεν απαιτείται', he: 'לא נדרש' },
    message_sent: { pl: 'Wiadomość wysłana', en: 'Message Sent', el: 'Μήνυμα εστάλη', he: 'הודעה נשלחה' }
  };
  
  const key = (status || 'pending').toLowerCase();
  if (statusLabels[key]) {
    return statusLabels[key][lang] || statusLabels[key].en;
  }
  return status;
}

function formatTransportTripType(tripType, labels) {
  const normalized = String(tripType || 'one_way').toLowerCase();
  return normalized === 'round_trip' ? labels.roundTrip : labels.oneWay;
}

// --- Details Modal Logic ---
window.openBookingDetails = function(id, type) {
  const booking = ordersData.find(o => o.id === id && o.type === type);
  if (!booking) return;
  focusedBooking={id,type};

  const modal = document.getElementById('bookingDetailsModal');
  const title = document.getElementById('bookingDetailTitle');
  const body = document.getElementById('bookingDetailBody');
  
  const labels = getBookingLabels();
  const lang = (typeof window.getCurrentLanguage === 'function') ? window.getCurrentLanguage() : 'pl';
  const locale = lang === 'he' ? 'he-IL' : `${lang}-${lang === 'el' ? 'GR' : lang.toUpperCase()}`;

  title.textContent = booking.title;
  if(booking.type==='hotel'&&booking.v2){
    const language=receiptLanguage(lang),c=receiptCopy[language],p=orderPresentation(booking.v2,language),o=booking.v2;
    const rows=[[c.reference,o.order_id],[c.guest,booking.guest_name],[c.email,booking.guest_email],[c.checkin,booking.date],[c.checkout,booking.departure_date],[c.nights,booking.nights],[c.guests,booking.people],[c.rooms,booking.room_name],[c.total,hotelMoney(booking.price,language)],[o.mode==='A'&&o.status==='request_pending'?c.feeAfterAcceptance:c.due,hotelMoney(o.mode==='A'&&o.status==='request_pending'?Math.max(0,Number(booking.price)-Number(o.due_to_partner)):o.due_now,language)],[c.later,hotelMoney(o.due_to_partner,language)]];
    const photo=safePhoto(booking.photo);
    body.innerHTML=(photo?'<img class="hotel-v2-detail-photo" src="'+htmlSafe(photo)+'" alt="" referrerpolicy="no-referrer">':'')+
      '<p class="res-status '+p.className+'">'+htmlSafe(p.label)+'</p>'+rows.map(([key,value])=>'<div class="detail-row"><span class="detail-label">'+htmlSafe(key)+'</span><span class="detail-value">'+htmlSafe(value??'—')+'</span></div>').join('')+
      (booking.v2Unavailable?'<p class="detail-note">'+htmlSafe(c.unavailable)+'</p>':'')+
      '<div class="hotel-v2-detail-actions">'+(!booking.v2Unavailable&&checkoutFromOrder(o)?'<button type="button" class="hotel-account-pay" data-hotel-pay="'+htmlSafe(id)+'">'+htmlSafe(c.pay)+'</button>':'')+
      '<button type="button" class="hotel-account-refresh" data-hotel-download="'+htmlSafe(id)+'">'+htmlSafe(c.download)+'</button><button type="button" class="hotel-account-refresh" data-hotel-status-refresh>'+htmlSafe(c.refresh)+'</button><p role="status" data-hotel-account-note></p></div>';
    modal.hidden=false;return;
  }
  
  // Calculate duration for car rentals
  let durationText = '';
  if (booking.type === 'car' && booking.pickup_date && booking.return_date) {
    const start = new Date(booking.pickup_date);
    const end = new Date(booking.return_date);
    const days = Math.ceil(Math.abs(end - start) / (1000 * 60 * 60 * 24));
    durationText = `${days} ${labels.days}`;
  }
  
  let detailsHtml = `
    <div class="detail-row">
      <span class="detail-label">${labels.status}</span>
      <span class="detail-value detail-status detail-status--${booking.status}">${formatStatus(booking.status, lang).toUpperCase()}</span>
    </div>
    <div class="detail-row">
      <span class="detail-label">${labels.date}</span>
      <span class="detail-value">📅 ${new Date(booking.date).toLocaleDateString(locale)}</span>
    </div>
  `;

  if (booking.type === 'car') {
    detailsHtml += `
      <div class="detail-row">
        <span class="detail-label">${labels.pickupLocation}</span>
        <span class="detail-value">📍 ${formatLocationName(booking.pickup_location)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">${labels.returnLocation}</span>
        <span class="detail-value">📍 ${formatLocationName(booking.return_location)}</span>
      </div>
      ${durationText ? `
      <div class="detail-row">
        <span class="detail-label">${labels.duration}</span>
        <span class="detail-value" style="color: #2563eb; font-weight: 600;">🕐 ${durationText}</span>
      </div>
      ` : ''}
      <div class="detail-row">
        <span class="detail-label">${labels.passengers}</span>
        <span class="detail-value">👥 ${booking.people}</span>
      </div>
      ${booking.full_insurance !== undefined ? `
      <div class="detail-row">
        <span class="detail-label">${labels.insurance}</span>
        <span class="detail-value">${booking.full_insurance ? '✅ ' + labels.yes + ' (+17€/' + labels.days.slice(0, -1) + ')' : '❌ ' + labels.no}</span>
      </div>
      ` : ''}
      ${booking.young_driver !== undefined ? `
      <div class="detail-row">
        <span class="detail-label">${labels.youngDriver}</span>
        <span class="detail-value">${booking.young_driver ? '✅ ' + labels.yes + ((Number(booking.young_driver_cost || 0) > 0) ? ` (+${Number(booking.young_driver_cost).toFixed(2)}€)` : ' (+10€/' + labels.days.slice(0, -1) + ')') : '❌ ' + labels.no}</span>
      </div>
      ` : ''}
    `;
  } else if (booking.type === 'hotel') {
    detailsHtml += `
      <div class="detail-row">
        <span class="detail-label">${labels.guests}</span>
        <span class="detail-value">👥 ${booking.people}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">${labels.nights}</span>
        <span class="detail-value">🌙 ${booking.nights || '-'}</span>
      </div>
    `;
  } else if (booking.type === 'transport') {
    detailsHtml += `
      <div class="detail-row">
        <span class="detail-label">${labels.tripType}</span>
        <span class="detail-value">${formatTransportTripType(booking.trip_type, labels)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">${labels.paymentStatus}</span>
        <span class="detail-value">${formatStatus(booking.payment_status, lang)}</span>
      </div>
      ${booking.route_label ? `
      <div class="detail-row">
        <span class="detail-label">${booking.trip_type === 'round_trip' ? labels.outboundRoute : labels.route}</span>
        <span class="detail-value">🛣️ ${booking.route_label}</span>
      </div>
      ` : ''}
      <div class="detail-row">
        <span class="detail-label">${labels.passengers}</span>
        <span class="detail-value">👥 ${booking.people}</span>
      </div>
      ${booking.pickup_address ? `
      <div class="detail-row">
        <span class="detail-label">${labels.pickupAddress}</span>
        <span class="detail-value">📍 ${booking.pickup_address}</span>
      </div>
      ` : ''}
      ${booking.dropoff_address ? `
      <div class="detail-row">
        <span class="detail-label">${labels.dropoffAddress}</span>
        <span class="detail-value">📍 ${booking.dropoff_address}</span>
      </div>
      ` : ''}
      ${booking.flight_number ? `
      <div class="detail-row">
        <span class="detail-label">${labels.flightNumber}</span>
        <span class="detail-value">✈️ ${booking.flight_number}</span>
      </div>
      ` : ''}
      ${booking.return_route_label ? `
      <div class="detail-row">
        <span class="detail-label">${labels.returnRoute}</span>
        <span class="detail-value">🛣️ ${booking.return_route_label}</span>
      </div>
      ` : ''}
      ${booking.return_date ? `
      <div class="detail-row">
        <span class="detail-label">${labels.returnDate}</span>
        <span class="detail-value">📅 ${new Date(booking.return_date).toLocaleDateString(locale)}</span>
      </div>
      ` : ''}
      ${booking.return_pickup_address ? `
      <div class="detail-row">
        <span class="detail-label">${labels.returnPickupAddress}</span>
        <span class="detail-value">📍 ${booking.return_pickup_address}</span>
      </div>
      ` : ''}
      ${booking.return_dropoff_address ? `
      <div class="detail-row">
        <span class="detail-label">${labels.returnDropoffAddress}</span>
        <span class="detail-value">📍 ${booking.return_dropoff_address}</span>
      </div>
      ` : ''}
      ${booking.return_flight_number ? `
      <div class="detail-row">
        <span class="detail-label">${labels.returnFlightNumber}</span>
        <span class="detail-value">✈️ ${booking.return_flight_number}</span>
      </div>
      ` : ''}
    `;
  } else {
    detailsHtml += `
      <div class="detail-row">
        <span class="detail-label">${labels.people}</span>
        <span class="detail-value">👥 ${booking.people}</span>
      </div>
    `;
  }

  // Price
  const priceText = formatBookingPrice(booking, labels.pendingPrice);
  
  detailsHtml += `
    <div class="detail-row detail-row--total">
      <span class="detail-label">${labels.totalPrice}</span>
      <span class="detail-value detail-price">${priceText}</span>
    </div>
  `;

  if (booking.type === 'transport') {
    const summary = booking.financial_summary || null;
    const currency = summary?.currency || booking.currency || 'EUR';
    const money = (value) => formatBookingPrice({ price: value, currency }, labels.pendingPrice);
    if (summary) {
      const remaining = Math.max(0, Number(summary.balance_due || 0));
      detailsHtml += `
        <div class="detail-row">
          <span class="detail-label">${labels.confirmedPaid}</span>
          <span class="detail-value">${money(summary.confirmed_paid_gross)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">${remaining > 0 ? labels.amountRemaining : labels.paidInFull}</span>
          <span class="detail-value">${remaining > 0 ? money(remaining) : labels.paidInFull}</span>
        </div>
      `;
    } else {
      detailsHtml += `
        <p class="detail-note">${labels.financialSummaryUnavailable}</p>
      `;
    }
  }
  
  if (booking.type === 'car' && booking.price > 0 && (!booking.final_price && !booking.quoted_price)) {
    detailsHtml += `<p class="detail-note">ℹ️ ${labels.estimatedPrice}</p>`;
  }

  body.innerHTML = detailsHtml;
  modal.hidden = false;
};

// --- Modal Event Listeners ---
function setupModalListeners() {
  const modal = document.getElementById('bookingDetailsModal');
  const btnX = document.getElementById('btnCloseModalX');
  const btnClose = document.getElementById('btnCloseModalBtn');
  
  if (!modal) return;

  function closeModal() {
    modal.hidden = true;
  }

  if (btnX) btnX.addEventListener('click', closeModal);
  if (btnClose) btnClose.addEventListener('click', closeModal);
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupModalListeners);
} else {
  setupModalListeners();
}

// --- Content Logic ---
async function loadUserContent() {
  const tabs = document.querySelectorAll('[data-content-tab]');
  tabs.forEach(tab => {
    const newTab = tab.cloneNode(true);
    tab.parentNode.replaceChild(newTab, tab);
    newTab.addEventListener('click', () => {
      document.querySelectorAll('[data-content-tab]').forEach(t => t.classList.remove('active'));
      newTab.classList.add('active');
      document.querySelectorAll('.content-tab-pane').forEach(p => p.style.display = 'none');
      const target = document.getElementById(`content-${newTab.dataset.contentTab}`);
      if (target) target.style.display = 'block';
    });
  });
  await Promise.all([loadUserPhotos(), loadUserComments()]);
}

async function loadUserPhotos() {
  const container = document.getElementById('userPhotosList');
  try {
    const photos = await getUserPhotos(currentUser.id, 50);
    if (photos.length === 0) {
      container.innerHTML = '<p class="empty-state">No photos uploaded yet.</p>';
      return;
    }
    container.innerHTML = photos.map(photo => `
      <div class="photo-card">
        <img src="${photo.photo_url}" loading="lazy" alt="User photo">
        <div class="photo-actions">
          <button class="action-btn delete" onclick="window.deleteContent('photo', '${photo.photo_filename}', '${photo.comment_id}')" title="Delete Photo">🗑️</button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    console.error('Error loading photos:', err);
    container.innerHTML = '<p class="error-state">Failed to load photos.</p>';
  }
}

async function loadUserComments() {
  const container = document.getElementById('userCommentsList');
  try {
    const { data: comments, error } = await supabase
      .from('poi_comments')
      .select(`id, content, created_at, poi_id, is_edited, poi_comment_likes(count)`)
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!comments || comments.length === 0) {
      container.innerHTML = '<p class="empty-state">No comments yet.</p>';
      return;
    }
    container.innerHTML = comments.map(comment => {
      const date = new Date(comment.created_at).toLocaleDateString();
      const likes = comment.poi_comment_likes?.[0]?.count || 0;
      return `
        <div class="comment-card" id="comment-${comment.id}">
          <div class="comment-header">
            <span class="comment-place">📍 ${comment.poi_id}</span>
            <span class="comment-date">${date}</span>
          </div>
          <div class="comment-text">${comment.content}</div>
          <div class="comment-footer">
            <div class="comment-stats">
              <span>❤️ ${likes}</span>
              ${comment.is_edited ? '<span>✏️ Edited</span>' : ''}
            </div>
            <div class="comment-actions-row">
              <button class="btn btn-sm btn-ghost delete-btn" onclick="window.deleteContent('comment', null, '${comment.id}')">Delete</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Error loading comments:', err);
    container.innerHTML = '<p class="error-state">Failed to load comments.</p>';
  }
}

window.deleteContent = async function(type, filename, id) {
  if (!confirm('Are you sure you want to delete this?')) return;
  try {
    if (type === 'photo' && filename) {
      await supabase.storage.from('poi-photos').remove([filename]);
    }
    if (id) {
      await supabase.from('poi_comments').delete().eq('id', id);
    }
    showToast('Deleted successfully', 'success');
    if (type === 'photo') loadUserPhotos();
    if (type === 'comment') loadUserComments();
  } catch (err) {
    console.error('Delete error:', err);
    showToast('Failed to delete', 'error');
  }
};

function showToast(message, type = 'info') {
  const raw = (typeof message === 'string' ? message : String(message?.message || message || '')).trim();
  if (!raw) return;

  const authUtils = (typeof window !== 'undefined' && window.CE_AUTH_UTILS && typeof window.CE_AUTH_UTILS.toUserMessage === 'function')
    ? window.CE_AUTH_UTILS
    : null;
  const normalized = (type === 'error' && authUtils)
    ? authUtils.toUserMessage(raw, 'Session expired. Please sign in again.')
    : raw;

  if (typeof window.showToast === 'function') {
    window.showToast(normalized, type);
    return;
  }
  if (window.Toast && typeof window.Toast.show === 'function') {
    window.Toast.show(normalized, type);
    return;
  }
  alert(normalized);
}

function normalizeDashboardInlineError(message, fallback = 'An unexpected error occurred.') {
  const raw = (typeof message === 'string' ? message : String(message?.message || message || '')).trim();
  if (!raw) return fallback;
  const authUtils = (typeof window !== 'undefined' && window.CE_AUTH_UTILS && typeof window.CE_AUTH_UTILS.toUserMessage === 'function')
    ? window.CE_AUTH_UTILS
    : null;
  if (authUtils && typeof authUtils.toUserMessage === 'function') {
    return authUtils.toUserMessage(raw, 'Session expired. Please sign in again.');
  }
  return raw;
}

function resolvePoiName(poi) {
  if (!poi) return '';
  if (typeof window !== 'undefined' && typeof window.getPoiName === 'function') {
    const name = window.getPoiName(poi);
    if (name) return name;
  }
  if (poi.name) return poi.name;
  if (poi.id) return poi.id;
  return '';
}

function resolvePoiBadge(poi) {
  if (!poi) return '';
  if (typeof window !== 'undefined' && typeof window.getPoiBadge === 'function') {
    const badge = window.getPoiBadge(poi);
    if (badge) return badge;
  }
  if (poi.badge) return poi.badge;
  if (poi.name) return poi.name;
  if (poi.id) return poi.id;
  return '';
}

function renderPlaceBadgeCard(badge) {
  const hasTasks = badge.tasksTotal > 0;
  const tasksRatio = hasTasks && badge.tasksTotal > 0
    ? Math.min(100, Math.max(0, Math.round((badge.tasksCompleted / badge.tasksTotal) * 100)))
    : 0;
  return `
    <div class="badge-card">
      <div class="badge-header-row">
        <div class="badge-icon">🏅</div>
        <div class="badge-texts">
          <p class="badge-name">${badge.badgeTitle}</p>
          <p class="badge-place">${badge.placeName}</p>
        </div>
      </div>
      <div class="badge-meta">
        <p class="badge-xp">${badge.xp ? `✨ ${badge.xp} XP` : ''}</p>
        ${hasTasks ? `
          <div class="badge-tasks">
            <span class="badge-tasks-label">Zadania w tym miejscu: ${badge.tasksCompleted} / ${badge.tasksTotal}</span>
            <div class="badge-tasks-bar">
              <div class="badge-tasks-fill" style="width: ${tasksRatio}%;"></div>
            </div>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

async function loadAchievements() {
  // Setup Tabs
  const tabs = document.querySelectorAll('[data-achievements-tab]');
  tabs.forEach(tab => {
    // Remove old listeners to prevent duplicates (cloning method)
    const newTab = tab.cloneNode(true);
    tab.parentNode.replaceChild(newTab, tab);
    
    newTab.addEventListener('click', () => {
      document.querySelectorAll('[data-achievements-tab]').forEach(t => t.classList.remove('active'));
      newTab.classList.add('active');
      
      document.querySelectorAll('.achievements-tab-pane').forEach(p => p.style.display = 'none');
      const target = document.getElementById(`achievements-${newTab.dataset.achievementsTab}`);
      if (target) target.style.display = 'block';
    });
  });

  const badgesContainer = document.getElementById('badgesGrid');
  const questsContainer = document.getElementById('completedQuestsList');
  
  if (!badgesContainer || !questsContainer) return;

  try {
    badgesContainer.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading badges...</p></div>';
    questsContainer.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading quests...</p></div>';

    // 1. Load Completed Tasks (Two-step approach - no FK join available)
    let completedTasks = [];
    let taskDefinitions = new Map();
    
    if (currentUser) {
      console.log('🏆 Loading achievements for:', currentUser.id);
      
      // Step 1: Fetch completed task IDs (note: completed_tasks only has task_id and user_id)
      const { data: completedData, error: completedError } = await supabase
        .from('completed_tasks')
        .select('task_id')
        .eq('user_id', currentUser.id);

      if (completedError) {
        console.error('❌ Error fetching completed_tasks:', completedError);
        // Don't throw - continue to load badges
      }
      
      if (completedData && completedData.length > 0) {
        console.log('✅ Loaded completed task IDs:', completedData.length, completedData);
        completedTasks = completedData;
        
        // Step 2: Fetch task definitions for these IDs
        const taskIds = completedTasks.map(t => t.task_id);
        console.log('📋 Fetching definitions for task IDs:', taskIds);
        
        // Try to fetch from tasks table (may fail due to RLS)
        const { data: tasksData, error: tasksError } = await supabase
          .from('tasks')
          .select('id, title, title_i18n, description_i18n, xp, category')
          .in('id', taskIds);
          
        if (tasksError) {
          console.error('❌ Error fetching task definitions from tasks table:', tasksError);
          console.error('❌ Error details:', JSON.stringify(tasksError));
        } else if (tasksData && tasksData.length > 0) {
          console.log('✅ Loaded task definitions from DB:', tasksData.length, tasksData);
          tasksData.forEach(t => taskDefinitions.set(t.id, t));
        } else {
          console.warn('⚠️ Tasks query returned empty. This might be an RLS issue.');
        }
        
        // Fallback: Check TASKS_DATA for any missing definitions (old static tasks)
        if (typeof TASKS_DATA !== 'undefined' && Array.isArray(TASKS_DATA)) {
          completedTasks.forEach(ct => {
            if (!taskDefinitions.has(ct.task_id)) {
              const staticTask = TASKS_DATA.find(t => t.id === ct.task_id);
              if (staticTask) {
                console.log('📦 Found static task definition for:', ct.task_id);
                taskDefinitions.set(ct.task_id, staticTask);
              }
            }
          });
        }
      } else {
        console.log('ℹ️ No completed tasks found for user');
      }
    }

    // 2. Render Quests List
    if (completedTasks.length === 0) {
      questsContainer.innerHTML = `<p class="empty-state" data-i18n="dashboard.achievements.quests.empty">No completed quests yet.</p>`;
    } else {
      // Filter out tasks without definitions (deleted or test tasks)
      const validTasks = completedTasks.filter(taskRecord => {
        const taskDef = taskDefinitions.get(taskRecord.task_id);
        if (!taskDef) {
          console.log('ℹ️ Skipping task without definition:', taskRecord.task_id);
          return false;
        }
        return true;
      });
      
      if (validTasks.length === 0) {
        questsContainer.innerHTML = `<p class="empty-state" data-i18n="dashboard.achievements.quests.empty">No completed quests yet.</p>`;
      } else {
        const questsHtml = validTasks.map(taskRecord => {
          const taskDef = taskDefinitions.get(taskRecord.task_id);
          return createQuestCard(taskDef);
        }).join('');
        
        questsContainer.innerHTML = questsHtml;
      }
    }

    // 3. Render Badges (POI Visited)
    if (!currentProfile || !Array.isArray(currentProfile.visited_places) || currentProfile.visited_places.length === 0) {
      badgesContainer.innerHTML = '<p class="empty-state" data-i18n="achievements.emptyBadges">No badges yet.</p>';
      return;
    }

    const visitedIds = Array.from(new Set(currentProfile.visited_places.filter(Boolean)));
    const { data: pois, error: poisError } = await supabase
      .from('pois')
      .select('id, name, name_i18n, badge, badge_i18n, xp')
      .in('id', visitedIds);

    if (poisError) throw poisError;

    const badges = (pois || []).map(poi => {
      const badgeTitle = resolvePoiBadge(poi);
      const placeName = resolvePoiName(poi);
      if (!badgeTitle && !placeName) return null;
      
      return {
        poiId: poi.id,
        badgeTitle,
        placeName,
        xp: poi.xp || 0,
        tasksTotal: 0, 
        tasksCompleted: 0
      };
    }).filter(Boolean);

    if (badges.length === 0) {
      badgesContainer.innerHTML = '<p class="empty-state" data-i18n="achievements.emptyBadges">No badges yet.</p>';
    } else {
      badgesContainer.innerHTML = badges.map(renderPlaceBadgeCard).join('');
    }

  } catch (error) {
    console.error('Error loading achievements:', error);
    badgesContainer.innerHTML = '<p class="error-state">Failed to load data.</p>';
    questsContainer.innerHTML = '<p class="error-state">Failed to load data.</p>';
  }
}

function createQuestCard(task) {
  // Get translations
  const lang = (typeof window.getCurrentLanguage === 'function') ? window.getCurrentLanguage() : 'pl';
  
  // Try to get title from multiple sources
  let title = null;

  // 1. Try DB format (title_i18n object)
  if (task.title_i18n && typeof task.title_i18n === 'object') {
    title = task.title_i18n[lang] || task.title_i18n['en'] || task.title_i18n['pl'];
  }
  
  // 2. Try direct title field
  if (!title && task.title) {
    title = task.title;
  }
  
  // 3. Try i18next translation for static tasks
  if (!title && window.i18next) {
    const i18nKey = `tasks.items.${task.id}.title`;
    if (window.i18next.exists(i18nKey)) {
      title = window.i18next.t(i18nKey);
    }
  }
  
  // 4. Final fallback: format the task ID nicely
  if (!title) {
    // Convert "family-waterpark-day" to "Family Waterpark Day"
    title = task.id
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
  
  const xpVal = task.xp || 0;

  return `
    <div class="quest-card">
      <div class="quest-icon">✓</div>
      <div class="quest-info">
        <h4 class="quest-title">${title}</h4>
        <p class="quest-meta">
          <span class="quest-xp">✨ ${xpVal} XP</span>
        </p>
      </div>
    </div>
  `;
}

// Setup tabs helper
document.querySelectorAll('.tabs-line .tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const group = btn.parentElement;
    group.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if (btn.dataset.filter) renderReservations(btn.dataset.filter);
  });
});

document.addEventListener('click',async event=>{
  const button=event.target.closest?.('[data-hotel-pay],[data-hotel-download],[data-hotel-status-refresh]');
  if(!button)return;event.preventDefault();event.stopPropagation();
  if(button.hasAttribute('data-hotel-status-refresh')){await refreshHotelOrderStates();return;}
  const id=button.dataset.hotelPay||button.dataset.hotelDownload,booking=ordersData.find(b=>b.type==='hotel'&&b.id===id&&b.v2);
  if(!booking)return;const lang=receiptLanguage(window.getCurrentLanguage?.()||document.documentElement.lang),c=receiptCopy[lang];
  const note=document.querySelector('[data-hotel-account-note]');button.disabled=true;
  try{
    if(button.dataset.hotelPay){
      // Never use a cached checkout link after clicking. The server rechecks ownership, status and hold.
      const fresh=await fetchV2HotelOrders([id]),order=fresh?.[id],link=checkoutFromOrder(order);
      if(!link){if(note)note.textContent=c.unavailable;await refreshHotelOrderStates();return;}
      location.assign(link);return;
    }
    const o=booking.v2;
    await downloadHotelReceipt({reference:o.order_id,hotelName:booking.title,photo:booking.photo,name:booking.guest_name,email:booking.guest_email,arrival:booking.date,departure:booking.departure_date,nights:booking.nights,guests:booking.people,rooms:booking.room_name,total:booking.price,dueNow:o.due_now,dueToPartner:o.due_to_partner,feeAfterAcceptance:o.mode==='A'&&o.status==='request_pending'?Math.max(0,Number(booking.price)-Number(o.due_to_partner)):null,statusLabel:orderPresentation(o,lang).label},lang);
  }catch(_){if(note)note.textContent=c.error;}finally{button.disabled=false;}
},true);
