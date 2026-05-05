/* =====================================================
   LearnSphere LMS – script.js
   Pure vanilla JS, modular, localStorage-backed
===================================================== */

'use strict';

// ══════════════════════════════════════════════════
// 0.  SVG GRADIENT DEFS (injected into DOM once)
// ══════════════════════════════════════════════════
(function injectSvgDefs() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'svg-defs');
  svg.innerHTML = `
    <defs>
      <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%"   stop-color="#6C63FF"/>
        <stop offset="100%" stop-color="#4ECDC4"/>
      </linearGradient>
    </defs>`;
  document.body.prepend(svg);
})();

// ══════════════════════════════════════════════════
// 1.  CONSTANTS & STATE
// ══════════════════════════════════════════════════
const STORAGE_KEYS = {
  USERS:    'lms_users',
  SESSION:  'lms_session',
  COURSES:  'lms_courses',
  PROGRESS: 'lms_progress',
  THEME:    'lms_theme',
};

let currentUser   = null;
let currentCourseId = null;
let searchQuery   = '';

// ── Default course data ──────────────────────────
const DEFAULT_COURSES = [
  {
    id: 'c1',
    title: 'Complete JavaScript Mastery',
    category: 'Development',
    description: 'From fundamentals to advanced patterns — closures, async/await, DOM manipulation, and modern ES6+ features to make you a confident JS developer.',
    lessons: [
      'Introduction & Environment Setup',
      'Variables, Data Types & Operators',
      'Control Flow & Loops',
      'Functions & Scope',
      'Arrays & Objects Deep Dive',
      'DOM Manipulation',
      'Events & Event Delegation',
      'Async JavaScript – Callbacks & Promises',
      'Async/Await & Fetch API',
      'ES6+ Modules & Best Practices',
    ],
  },
  {
    id: 'c2',
    title: 'UI/UX Design Fundamentals',
    category: 'Design',
    description: 'Learn visual hierarchy, color theory, typography, and user-centred design to create beautiful and usable interfaces that users love.',
    lessons: [
      'Design Thinking & Research',
      'Color Theory & Palettes',
      'Typography Essentials',
      'Layout & Grids',
      'Iconography & Imagery',
      'Prototyping Basics with Figma',
      'Usability Testing',
      'Responsive & Adaptive Design',
    ],
  },
  {
    id: 'c3',
    title: 'Data Science with Python',
    category: 'Data Science',
    description: 'Explore data analysis, visualisation, and machine-learning fundamentals using Python, Pandas, NumPy, and Scikit-learn.',
    lessons: [
      'Python Refresher for Data',
      'NumPy Arrays & Operations',
      'Pandas DataFrames',
      'Data Cleaning & Wrangling',
      'Visualisation with Matplotlib',
      'Statistical Analysis',
      'Intro to Machine Learning',
      'Model Evaluation & Tuning',
      'Capstone Project',
    ],
  },
  {
    id: 'c4',
    title: 'Digital Marketing Essentials',
    category: 'Marketing',
    description: 'Master SEO, content marketing, social media strategy, email campaigns, and analytics to grow any brand online effectively.',
    lessons: [
      'Marketing Foundations',
      'Content Strategy',
      'SEO & Keyword Research',
      'Social Media Marketing',
      'Email Marketing',
      'Paid Advertising (PPC)',
      'Analytics & KPIs',
    ],
  },
  {
    id: 'c5',
    title: 'Business Strategy & Leadership',
    category: 'Business',
    description: 'Develop strategic thinking, learn competitive analysis frameworks, and build leadership skills to drive organisational success.',
    lessons: [
      'Strategy Fundamentals',
      'SWOT & PESTLE Analysis',
      'Competitive Positioning',
      'Financial Acumen for Leaders',
      'Team Building & Motivation',
      'Change Management',
    ],
  },
  {
    id: 'c6',
    title: 'CSS & Modern Web Layouts',
    category: 'Development',
    description: 'Deep dive into Flexbox, CSS Grid, custom properties, animations, and responsive design techniques for pixel-perfect UIs.',
    lessons: [
      'The Box Model Revisited',
      'Flexbox Mastery',
      'CSS Grid Layouts',
      'Custom Properties & Theming',
      'Transitions & Animations',
      'Responsive Design Patterns',
      'CSS Architecture (BEM / Utility)',
    ],
  },
];

// ══════════════════════════════════════════════════
// 2.  LOCAL STORAGE HELPERS
// ══════════════════════════════════════════════════
const storage = {
  get: (key, fallback = null) => {
    try {
      const val = localStorage.getItem(key);
      return val ? JSON.parse(val) : fallback;
    } catch { return fallback; }
  },
  set: (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (e) { console.warn('LocalStorage write failed:', e); }
  },
  remove: (key) => localStorage.removeItem(key),
};

// ══════════════════════════════════════════════════
// 3.  INITIALISATION
// ══════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', init);

function init() {
  applyStoredTheme();
  seedDefaultCourses();

  const session = storage.get(STORAGE_KEYS.SESSION);
  if (session) {
    const users = storage.get(STORAGE_KEYS.USERS, []);
    const user  = users.find(u => u.email === session.email);
    if (user) {
      currentUser = user;
      showApp();
      return;
    }
  }
  showAuth();
}

function seedDefaultCourses() {
  const existing = storage.get(STORAGE_KEYS.COURSES);
  if (!existing) storage.set(STORAGE_KEYS.COURSES, DEFAULT_COURSES);
}

// ══════════════════════════════════════════════════
// 4.  THEME
// ══════════════════════════════════════════════════
function applyStoredTheme() {
  const theme = storage.get(STORAGE_KEYS.THEME, 'light');
  document.documentElement.setAttribute('data-theme', theme);
  updateThemeIcons(theme);
}

function toggleDarkMode() {
  const current = document.documentElement.getAttribute('data-theme');
  const next    = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  storage.set(STORAGE_KEYS.THEME, next);
  updateThemeIcons(next);
  showToast('info', next === 'dark' ? 'Dark mode on 🌙' : 'Light mode on ☀️', '');
}

function updateThemeIcons(theme) {
  document.getElementById('moon-icon').classList.toggle('hidden', theme === 'dark');
  document.getElementById('sun-icon').classList.toggle('hidden', theme !== 'dark');
}

// ══════════════════════════════════════════════════
// 5.  AUTH
// ══════════════════════════════════════════════════
function showAuth() {
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('app-shell').classList.add('hidden');
}

function showApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
  populateUserUI();
  navigate('dashboard');
}

function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('tab-login').classList.toggle('active', isLogin);
  document.getElementById('tab-signup').classList.toggle('active', !isLogin);
  document.getElementById('login-form').classList.toggle('hidden', !isLogin);
  document.getElementById('signup-form').classList.toggle('hidden', isLogin);
  clearAuthErrors();
}

function clearAuthErrors() {
  document.querySelectorAll('.field-error').forEach(el => el.textContent = '');
}

function setFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function handleLogin(e) {
  e.preventDefault();
  clearAuthErrors();

  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  let valid = true;

  if (!email) { setFieldError('login-email-err', 'Email is required.'); valid = false; }
  else if (!validateEmail(email)) { setFieldError('login-email-err', 'Enter a valid email address.'); valid = false; }
  if (!password) { setFieldError('login-password-err', 'Password is required.'); valid = false; }

  if (!valid) return;

  const users = storage.get(STORAGE_KEYS.USERS, []);
  const user  = users.find(u => u.email === email && u.password === password);

  if (!user) {
    setFieldError('login-password-err', 'Invalid email or password.');
    return;
  }

  currentUser = user;
  storage.set(STORAGE_KEYS.SESSION, { email: user.email });
  showApp();
  showToast('success', `Welcome back, ${user.name.split(' ')[0]}!`, 'Good to see you again 👋');
}

function handleSignup(e) {
  e.preventDefault();
  clearAuthErrors();

  const name     = document.getElementById('signup-name').value.trim();
  const email    = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  let valid = true;

  if (!name || name.length < 2)    { setFieldError('signup-name-err', 'Name must be at least 2 characters.'); valid = false; }
  if (!email)                       { setFieldError('signup-email-err', 'Email is required.'); valid = false; }
  else if (!validateEmail(email))   { setFieldError('signup-email-err', 'Enter a valid email address.'); valid = false; }
  if (!password)                    { setFieldError('signup-password-err', 'Password is required.'); valid = false; }
  else if (password.length < 6)    { setFieldError('signup-password-err', 'Password must be at least 6 characters.'); valid = false; }

  if (!valid) return;

  const users = storage.get(STORAGE_KEYS.USERS, []);
  if (users.find(u => u.email === email)) {
    setFieldError('signup-email-err', 'An account with this email already exists.');
    return;
  }

  const newUser = { id: `u_${Date.now()}`, name, email, password, createdAt: new Date().toISOString() };
  users.push(newUser);
  storage.set(STORAGE_KEYS.USERS, users);
  storage.set(STORAGE_KEYS.SESSION, { email });

  currentUser = newUser;
  showApp();
  showToast('success', `Welcome to LearnSphere, ${name.split(' ')[0]}!`, 'Your journey starts now 🚀');
}

function handleLogout() {
  storage.remove(STORAGE_KEYS.SESSION);
  currentUser = null;
  currentCourseId = null;
  searchQuery = '';
  document.getElementById('search-input').value = '';
  showAuth();
  switchAuthTab('login');
}

function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isText = input.type === 'text';
  input.type = isText ? 'password' : 'text';
  btn.style.opacity = isText ? '0.4' : '0.9';
}

// ══════════════════════════════════════════════════
// 6.  USER UI POPULATION
// ══════════════════════════════════════════════════
function populateUserUI() {
  if (!currentUser) return;
  const first = currentUser.name.split(' ')[0];
  const initial = currentUser.name.charAt(0).toUpperCase();

  document.getElementById('greet-name').textContent   = first;
  document.getElementById('sidebar-user-name').textContent = currentUser.name;
  document.getElementById('sidebar-avatar').textContent    = initial;
  document.getElementById('topbar-avatar').textContent     = initial;
}

// ══════════════════════════════════════════════════
// 7.  NAVIGATION
// ══════════════════════════════════════════════════
function navigate(pageId) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.querySelectorAll('.nav-link').forEach(l => { l.classList.remove('active'); l.removeAttribute('aria-current'); });

  const page    = document.getElementById(`page-${pageId}`);
  const navLink = document.getElementById(`nav-${pageId}`);

  if (page) { page.classList.remove('hidden'); page.classList.add('active'); }
  if (navLink) { navLink.classList.add('active'); navLink.setAttribute('aria-current', 'page'); }

  closeSidebar();

  // Render the right content
  if (pageId === 'dashboard') renderDashboard();
  if (pageId === 'courses')   renderAllCourses();
  if (pageId === 'progress')  renderProgress();
}

// ══════════════════════════════════════════════════
// 8.  COURSE DATA HELPERS
// ══════════════════════════════════════════════════
function getCourses() { return storage.get(STORAGE_KEYS.COURSES, []); }

function getProgress() { return storage.get(STORAGE_KEYS.PROGRESS, {}); }

function getCourseProgress(courseId) {
  const progress = getProgress();
  const course   = getCourses().find(c => c.id === courseId);
  if (!course) return { completed: [], percentage: 0 };

  const key       = `${currentUser.id}_${courseId}`;
  const completed = progress[key] || [];
  const percentage = course.lessons.length
    ? Math.round((completed.length / course.lessons.length) * 100)
    : 0;
  return { completed, percentage };
}

function markLessonComplete(courseId, lessonIndex) {
  const key      = `${currentUser.id}_${courseId}`;
  const progress = getProgress();
  const list     = progress[key] || [];

  if (list.includes(lessonIndex)) return; // already completed
  list.push(lessonIndex);
  progress[key] = list;
  storage.set(STORAGE_KEYS.PROGRESS, progress);

  const course = getCourses().find(c => c.id === courseId);
  const allDone = course && list.length === course.lessons.length;

  showToast('success', 'Lesson Completed! ✅', allDone ? `🎉 Course "${course.title}" finished!` : 'Keep going, you\'re doing great!');

  // Re-render detail page
  renderCourseDetail(courseId);
  updateDashboardStats();
}

// ══════════════════════════════════════════════════
// 9.  DASHBOARD
// ══════════════════════════════════════════════════
function renderDashboard() {
  updateDashboardStats();
  renderCourseGrid('dashboard-courses-grid', getCourses().slice(0, 6), true);
}

function updateDashboardStats() {
  const courses   = getCourses();
  const total     = courses.length;
  let   completed = 0, inProgress = 0, totalPct = 0;

  courses.forEach(c => {
    const { percentage } = getCourseProgress(c.id);
    totalPct += percentage;
    if (percentage === 100) completed++;
    else if (percentage > 0) inProgress++;
  });

  const avg = total ? Math.round(totalPct / total) : 0;

  setText('stat-total-courses',     total);
  setText('stat-completed-courses', completed);
  setText('stat-in-progress',       inProgress);
  setText('stat-avg-progress',      avg + '%');
}

// ══════════════════════════════════════════════════
// 10. ALL COURSES
// ══════════════════════════════════════════════════
function renderAllCourses() {
  const courses  = getCourses();
  const filtered = searchQuery
    ? courses.filter(c =>
        c.title.toLowerCase().includes(searchQuery) ||
        c.category.toLowerCase().includes(searchQuery) ||
        c.description.toLowerCase().includes(searchQuery))
    : courses;

  renderCourseGrid('all-courses-grid', filtered, false);
  toggleEl('courses-empty', filtered.length === 0);
}

// ══════════════════════════════════════════════════
// 11. COURSE GRID RENDERER
// ══════════════════════════════════════════════════
const CATEGORY_ICONS = {
  Development:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  Design:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="13.5" cy="6.5" r="4.5"/><path d="M2 20h3.25C7 20 10 19 10 14H6C4 14 2 16 2 18z"/><path d="M18.5 10.5C20.5 12 22 14 22 17c0 1.7-.68 3-2 3h-4c-.34 0-.66-.09-.93-.25"/></svg>`,
  Business:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
  'Data Science':`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  Marketing:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
  Other:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
};

const CATEGORY_BANNER_CLASS = {
  Development:   'banner-development',
  Design:        'banner-design',
  Business:      'banner-business',
  'Data Science':'banner-data-science',
  Marketing:     'banner-marketing',
  Other:         'banner-other',
};

function renderCourseGrid(containerId, courses, isDashboard) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (courses.length === 0) {
    container.innerHTML = '';
    if (isDashboard) {
      toggleEl('dashboard-empty', true);
    }
    return;
  }

  if (isDashboard) toggleEl('dashboard-empty', false);

  container.innerHTML = courses.map((course, i) => buildCourseCard(course, i)).join('');
}

function buildCourseCard(course, index) {
  const { completed, percentage } = getCourseProgress(course.id);
  const bannerClass = CATEGORY_BANNER_CLASS[course.category] || 'banner-other';
  const icon        = CATEGORY_ICONS[course.category] || CATEGORY_ICONS['Other'];
  const completedBadge = percentage === 100
    ? `<span class="card-completed-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Completed</span>`
    : '';

  return `
    <article class="course-card" onclick="openCourseDetail('${course.id}')" role="button"
      tabindex="0" aria-label="Open course: ${escHtml(course.title)}"
      onkeydown="if(event.key==='Enter'||event.key===' ')openCourseDetail('${course.id}')"
      style="animation-delay:${index * 60}ms">
      <div class="card-banner ${bannerClass}">
        <div class="card-banner-icon">${icon}</div>
        <span class="card-category-badge">${escHtml(course.category)}</span>
      </div>
      <div class="card-body">
        <h3 class="card-title">${escHtml(course.title)}</h3>
        <p class="card-desc">${escHtml(course.description)}</p>
        <div class="card-meta">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
          ${course.lessons.length} lessons
          &nbsp;·&nbsp;
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          ${completed.length} done
        </div>
        <div class="card-progress-row">
          <span class="card-progress-label">Progress</span>
          <span class="card-progress-pct">${percentage}%</span>
        </div>
        <div class="card-progress-bar">
          <div class="card-progress-fill" style="width:${percentage}%"></div>
        </div>
        ${completedBadge}
      </div>
    </article>`;
}

// ══════════════════════════════════════════════════
// 12. COURSE DETAIL
// ══════════════════════════════════════════════════
function openCourseDetail(courseId) {
  currentCourseId = courseId;

  // Show detail page (no nav-link highlight)
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  document.getElementById('page-course-detail').classList.remove('hidden');
  closeSidebar();

  renderCourseDetail(courseId);
}

function renderCourseDetail(courseId) {
  const course = getCourses().find(c => c.id === courseId);
  if (!course) { navigate('courses'); return; }

  const { completed, percentage } = getCourseProgress(courseId);

  // Header meta
  setText('detail-category',        course.category);
  setText('detail-title',           course.title);
  setText('detail-desc',            course.description);
  setText('detail-lessons-count',   `${course.lessons.length} lessons`);
  setText('detail-completed-count', `${completed.length} completed`);
  setText('detail-progress-text',   `${percentage}% complete`);

  // Progress ring
  const circumference = 2 * Math.PI * 50; // r = 50
  const offset        = circumference - (percentage / 100) * circumference;
  const ring          = document.getElementById('detail-ring');
  if (ring) {
    ring.setAttribute('stroke-dasharray', circumference);
    ring.setAttribute('stroke-dashoffset', offset);
    ring.setAttribute('stroke', 'url(#ringGrad)');
  }
  setText('detail-ring-label', `${percentage}%`);

  // Lessons list
  const list = document.getElementById('lessons-list');
  if (!list) return;
  list.innerHTML = course.lessons.map((lesson, i) => {
    const done = completed.includes(i);
    return `
      <li class="lesson-item ${done ? 'completed' : ''}" id="lesson-item-${i}">
        <div class="lesson-number">${done
          ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><polyline points="20 6 9 17 4 12"/></svg>`
          : i + 1}</div>
        <span class="lesson-title">${escHtml(lesson)}</span>
        <button class="lesson-complete-btn"
          onclick="${done ? '' : `markLessonComplete('${courseId}', ${i})`}"
          ${done ? 'disabled aria-label="Lesson completed"' : `aria-label="Mark lesson ${i+1} as complete"`}>
          ${done ? '✓ Done' : 'Mark Done'}
        </button>
      </li>`;
  }).join('');
}

// ══════════════════════════════════════════════════
// 13. PROGRESS PAGE
// ══════════════════════════════════════════════════
function renderProgress() {
  const courses = getCourses();
  const list    = document.getElementById('progress-list');
  if (!list) return;

  if (courses.length === 0) {
    list.innerHTML = '';
    toggleEl('progress-empty', true);
    return;
  }

  toggleEl('progress-empty', false);

  list.innerHTML = courses.map((course, i) => {
    const { completed, percentage } = getCourseProgress(course.id);
    const bannerClass = CATEGORY_BANNER_CLASS[course.category] || 'banner-other';
    const icon        = CATEGORY_ICONS[course.category] || CATEGORY_ICONS['Other'];
    const statusLabel = percentage === 100 ? '🎉 Completed' : percentage > 0 ? '⏳ In Progress' : '📚 Not Started';

    return `
      <div class="progress-item" onclick="openCourseDetail('${course.id}')"
        style="animation-delay:${i * 60}ms" role="button" tabindex="0"
        aria-label="View progress for ${escHtml(course.title)}"
        onkeydown="if(event.key==='Enter')openCourseDetail('${course.id}')">
        <div class="progress-item-header">
          <div class="progress-item-left">
            <div class="progress-dot ${bannerClass}" style="background:none">
              <div style="width:44px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;color:#fff"
                class="${bannerClass}">${icon}</div>
            </div>
            <div>
              <div class="progress-item-title">${escHtml(course.title)}</div>
              <div class="progress-item-meta">${completed.length} / ${course.lessons.length} lessons &nbsp;·&nbsp; ${statusLabel}</div>
            </div>
          </div>
          <span class="progress-pct-badge">${percentage}%</span>
        </div>
        <div class="progress-bar-full">
          <div class="progress-bar-fill" style="width:${percentage}%"></div>
        </div>
      </div>`;
  }).join('');
}

// ══════════════════════════════════════════════════
// 14. ADD COURSE MODAL
// ══════════════════════════════════════════════════
function openAddCourseModal() {
  document.getElementById('add-course-modal').classList.remove('hidden');
  document.getElementById('add-course-form').reset();
  clearModalErrors();
  document.getElementById('new-course-title').focus();
}

function closeAddCourseModal() {
  document.getElementById('add-course-modal').classList.add('hidden');
}

// Close on backdrop click
document.getElementById('add-course-modal').addEventListener('click', function(e) {
  if (e.target === this) closeAddCourseModal();
});

function clearModalErrors() {
  ['new-course-title-err','new-course-category-err','new-course-desc-err','new-course-lessons-err']
    .forEach(id => setText(id, ''));
}

function handleAddCourse(e) {
  e.preventDefault();
  clearModalErrors();

  const title    = document.getElementById('new-course-title').value.trim();
  const category = document.getElementById('new-course-category').value;
  const desc     = document.getElementById('new-course-desc').value.trim();
  const lessonsRaw = document.getElementById('new-course-lessons').value.trim();

  let valid = true;

  if (!title)            { setText('new-course-title-err', 'Title is required.'); valid = false; }
  if (!category)         { setText('new-course-category-err', 'Please select a category.'); valid = false; }
  if (!desc)             { setText('new-course-desc-err', 'Description is required.'); valid = false; }
  if (!lessonsRaw)       { setText('new-course-lessons-err', 'Add at least 2 lessons.'); valid = false; }

  const lessons = lessonsRaw.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  if (valid && lessons.length < 2) {
    setText('new-course-lessons-err', 'Please add at least 2 lessons (one per line).');
    valid = false;
  }

  if (!valid) return;

  const newCourse = {
    id: `c_${Date.now()}`,
    title,
    category,
    description: desc,
    lessons,
  };

  const courses = getCourses();
  courses.push(newCourse);
  storage.set(STORAGE_KEYS.COURSES, courses);

  closeAddCourseModal();
  showToast('success', 'Course Added! 🎓', `"${title}" is now available.`);

  // Refresh whichever page is visible
  const activePage = document.querySelector('.page:not(.hidden)');
  if (activePage) {
    const id = activePage.id.replace('page-', '');
    if (id === 'dashboard') renderDashboard();
    else if (id === 'courses') renderAllCourses();
    else if (id === 'progress') renderProgress();
  }
}

// ══════════════════════════════════════════════════
// 15. SEARCH
// ══════════════════════════════════════════════════
function handleSearch(query) {
  searchQuery = query.toLowerCase().trim();

  const coursesPage = document.getElementById('page-courses');
  if (!coursesPage.classList.contains('hidden')) {
    renderAllCourses();
    return;
  }

  // If not on courses page, switch to it
  navigate('courses');
}

// ══════════════════════════════════════════════════
// 16. SIDEBAR (mobile)
// ══════════════════════════════════════════════════
function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebar-backdrop').style.display = 'block';
  document.body.style.overflow = 'hidden';
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-backdrop').style.display = 'none';
  document.body.style.overflow = '';
}

// ══════════════════════════════════════════════════
// 17. TOAST NOTIFICATIONS
// ══════════════════════════════════════════════════
const TOAST_ICONS = {
  success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`,
  error:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
  info:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
};

function showToast(type, title, message, duration = 3500) {
  const container = document.getElementById('toast-container');
  const toast     = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <div class="toast-icon">${TOAST_ICONS[type] || TOAST_ICONS.info}</div>
    <div class="toast-content">
      <div class="toast-title">${escHtml(title)}</div>
      ${message ? `<div class="toast-msg">${escHtml(message)}</div>` : ''}
    </div>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-out');
    toast.addEventListener('animationend', () => toast.remove());
  }, duration);
}

// ══════════════════════════════════════════════════
// 18. DOM UTILITIES
// ══════════════════════════════════════════════════
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function toggleEl(id, show) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('hidden', !show);
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Close modal on Escape key
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeAddCourseModal();
});
