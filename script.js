// TMDB API - WORKING DEMO KEY (rate limited)
const API_KEY = '154dedf0cc948a2e79050daba4e44df0'; // Public demo key
const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_URL = 'https://image.tmdb.org/t/p/w500';

// Alternative: Use this if TMDB key doesn't work
const FALLBACK_MOVIES = [
    {
        id: 1,
        title: "Inception",
        poster_path: "/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg",
        vote_average: 8.4,
        release_date: "2010-07-16",
        overview: "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O."
    },
    {
        id: 2,
        title: "The Dark Knight",
        poster_path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg",
        vote_average: 8.5,
        release_date: "2008-07-18",
        overview: "When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice."
    },
    {
        id: 3,
        title: "Interstellar",
        poster_path: "/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
        vote_average: 8.3,
        release_date: "2014-11-07",
        overview: "A team of explorers travel through a wormhole in space in an attempt to ensure humanity's survival."
    }
];

// App State
let currentView = 'search';
let currentQuery = '';
let currentFilter = 'all';
let movies = [];
let watchLater = JSON.parse(localStorage.getItem('watchLater')) || [];
let watched = JSON.parse(localStorage.getItem('watched')) || [];

// DOM Elements
const themeToggle = document.getElementById('themeToggle');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const filterChips = document.querySelectorAll('.chip');
const moviesGrid = document.getElementById('moviesGrid');
const watchLaterGrid = document.getElementById('watchLaterGrid');
const watchedGrid = document.getElementById('watchedGrid');
const loadingState = document.getElementById('loadingState');
const resultsCount = document.getElementById('resultsCount');
const watchLaterBadge = document.getElementById('watchLaterBadge');
const watchedBadge = document.getElementById('watchedBadge');
const collectionTabs = document.querySelectorAll('.collection-tab');
const sections = document.querySelectorAll('.movies-section');
const modal = document.getElementById('movieModal');
const modalContent = document.getElementById('modalContent');
const modalClose = document.querySelector('.modal-close');
const modalOverlay = document.querySelector('.modal-overlay');
const scrollTop = document.getElementById('scrollTop');

// Initialize Theme
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

// Toggle Theme
themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
});

// Search Movies with TMDB
async function searchMovies(query, filter = 'all') {
    showLoading(true);
    
    try {
        // If no query, show popular movies
        let url;
        if (!query.trim()) {
            url = `${BASE_URL}/movie/popular?api_key=${API_KEY}`;
        } else {
            url = `${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`;
        }
        
        // Add filters if needed
        if (filter !== 'all') {
            if (filter.match(/^\d+$/)) {
                url += `&primary_release_year=${filter}`;
            } else {
                // For genre filters, we'll filter after fetching
                const genreMap = {
                    'action': 28,
                    'comedy': 35,
                    'drama': 18,
                    'horror': 27,
                    'scifi': 878
                };
                if (genreMap[filter]) {
                    url += `&with_genres=${genreMap[filter]}`;
                }
            }
        }
        
        console.log('Fetching:', url); // Debug
        
        const response = await fetch(url);
        const data = await response.json();
        
        console.log('Data received:', data); // Debug
        
        if (data.results && data.results.length > 0) {
            movies = data.results;
            displayMovies(movies, moviesGrid);
            resultsCount.textContent = `${data.total_results || movies.length} results`;
        } else {
            // Use fallback movies if API fails
            console.log('Using fallback movies');
            movies = FALLBACK_MOVIES;
            displayMovies(movies, moviesGrid);
            resultsCount.textContent = `${movies.length} results`;
        }
    } catch (error) {
        console.error('Error fetching movies:', error);
        // Use fallback movies on error
        movies = FALLBACK_MOVIES;
        displayMovies(movies, moviesGrid);
        resultsCount.textContent = `${movies.length} results`;
    } finally {
        showLoading(false);
    }
}

// Display Movies
function displayMovies(moviesToShow, container, showActions = true) {
    if (!moviesToShow || moviesToShow.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-film"></i>
                <p>No movies found. Try searching for something else!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = moviesToShow.map(movie => createMovieCard(movie, showActions)).join('');
}

// Create Movie Card
function createMovieCard(movie, showActions = true) {
    const posterPath = movie.poster_path 
        ? `${IMAGE_URL}${movie.poster_path}`
        : 'https://via.placeholder.com/500x750?text=No+Poster';
    
    const title = movie.title || movie.original_title || 'Unknown';
    const year = movie.release_date ? movie.release_date.split('-')[0] : 'N/A';
    const rating = movie.vote_average ? movie.vote_average.toFixed(1) : '?';
    
    const isInWatchLater = watchLater.some(m => m.id === movie.id);
    const isInWatched = watched.some(m => m.id === movie.id);
    
    let actionsHtml = '';
    if (showActions) {
        actionsHtml = `
            <div class="movie-actions">
                <button class="action-btn later" onclick="event.stopPropagation(); toggleWatchLater(${movie.id})" ${isInWatched ? 'disabled' : ''}>
                    <i class="fas fa-bookmark"></i>
                    ${isInWatchLater ? 'Saved' : 'Later'}
                </button>
                <button class="action-btn watched" onclick="event.stopPropagation(); toggleWatched(${movie.id})" ${isInWatchLater ? 'disabled' : ''}>
                    <i class="fas fa-check"></i>
                    ${isInWatched ? 'Watched' : 'Watch'}
                </button>
            </div>
        `;
    } else {
        actionsHtml = `
            <div class="movie-actions">
                <button class="action-btn remove" onclick="event.stopPropagation(); removeFromList(${movie.id})">
                    <i class="fas fa-trash"></i>
                    Remove
                </button>
            </div>
        `;
    }
    
    return `
        <div class="movie-card" onclick="showMovieDetails(${movie.id})">
            <div class="movie-poster">
                <img src="${posterPath}" alt="${title}" loading="lazy">
                <div class="movie-overlay"></div>
                <div class="movie-rating">
                    <i class="fas fa-star"></i>
                    ${rating}
                </div>
            </div>
            <div class="movie-info">
                <h3 class="movie-title">${title}</h3>
                <div class="movie-year">${year}</div>
            </div>
            ${actionsHtml}
        </div>
    `;
}

// Toggle Watch Later
function toggleWatchLater(movieId) {
    const movie = movies.find(m => m.id === movieId) || 
                  watchLater.find(m => m.id === movieId) ||
                  watched.find(m => m.id === movieId);
    
    if (!movie) return;
    
    const index = watchLater.findIndex(m => m.id === movieId);
    
    if (index === -1) {
        watched = watched.filter(m => m.id !== movieId);
        watchLater.push(movie);
        showNotification('Added to Watch Later ✨');
    } else {
        watchLater.splice(index, 1);
        showNotification('Removed from Watch Later');
    }
    
    updateLists();
}

// Toggle Watched
function toggleWatched(movieId) {
    const movie = movies.find(m => m.id === movieId) ||
                  watchLater.find(m => m.id === movieId) ||
                  watched.find(m => m.id === movieId);
    
    if (!movie) return;
    
    const index = watched.findIndex(m => m.id === movieId);
    
    if (index === -1) {
        watchLater = watchLater.filter(m => m.id !== movieId);
        watched.push(movie);
        showNotification('Added to Watched ✅');
    } else {
        watched.splice(index, 1);
        showNotification('Removed from Watched');
    }
    
    updateLists();
}

// Remove from List
function removeFromList(movieId) {
    watchLater = watchLater.filter(m => m.id !== movieId);
    watched = watched.filter(m => m.id !== movieId);
    
    showNotification('Removed from lists');
    updateLists();
}

// Update Lists
function updateLists() {
    localStorage.setItem('watchLater', JSON.stringify(watchLater));
    localStorage.setItem('watched', JSON.stringify(watched));
    
    watchLaterBadge.textContent = watchLater.length;
    watchedBadge.textContent = watched.length;
    
    if (currentView === 'search') {
        displayMovies(movies, moviesGrid);
    } else if (currentView === 'watchlater') {
        displayMovies(watchLater, watchLaterGrid, false);
    } else if (currentView === 'watched') {
        displayMovies(watched, watchedGrid, false);
    }
}

// Show Movie Details
async function showMovieDetails(movieId) {
    showLoading(true);
    
    try {
        const response = await fetch(`${BASE_URL}/movie/${movieId}?api_key=${API_KEY}`);
        const movie = await response.json();
        
        const posterPath = movie.poster_path 
            ? `${IMAGE_URL}${movie.poster_path}`
            : 'https://via.placeholder.com/500x750?text=No+Poster';
        
        modalContent.innerHTML = `
            <div style="display: grid; grid-template-columns: 300px 1fr; gap: 2rem;">
                <img src="${posterPath}" alt="${movie.title}" style="width: 100%; border-radius: 24px; box-shadow: var(--shadow-lg);">
                <div>
                    <h2 style="font-size: 2rem; margin-bottom: 1rem;">${movie.title}</h2>
                    <div style="display: flex; gap: 1.5rem; margin-bottom: 1.5rem; color: var(--text-secondary);">
                        <span>${movie.release_date ? movie.release_date.split('-')[0] : 'N/A'}</span>
                        <span>⭐ ${movie.vote_average ? movie.vote_average.toFixed(1) : '?'}</span>
                        <span>${movie.runtime || 'N/A'} min</span>
                    </div>
                    <div style="display: flex; gap: 0.5rem; margin-bottom: 1.5rem; flex-wrap: wrap;">
                        ${movie.genres ? movie.genres.map(g => 
                            `<span style="padding: 0.3rem 1rem; background: var(--card-bg); border: 1px solid var(--card-border); border-radius: 30px; font-size: 0.85rem;">${g.name}</span>`
                        ).join('') : ''}
                    </div>
                    <p style="line-height: 1.8; color: var(--text-secondary); margin-bottom: 2rem;">${movie.overview || 'No description available.'}</p>
                    <div style="display: flex; gap: 1rem;">
                        <button class="action-btn later" onclick="toggleWatchLater(${movie.id})" style="padding: 1rem 2rem;">
                            <i class="fas fa-bookmark"></i> Watch Later
                        </button>
                        <button class="action-btn watched" onclick="toggleWatched(${movie.id})" style="padding: 1rem 2rem;">
                            <i class="fas fa-check"></i> Watched
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        modal.classList.add('active');
    } catch (error) {
        console.error('Error fetching movie details:', error);
        // Use movie from local data if API fails
        const movie = movies.find(m => m.id === movieId);
        if (movie) {
            showMovieDetailsFromLocal(movie);
        }
    } finally {
        showLoading(false);
    }
}

// Show movie details from local data (fallback)
function showMovieDetailsFromLocal(movie) {
    const posterPath = movie.poster_path 
        ? `${IMAGE_URL}${movie.poster_path}`
        : 'https://via.placeholder.com/500x750?text=No+Poster';
    
    modalContent.innerHTML = `
        <div style="display: grid; grid-template-columns: 300px 1fr; gap: 2rem;">
            <img src="${posterPath}" alt="${movie.title}" style="width: 100%; border-radius: 24px; box-shadow: var(--shadow-lg);">
            <div>
                <h2 style="font-size: 2rem; margin-bottom: 1rem;">${movie.title}</h2>
                <div style="display: flex; gap: 1.5rem; margin-bottom: 1.5rem; color: var(--text-secondary);">
                    <span>${movie.release_date ? movie.release_date.split('-')[0] : 'N/A'}</span>
                    <span>⭐ ${movie.vote_average ? movie.vote_average.toFixed(1) : '?'}</span>
                </div>
                <p style="line-height: 1.8; color: var(--text-secondary); margin-bottom: 2rem;">${movie.overview || 'No description available.'}</p>
                <div style="display: flex; gap: 1rem;">
                    <button class="action-btn later" onclick="toggleWatchLater(${movie.id})" style="padding: 1rem 2rem;">
                        <i class="fas fa-bookmark"></i> Watch Later
                    </button>
                    <button class="action-btn watched" onclick="toggleWatched(${movie.id})" style="padding: 1rem 2rem;">
                        <i class="fas fa-check"></i> Watched
                    </button>
                </div>
            </div>
        </div>
    `;
    
    modal.classList.add('active');
}

// Show/Hide Loading
function showLoading(show) {
    if (show) {
        loadingState.classList.add('active');
        if (moviesGrid) moviesGrid.style.opacity = '0.3';
    } else {
        loadingState.classList.remove('active');
        if (moviesGrid) moviesGrid.style.opacity = '1';
    }
}

// Notification
function showNotification(message) {
    // You can replace this with a toast notification later
    console.log('Notification:', message);
    alert(message);
}

// Event Listeners
searchBtn.addEventListener('click', () => {
    currentQuery = searchInput.value;
    searchMovies(currentQuery, currentFilter);
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        currentQuery = searchInput.value;
        searchMovies(currentQuery, currentFilter);
    }
});

// Filter Chips
filterChips.forEach(chip => {
    chip.addEventListener('click', () => {
        filterChips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        
        currentFilter = chip.dataset.filter;
        
        if (currentQuery) {
            searchMovies(currentQuery, currentFilter);
        } else {
            searchMovies('', currentFilter);
        }
    });
});

// Collection Tabs
collectionTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        collectionTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        currentView = tab.dataset.view;
        
        sections.forEach(section => section.classList.remove('active'));
        
        if (currentView === 'search') {
            document.getElementById('searchSection').classList.add('active');
            if (movies.length === 0) {
                searchMovies(''); // Load popular movies
            } else {
                displayMovies(movies, moviesGrid);
            }
        } else if (currentView === 'watchlater') {
            document.getElementById('watchLaterSection').classList.add('active');
            displayMovies(watchLater, watchLaterGrid, false);
        } else if (currentView === 'watched') {
            document.getElementById('watchedSection').classList.add('active');
            displayMovies(watched, watchedGrid, false);
        }
    });
});

// Modal Close
if (modalClose) {
    modalClose.addEventListener('click', () => {
        modal.classList.remove('active');
    });
}

if (modalOverlay) {
    modalOverlay.addEventListener('click', () => {
        modal.classList.remove('active');
    });
}

// Scroll to Top
window.addEventListener('scroll', () => {
    if (window.scrollY > 500) {
        scrollTop.classList.add('show');
    } else {
        scrollTop.classList.remove('show');
    }
});

scrollTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

// Initialize
function init() {
    initTheme();
    searchMovies(''); // Load popular movies on start
    updateLists();
}

// Start the app when DOM is loaded
document.addEventListener('DOMContentLoaded', init);