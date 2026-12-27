// =========================================================
// MIKEVOID // BLOG ENGINE
// =========================================================

// --- 1. IMPORTS ---
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.2.0/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    onSnapshot,
    query,
    orderBy,
    serverTimestamp,
    deleteDoc,
    updateDoc,
    doc,
    increment,
    setDoc,
    limit
} from "https://www.gstatic.com/firebasejs/11.2.0/firebase-firestore.js";
import {
    getAuth,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.2.0/firebase-auth.js";

// --- 2. FIREBASE CONFIGURATION ---
const firebaseConfig = {
    apiKey: "AIzaSyCO3Kct2wiTpcrHtiMS31RlB5goRJ1Z4FI",
    authDomain: "scrumblogg.firebaseapp.com",
    projectId: "scrumblogg",
    storageBucket: "scrumblogg.firebasestorage.app",
    messagingSenderId: "786010760570",
    appId: "1:786010760570:web:6ccc2798124b9c1d44a2c3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// --- 3. DOM ELEMENTS ---
const postBtn = document.getElementById('postBtn');
const cancelBtn = document.getElementById('cancelBtn');
const feed = document.getElementById('feed');
const inputArea = document.querySelector('.input-area');
const textInput = document.getElementById('postText');
const imageInput = document.getElementById('imageUrl');
const imageDropZone = document.getElementById('imageDropZone');
const imageFileInput = document.getElementById('imageFileInput');
const passwordInput = document.getElementById('adminPassword');
const emailInput = document.getElementById('adminEmail');
const loginSubmitBtn = document.getElementById('loginSubmitBtn');
const loginCloseBtn = document.getElementById('loginCloseBtn');
const counterElement = document.getElementById('view-number');
const searchInput = document.getElementById('searchBar');
const activeFilterBar = document.getElementById('active-filter-bar');
const activeFilterLabel = document.getElementById('active-filter-label');
const clearFilterBtn = document.getElementById('clearFilterBtn');
const toastContainer = document.getElementById('toast-container');
const adminLoginBar = document.getElementById('admin-login-bar');
const loginContainer = document.getElementById('login-input-container');
const adminMenu = document.getElementById('admin-menu');
const logoutBtn = document.getElementById('logoutBtn');
const logoutIcon = document.getElementById('logout-icon');
const errorMsg = document.getElementById('login-error');
const loadMoreBtn = document.getElementById('loadMoreBtn');

const toggleToolsBtn = document.getElementById('toggleTools');
const extraToolsDiv = document.getElementById('extraTools');
const addMediaBtn = document.getElementById('addMediaBtn');
const mediaStackDiv = document.getElementById('media-stack-display');
const tagToggles = document.querySelectorAll('.tag-toggle');

const viewListBtn = document.getElementById('viewListBtn');
const viewTileBtn = document.getElementById('viewTileBtn');
const soundToggle = document.getElementById('sound-toggle');
const soundIcon = document.getElementById('sound-icon');
const backToTopBtn = document.getElementById('back-to-top');

const fmtBold = document.getElementById('fmtBold');
const fmtItalic = document.getElementById('fmtItalic');
const fmtSpoiler = document.getElementById('fmtSpoiler');
const fmtHeader = document.getElementById('fmtHeader');
const fmtQuote = document.getElementById('fmtQuote');
const fmtLink = document.getElementById('fmtLink');
const fmtCode = document.getElementById('fmtCode');
const fmtList = document.getElementById('fmtList');

const confirmModal = document.getElementById('confirm-modal');
const confirmYes = document.getElementById('confirmYes');
const confirmNo = document.getElementById('confirmNo');

const lightboxModal = document.getElementById('lightbox-modal');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxClose = document.getElementById('lightbox-close');
const lightboxPrev = document.getElementById('lightbox-prev');
const lightboxNext = document.getElementById('lightbox-next');
const lightboxCounter = document.getElementById('lightbox-counter');

const mediaBox = document.getElementById('media-player-box');
const mediaContent = document.getElementById('media-content');
const mediaClose = document.getElementById('media-close');
const mediaTitle = document.querySelector('.media-title-text');
const mediaTitleBar = document.querySelector('.media-title-bar');

const previewBox = document.getElementById('media-preview');
const previewImg = document.getElementById('preview-img');
const previewText = document.getElementById('preview-text');

// --- 4. APPLICATION STATE ---
const MAX_FIRESTORE_SAFE_BYTES = 860_000;
const LOSSLESS_INLINE_LIMIT_BYTES = 220_000;

const state = {
    isAdmin: false,
    allPosts: [],
    hasMorePosts: false,
    feedLimit: 10,
    isFeedHidden: false,
    unsubscribe: null,
    editingPostId: null,
    selectedTags: [],
    mediaStack: [], // { id, url, label, kind, status, previewUrl, isDataUrl, sizeBytes }
    pendingUploads: 0,
    idToDelete: null,
    draggedPostEl: null,
    currentGallery: [],
    currentGalleryIndex: 0
};

let mediaItemSeq = 0;

// --- 5. STORAGE HELPERS ---
function safeGetStorage(key, fallback = null) {
    try {
        const val = localStorage.getItem(key);
        return val !== null ? val : fallback;
    } catch {
        return fallback;
    }
}

function safeSetStorage(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Ignore private browsing / quota errors
    }
}

function safeRemoveStorage(key) {
    try {
        localStorage.removeItem(key);
    } catch {
        // Ignore storage errors
    }
}

// --- 6. AUDIO SYSTEM ---
const SOUND_VOLUMES = {
    hum: 0.1,
    confirm: 0.2,
    hover: 0.2,
    type: 0.45
};

function createLazyAudio(src, { loop = false, volume = 1 } = {}) {
    const audio = new Audio();
    audio.preload = 'none';
    audio.src = src;
    audio.loop = loop;
    audio.volume = volume;
    return audio;
}

const sounds = {
    click: createLazyAudio('sounds/buttonclick.mp3'),
    hum: createLazyAudio('sounds/backgroundhum.mp3', { loop: true, volume: SOUND_VOLUMES.hum }),
    type1: 'sounds/type1.mp3',
    type2: 'sounds/type2.mp3',
    type3: 'sounds/type3.mp3',
    type4: 'sounds/type4.mp3',
    delete: createLazyAudio('sounds/deletedpost.wav'),
    success: createLazyAudio('sounds/successfulpost.mp3'),
    edit: createLazyAudio('sounds/editedpost.wav'),
    toast: createLazyAudio('sounds/toast.wav'),
    confirm: createLazyAudio('sounds/yousure.wav'),
    pin: createLazyAudio('sounds/pinbutton.wav'),
    hover: createLazyAudio('sounds/hoverbutton.wav'),
    error: createLazyAudio('sounds/loginerror.wav'),
    logout: createLazyAudio('sounds/turn-off.mp3'),
    swap: createLazyAudio('sounds/post-swapped.wav')
};

let isMuted = safeGetStorage('siteMuted', 'true') !== 'false';

function updateSoundUI() {
    if (soundIcon) {
        soundIcon.src = isMuted ? 'images/sound-off.png' : 'images/sound-on.png';
    }
    if (soundToggle) {
        soundToggle.setAttribute('aria-pressed', String(!isMuted));
    }
    if (isMuted) {
        sounds.hum.pause();
    } else {
        sounds.hum.play().catch(() => {});
    }
}

function playSound(name) {
    if (isMuted) return;

    if (name === 'type') {
        const rand = Math.floor(Math.random() * 4) + 1;
        const audio = new Audio(sounds[`type${rand}`]);
        audio.volume = SOUND_VOLUMES.type;
        audio.play().catch(() => {});
        return;
    }

    const base = sounds[name];
    if (!base) return;

    const audio = base.cloneNode();
    audio.volume = SOUND_VOLUMES[name] ?? 0.9;
    audio.play().catch(() => {});
}

updateSoundUI();

document.addEventListener('click', () => {
    if (!isMuted && sounds.hum.paused) {
        sounds.hum.play().catch(() => {});
    }
}, { once: true });

if (soundToggle) {
    soundToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        isMuted = !isMuted;
        safeSetStorage('siteMuted', String(isMuted));
        updateSoundUI();
        if (!isMuted) playSound('click');
    });
}

// Delegated hover sound for interactive buttons (covers dynamic post buttons too)
document.addEventListener('mouseover', (e) => {
    const target = e.target.closest('button, .image-drop-zone');
    if (target && !target.disabled && !target.contains(e.relatedTarget)) {
        playSound('hover');
    }
});

// --- 7. DRAFT MEMORY & TEXTAREA AUTO-RESIZE ---
function autoResizeTextarea() {
    if (!textInput) return;
    textInput.style.height = 'auto';
    textInput.style.height = `${Math.max(textInput.scrollHeight, 70)}px`;
}

function restoreDraft() {
    const savedDraft = safeGetStorage('draftPost');
    if (savedDraft && textInput && !state.editingPostId) {
        textInput.value = savedDraft;
        autoResizeTextarea();
        updatePostButtonState();
    }
}

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', restoreDraft);
} else {
    restoreDraft();
}

// --- 8. VISITOR COUNTER ---
const statsRef = doc(db, "site_stats", "global");
onSnapshot(statsRef, (docSnapshot) => {
    if (docSnapshot.exists() && counterElement) {
        const views = Number(docSnapshot.data().views) || 0;
        counterElement.innerText = String(views).padStart(5, '0');
    }
}, (err) => {
    console.warn("Stats listener error:", err);
});

async function trackVisit() {
    try {
        if (sessionStorage.getItem('mikevoidVisitTracked')) return;
        sessionStorage.setItem('mikevoidVisitTracked', '1');
    } catch {
        // Proceed even if sessionStorage is unavailable
    }

    try {
        await updateDoc(statsRef, { views: increment(1) });
    } catch {
        try {
            await setDoc(statsRef, { views: 1 }, { merge: true });
        } catch (err) {
            console.warn("Unable to update visit counter:", err);
        }
    }
}
trackVisit();

// --- 9. AUTH LOGIC ---
onAuthStateChanged(auth, (user) => {
    if (user) {
        state.isAdmin = true;
        document.body.classList.add('admin-mode');
        adminLoginBar?.classList.remove('hidden');
        loginContainer?.classList.add('hidden');
        adminMenu?.classList.remove('hidden');
    } else {
        state.isAdmin = false;
        document.body.classList.remove('admin-mode');
        loginContainer?.classList.remove('hidden');
        adminMenu?.classList.add('hidden');
    }
    setupSubscription();
});

async function attemptAdminLogin() {
    if (!emailInput || !passwordInput) return;
    const email = emailInput.value.trim();
    const pass = passwordInput.value;
    if (!email || !pass) return;

    try {
        if (loginSubmitBtn) loginSubmitBtn.disabled = true;
        await signInWithEmailAndPassword(auth, email, pass);
        showToast("ACCESS GRANTED");
        emailInput.value = "";
        passwordInput.value = "";
    } catch {
        playSound('error');
        if (errorMsg) {
            errorMsg.style.display = 'block';
            setTimeout(() => { errorMsg.style.display = 'none'; }, 2200);
        }
        passwordInput.value = "";
        passwordInput.focus();
    } finally {
        if (loginSubmitBtn) loginSubmitBtn.disabled = false;
    }
}

if (emailInput && passwordInput) {
    emailInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            passwordInput.focus();
        }
    });

    passwordInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            attemptAdminLogin();
        }
    });
}

if (loginSubmitBtn) {
    loginSubmitBtn.addEventListener('click', () => {
        playSound('click');
        attemptAdminLogin();
    });
}

if (loginCloseBtn) {
    loginCloseBtn.addEventListener('click', () => {
        playSound('click');
        adminLoginBar?.classList.add('hidden');
    });
}

if (logoutBtn) {
    logoutBtn.addEventListener('mouseenter', () => {
        if (logoutIcon) logoutIcon.src = 'images/logout-hover.png';
    });
    logoutBtn.addEventListener('mouseleave', () => {
        if (logoutIcon) logoutIcon.src = 'images/logout.png';
    });
    logoutBtn.addEventListener('click', async () => {
        playSound('logout');
        await signOut(auth);
        adminLoginBar?.classList.add('hidden');
        showToast("LOGGED OUT");
    });
}

// --- 10. VIEW TOGGLE LOGIC ---
let currentView = safeGetStorage('viewMode', 'list');

function setView(mode) {
    currentView = mode === 'tile' ? 'tile' : 'list';
    safeSetStorage('viewMode', currentView);

    const isTile = currentView === 'tile';
    feed.classList.toggle('grid-view', isTile);
    document.body.classList.toggle('grid-mode', isTile);
    viewTileBtn?.classList.toggle('active-view', isTile);
    viewListBtn?.classList.toggle('active-view', !isTile);
    viewTileBtn?.setAttribute('aria-pressed', String(isTile));
    viewListBtn?.setAttribute('aria-pressed', String(!isTile));

    if (!isTile) {
        feed.querySelectorAll('.post.is-expanded').forEach((el) => {
            el.classList.remove('is-expanded');
        });
    }

    requestAnimationFrame(refreshAllTruncations);
}

setView(currentView);

viewListBtn?.addEventListener('click', () => {
    playSound('click');
    setView('list');
});

viewTileBtn?.addEventListener('click', () => {
    playSound('click');
    setView('tile');
});

// --- 11. URL, MEDIA PARSING & HELPERS ---
function isSafeUrl(url) {
    if (typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (/^data:image\/(png|jpe?g|gif|webp|avif|bmp);base64,/i.test(trimmed)) return true;
    try {
        const parsed = new URL(trimmed, window.location.origin);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
        return false;
    }
}

function getCleanFilename(url, fallback = "MEDIA") {
    if (!url) return fallback;
    if (url.startsWith('data:image/')) {
        const match = url.match(/^data:image\/([a-z0-9+.-]+);/i);
        const ext = match ? match[1].toUpperCase() : 'IMG';
        return `EMBEDDED_${ext}`;
    }
    try {
        const parsed = new URL(url, window.location.origin);
        const rawSegment = parsed.pathname.split('/').filter(Boolean).pop() || parsed.hostname;
        return decodeURIComponent(rawSegment);
    } catch {
        const stripped = url.split('?')[0].split('#')[0];
        return stripped.split('/').pop() || fallback;
    }
}

function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function parseMediaUrl(rawUrl) {
    const url = (rawUrl || '').trim();
    const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (ytMatch) {
        return {
            kind: 'youtube',
            embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1`,
            thumb: `https://img.youtube.com/vi/${ytMatch[1]}/mqdefault.jpg`,
            label: 'YouTube Video',
            url
        };
    }

    const spMatch = url.match(/open\.spotify\.com\/(track|album|playlist|episode)\/([a-zA-Z0-9]+)/);
    if (spMatch) {
        const spType = spMatch[1].toUpperCase();
        return {
            kind: 'spotify',
            embedUrl: `https://open.spotify.com/embed/${spMatch[1]}/${spMatch[2]}`,
            spType,
            label: `SPOTIFY [ ${spType} ]`,
            url
        };
    }

    const cleanPath = url.split('?')[0].split('#')[0];
    if (/\.(mp4|webm|mov|m4v)$/i.test(cleanPath)) {
        return { kind: 'video-file', label: getCleanFilename(url, 'VIDEO'), url };
    }
    if (/\.(mp3|wav|ogg|m4a|flac)$/i.test(cleanPath)) {
        return { kind: 'audio-file', label: getCleanFilename(url, 'AUDIO'), url };
    }
    return { kind: 'image', label: getCleanFilename(url, 'IMAGE'), url };
}

function isFileDragEvent(e) {
    return Array.from(e.dataTransfer?.types || []).includes('Files');
}

function estimatePayloadBytes(text, items) {
    const textBytes = new Blob([text || '']).size;
    const mediaBytes = items.reduce((sum, item) => sum + (item.url ? item.url.length : 0), 0);
    return textBytes + mediaBytes + 2048;
}

// --- 12. LOCAL IMAGE DROP, BROWSE, PASTE & CLIENT-SIDE COMPRESSION ---
function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
    });
}

function loadImageElement(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Invalid image file'));
        img.src = src;
    });
}

function canvasToDataUrl(canvas, mime, quality) {
    const result = canvas.toDataURL(mime, quality);
    if (mime === 'image/webp' && !result.startsWith('data:image/webp')) {
        return canvas.toDataURL('image/jpeg', quality);
    }
    return result;
}

async function compressImageForFirestore(file, maxTargetChars) {
    // Keep small crisp images (pixel art, icons, small animated GIFs) untouched
    if (file.size <= LOSSLESS_INLINE_LIMIT_BYTES) {
        const rawDataUrl = await readFileAsDataUrl(file);
        if (rawDataUrl.length <= maxTargetChars) {
            return { dataUrl: rawDataUrl, byteSize: file.size, compressed: false };
        }
    }

    // Animated GIFs cannot be re-encoded through canvas without losing animation
    if (file.type === 'image/gif') {
        const rawGif = await readFileAsDataUrl(file);
        if (rawGif.length <= maxTargetChars) {
            return { dataUrl: rawGif, byteSize: file.size, compressed: false };
        }
        throw new Error('GIF_TOO_LARGE');
    }

    const objectUrl = URL.createObjectURL(file);
    try {
        const img = await loadImageElement(objectUrl);
        const dimensionSteps = [1400, 1100, 850, 640];
        const qualitySteps = [0.84, 0.74, 0.62, 0.5];

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        for (const maxDim of dimensionSteps) {
            const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight, 1));
            canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            for (const quality of qualitySteps) {
                const encoded = canvasToDataUrl(canvas, 'image/webp', quality);
                if (encoded.length <= maxTargetChars) {
                    const approxBytes = Math.round((encoded.length * 3) / 4);
                    return { dataUrl: encoded, byteSize: approxBytes, compressed: true };
                }
            }
        }

        throw new Error('IMAGE_TOO_LARGE');
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}

async function handleImageFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const imageFiles = files.filter((f) =>
        (f.type && f.type.startsWith('image/')) ||
        /\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(f.name)
    );

    if (imageFiles.length === 0) {
        playSound('error');
        showToast("IMAGES ONLY (PNG, JPG, GIF, WEBP)");
        return;
    }

    if (imageFiles.length < files.length) {
        showToast("SKIPPED NON-IMAGE FILES");
    }

    for (const file of imageFiles) {
        const itemId = ++mediaItemSeq;
        const previewUrl = URL.createObjectURL(file);
        const entry = {
            id: itemId,
            url: '',
            label: file.name || 'dropped-image.png',
            kind: 'image',
            status: 'OPTIMIZING...',
            previewUrl,
            uploading: true,
            sizeBytes: file.size
        };

        state.mediaStack.push(entry);
        state.pendingUploads++;
        updateMediaStackUI();

        try {
            const usedBytes = estimatePayloadBytes(textInput.value, state.mediaStack.filter((m) => m.id !== itemId));
            const remainingBudget = MAX_FIRESTORE_SAFE_BYTES - usedBytes;

            if (remainingBudget < 45_000) {
                throw new Error('POST_BUDGET_FULL');
            }

            const targetCap = Math.min(380_000, remainingBudget);
            const { dataUrl, byteSize, compressed } = await compressImageForFirestore(file, targetCap);
            entry.url = dataUrl;
            entry.isDataUrl = true;
            entry.uploading = false;
            entry.sizeBytes = byteSize;
            entry.status = compressed ? `${formatBytes(byteSize)} · OPTIMIZED` : formatBytes(byteSize);
            playSound('confirm');
            showToast("IMAGE ATTACHED");
        } catch (err) {
            state.mediaStack = state.mediaStack.filter((m) => m.id !== itemId);
            URL.revokeObjectURL(previewUrl);
            playSound('error');
            if (err.message === 'POST_BUDGET_FULL') {
                showToast("POST SIZE LIMIT REACHED — REMOVE AN IMAGE OR USE URL");
            } else if (err.message === 'GIF_TOO_LARGE') {
                showToast("GIF TOO LARGE FOR FIRESTORE — USE HOSTED URL");
            } else {
                showToast("COULD NOT ATTACH IMAGE");
            }
        } finally {
            state.pendingUploads = Math.max(0, state.pendingUploads - 1);
            updateMediaStackUI();
        }
    }
}

function setupImageDropAndPaste() {
    if (!inputArea || !imageDropZone || !imageFileInput) return;

    let dragDepth = 0;

    // Prevent browser from opening dropped images outside the drop zone in admin mode
    window.addEventListener('dragover', (e) => {
        if (state.isAdmin && isFileDragEvent(e)) {
            e.preventDefault();
        }
    });
    window.addEventListener('drop', (e) => {
        if (state.isAdmin && isFileDragEvent(e) && !inputArea.contains(e.target)) {
            e.preventDefault();
        }
    });

    inputArea.addEventListener('dragenter', (e) => {
        if (!isFileDragEvent(e)) return;
        e.preventDefault();
        dragDepth++;
        inputArea.classList.add('file-drag-over');
        imageDropZone.classList.add('drag-active');
    });

    inputArea.addEventListener('dragover', (e) => {
        if (!isFileDragEvent(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        inputArea.classList.add('file-drag-over');
        imageDropZone.classList.add('drag-active');
    });

    inputArea.addEventListener('dragleave', (e) => {
        if (!isFileDragEvent(e)) return;
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) {
            inputArea.classList.remove('file-drag-over');
            imageDropZone.classList.remove('drag-active');
        }
    });

    inputArea.addEventListener('drop', (e) => {
        if (!isFileDragEvent(e)) return;
        e.preventDefault();
        e.stopPropagation();
        dragDepth = 0;
        inputArea.classList.remove('file-drag-over');
        imageDropZone.classList.remove('drag-active');
        if (e.dataTransfer?.files?.length) {
            handleImageFiles(e.dataTransfer.files);
        }
    });

    // Click or keyboard activation on drop zone opens native file picker
    imageDropZone.addEventListener('click', () => {
        playSound('click');
        imageFileInput.click();
    });

    imageDropZone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            playSound('click');
            imageFileInput.click();
        }
    });

    imageFileInput.addEventListener('change', () => {
        if (imageFileInput.files?.length) {
            handleImageFiles(imageFileInput.files);
            imageFileInput.value = '';
        }
    });

    // Clipboard paste (screenshots / copied images) inside composer
    inputArea.addEventListener('paste', (e) => {
        const items = Array.from(e.clipboardData?.items || []);
        const pastedImages = items
            .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
            .map((item) => item.getAsFile())
            .filter(Boolean);

        if (pastedImages.length > 0) {
            e.preventDefault();
            handleImageFiles(pastedImages);
        }
    });
}
setupImageDropAndPaste();

// --- 13. FEED RENDERING & SUBSCRIPTION ---
function updateActiveFilterBar(rawTerm) {
    if (!activeFilterBar || !activeFilterLabel) return;
    const term = (rawTerm || '').trim();
    if (!term || term.startsWith('/')) {
        activeFilterBar.classList.add('hidden');
        return;
    }
    activeFilterLabel.innerText = term.startsWith('#')
        ? `FILTERING TAG: ${term.toUpperCase()}`
        : `SEARCHING: "${term}"`;
    activeFilterBar.classList.remove('hidden');
}

clearFilterBtn?.addEventListener('click', () => {
    playSound('click');
    searchInput.value = '';
    state.isFeedHidden = false;
    reloadFeed();
    showToast("FILTER CLEARED");
});

function reloadFeed() {
    feed.innerHTML = "";
    const term = (searchInput?.value || '').trim().toLowerCase();
    updateActiveFilterBar(searchInput?.value || '');

    if (state.isFeedHidden) {
        loadMoreBtn?.classList.add('hidden');
        return;
    }

    const sortedPosts = [...state.allPosts].sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0);
    });

    const visiblePosts = sortedPosts.filter((p) => {
        const text = (p.text || '').toLowerCase();
        const tags = Array.isArray(p.tags) ? p.tags : [];

        if (term.startsWith('#')) {
            const tagQuery = term.substring(1).toUpperCase();
            if (!tagQuery) return true;
            return tags.some((t) => String(t).toUpperCase() === tagQuery);
        }
        if (term && !term.startsWith('/')) {
            return text.includes(term) || tags.some((t) => String(t).toLowerCase().includes(term));
        }
        return true;
    });

    if (visiblePosts.length === 0) {
        const noSignal = document.createElement('div');
        noSignal.className = 'no-signal';
        if (state.allPosts.length > 0) {
            noSignal.innerHTML = `
                <span class="blink-text">[ NO DATA FOUND ]</span>
                <span>TRY A DIFFERENT SEARCH TERM OR TAG...</span>
            `;
        } else {
            noSignal.innerHTML = `<span class="blink-text">[ BLOG IS EMPTY ]</span>`;
        }
        feed.appendChild(noSignal);
        loadMoreBtn?.classList.add('hidden');
        return;
    }

    visiblePosts.forEach((post) => addPostToDOM(post));

    const isPermalink = new URLSearchParams(window.location.search).has('id');
    if (!isPermalink && !term && state.hasMorePosts) {
        loadMoreBtn?.classList.remove('hidden');
    } else {
        loadMoreBtn?.classList.add('hidden');
    }
}

function setupSubscription() {
    if (state.unsubscribe) {
        state.unsubscribe();
        state.unsubscribe = null;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const permalinkId = urlParams.get('id');

    if (permalinkId) {
        loadMoreBtn?.classList.add('hidden');

        if (!document.querySelector('.return-btn')) {
            const returnBtn = document.createElement('button');
            returnBtn.type = 'button';
            returnBtn.innerText = "< RETURN TO FEED";
            returnBtn.className = "return-btn";
            returnBtn.addEventListener('click', () => {
                playSound('click');
                window.history.pushState({}, document.title, window.location.pathname);
                setupSubscription();
            });
            feed.parentNode.insertBefore(returnBtn, feed);
        }

        const docRef = doc(db, "posts", permalinkId);
        state.unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                state.allPosts = [{ id: docSnap.id, ...docSnap.data() }];
                state.hasMorePosts = false;
                reloadFeed();
            } else {
                showToast("POST NOT FOUND");
                setTimeout(() => {
                    window.history.pushState({}, document.title, window.location.pathname);
                    setupSubscription();
                }, 1800);
            }
        });
        return;
    }

    document.querySelector('.return-btn')?.remove();

    // Fetch feedLimit + 1 so we accurately know if older posts still exist
    const q = query(
        collection(db, "posts"),
        orderBy("timestamp", "desc"),
        limit(state.feedLimit + 1)
    );

    state.unsubscribe = onSnapshot(q, (snapshot) => {
        const docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        state.hasMorePosts = docs.length > state.feedLimit;
        state.allPosts = state.hasMorePosts ? docs.slice(0, state.feedLimit) : docs;

        if (loadMoreBtn) {
            loadMoreBtn.innerText = "LOAD OLDER DATA...";
            loadMoreBtn.disabled = false;
        }
        reloadFeed();
    }, (err) => {
        console.error("Feed subscription error:", err);
        showToast("FEED CONNECTION ERROR");
    });
}

if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', () => {
        playSound('click');
        loadMoreBtn.disabled = true;
        loadMoreBtn.innerText = "LOADING...";
        state.feedLimit += 10;
        setupSubscription();
    });
}

// --- 14. POST COMPOSER & SEARCH COMMANDS ---
function updatePostButtonState() {
    if (!postBtn) return;

    if (state.pendingUploads > 0) {
        postBtn.disabled = true;
        postBtn.innerText = "OPTIMIZING...";
        return;
    }

    const hasText = (textInput?.value || '').trim().length > 0;
    const hasUrlInput = (imageInput?.value || '').trim().length > 0;
    const hasStack = state.mediaStack.some((item) => Boolean(item.url));

    if (hasText || hasUrlInput || hasStack) {
        postBtn.disabled = false;
        postBtn.innerText = state.editingPostId ? "UPDATE POST" : "POST";
    } else {
        postBtn.disabled = true;
        postBtn.innerText = state.editingPostId ? "UPDATE POST" : "POST";
    }
}

textInput?.addEventListener('input', () => {
    autoResizeTextarea();
    updatePostButtonState();
    if (!state.editingPostId) {
        safeSetStorage('draftPost', textInput.value);
    }
});

textInput?.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !postBtn.disabled) {
        e.preventDefault();
        postBtn.click();
    }
});

imageInput?.addEventListener('input', updatePostButtonState);
imageInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        addMediaBtn?.click();
    }
});

updatePostButtonState();

function handleTypingSound(e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') {
        playSound('type');
    }
}

[searchInput, textInput, imageInput, passwordInput, emailInput].forEach((el) => {
    el?.addEventListener('keydown', handleTypingSound);
});

tagToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
        playSound('click');
        const tag = toggle.dataset.tag;
        if (state.selectedTags.includes(tag)) {
            state.selectedTags = state.selectedTags.filter((t) => t !== tag);
            toggle.classList.remove('selected');
            toggle.setAttribute('aria-pressed', 'false');
        } else {
            state.selectedTags.push(tag);
            toggle.classList.add('selected');
            toggle.setAttribute('aria-pressed', 'true');
        }
    });
});

// Search & Terminal Slash Commands
let lastCommandRunAt = 0;

searchInput?.addEventListener('input', (e) => {
    const val = e.target.value;
    const trimmed = val.trim().toLowerCase();

    if (trimmed.startsWith('/')) {
        const now = Date.now();
        const isKnownCmd = trimmed === '/login' || trimmed === '/help' || trimmed === '/clear';

        if (isKnownCmd && now - lastCommandRunAt > 250) {
            lastCommandRunAt = now;

            if (trimmed === '/login') {
                if (adminLoginBar?.classList.contains('hidden')) {
                    adminLoginBar.classList.remove('hidden');
                    emailInput?.focus();
                    showToast("LOGIN TERMINAL OPEN");
                } else {
                    adminLoginBar?.classList.add('hidden');
                    showToast("LOGIN TERMINAL CLOSED");
                }
            } else if (trimmed === '/help') {
                showToast("CMDS: /login, /clear, #tag");
            } else if (trimmed === '/clear') {
                state.isFeedHidden = !state.isFeedHidden;
                reloadFeed();
                showToast(state.isFeedHidden ? "FEED CLEARED" : "FEED RESTORED");
            }

            searchInput.value = '';
        }
        return;
    }

    if (state.isFeedHidden) state.isFeedHidden = false;
    reloadFeed();
});

// Formatting Bar
function insertTag(tagStart, tagEnd) {
    if (!textInput) return;
    playSound('click');
    const start = textInput.selectionStart;
    const end = textInput.selectionEnd;
    const text = textInput.value;
    textInput.value = text.substring(0, start) + tagStart + text.substring(start, end) + tagEnd + text.substring(end);
    textInput.focus();
    textInput.selectionStart = start + tagStart.length;
    textInput.selectionEnd = end + tagStart.length;
    autoResizeTextarea();
    updatePostButtonState();
    if (!state.editingPostId) {
        safeSetStorage('draftPost', textInput.value);
    }
}

fmtBold?.addEventListener('click', () => insertTag("**", "**"));
fmtItalic?.addEventListener('click', () => insertTag("*", "*"));
fmtSpoiler?.addEventListener('click', () => insertTag("||", "||"));
fmtHeader?.addEventListener('click', () => insertTag("### ", ""));
fmtQuote?.addEventListener('click', () => insertTag("> ", ""));
fmtCode?.addEventListener('click', () => insertTag("`", "`"));
fmtList?.addEventListener('click', () => insertTag("- ", ""));
fmtLink?.addEventListener('click', () => {
    const url = prompt("Enter URL:");
    if (url && isSafeUrl(url)) {
        insertTag("[", `](${url.trim()})`);
    } else if (url) {
        showToast("INVALID URL");
    }
});

toggleToolsBtn?.addEventListener('click', () => {
    playSound('click');
    const hidden = extraToolsDiv.classList.toggle('hidden');
    toggleToolsBtn.innerText = hidden ? "..." : "<";
    toggleToolsBtn.setAttribute('aria-expanded', String(!hidden));
});

// Media Stack UI
function updateMediaStackUI() {
    if (!mediaStackDiv) return;
    mediaStackDiv.innerHTML = "";

    state.mediaStack.forEach((item, index) => {
        const chip = document.createElement('div');
        chip.className = item.uploading ? 'media-chip chip-uploading' : 'media-chip';

        const thumbSrc = item.previewUrl || (item.kind === 'image' ? item.url : '');
        if (thumbSrc) {
            const thumb = document.createElement('img');
            thumb.className = 'chip-thumb click-to-zoom';
            thumb.src = thumbSrc;
            thumb.alt = item.label || 'Attached image';
            thumb.addEventListener('click', () => {
                playSound('click');
                openLightbox([thumbSrc], 0);
            });
            chip.appendChild(thumb);
        } else {
            const badge = document.createElement('span');
            badge.className = 'chip-badge';
            badge.innerText = item.kind === 'spotify' || item.kind === 'audio-file' ? '♫' : '▶';
            chip.appendChild(badge);
        }

        const meta = document.createElement('div');
        meta.className = 'chip-meta';

        const textSpan = document.createElement('span');
        textSpan.className = 'chip-text';
        textSpan.innerText = item.label || getCleanFilename(item.url);
        textSpan.title = item.isDataUrl ? item.label : (item.url || item.label);
        meta.appendChild(textSpan);

        if (item.status) {
            const statusSpan = document.createElement('span');
            statusSpan.className = 'chip-status';
            statusSpan.innerText = item.status;
            meta.appendChild(statusSpan);
        }

        chip.appendChild(meta);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'chip-remove';
        removeBtn.innerText = 'X';
        removeBtn.setAttribute('aria-label', `Remove ${item.label || 'media'}`);
        removeBtn.addEventListener('click', () => {
            playSound('delete');
            const [removed] = state.mediaStack.splice(index, 1);
            if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
            updateMediaStackUI();
        });
        chip.appendChild(removeBtn);

        mediaStackDiv.appendChild(chip);
    });

    updatePostButtonState();
}

function addUrlToMediaStack(rawUrl) {
    const url = rawUrl.trim();
    if (!url) return false;
    if (!isSafeUrl(url)) {
        playSound('error');
        showToast("INVALID MEDIA URL");
        return false;
    }

    const parsed = parseMediaUrl(url);
    state.mediaStack.push({
        id: ++mediaItemSeq,
        url,
        label: parsed.label,
        kind: parsed.kind,
        status: parsed.kind === 'image' ? 'URL' : parsed.kind.toUpperCase()
    });
    return true;
}

addMediaBtn?.addEventListener('click', () => {
    const url = imageInput.value.trim();
    if (!url) return;
    if (addUrlToMediaStack(url)) {
        playSound('confirm');
        imageInput.value = "";
        updateMediaStackUI();
    }
});

postBtn?.addEventListener('click', async () => {
    if (!auth.currentUser) return showToast("LOGIN REQUIRED");
    if (state.pendingUploads > 0) return showToast("WAIT FOR IMAGES");

    const text = textInput.value;
    const currentInput = imageInput.value.trim();
    if (currentInput) {
        if (!addUrlToMediaStack(currentInput)) return;
        imageInput.value = '';
    }

    const finalImages = state.mediaStack.map((item) => item.url).filter(Boolean);
    if (text.trim() === "" && finalImages.length === 0) return;

    if (estimatePayloadBytes(text, state.mediaStack) > 950_000) {
        playSound('error');
        showToast("POST EXCEEDS 1MB LIMIT — REMOVE AN IMAGE");
        return;
    }

    postBtn.disabled = true;
    postBtn.innerText = "SENDING...";

    try {
        if (state.editingPostId) {
            await updateDoc(doc(db, "posts", state.editingPostId), {
                text,
                images: finalImages,
                tags: [...state.selectedTags],
                editedTimestamp: serverTimestamp()
            });
            showToast("POST UPDATED");
            playSound('edit');
            resetForm();
        } else {
            await addDoc(collection(db, "posts"), {
                text,
                images: finalImages,
                tags: [...state.selectedTags],
                timestamp: serverTimestamp(),
                actualTimestamp: serverTimestamp(),
                pinned: false
            });
            showToast("POST SUCCESSFUL");
            playSound('success');
            resetForm();
        }
    } catch (e) {
        console.error("Post save error:", e);
        showToast("ERROR SAVING POST");
        playSound('error');
    } finally {
        updatePostButtonState();
    }
});

cancelBtn?.addEventListener('click', () => {
    playSound('click');
    resetForm();
});

function resetForm() {
    state.mediaStack.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    state.mediaStack = [];
    state.selectedTags = [];
    const wasEditing = Boolean(state.editingPostId);
    state.editingPostId = null;

    if (textInput) {
        textInput.value = '';
        textInput.style.height = 'auto';
    }
    if (imageInput) imageInput.value = '';
    cancelBtn?.classList.add('hidden');

    tagToggles.forEach((t) => {
        t.classList.remove('selected');
        t.setAttribute('aria-pressed', 'false');
    });

    updateMediaStackUI();
    if (!wasEditing) {
        safeRemoveStorage('draftPost');
    } else {
        restoreDraft();
    }
}

// --- 15. DELETE CONFIRMATION, TOASTS & TIMESTAMPS ---
function triggerDelete(id) {
    playSound('confirm');
    state.idToDelete = id;
    confirmModal?.classList.remove('hidden');
}

confirmYes?.addEventListener('click', async () => {
    if (!state.idToDelete) return;
    try {
        playSound('delete');
        await deleteDoc(doc(db, "posts", state.idToDelete));
        showToast("ENTRY DELETED");
    } catch (err) {
        console.error("Delete failed:", err);
        playSound('error');
        showToast("DELETE FAILED");
    } finally {
        state.idToDelete = null;
        confirmModal?.classList.add('hidden');
    }
});

confirmNo?.addEventListener('click', () => {
    playSound('click');
    state.idToDelete = null;
    confirmModal?.classList.add('hidden');
});

confirmModal?.addEventListener('click', (e) => {
    if (e.target === confirmModal) {
        state.idToDelete = null;
        confirmModal.classList.add('hidden');
    }
});

function showToast(message) {
    if (!toastContainer) return;
    playSound('toast');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerText = `[ SYSTEM: ${message} ]`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('toast-leaving');
        setTimeout(() => toast.remove(), 260);
    }, 3000);
}

function timeAgo(date) {
    if (!date) return "";
    const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} ${minutes === 1 ? 'min' : 'mins'} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
    const days = Math.floor(hours / 24);
    if (days >= 365) {
        const years = Math.floor(days / 365);
        return `${years} ${years === 1 ? 'year' : 'years'} ago`;
    }
    if (days >= 30) {
        const months = Math.floor(days / 30);
        return `${months} ${months === 1 ? 'month' : 'months'} ago`;
    }
    return `${days} ${days === 1 ? 'day' : 'days'} ago`;
}

setInterval(() => {
    document.querySelectorAll('.timestamp-wrapper[data-mode="relative"]').forEach((wrapper) => {
        const mainSpan = wrapper.querySelector('.main-ts');
        const editSpan = wrapper.querySelector('.edited-ts');
        if (mainSpan?.dataset.ts) {
            mainSpan.innerText = timeAgo(new Date(Number(mainSpan.dataset.ts)));
        }
        if (editSpan?.dataset.editTs) {
            editSpan.innerText = `(edited ${timeAgo(new Date(Number(editSpan.dataset.editTs)))})`;
        }
    });
}, 60000);

// --- 16. POST REORDER DRAG-AND-DROP ---
function handlePostDragStart(e) {
    const postEl = this.closest('.post');
    if (!postEl) return;

    state.draggedPostEl = postEl;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', postEl.dataset.id || '');

    const rect = postEl.getBoundingClientRect();
    if (e.dataTransfer.setDragImage) {
        e.dataTransfer.setDragImage(postEl, e.clientX - rect.left, e.clientY - rect.top);
    }
    postEl.classList.add('dragging');
}

function handlePostDragEnd() {
    document.querySelectorAll('.post.dragging, .post.drag-over').forEach((el) => {
        el.classList.remove('dragging', 'drag-over');
    });
    state.draggedPostEl = null;
}

function handlePostDragOver(e) {
    if (!state.draggedPostEl || isFileDragEvent(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    this.classList.add('drag-over');
}

function handlePostDragLeave() {
    this.classList.remove('drag-over');
}

async function handlePostDrop(e) {
    if (!state.draggedPostEl || isFileDragEvent(e)) return;
    e.preventDefault();
    e.stopPropagation();

    const dragged = state.draggedPostEl;
    this.classList.remove('drag-over');
    dragged.classList.remove('dragging');
    state.draggedPostEl = null;

    if (dragged === this) return;

    const id1 = dragged.dataset.id;
    const id2 = this.dataset.id;
    const post1 = state.allPosts.find((p) => p.id === id1);
    const post2 = state.allPosts.find((p) => p.id === id2);

    if (!post1 || !post2) return;
    if (post1.pinned || post2.pinned) {
        showToast("PINNED POSTS LOCKED");
        return;
    }

    showToast("SWAPPING ORDER...");
    const sortTs1 = post1.timestamp;
    const sortTs2 = post2.timestamp;
    const realTs1 = post1.actualTimestamp || post1.timestamp;
    const realTs2 = post2.actualTimestamp || post2.timestamp;

    try {
        await Promise.all([
            updateDoc(doc(db, "posts", id1), { timestamp: sortTs2, actualTimestamp: realTs1 }),
            updateDoc(doc(db, "posts", id2), { timestamp: sortTs1, actualTimestamp: realTs2 })
        ]);
        playSound('swap');
    } catch (err) {
        console.error("Swap error:", err);
        playSound('error');
        showToast("SWAP FAILED");
    }
}

// --- 17. PDF LAZY LOADER & CLIPBOARD HELPER ---
let html2pdfLoader = null;

function ensureHtml2Pdf() {
    if (typeof window.html2pdf === 'function') return Promise.resolve(window.html2pdf);
    if (!html2pdfLoader) {
        html2pdfLoader = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
            script.onload = () => resolve(window.html2pdf);
            script.onerror = () => {
                html2pdfLoader = null;
                reject(new Error('Failed to load PDF generator'));
            };
            document.head.appendChild(script);
        });
    }
    return html2pdfLoader;
}

async function copyTextToClipboard(text) {
    if (navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // Fall through to execCommand fallback
        }
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
        ok = document.execCommand('copy');
    } catch {
        ok = false;
    }
    ta.remove();
    return ok;
}

// --- 18. POST DOM BUILDER ---
function createBrokenMediaFallback(url, labelText) {
    const box = document.createElement('div');
    box.className = 'media-fallback';

    const title = document.createElement('div');
    title.className = 'media-fallback-title';
    title.innerText = labelText || '[ SIGNAL LOST // MEDIA UNAVAILABLE ]';
    box.appendChild(title);

    if (url && !url.startsWith('data:')) {
        const link = document.createElement('a');
        link.className = 'media-fallback-link';
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.innerText = `[ SOURCE: ${getCleanFilename(url, 'OPEN LINK')} ]`;
        box.appendChild(link);
    }

    return box;
}

function toggleSearchTag(tag) {
    playSound('click');
    const currentVal = (searchInput?.value || '').trim().toLowerCase();
    const targetVal = `#${String(tag).toLowerCase()}`;

    if (currentVal === targetVal) {
        searchInput.value = '';
        showToast("FILTER CLEARED");
    } else {
        searchInput.value = `#${tag}`;
    }
    reloadFeed();
}

const LIST_COLLAPSED_HEIGHT = 240;
const LIST_TRUNCATE_THRESHOLD = 300;
const TILE_COLLAPSED_HEIGHT = 135;
const TILE_TRUNCATE_THRESHOLD = 175;

function evaluatePostTruncation(postDiv) {
    const textContainer = postDiv.querySelector('.post-text-container');
    const expandRow = postDiv.querySelector('.expand-row');
    const expandBtn = postDiv.querySelector('.expand-btn');
    const tileFocusBtn = postDiv.querySelector('.tile-focus-btn');
    if (!textContainer || !expandRow || !expandBtn) return;

    const isPermalink = new URLSearchParams(window.location.search).has('id');
    const isTileView = currentView === 'tile' && window.innerWidth > 768;
    const isExpanded = postDiv.dataset.expanded === 'true';
    const isTileCard = isTileView && !postDiv.classList.contains('is-pinned') && !postDiv.classList.contains('is-expanded');

    // Measure true natural height cleanly
    const prevTransition = textContainer.style.transition;
    textContainer.style.transition = 'none';
    textContainer.classList.remove('truncated');
    textContainer.style.maxHeight = '';
    const fullHeight = textContainer.scrollHeight;

    const collapsedHeight = isTileCard ? TILE_COLLAPSED_HEIGHT : LIST_COLLAPSED_HEIGHT;
    const threshold = isTileCard ? TILE_TRUNCATE_THRESHOLD : LIST_TRUNCATE_THRESHOLD;
    const needsFold = !isPermalink && fullHeight > threshold;
    const wordCount = Number(postDiv.dataset.wordCount) || 0;

    if (!needsFold) {
        expandRow.classList.add('hidden');
        textContainer.classList.remove('truncated');
        textContainer.style.maxHeight = '';
    } else {
        expandRow.classList.remove('hidden');
        if (isExpanded) {
            textContainer.classList.remove('truncated');
            textContainer.style.maxHeight = '';
            expandBtn.innerText = '- COLLAPSE';
            expandBtn.setAttribute('aria-expanded', 'true');
        } else {
            textContainer.classList.add('truncated');
            textContainer.style.maxHeight = `${collapsedHeight}px`;
            expandBtn.innerText = !isTileCard && wordCount >= 30
                ? `+ READ MORE (${wordCount} WORDS)`
                : '+ READ MORE';
            expandBtn.setAttribute('aria-expanded', 'false');
        }
    }

    // Restore smooth transition on next frame
    void textContainer.offsetHeight;
    textContainer.style.transition = prevTransition;

    if (tileFocusBtn) {
        const isSpotlight = postDiv.classList.contains('is-expanded');
        const hasMedia = postDiv.dataset.hasMedia === 'true';
        const showTileFocus = isTileView && !postDiv.classList.contains('is-pinned') && (isSpotlight || (!needsFold && hasMedia));
        tileFocusBtn.classList.toggle('hidden', !showTileFocus);
        tileFocusBtn.innerText = isSpotlight ? '- CLOSE' : '+ OPEN';
        tileFocusBtn.setAttribute('aria-expanded', String(isSpotlight));
    }
}

function togglePostExpansion(postDiv) {
    const textContainer = postDiv.querySelector('.post-text-container');
    if (!textContainer) return;

    playSound('click');
    const isTileView = currentView === 'tile' && window.innerWidth > 768 && !postDiv.classList.contains('is-pinned');
    const currentlyExpanded = postDiv.dataset.expanded === 'true' || postDiv.classList.contains('is-expanded');

    if (!currentlyExpanded) {
        const startHeight = textContainer.getBoundingClientRect().height;
        postDiv.dataset.expanded = 'true';
        if (isTileView) {
            postDiv.classList.add('is-expanded');
        }

        textContainer.classList.remove('truncated');
        textContainer.style.maxHeight = `${startHeight}px`;
        void textContainer.offsetHeight;
        const targetHeight = textContainer.scrollHeight;
        textContainer.style.maxHeight = `${targetHeight}px`;

        const expandBtn = postDiv.querySelector('.expand-btn');
        if (expandBtn) {
            expandBtn.innerText = '- COLLAPSE';
            expandBtn.setAttribute('aria-expanded', 'true');
        }
        const tileFocusBtn = postDiv.querySelector('.tile-focus-btn');
        if (tileFocusBtn) {
            tileFocusBtn.innerText = '- CLOSE';
            tileFocusBtn.setAttribute('aria-expanded', 'true');
        }

        setTimeout(() => {
            if (postDiv.dataset.expanded === 'true') {
                textContainer.style.maxHeight = '';
                evaluatePostTruncation(postDiv);
            }
        }, 300);

        if (isTileView) {
            requestAnimationFrame(() => {
                postDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
        }
    } else {
        const startHeight = textContainer.getBoundingClientRect().height;
        postDiv.dataset.expanded = 'false';
        postDiv.classList.remove('is-expanded');

        const targetHeight = isTileView ? TILE_COLLAPSED_HEIGHT : LIST_COLLAPSED_HEIGHT;
        const threshold = isTileView ? TILE_TRUNCATE_THRESHOLD : LIST_TRUNCATE_THRESHOLD;
        const postCollapseHeight = textContainer.scrollHeight;

        if (postCollapseHeight > threshold) {
            textContainer.style.maxHeight = `${Math.max(startHeight, targetHeight)}px`;
            void textContainer.offsetHeight;
            textContainer.classList.add('truncated');
            textContainer.style.maxHeight = `${targetHeight}px`;
            setTimeout(() => evaluatePostTruncation(postDiv), 290);
        } else {
            evaluatePostTruncation(postDiv);
        }

        const rect = postDiv.getBoundingClientRect();
        if (rect.top < 16) {
            postDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }
}

function refreshAllTruncations() {
    feed.querySelectorAll('.post').forEach((postDiv) => evaluatePostTruncation(postDiv));
}

document.fonts?.ready.then(() => {
    refreshAllTruncations();
});

let resizeTruncationTimer = null;
window.addEventListener('resize', () => {
    clearTimeout(resizeTruncationTimer);
    resizeTruncationTimer = setTimeout(refreshAllTruncations, 150);
});

function addPostToDOM(post) {
    const id = post.id;
    const postDiv = document.createElement('article');
    postDiv.classList.add('post');
    if (post.pinned) postDiv.classList.add('is-pinned');
    postDiv.dataset.id = id;
    postDiv.dataset.expanded = 'false';

    if (state.isAdmin) {
        postDiv.addEventListener('dragover', handlePostDragOver);
        postDiv.addEventListener('dragleave', handlePostDragLeave);
        postDiv.addEventListener('drop', handlePostDrop);
    }

    // Header row (compact tile avatar + timestamp + drag/pin controls)
    const headerRow = document.createElement('div');
    headerRow.className = 'post-header';

    const headerLeft = document.createElement('div');
    headerLeft.className = 'post-header-left';

    const tileAvatar = document.createElement('img');
    tileAvatar.src = 'images/plxeyes.png';
    tileAvatar.alt = '';
    tileAvatar.className = 'tile-avatar';
    tileAvatar.draggable = false;
    headerLeft.appendChild(tileAvatar);

    const rawDate = post.actualTimestamp || post.timestamp;
    const postDate = rawDate?.toDate ? rawDate.toDate() : new Date();
    const editDate = post.editedTimestamp?.toDate ? post.editedTimestamp.toDate() : null;

    const tsWrapper = document.createElement('div');
    tsWrapper.className = 'timestamp-wrapper';
    tsWrapper.dataset.mode = 'relative';
    tsWrapper.title = 'Toggle precise time';

    function renderTimestamp(mode) {
        tsWrapper.dataset.mode = mode;
        tsWrapper.innerHTML = '';

        const mainSpan = document.createElement('span');
        mainSpan.className = 'main-ts';
        mainSpan.dataset.ts = String(postDate.getTime());
        mainSpan.innerText = mode === 'exact' ? postDate.toLocaleString() : timeAgo(postDate);
        tsWrapper.appendChild(mainSpan);

        if (editDate) {
            const editSpan = document.createElement('span');
            editSpan.className = 'edited-ts';
            editSpan.dataset.editTs = String(editDate.getTime());
            editSpan.innerText = mode === 'exact'
                ? `(edited ${editDate.toLocaleString()})`
                : `(edited ${timeAgo(editDate)})`;
            tsWrapper.appendChild(editSpan);
        }
    }
    renderTimestamp('relative');

    tsWrapper.addEventListener('click', () => {
        playSound('click');
        renderTimestamp(tsWrapper.dataset.mode === 'relative' ? 'exact' : 'relative');
    });

    headerLeft.appendChild(tsWrapper);
    headerRow.appendChild(headerLeft);

    const controlsDiv = document.createElement('div');
    controlsDiv.className = 'post-controls';

    if (state.isAdmin && !post.pinned) {
        const handleImg = document.createElement('img');
        handleImg.src = 'images/drag-handle.png';
        handleImg.alt = 'Drag to reorder post';
        handleImg.title = 'Drag to reorder';
        handleImg.className = 'drag-handle';
        handleImg.draggable = true;
        handleImg.addEventListener('dragstart', handlePostDragStart);
        handleImg.addEventListener('dragend', handlePostDragEnd);
        controlsDiv.appendChild(handleImg);
    }

    if (state.isAdmin || post.pinned) {
        const pinImg = document.createElement('img');
        pinImg.src = 'images/pin.png';
        pinImg.alt = post.pinned ? 'Pinned post' : 'Pin post';
        pinImg.title = post.pinned ? 'Pinned' : 'Pin post';
        pinImg.className = post.pinned ? 'pin-icon active' : 'pin-icon';
        pinImg.draggable = false;
        if (state.isAdmin) {
            pinImg.addEventListener('click', async () => {
                playSound('pin');
                const newStatus = !post.pinned;
                if (newStatus) {
                    const existingPin = state.allPosts.find((p) => p.pinned && p.id !== id);
                    if (existingPin) {
                        await updateDoc(doc(db, "posts", existingPin.id), { pinned: false });
                    }
                }
                await updateDoc(doc(db, "posts", id), { pinned: newStatus });
                showToast(newStatus ? "POST PINNED" : "POST UNPINNED");
            });
        }
        controlsDiv.appendChild(pinImg);
    }

    if (controlsDiv.childNodes.length > 0) {
        headerRow.appendChild(controlsDiv);
    }
    postDiv.appendChild(headerRow);

    // Tags
    if (Array.isArray(post.tags) && post.tags.length > 0) {
        const tagsDiv = document.createElement('div');
        tagsDiv.className = 'post-tags';
        post.tags.forEach((tag) => {
            const tagBtn = document.createElement('button');
            tagBtn.type = 'button';
            tagBtn.className = 'post-tag';
            tagBtn.innerText = String(tag);
            tagBtn.addEventListener('click', () => toggleSearchTag(tag));
            tagsDiv.appendChild(tagBtn);
        });
        postDiv.appendChild(tagsDiv);
    }

    // Body wrapper keeps footer anchored cleanly to bottom of tiles
    const bodyWrap = document.createElement('div');
    bodyWrap.className = 'post-body-wrap';

    // Body content (avatar + markdown)
    const contentDiv = document.createElement('div');
    contentDiv.className = 'post-content';

    const avatarImg = document.createElement('img');
    avatarImg.src = 'images/plxeyes.png';
    avatarImg.alt = 'Avatar';
    avatarImg.className = 'avatar-icon';
    avatarImg.draggable = false;
    contentDiv.appendChild(avatarImg);

    const textContainer = document.createElement('div');
    textContainer.className = 'post-text-container';

    const textDiv = document.createElement('div');
    textDiv.className = 'post-text markdown-body';

    const rawText = String(post.text || '');
    const wordCount = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;
    postDiv.dataset.wordCount = String(wordCount);

    const withSpoilers = rawText
        .split(/(```[\s\S]*?```|`[^`\n]+`)/g)
        .map((segment, idx) => (idx % 2 === 1
            ? segment
            : segment.replace(/\|\|([\s\S]+?)\|\|/g, '<span class="spoiler" tabindex="0" role="button">$1</span>')))
        .join('');
    const parsedHtml = window.marked ? window.marked.parse(withSpoilers, { breaks: true, gfm: true }) : withSpoilers;
    const safeHtml = window.DOMPurify
        ? window.DOMPurify.sanitize(parsedHtml, { ADD_ATTR: ['tabindex', 'role'] })
        : parsedHtml;

    textDiv.innerHTML = safeHtml;
    textDiv.querySelectorAll('.spoiler').forEach((sp) => {
        sp.addEventListener('click', () => sp.classList.toggle('revealed'));
        sp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                sp.classList.toggle('revealed');
            }
        });
    });

    textDiv.querySelectorAll('a').forEach((anchor) => {
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
    });

    textContainer.appendChild(textDiv);
    contentDiv.appendChild(textContainer);
    bodyWrap.appendChild(contentDiv);

    // Truncation Fold Bar (evaluated dynamically for List vs Tile view)
    const expandRow = document.createElement('div');
    expandRow.className = 'expand-row hidden';
    const expandBtn = document.createElement('button');
    expandBtn.type = 'button';
    expandBtn.className = 'expand-btn';
    expandBtn.innerText = '+ READ MORE';
    expandBtn.setAttribute('aria-expanded', 'false');
    expandBtn.addEventListener('click', () => togglePostExpansion(postDiv));
    expandRow.appendChild(expandBtn);
    bodyWrap.appendChild(expandRow);

    // Media attachments
    let contentList = [];
    if (Array.isArray(post.images)) {
        contentList = post.images;
    } else if (post.image) {
        contentList = [post.image];
    }
    contentList = contentList.filter((u) => typeof u === 'string' && isSafeUrl(u));
    postDiv.dataset.hasMedia = String(contentList.length > 0);

    if (contentList.length > 0) {
        const parsedItems = contentList.map(parseMediaUrl);
        const visualItems = parsedItems.filter((m) => m.kind === 'image');
        const mediaWrapper = document.createElement('div');
        mediaWrapper.className = contentList.length > 1 ? 'media-gallery' : 'media-single';

        if (visualItems.length > 0) {
            mediaWrapper.dataset.visualCount = String(visualItems.length);
        }
        if (contentList.length > 1 && visualItems.length >= 3 && visualItems.length % 2 === 1) {
            mediaWrapper.dataset.oddVisual = 'true';
        }

        const galleryUrls = [];

        parsedItems.forEach((media) => {
            const itemDiv = document.createElement('div');

            if (media.kind === 'image') {
                itemDiv.className = 'media-item media-visual';
                const img = document.createElement('img');
                img.src = media.url;
                img.alt = media.label || 'Post image';
                img.className = 'post-image click-to-zoom';
                img.loading = 'lazy';

                const galleryIdx = galleryUrls.length;
                galleryUrls.push(media.url);

                img.addEventListener('click', () => {
                    playSound('click');
                    openLightbox(galleryUrls, galleryIdx);
                });

                img.addEventListener('error', () => {
                    itemDiv.classList.remove('media-visual');
                    itemDiv.classList.add('media-action-item');
                    itemDiv.innerHTML = '';
                    itemDiv.appendChild(createBrokenMediaFallback(media.url, '[ SIGNAL LOST // IMAGE UNAVAILABLE ]'));
                }, { once: true });

                itemDiv.appendChild(img);
            } else {
                itemDiv.className = 'media-item media-action-item';
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'retro-btn';
                btn.dataset.info = media.label;

                if (media.kind === 'youtube') {
                    btn.dataset.thumb = media.thumb;
                    btn.innerText = '▶ WATCH VIDEO';
                    btn.addEventListener('click', () => launchMedia(media.embedUrl, 'video', media.url));
                } else if (media.kind === 'spotify') {
                    btn.innerText = `♫ PLAY ${media.spType}`;
                    btn.addEventListener('click', () => launchMedia(media.embedUrl, 'audio', media.url));
                } else if (media.kind === 'video-file') {
                    btn.innerText = '▶ WATCH CLIP';
                    btn.addEventListener('click', () => launchMedia(media.url, 'video-file', media.url));
                } else if (media.kind === 'audio-file') {
                    btn.innerText = '♫ PLAY AUDIO';
                    btn.addEventListener('click', () => launchMedia(media.url, 'audio-file', media.url));
                }

                itemDiv.appendChild(btn);
            }

            mediaWrapper.appendChild(itemDiv);
        });

        bodyWrap.appendChild(mediaWrapper);
    }

    postDiv.appendChild(bodyWrap);

    // Footer (LINK, PDF, and Tile Spotlight OPEN/CLOSE)
    const footerDiv = document.createElement('div');
    footerDiv.className = 'post-footer';

    const linkBtn = document.createElement('button');
    linkBtn.type = 'button';
    linkBtn.className = 'permalink-btn';
    linkBtn.title = 'Copy permalink';
    linkBtn.innerText = 'LINK';
    linkBtn.addEventListener('click', async () => {
        playSound('click');
        const url = `${window.location.origin}${window.location.pathname}?id=${encodeURIComponent(id)}`;
        const ok = await copyTextToClipboard(url);
        showToast(ok ? "LINK COPIED" : "COPY FAILED");
    });
    footerDiv.appendChild(linkBtn);

    const pdfBtn = document.createElement('button');
    pdfBtn.type = 'button';
    pdfBtn.className = 'pdf-btn';
    pdfBtn.title = 'Save post as PDF';
    pdfBtn.innerText = 'PDF';
    pdfBtn.addEventListener('click', async () => {
        playSound('click');
        pdfBtn.disabled = true;
        pdfBtn.innerText = 'SAVING...';

        try {
            const html2pdfFn = await ensureHtml2Pdf();
            const cleanHTML = textDiv.innerHTML.replace(/<span class="spoiler"[^>]*>([\s\S]*?)<\/span>/g, '$1');
            const tagsLine = Array.isArray(post.tags) && post.tags.length > 0
                ? `<div style="margin-top:6px;font-size:12px;color:#555;font-family:'Courier New',monospace;">TAGS: ${post.tags.join(', ')}</div>`
                : '';

            const htmlString = `
                <div style="width:100%;max-width:800px;padding:40px;font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;line-height:1.6;box-sizing:border-box;">
                    <div style="border-bottom:2px solid #000;padding-bottom:10px;margin-bottom:28px;">
                        <h1 style="margin:0;font-size:26px;text-transform:uppercase;font-family:'Courier New',Courier,monospace;">MIKEVOID // ARCHIVE</h1>
                        <span style="color:#555;font-size:13px;font-weight:bold;font-family:'Courier New',Courier,monospace;">LOGGED: ${postDate.toLocaleString()}</span>
                        ${tagsLine}
                    </div>
                    <div style="font-size:14px;word-wrap:break-word;">${cleanHTML}</div>
                </div>
            `;

            await html2pdfFn().set({
                margin: 15,
                filename: `mikevoid-post-${id}.pdf`,
                pagebreak: { mode: ['css', 'legacy'] },
                html2canvas: { scale: 2, scrollY: 0, windowY: 0 },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            }).from(htmlString).save();

            pdfBtn.innerText = 'PDF';
        } catch (err) {
            console.error("PDF Export Error:", err);
            pdfBtn.innerText = 'ERROR';
            setTimeout(() => { pdfBtn.innerText = 'PDF'; }, 2000);
        } finally {
            pdfBtn.disabled = false;
        }
    });
    footerDiv.appendChild(pdfBtn);

    const tileFocusBtn = document.createElement('button');
    tileFocusBtn.type = 'button';
    tileFocusBtn.className = 'tile-focus-btn hidden';
    tileFocusBtn.title = 'Expand or collapse tile';
    tileFocusBtn.innerText = '+ OPEN';
    tileFocusBtn.setAttribute('aria-expanded', 'false');
    tileFocusBtn.addEventListener('click', () => togglePostExpansion(postDiv));
    footerDiv.appendChild(tileFocusBtn);

    postDiv.appendChild(footerDiv);

    // Admin Edit/Delete buttons
    const adminBtns = document.createElement('div');
    adminBtns.className = 'admin-buttons';
    if (state.isAdmin) {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.innerText = 'EDIT';
        editBtn.addEventListener('click', () => {
            playSound('click');
            startEdit(post);
        });
        adminBtns.appendChild(editBtn);

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'admin-delete-btn';
        deleteBtn.innerText = 'DELETE';
        deleteBtn.addEventListener('click', () => triggerDelete(id));
        adminBtns.appendChild(deleteBtn);
    }
    postDiv.appendChild(adminBtns);

    feed.appendChild(postDiv);
    evaluatePostTruncation(postDiv);
}

function startEdit(post) {
    state.editingPostId = post.id;
    textInput.value = post.text || '';

    state.mediaStack.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });

    const existingUrls = Array.isArray(post.images)
        ? [...post.images]
        : (post.image ? [post.image] : []);

    state.mediaStack = existingUrls.map((url) => {
        const parsed = parseMediaUrl(url);
        return {
            id: ++mediaItemSeq,
            url,
            label: parsed.label,
            kind: parsed.kind,
            isDataUrl: url.startsWith('data:'),
            status: url.startsWith('data:') ? 'EMBEDDED' : (parsed.kind === 'image' ? 'URL' : parsed.kind.toUpperCase())
        };
    });

    imageInput.value = '';
    state.selectedTags = Array.isArray(post.tags) ? [...post.tags] : [];

    tagToggles.forEach((t) => {
        const selected = state.selectedTags.includes(t.dataset.tag);
        t.classList.toggle('selected', selected);
        t.setAttribute('aria-pressed', String(selected));
    });

    cancelBtn?.classList.remove('hidden');
    autoResizeTextarea();
    updateMediaStackUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    textInput.focus();
}

// --- 19. LIGHTBOX GALLERY (KEYBOARD + TOUCH SWIPE) ---
function updateLightboxView() {
    if (!lightboxImg || state.currentGallery.length === 0) return;
    lightboxImg.src = state.currentGallery[state.currentGalleryIndex];

    const multi = state.currentGallery.length > 1;
    lightboxPrev?.classList.toggle('hidden', !multi);
    lightboxNext?.classList.toggle('hidden', !multi);

    if (lightboxCounter) {
        lightboxCounter.classList.toggle('hidden', !multi);
        if (multi) {
            lightboxCounter.innerText = `[ ${state.currentGalleryIndex + 1} / ${state.currentGallery.length} ]`;
        }
    }
}

function openLightbox(urls, index) {
    if (!urls || urls.length === 0) return;
    state.currentGallery = urls;
    state.currentGalleryIndex = index || 0;
    updateLightboxView();
    lightboxModal?.classList.remove('hidden');
}

function closeLightbox() {
    lightboxModal?.classList.add('hidden');
    lightboxImg?.removeAttribute('src');
}

function navigateLightbox(direction) {
    if (state.currentGallery.length <= 1) return;
    playSound('hover');
    state.currentGalleryIndex =
        (state.currentGalleryIndex + direction + state.currentGallery.length) % state.currentGallery.length;
    updateLightboxView();
}

lightboxPrev?.addEventListener('click', (e) => {
    e.stopPropagation();
    navigateLightbox(-1);
});

lightboxNext?.addEventListener('click', (e) => {
    e.stopPropagation();
    navigateLightbox(1);
});

lightboxClose?.addEventListener('click', (e) => {
    e.stopPropagation();
    playSound('click');
    closeLightbox();
});

lightboxModal?.addEventListener('click', (e) => {
    if (e.target === lightboxModal) {
        playSound('click');
        closeLightbox();
    }
});

// Touch swipe support inside lightbox
let lightboxTouchStartX = 0;
lightboxModal?.addEventListener('touchstart', (e) => {
    lightboxTouchStartX = e.changedTouches[0]?.clientX || 0;
}, { passive: true });

lightboxModal?.addEventListener('touchend', (e) => {
    const dx = (e.changedTouches[0]?.clientX || 0) - lightboxTouchStartX;
    if (Math.abs(dx) > 45) {
        navigateLightbox(dx < 0 ? 1 : -1);
    }
}, { passive: true });

// Global Escape & Arrow Navigation
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (confirmModal && !confirmModal.classList.contains('hidden')) {
            state.idToDelete = null;
            confirmModal.classList.add('hidden');
            playSound('click');
            return;
        }
        if (lightboxModal && !lightboxModal.classList.contains('hidden')) {
            closeLightbox();
            playSound('click');
            return;
        }
        if (mediaBox && !mediaBox.classList.contains('hidden')) {
            closeMediaPlayer();
            playSound('click');
            return;
        }
    }

    if (e.repeat) return;

    if (lightboxModal && !lightboxModal.classList.contains('hidden')) {
        if (e.key === 'ArrowLeft') navigateLightbox(-1);
        if (e.key === 'ArrowRight') navigateLightbox(1);
    }
});

// --- 20. FLOATING MEDIA PLAYER (MOUSE + TOUCH DRAG + ERROR FALLBACK) ---
function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function clampMediaBoxToViewport() {
    if (!mediaBox || mediaBox.classList.contains('hidden')) return;
    if (window.innerWidth <= 580) {
        mediaBox.style.left = '';
        mediaBox.style.top = '72px';
        return;
    }
    const rect = mediaBox.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
    const maxTop = Math.max(8, window.innerHeight - Math.min(rect.height, 140) - 8);
    const clampedLeft = Math.max(8, Math.min(rect.left, maxLeft));
    const clampedTop = Math.max(8, Math.min(rect.top, maxTop));
    mediaBox.style.left = `${clampedLeft}px`;
    mediaBox.style.top = `${clampedTop}px`;
}

function closeMediaPlayer() {
    const oldAudio = document.getElementById('raw-audio');
    if (oldAudio) {
        oldAudio.pause();
        oldAudio.removeAttribute('src');
    }
    mediaBox?.classList.add('hidden');
    if (mediaContent) mediaContent.innerHTML = '';
}

function launchMedia(url, type, originalUrl = url) {
    playSound('click');
    closeMediaPlayer();

    if (!mediaBox || !mediaContent || !mediaTitle) return;
    mediaBox.classList.remove('hidden', 'video-mode');
    mediaContent.innerHTML = '';

    if (type === 'video') {
        mediaBox.classList.add('video-mode');
        mediaTitle.innerText = "EXTERNAL VIDEO";
        const iframe = document.createElement('iframe');
        iframe.src = url;
        iframe.allow = 'autoplay; encrypted-media';
        iframe.allowFullscreen = true;
        mediaContent.appendChild(iframe);
    } else if (type === 'video-file') {
        mediaBox.classList.add('video-mode');
        mediaTitle.innerText = "LOCAL VIDEO";
        const video = document.createElement('video');
        video.src = url;
        video.controls = true;
        video.autoplay = true;
        video.playsInline = true;
        video.addEventListener('error', () => {
            mediaContent.innerHTML = '';
            mediaContent.appendChild(
                createBrokenMediaFallback(originalUrl, '[ SIGNAL LOST // VIDEO EXPIRED OR UNAVAILABLE ]')
            );
        }, { once: true });
        mediaContent.appendChild(video);
    } else if (type === 'audio') {
        mediaTitle.innerText = "SPOTIFY STREAM";
        const iframe = document.createElement('iframe');
        iframe.src = url;
        iframe.height = '152';
        iframe.allow = 'encrypted-media';
        mediaContent.appendChild(iframe);
    } else if (type === 'audio-file') {
        mediaTitle.innerText = "LOCAL AUDIO";
        const wrapper = document.createElement('div');
        wrapper.className = 'custom-audio-wrapper';
        wrapper.innerHTML = `
            <audio id="raw-audio"></audio>
            <button type="button" id="audio-btn" class="play-pause-btn" aria-label="Play or pause">&gt;</button>
            <span id="audio-time">0:00</span>
            <input type="range" id="audio-scrub" class="retro-scrub" value="0" min="0" max="100" step="0.1" aria-label="Audio progress">
            <span id="audio-duration">0:00</span>
        `;
        mediaContent.appendChild(wrapper);

        const audioEl = wrapper.querySelector('#raw-audio');
        const playBtn = wrapper.querySelector('#audio-btn');
        const scrubBar = wrapper.querySelector('#audio-scrub');
        const timeDisp = wrapper.querySelector('#audio-time');
        const durDisp = wrapper.querySelector('#audio-duration');

        audioEl.src = url;
        audioEl.addEventListener('error', () => {
            mediaContent.innerHTML = '';
            mediaContent.appendChild(
                createBrokenMediaFallback(originalUrl, '[ SIGNAL LOST // AUDIO EXPIRED OR UNAVAILABLE ]')
            );
        }, { once: true });

        audioEl.play()
            .then(() => { playBtn.innerText = "||"; })
            .catch(() => { playBtn.innerText = ">"; });

        playBtn.addEventListener('click', () => {
            playSound('click');
            if (audioEl.paused) {
                audioEl.play().catch(() => {});
                playBtn.innerText = "||";
            } else {
                audioEl.pause();
                playBtn.innerText = ">";
            }
        });

        audioEl.addEventListener('loadedmetadata', () => {
            durDisp.innerText = formatTime(audioEl.duration);
        });

        audioEl.addEventListener('timeupdate', () => {
            if (!audioEl.duration) return;
            scrubBar.value = String((audioEl.currentTime / audioEl.duration) * 100);
            timeDisp.innerText = formatTime(audioEl.currentTime);
        });

        scrubBar.addEventListener('input', () => {
            if (!audioEl.duration) return;
            audioEl.currentTime = (Number(scrubBar.value) / 100) * audioEl.duration;
        });

        audioEl.addEventListener('ended', () => {
            playBtn.innerText = ">";
            scrubBar.value = "0";
        });
    }

    requestAnimationFrame(clampMediaBoxToViewport);
}

mediaClose?.addEventListener('click', () => {
    playSound('click');
    closeMediaPlayer();
});

// Pointer drag for floating media box (works on both mouse and touch)
if (mediaTitleBar && mediaBox) {
    let isDraggingBox = false;
    let offsetX = 0;
    let offsetY = 0;

    mediaTitleBar.addEventListener('pointerdown', (e) => {
        if (e.target === mediaClose || window.innerWidth <= 580) return;
        isDraggingBox = true;
        offsetX = e.clientX - mediaBox.offsetLeft;
        offsetY = e.clientY - mediaBox.offsetTop;
        mediaTitleBar.setPointerCapture?.(e.pointerId);
    });

    document.addEventListener('pointermove', (e) => {
        if (!isDraggingBox) return;
        const rect = mediaBox.getBoundingClientRect();
        const maxLeft = Math.max(8, window.innerWidth - Math.min(rect.width, 160) - 8);
        const maxTop = Math.max(8, window.innerHeight - 40);
        const newX = Math.max(8, Math.min(e.clientX - offsetX, maxLeft));
        const newY = Math.max(8, Math.min(e.clientY - offsetY, maxTop));
        mediaBox.style.left = `${newX}px`;
        mediaBox.style.top = `${newY}px`;
    });

    document.addEventListener('pointerup', () => {
        isDraggingBox = false;
    });

    window.addEventListener('resize', clampMediaBoxToViewport);
}

// --- 21. HOVER PREVIEW TOOLTIP ---
if (previewBox && previewImg && previewText) {
    document.addEventListener('mouseover', (e) => {
        const btn = e.target.closest('.retro-btn');
        if (!btn) return;

        const thumb = btn.dataset.thumb;
        const info = btn.dataset.info;

        if (thumb) {
            previewImg.src = thumb;
            previewImg.classList.remove('hidden');
        } else {
            previewImg.removeAttribute('src');
            previewImg.classList.add('hidden');
        }

        previewText.innerText = info || "Media Link";
        previewBox.classList.remove('hidden');
    });

    document.addEventListener('mousemove', (e) => {
        if (previewBox.classList.contains('hidden')) return;
        let tooltipX = e.clientX + 15;
        let tooltipY = e.clientY + 15;

        if (tooltipX + previewBox.offsetWidth > window.innerWidth - 8) {
            tooltipX = e.clientX - previewBox.offsetWidth - 15;
        }
        if (tooltipY + previewBox.offsetHeight > window.innerHeight - 8) {
            tooltipY = e.clientY - previewBox.offsetHeight - 15;
        }

        previewBox.style.left = `${Math.max(8, tooltipX)}px`;
        previewBox.style.top = `${Math.max(8, tooltipY)}px`;
    });

    document.addEventListener('mouseout', (e) => {
        const btn = e.target.closest('.retro-btn');
        if (btn && !btn.contains(e.relatedTarget)) {
            previewBox.classList.add('hidden');
            previewImg.removeAttribute('src');
        }
    });
}

// --- 22. BACK TO TOP & TAB TITLE ---
if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
        playSound('click');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('scroll', () => {
        backToTopBtn.classList.toggle('visible', window.scrollY > 300);
    }, { passive: true });
}

const originalDocTitle = document.title;
window.addEventListener('blur', () => {
    document.title = 'system paused...';
});
window.addEventListener('focus', () => {
    document.title = originalDocTitle;
});
