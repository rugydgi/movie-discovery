(() => {
    function createMovieCard(movie) {
        const card = document.createElement('article');
        card.className = 'movie-card';

        const poster = document.createElement('div');
        poster.className = 'movie-poster';
        if (movie.poster_url || movie.poster_path) {
            const image = document.createElement('img');
            image.src = movie.poster_url || `https://image.tmdb.org/t/p/w500${movie.poster_path}`;
            image.alt = `${movie.title || 'Movie'} image`;
            image.loading = 'lazy';
            poster.append(image);
        } else {
            const placeholder = document.createElement('span');
            placeholder.textContent = 'No poster';
            poster.append(placeholder);
        }

        const info = document.createElement('div');
        info.className = 'movie-info';
        const title = document.createElement('h3');
        title.textContent = movie.title || 'Untitled movie';
        const year = (movie.release_date || '').slice(0, 4);
        const metadata = document.createElement('p');
        metadata.textContent = `${year || 'Release date unknown'} · ${(movie.genres || []).join(', ')}`;
        const detailsLink = document.createElement('a');
        detailsLink.className = 'movie-card-link';
        detailsLink.href = `movie.html?id=${encodeURIComponent(movie.id)}`;
        detailsLink.setAttribute('aria-label', `View details for ${movie.title || 'this movie'}`);
        const overview = document.createElement('p');
        overview.className = 'movie-overview';
        overview.textContent = movie.overview || '';
        info.append(title, metadata, overview);
        detailsLink.append(poster, info);

        const actions = document.createElement('div');
        actions.className = 'movie-card-actions';
        const saveButton = document.createElement('button');
        saveButton.type = 'button';
        saveButton.className = 'btn-secondary movie-save-button';
        saveButton.textContent = 'Add to My Library';
        const saveMessage = document.createElement('p');
        saveMessage.className = 'save-message';
        saveMessage.setAttribute('role', 'status');
        const trailerButton = document.createElement('button');
        trailerButton.type = 'button';
        trailerButton.className = 'btn-secondary movie-trailer-button';
        trailerButton.textContent = 'Watch trailer';
        const trailerContainer = document.createElement('div');
        trailerContainer.className = 'movie-trailer';
        trailerContainer.setAttribute('aria-live', 'polite');
        trailerButton.addEventListener('click', async () => {
            trailerButton.disabled = true;
            trailerButton.textContent = 'Loading trailer…';
            try {
                const response = await fetch(`/api/movies/${encodeURIComponent(movie.id)}/trailer`);
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || 'Unable to load trailer.');
                if (!data.trailer) {
                    trailerContainer.textContent = 'No YouTube trailer is available for this movie.';
                } else {
                    const frame = document.createElement('iframe');
                    frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(data.trailer.key)}`;
                    frame.title = `${movie.title || 'Movie'} trailer on YouTube`;
                    frame.loading = 'lazy';
                    frame.referrerPolicy = 'strict-origin-when-cross-origin';
                    frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
                    frame.allowFullscreen = true;
                    trailerContainer.replaceChildren(frame);
                    trailerButton.remove();
                }
            } catch (error) {
                trailerContainer.textContent = error.message || 'Unable to load trailer.';
                trailerButton.disabled = false;
                trailerButton.textContent = 'Try trailer again';
            }
        });
        saveButton.addEventListener('click', async () => {
            saveButton.disabled = true;
            saveMessage.textContent = 'Saving…';
            try {
                const response = await fetch('/api/library', {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        apiMovieId: movie.id,
                        title: movie.title,
                        posterUrl: movie.poster_url,
                        trailerUrl: movie.trailer_key ? `https://www.youtube-nocookie.com/embed/${movie.trailer_key}` : undefined
                    })
                });
                const data = await response.json();
                if (response.status === 401) {
                    saveMessage.textContent = 'Log in to save this movie.';
                    const loginLink = document.createElement('a');
                    loginLink.href = 'login.html';
                    loginLink.textContent = ' Login';
                    saveMessage.append(loginLink);
                    saveButton.disabled = false;
                    return;
                }
                if (!response.ok) throw new Error(data.message || 'Unable to save this movie.');
                saveMessage.textContent = data.message || 'Saved to your library.';
                saveButton.textContent = 'In My Library';
            } catch (error) {
                saveMessage.textContent = error.message || 'Unable to save this movie.';
                saveButton.disabled = false;
            }
        });
        actions.append(trailerButton, trailerContainer, saveButton, saveMessage);
        card.append(detailsLink, actions);
        return card;
    }

    async function loadMovieList({ endpoint, grid, message, page = 1 }) {
        message.textContent = 'Loading movies…';
        grid.replaceChildren();
        try {
            const response = await fetch(`${endpoint}${endpoint.includes('?') ? '&' : '?'}page=${page}`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Unable to load movies.');
            const movies = Array.isArray(data.results) ? data.results : [];
            movies.forEach(movie => grid.append(createMovieCard(movie)));
            message.textContent = movies.length ? '' : 'No movies found.';
            return data;
        } catch (error) {
            message.textContent = error.message || 'Unable to load movies.';
            return null;
        }
    }

    const searchForm = document.getElementById('homeSearchForm');
    if (searchForm) {
        searchForm.addEventListener('submit', event => {
            event.preventDefault();
            const query = document.getElementById('movie-search').value.trim();
            if (query) window.location.href = `movies.html?query=${encodeURIComponent(query)}`;
        });

        loadMovieList({
            endpoint: '/api/movies/popular',
            grid: document.getElementById('popularMovies'),
            message: document.getElementById('popularMessage')
        });
    }

    const movieGrid = document.getElementById('movieResults');
    if (movieGrid) {
        const message = document.getElementById('movieResultsMessage');
        const params = new URLSearchParams(window.location.search);
        const query = (params.get('query') || '').trim();
        const genre = (params.get('genre') || '').trim().toLowerCase();
        let page = Math.min(500, Math.max(1, Number(params.get('page')) || 1));
        let endpoint = '/api/movies/popular';
        let heading = 'Popular Movies';
        if (query) {
            endpoint = `/api/movies/search?query=${encodeURIComponent(query)}`;
            heading = `Search results for “${query}”`;
        } else if (genre) {
            endpoint = `/api/movies/discover?genre=${encodeURIComponent(genre)}`;
            heading = `${genre[0]?.toUpperCase() || ''}${genre.slice(1)} Movies`;
        }

        document.getElementById('movieResultsTitle').textContent = heading;
        const searchInput = document.getElementById('moviesSearchInput');
        searchInput.value = query;
        document.getElementById('moviesSearchForm').addEventListener('submit', event => {
            event.preventDefault();
            const newQuery = searchInput.value.trim();
            if (newQuery) window.location.href = `movies.html?query=${encodeURIComponent(newQuery)}`;
        });

        const previous = document.getElementById('previousPage');
        const next = document.getElementById('nextPage');
        async function renderPage() {
            const data = await loadMovieList({ endpoint, grid: movieGrid, message, page });
            previous.disabled = page <= 1;
            next.disabled = !data || page >= Math.min(500, Number(data.total_pages || 1));
            document.getElementById('pageNumber').textContent = data ? `Page ${data.page} of ${data.total_pages}` : '';
            const url = new URL(window.location.href);
            url.searchParams.set('page', String(page));
            window.history.replaceState({}, '', url);
        }
        previous.addEventListener('click', () => { if (page > 1) { page -= 1; renderPage(); } });
        next.addEventListener('click', () => { page += 1; renderPage(); });
        renderPage();
    }
})();
