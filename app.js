import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
    getAuth, 
    onAuthStateChanged, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    onSnapshot, 
    doc, 
    getDoc,
    setDoc,
    query,       
    orderBy  
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";


let currentUser = null;
let allSkills = [];
let allWorkshops = [];
let currentView = 'home'; 
let isMenuOpen = false;
let unsubSkills = () => {};
let unsubWorkshops = () => {};

const iconMap = { 
    Creative: 'fa-palette', 
    Tech: 'fa-code', 
    Lifestyle: 'fa-utensils', 
    Business: 'fa-briefcase', 
    'Home & Garden': 'fa-seedling',
    Default: 'fa-star'
};


const navbar = document.getElementById('navbar');
const mainContent = document.getElementById('main-content');
const modalContainer = document.getElementById('modal-container');


const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : { 
      apiKey: "AIzaSyAUfz96oHM7yNZxRs_wtvvkjR-M9tNEays",
      authDomain: "skill-barter-ai.firebaseapp.com",
      projectId: "skill-barter-ai",
      storageBucket: "skill-barter-ai.appspot.com",
      messagingSenderId: "1018942678677",
      appId: "1:1018942678677:web:cac90dd08aec687bf25d9c",
      measurementId: "G-C41FT4VF07"};
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);



function detachDataListeners() {
    unsubSkills();
    unsubWorkshops();
}

function attachDataListeners() {
    detachDataListeners(); 

    const skillsCollection = collection(db, `/artifacts/${appId}/public/data/skills`);
    unsubSkills = onSnapshot(skillsCollection, (snapshot) => {
        allSkills = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderView();
    }, (error) => console.error("Error fetching skills: ", error));

    const workshopsCollection = collection(db, `/artifacts/${appId}/public/data/workshops`);
    unsubWorkshops = onSnapshot(workshopsCollection, (snapshot) => {
        allWorkshops = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        renderView();
    }, (error) => console.error("Error fetching workshops: ", error));
}


onAuthStateChanged(auth, async (user) => {
    detachDataListeners();
    allSkills = [];
    allWorkshops = [];

    if (user) {
        const userDocRef = doc(db, `/artifacts/${appId}/users/${user.uid}`);
        const userDocSnap = await getDoc(userDocRef);
        currentUser = userDocSnap.exists() 
            ? { uid: user.uid, ...userDocSnap.data() }
            : { uid: user.uid, email: user.email, displayName: user.displayName, isAnonymous: user.isAnonymous };
        attachDataListeners();
    } else {
        currentUser = null;
    }

    renderApp();
});

// --- RENDERING LOGIC ---
function renderApp() {
    renderNavbar();
    attachNavbarEventListeners();
    renderView();
    
}

function renderNavbar() {
    const authButtonsHTML = (isMobile = false) => {
        if (currentUser && !currentUser.isAnonymous) {
            return `
                <button data-action="profile" class="font-semibold text-gray-600 hover:text-indigo-600 ${isMobile ? 'hidden' : 'hidden md:inline'}">My Profile</button>
                <a href="#post-skill" class="block w-full text-center bg-green-500 text-white px-4 py-2 rounded-full hover:bg-green-600 transition duration-300 ${isMobile ? 'mb-2' : ''}">Post Skill</a>
                <button data-action="logout" class="block w-full text-center ${isMobile ? 'bg-red-500 text-white py-2 rounded-md' : 'text-gray-600 hover:text-indigo-600'}">Logout</button>
            `;
        }
        return `
            <button data-action="login" class="block w-full text-center ${isMobile ? 'bg-gray-200 text-gray-800 px-4 py-2 rounded-md mb-2' : 'text-gray-600 hover:text-indigo-600'}">Login</button>
            <button data-action="signup" class="block w-full text-center bg-indigo-600 text-white px-4 py-2 rounded-full hover:bg-indigo-700 transition duration-300">Sign Up</button>
        `;
    };

    navbar.innerHTML = `
        <div class="container mx-auto px-6 py-4 flex justify-between items-center">
            <a href="#" data-action="home" class="text-2xl font-bold text-indigo-600"><i class="fas fa-people-arrows mr-2"></i>SkillBarter AI</a>
            <div class="hidden md:flex items-center space-x-6">
                <a href="#browse" class="text-gray-600 hover:text-indigo-600">Browse</a>
                <a href="#workshops" class="text-gray-600 hover:text-indigo-600">Workshops</a>
                <a href="#ai-matcher" class="text-gray-600 hover:text-indigo-600">AI Matcher</a>
                <div class="flex items-center space-x-4">${authButtonsHTML()}</div>
            </div>
            <div class="md:hidden">
                <button data-action="toggle-menu" class="text-gray-600 focus:outline-none"><i class="fas fa-bars text-2xl"></i></button>
            </div>
        </div>
        <div id="mobile-menu" class="${isMenuOpen ? '' : 'hidden'} md:hidden">
            <a href="#browse" class="block px-6 py-3 text-gray-600 hover:bg-gray-100">Browse</a>
            <a href="#workshops" class="block px-6 py-3 text-gray-600 hover:bg-gray-100">Workshops</a>
            <a href="#ai-matcher" class="block px-6 py-3 text-gray-600 hover:bg-gray-100">AI Matcher</a>
            ${currentUser && !currentUser.isAnonymous ? `<a href="#" data-action="profile" class="block px-6 py-3 text-gray-600 hover:bg-gray-100">My Profile</a>` : ''}
            <div class="px-6 py-3 space-y-2">${authButtonsHTML(true)}</div>
        </div>
    `;
}

function renderView() {
    if (currentView === 'home') {
        mainContent.innerHTML = getHomeHTML();
        renderSkills(allSkills);
        renderWorkshops(allWorkshops);
        attachHomeEventListeners();
    } else if (currentView === 'profile' && currentUser && !currentUser.isAnonymous) {
        const mySkills = allSkills.filter(s => s.userId === currentUser.uid);
        mainContent.innerHTML = getProfileHTML(mySkills);
        attachProfileEventListeners(mySkills);
        attachNavbarEventListeners();
    } else {
         currentView = 'home';
         mainContent.innerHTML = getHomeHTML();
         renderSkills(allSkills);
         renderWorkshops(allWorkshops);
         attachHomeEventListeners();
    }
}

function getHomeHTML() {
    return `
        <header class="hero-bg h-screen flex items-center justify-center text-white">
            <div class="container mx-auto px-6 py-32 text-center z-10">
                <h1 class="text-4xl md:text-6xl font-bold leading-tight mb-4">Unlock Your Potential.</h1>
                <h2 class="text-xl md:text-2xl mb-8 font-light">Exchange skills and services with people in your community.</h2>
                <a href="#browse" class="bg-white text-indigo-600 font-semibold px-8 py-3 rounded-full hover:bg-gray-200 transition duration-300 text-lg btn-glow">Start Swapping</a>
            </div>
        </header>
        <section id="how-it-works" class="py-20">
            <div class="container mx-auto px-6 text-center">
                <h2 class="text-3xl font-bold mb-2">How It Works</h2>
                <div class="grid md:grid-cols-3 gap-8 mt-12">
                     <div class="bg-white p-8 rounded-lg shadow-md">
                        <div class="text-5xl text-indigo-600 mb-4"><i class="fas fa-search"></i></div>
                        <h3 class="text-xl font-semibold mb-2">1. Find a Skill</h3>
                        <p class="text-gray-600">Browse our listings to find a skill you want to learn or a service you need.</p>
                    </div>
                    <div class="bg-white p-8 rounded-lg shadow-md">
                        <div class="text-5xl text-indigo-600 mb-4"><i class="fas fa-handshake"></i></div>
                        <h3 class="text-xl font-semibold mb-2">2. Make a Swap</h3>
                        <p class="text-gray-600">Connect with a user and offer a skill or service in return.</p>
                    </div>
                    <div class="bg-white p-8 rounded-lg shadow-md">
                        <div class="text-5xl text-indigo-600 mb-4"><i class="fas fa-users"></i></div>
                        <h3 class="text-xl font-semibold mb-2">3. Grow Your Community</h3>
                        <p class="text-gray-600">Learn, share, and connect with local talent.</p>
                    </div>
                </div>
            </div>
        </section>
        <section id="browse" class="py-20 bg-gray-100">
            <div class="container mx-auto px-6">
                <h2 class="text-3xl font-bold text-center mb-12">Browse Skills & Services</h2>
                <div class="flex justify-center mb-8">
                    <div class="relative w-full max-w-lg">
                        <input type="text" id="search-bar" class="w-full px-4 py-3 border rounded-full" placeholder="Search for skills...">
                        <i class="fas fa-search absolute right-0 top-0 mt-4 mr-4 text-gray-500"></i>
                    </div>
                </div>
                <div id="skills-grid" class="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8"></div>
            </div>
        </section>
        <section id="workshops" class="py-20">
            <div class="container mx-auto px-6">
                 <h2 class="text-3xl font-bold text-center mb-12">Local Workshops & Events</h2>
                 <div id="workshops-grid" class="grid md:grid-cols-2 lg:grid-cols-3 gap-8"></div>
            </div>
        </section>
        <section id="ai-matcher" class="py-20 bg-gray-100">
            <div class="container mx-auto px-6 text-center">
                <h2 class="text-3xl font-bold mb-2">AI Skill Matcher</h2>
                <p class="text-gray-600 mb-8">Let our AI suggest skills you could get in return.</p>
                <div class="max-w-xl mx-auto bg-white p-8 rounded-lg shadow-xl">
                    <input type="text" id="user-skill-input" class="w-full px-4 py-3 border rounded-lg mb-6" placeholder="Enter a skill you can offer...">
                    <button id="find-match-btn" class="w-full bg-indigo-600 text-white font-semibold py-3 rounded-lg btn-glow"><i class="fas fa-magic mr-2"></i>Find My Match</button>
                    <div id="ai-results" class="mt-8 text-left hidden"></div>
                </div>
            </div>
        </section>
        <section id="post-skill" class="py-20">
            <div class="container mx-auto px-6 max-w-2xl">
                <div class="bg-white p-8 rounded-lg shadow-lg">
                    <h2 class="text-3xl font-bold text-center mb-8">Share Your Talent</h2>
                    <form id="post-skill-form"></form>
                </div>
            </div>
        </section>
    `;
}

function getProfileHTML(mySkills) {
     return `
        <div class="py-20 bg-gray-50">
            <div class="container mx-auto px-6">
                <div class="text-center mb-12">
                    <h1 class="text-4xl font-bold">My Profile</h1>
                    <p class="text-gray-600 mt-2">Welcome, ${currentUser.displayName || currentUser.email}!</p>
                </div>
                <div>
                    <h2 class="text-2xl font-bold mb-8">My Posted Skills</h2>
                    <div id="my-skills-grid" class="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                        ${mySkills.length === 0 ? '<p class="col-span-full text-center">You have not posted any skills.</p>' : ''}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// function renderSkills(skillsToRender, containerId = 'skills-grid') {
//     const grid = document.getElementById(containerId);
//     if (!grid) return;
//     grid.innerHTML = skillsToRender.length > 0 
//         ? skillsToRender.map(skill => `
//             <div class="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer skill-card" data-id="${skill.id}">
//                 <div class="flex items-center mb-4">
//                     <div class="text-3xl text-indigo-600 mr-4"><i class="fas ${iconMap[skill.category] || iconMap.Default}"></i></div>
//                     <div>
//                         <h3 class="text-xl font-semibold">${skill.title}</h3>
//                         <div class="text-sm text-gray-700 mb-2">
//                             <span class="font-semibold">${skill.displayName || skill.userName || "No Name"}</span><br>
//                             <span>${skill.userEmail}</span><br> 
//                             <button class="chat-btn text-blue-600 underline mr-2" data-uid="${skill.userId}">Chat</button>${skill.userEmail ? `<button class="email-btn text-green-600 underline" data-email="${skill.userEmail}">Email</button>` : ''}
//                         </div>
//                     </div>
//                 </div>
//                 <p class="text-gray-600">${skill.description.substring(0, 100)}...</p>
//             </div>`).join('')
//         : `<p class="col-span-full text-center">${containerId === 'skills-grid' ? 'No skills found.' : ''}</p>`;
// }
// Renders skills with separate Chat and Email buttons
function renderSkills(skillsToRender, containerId = 'skills-grid') {
    const grid = document.getElementById(containerId);
    if (!grid) return;
    grid.innerHTML = skillsToRender.length > 0 
        ? skillsToRender.map(skill => `
            <div class="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 cursor-pointer skill-card" data-id="${skill.id}">
                <div class="flex items-center mb-4">
                    <div class="text-3xl text-indigo-600 mr-4"><i class="fas ${iconMap[skill.category] || iconMap.Default}"></i></div>
                    <div>
                        <h3 class="text-xl font-semibold">${skill.title}</h3>
                        <div class="text-sm text-gray-700 mb-2">
                            <span class="font-semibold">${skill.displayName || skill.userName || "No Name"}</span><br>
                            <span>${skill.userEmail || ""}</span>
                        </div>
                    </div>
                </div>
                <p class="text-gray-600">${skill.description.substring(0, 100)}...</p>
            </div>`).join('')
        : `<p class="col-span-full text-center">${containerId === 'skills-grid' ? 'No skills found.' : ''}</p>`;
}
// In attachHomeEventListeners(), update the skills-grid event listener:
document.getElementById('skills-grid')?.addEventListener('click', (e) => {
    // Handle Chat button
    if(e.target.classList.contains('chat-btn')) {
        const uid = e.target.getAttribute('data-uid');
        openChatModal(uid);
        return;
    }
    // Handle Email button
    if(e.target.classList.contains('email-btn')) {
        const email = e.target.getAttribute('data-email');
        if(email && email !== "null" && email !== "") {
            window.location.href = `mailto:${email}`;
        } else {
            alert('No email found for this user!');
        }
        return;
    }
    // Optionally, handle skill card click for details
    const card = e.target.closest('.skill-card');
    if (card) {
        const skill = allSkills.find(s => s.id === card.dataset.id);
        showSkillDetailsModal(skill);
    }
});

function renderWorkshops(workshopsToRender) {
     const grid = document.getElementById('workshops-grid');
     if (!grid) return;
     grid.innerHTML = workshopsToRender.map(w => `
        <div class="bg-white rounded-lg shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 cursor-pointer overflow-hidden workshop-card" data-id="${w.id}">
            <div class="p-6">
                <p class="text-sm font-semibold text-indigo-500 mb-2">${w.date?.toDate ? new Date(w.date.toDate()).toLocaleDateString() : 'Date TBD'}</p>
                <h3 class="text-xl font-bold">${w.title}</h3>
                <p class="text-gray-600 text-sm mb-4">Hosted by ${w.organizerEmail}</p>
            </div>
        </div>`).join('');
}

function renderModal(content) {
    modalContainer.innerHTML = `
        <div id="modal-backdrop" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-lg shadow-xl w-full max-w-lg relative modal-content">
                <button data-action="close-modal" class="absolute top-4 right-4 text-gray-600 text-2xl">&times;</button>
                ${content}
            </div>
        </div>`;
    modalContainer.querySelector('#modal-backdrop').addEventListener('click', (e) => {
        if (e.target.id === 'modal-backdrop') closeModal();
    });
    modalContainer.querySelector('[data-action="close-modal"]').addEventListener('click', closeModal);
}

function openChatModal(targetUserId) {
    if (!currentUser) {
        showAuthModal('login');
        return;
    }
    const chatId = [currentUser.uid, targetUserId].sort().join('_');
    renderModal(`
        <div class="p-8">
            <h2 class="text-xl font-bold mb-4">Chat</h2>
            <div id="chat-history" class="mb-4 h-64 overflow-y-auto bg-gray-100 rounded-lg p-3"></div>
            <form id="chat-form" class="flex">
                <input id="chat-input" class="flex-1 border rounded-l px-3 py-2" placeholder="Type a message..." required>
                <button type="submit" class="bg-indigo-600 text-white px-5 py-2 rounded-r">Send</button>
            </form>
        </div>
    `);

    // --- Firestore Realtime Listener ---
    const chatRef = collection(db, "chats", chatId, "messages");
    const chatHistory = document.getElementById('chat-history');
    const q = query(chatRef, orderBy("timestamp"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
        chatHistory.innerHTML = snapshot.docs.map(doc => {
            const m = doc.data();
            const align = m.senderId === currentUser.uid ? "text-right" : "text-left";
            return `<div class="mb-2 ${align}"><span class="bg-white px-2 py-1 rounded">${m.text}</span></div>`;
        }).join('');
        chatHistory.scrollTop = chatHistory.scrollHeight;
    });

    // Send Message
    document.getElementById('chat-form').onsubmit = async (e) => {
        e.preventDefault();
        const input = document.getElementById('chat-input');
        await addDoc(chatRef, {
            text: input.value,
            senderId: currentUser.uid,
            timestamp: new Date()
        });
        input.value = '';
    };

    // Cleanup on modal close
    document.querySelector('[data-action="close-modal"]').onclick = () => {
        unsubscribe();
        closeModal();
    };
}

function closeModal() {
    modalContainer.innerHTML = '';
}

// --- EVENT LISTENERS ---
function attachNavbarEventListeners() {
    // Remove all existing event listeners first
    navbar.onclick = null;
    navbar.addEventListener('click', (e) => {
        const action = e.target.closest('[data-action]')?.dataset.action;
        if (!action) return;
        switch(action) {
            case 'home': currentView = 'home'; renderApp(); break;
            case 'profile': currentView = 'profile'; renderApp(); break;
            case 'logout': signOut(auth); break;
            case 'login': showAuthModal('login'); break;
            case 'signup': showAuthModal('signup'); break;
            case 'toggle-menu': 
                isMenuOpen = !isMenuOpen; 
                renderNavbar(); 
                attachNavbarEventListeners(); // <--- re-attach after re-render!
                break;
        }
    });
}

function attachHomeEventListeners() {
    document.getElementById('search-bar')?.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allSkills.filter(s => s.title.toLowerCase().includes(term) || s.description.toLowerCase().includes(term));
        renderSkills(filtered);
    });
    
    document.getElementById('skills-grid')?.addEventListener('click', (e) => {
    // Handle Chat and Email button clicks first (even if inside the contact section)
    if (e.target.classList.contains('chat-btn')) {
        const uid = e.target.getAttribute('data-uid');
        openChatModal(uid);
        e.stopPropagation();
        return;
    }
    if (e.target.classList.contains('email-btn')) {
        const email = e.target.getAttribute('data-email');
        if (email && email !== "null" && email !== "") {
            window.location.href = `mailto:${email}`;
        } else {
            alert('No email found for this user!');
        }
        e.stopPropagation();
        return;
    }
    // Handle card click to show/hide the contact section
    const card = e.target.closest('.skill-card');
    if (card) {
        const contactSection = card.querySelector('.contact-section');
        if (contactSection.classList.contains('hidden')) {
            // Insert the buttons only when opening
            const skill = allSkills.find(s => s.id === card.dataset.id);
            contactSection.innerHTML = `
                <button class="chat-btn text-blue-600 underline mr-2" data-uid="${skill.userId}">Chat</button>
                ${skill.userEmail ? `<button class="email-btn text-green-600 underline" data-email="${skill.userEmail}">Email</button>` : ''}
            `;
            contactSection.classList.remove('hidden');
            setTimeout(() => contactSection.classList.add('opacity-100'), 10); // Smooth transition
            contactSection.classList.remove('opacity-0');
        } else {
            // Hide and clear
            contactSection.classList.remove('opacity-100');
            contactSection.classList.add('opacity-0');
            setTimeout(() => {
                contactSection.classList.add('hidden');
                contactSection.innerHTML = '';
            }, 300); // Matches the transition duration
        }
    }
});
    
    document.getElementById('workshops-grid')?.addEventListener('click', (e) => {
        const card = e.target.closest('.workshop-card');
        if(card) {
            const workshop = allWorkshops.find(w => w.id === card.dataset.id);
            showWorkshopDetailsModal(workshop);
        }
    });

    document.getElementById('skills-grid')?.addEventListener('click', (e) => {
        if(e.target.classList.contains('connect-btn')) {
            const email = e.target.getAttribute('data-email');
            window.location.href = `mailto:${email}`;
            return;
        }
        const card = e.target.closest('.skill-card');
        if (card) {
            const skill = allSkills.find(s => s.id === card.dataset.id);
            showSkillDetailsModal(skill);
        }
    });

    document.getElementById('find-match-btn')?.addEventListener('click', handleFindMatch);
    renderPostSkillForm();
}

function attachProfileEventListeners(mySkills) {
     document.getElementById('my-skills-grid')?.addEventListener('click', (e) => {
        const card = e.target.closest('.skill-card');
        if (card) {
            const skill = mySkills.find(s => s.id === card.dataset.id);
            showSkillDetailsModal(skill);
        }
    });
    renderSkills(mySkills, 'my-skills-grid');
}

// --- MODAL & FORM LOGIC ---
function showSkillDetailsModal(skill) {
    renderModal(`
        <div class="p-8">
            <h2 class="text-3xl font-bold mb-2">${skill.title}</h2>
            <p class="text-md text-gray-500 mb-4">by ${skill.userEmail}</p>
            <p class="text-gray-700 mb-4">${skill.description}</p>
            <p class="mt-4 font-semibold mb-6">Wants: ${skill.wanted || 'Open to offers'}</p>
            <div class="flex space-x-4 justify-end contact-section-modal">
                <button class="chat-btn bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded" data-uid="${skill.userId}">Chat</button>
                ${skill.userEmail ? `<button class="email-btn bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded" data-email="${skill.userEmail}">Email</button>` : ''}
            </div>
        </div>
    `);

    // Add event listeners for chat and email buttons
    const chatBtn = document.querySelector('.chat-btn');
    if (chatBtn) {
        chatBtn.addEventListener('click', (e) => {
            openChatModal(skill.userId);
        });
    }
    const emailBtn = document.querySelector('.email-btn');
    if (emailBtn) {
        emailBtn.addEventListener('click', (e) => {
            const email = skill.userEmail;
            if (email && email !== "null" && email !== "") {
                window.location.href = `mailto:${email}`;
            } else {
                alert('No email found for this user!');
            }
        });
    }
}

function showWorkshopDetailsModal(workshop) {
    renderModal(`
         <div class="p-8">
            <h2 class="text-3xl font-bold mb-2">${workshop.title}</h2>
            <p class="text-md text-gray-500 mb-4">by ${workshop.organizerEmail}</p>
            <p class="text-gray-700">${workshop.description}</p>
        </div>`);
}

function showAuthModal(type) {
    renderModal(`
        <div class="p-8">
            <h2 class="text-3xl font-bold text-center mb-6">${type === 'login' ? 'Login' : 'Sign Up'}</h2>
            <form id="auth-form">
                ${type === 'signup' ? '<input name="displayName" type="text" placeholder="Display Name" class="w-full p-2 border rounded mb-4" required>' : ''}
                <input name="email" type="email" placeholder="Email" class="w-full p-2 border rounded mb-4" required>
                <input name="password" type="password" placeholder="Password" class="w-full p-2 border rounded mb-6" required>
                <button id="auth-btn" type="submit" class="w-full bg-indigo-600 text-white py-3 rounded-lg btn-glow">${type}</button>
                <div id="auth-loading" class="hidden text-center mt-2"><i class="fas fa-spinner fa-spin"></i> Loading...</div>
                <p id="auth-error" class="text-red-500 text-center mt-4 h-4"></p>
            </form>
        </div>`);
    document.getElementById('auth-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const { email, password, displayName } = Object.fromEntries(new FormData(e.target));
        const errorEl = document.getElementById('auth-error');
        const loadingEl = document.getElementById('auth-loading');
        const btn = document.getElementById('auth-btn');
        try {
            btn.disabled = true;
            loadingEl.classList.remove('hidden');
            errorEl.textContent = '';
            if (type === 'login') {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                const cred = await createUserWithEmailAndPassword(auth, email, password);
                await setDoc(doc(db, `/artifacts/${appId}/users/${cred.user.uid}`), {
                    email, displayName, createdAt: new Date()
                });
            }
            closeModal();
        } catch(err) {
            errorEl.textContent = err.message.replace('Firebase: ', '');
        } finally {
            btn.disabled = false;
            loadingEl.classList.add('hidden');
        }
    });
}

function renderPostSkillForm() {
    const formContainer = document.getElementById('post-skill-form');
    if(!formContainer) return;
    formContainer.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <input name="title" placeholder="Skill Title" class="w-full px-4 py-2 border rounded-lg" required>
            <select name="category" class="w-full px-4 py-2 border rounded-lg" required>
                <option>Creative</option><option>Tech</option><option>Lifestyle</option><option>Business</option>
            </select>
        </div>
        <textarea name="description" rows="4" placeholder="Description..." class="w-full px-4 py-2 border rounded-lg mb-6" required></textarea>
        <input name="wanted" placeholder="What I'd like in return..." class="w-full px-4 py-2 border rounded-lg mb-6">
        <button type="submit" class="w-full bg-green-500 text-white font-semibold py-3 rounded-lg btn-glow">Post Skill</button>
        <p id="post-skill-status" class="text-center mt-4 h-5"></p>
    `;
    formContainer.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentUser || currentUser.isAnonymous) {
            showAuthModal('login');
            return;
        }
        const statusEl = document.getElementById('post-skill-status');
        const formData = Object.fromEntries(new FormData(e.target));
        try {
            await addDoc(collection(db, `/artifacts/${appId}/public/data/skills`), {
                ...formData,
                userId: currentUser.uid,
                userEmail: currentUser.email,
                displayName: currentUser.displayName || currentUser.email.split('@')[0],
                createdAt: new Date(),
            });
            statusEl.textContent = 'Skill Posted!';
            statusEl.className = 'text-center mt-4 h-5 text-green-500';
            e.target.reset();
        } catch(err) {
            statusEl.textContent = 'Error posting skill.';
            statusEl.className = 'text-center mt-4 h-5 text-red-500';
        }
        setTimeout(() => statusEl.textContent = '', 3000);
    });
}

function handleFindMatch() {
    if (!currentUser) {
        showAuthModal('login');
        return;
    }
    const input = document.getElementById('user-skill-input');
    const resultsDiv = document.getElementById('ai-results');
    if (!input.value.trim()) {
        alert('Please enter a skill.');
        return;
    }
    resultsDiv.classList.remove('hidden');
    resultsDiv.innerHTML = `<div class="text-center p-4">Finding matches... <span class="blinking-cursor border-r-2 border-orange-500"></span></div>`;

    // Find all skills posted by other users where "wanted" matches user input
    const userSkill = input.value.trim().toLowerCase();
    let matchingSkills = allSkills.filter(skill =>
        skill.userId !== currentUser.uid &&
        skill.wanted &&
        skill.wanted.toLowerCase().includes(userSkill)
    );

    // Fallback: if no match, show random skills from other users
    if (matchingSkills.length === 0) {
        matchingSkills = allSkills.filter(skill => skill.userId !== currentUser.uid);
        matchingSkills = matchingSkills.sort(() => 0.5 - Math.random()).slice(0, 3);
    } else {
        matchingSkills = matchingSkills.sort(() => 0.5 - Math.random()).slice(0, 3);
    }

    if (matchingSkills.length === 0) {
        resultsDiv.innerHTML = `<p class="text-red-500">No matches found. Try again later.</p>`;
        return;
    }
    resultsDiv.innerHTML = `<h3 class="text-xl font-semibold mb-4">Suggested swaps:</h3>
        <div class="space-y-4">
        ${matchingSkills.map(skill => `
            <div class="p-4 bg-gray-100 rounded-lg">
                <span class="font-bold">${skill.title}</span><br>
                <span class="text-gray-600">${skill.description ? skill.description.substring(0, 100) : ''}...</span><br>
                <span>Wanted: ${skill.wanted || 'Anything'}</span><br>
                <span>By: ${skill.displayName || skill.userEmail}</span><br>
                <button class="connect-btn text-blue-600 underline mt-2" data-email="${skill.userEmail}">Connect</button>
            </div>
        `).join('')}
        </div>`;

    // Remove old listeners if any, then add a new one for connect buttons
    resultsDiv.onclick = function(e) {
        if(email && email !== "null" && email !== "") {
            window.location.href = `mailto:${email}`;
        } else {
            alert('No email found for this user!');
        }
        
        if(e.target.classList.contains('connect-btn')) {
            const email = e.target.getAttribute('data-email');
            window.location.href = `mailto:${email}`;
        }
        
    };
}

// --- INITIAL RENDER ---
renderApp();
