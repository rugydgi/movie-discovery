(() => {
    const userName = document.getElementById('profileUsername');
    const userEmail = document.getElementById('profileEmail');
    const message = document.getElementById('profileMessage');
    const libraryGrid = document.getElementById('libraryMovies');
    const filter = document.getElementById('libraryFilter');
    const statuses = ['Watching', 'Plan to Watch', 'Watched', 'Dropped'];
    let library = [];

    function updateSummary() {
        document.getElementById('countWatching').textContent = library.filter(movie => movie.status === 'Watching').length;
        document.getElementById('countPlanned').textContent = library.filter(movie => movie.status === 'Plan to Watch').length;
        document.getElementById('countWatched').textContent = library.filter(movie => movie.status === 'Watched').length;
        document.getElementById('countDropped').textContent = library.filter(movie => movie.status === 'Dropped').length;
        document.getElementById('countFavorites').textContent = library.filter(movie => movie.is_favorite).length;
        document.getElementById('countRated').textContent = library.filter(movie => movie.rating !== null).length;
    }

    async function updateMovie(movie, changes) {
        message.textContent = 'Saving changes…';
        try {
            const response = await fetch(`/api/library/${movie.api_movie_id}`, {
                method: 'PATCH',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(changes)
            });
            const data = response.status === 204 ? {} : await response.json();
            if (response.status === 401) {
                window.location.href = 'login.html';
                return;
            }
            if (!response.ok) throw new Error(data.message || 'Unable to save changes.');
            message.textContent = 'Changes saved.';
            await loadLibrary();
        } catch (error) {
            message.textContent = error.message || 'Unable to save changes.';
        }
    }

    function renderLibrary() {
        libraryGrid.replaceChildren();
        const visibleMovies = filter.value === 'all'
            ? library
            : library.filter(movie => movie.status === filter.value);
        if (!visibleMovies.length) {
            const empty = document.createElement('p');
            empty.className = 'library-empty';
            empty.textContent = library.length
                ? 'No movies match this filter.'
                : 'Your library is empty. Browse movies and add one to get started.';
            libraryGrid.append(empty);
            return;
        }

        visibleMovies.forEach(movie => {
            const card = document.createElement('article');
            card.className = 'movie-card library-movie-card';
            const poster = document.createElement('div');
            poster.className = 'movie-poster';
            if (movie.poster_url) {
                const image = document.createElement('img');
                image.src = movie.poster_url;
                image.alt = `${movie.title} poster`;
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
            title.textContent = movie.title;
            if (movie.trailer_url) {
                const trailer = document.createElement('a');
                trailer.className = 'btn-secondary movie-trailer-link';
                trailer.href = movie.trailer_url;
                trailer.target = '_blank';
                trailer.rel = 'noopener noreferrer';
                trailer.textContent = 'Watch trailer';
                info.append(title, trailer);
            } else {
                info.append(title);
            }
            const statusLabel = document.createElement('label');
            statusLabel.textContent = 'Status';
            const status = document.createElement('select');
            status.setAttribute('aria-label', `Status for ${movie.title}`);
            statuses.forEach(value => {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = value;
                option.selected = value === movie.status;
                status.append(option);
            });
            status.addEventListener('change', () => updateMovie(movie, { status: status.value }));
            statusLabel.append(status);

            const ratingLabel = document.createElement('label');
            ratingLabel.textContent = 'My rating (0-10)';
            const rating = document.createElement('input');
            rating.type = 'number';
            rating.min = '0';
            rating.max = '10';
            rating.step = '0.5';
            rating.value = movie.rating ?? '';
            rating.setAttribute('aria-label', `Your rating for ${movie.title}`);
            rating.addEventListener('change', () => updateMovie(movie, { rating: rating.value === '' ? null : Number(rating.value) }));
            ratingLabel.append(rating);

            const favoriteLabel = document.createElement('label');
            favoriteLabel.className = 'favorite-toggle';
            const favorite = document.createElement('input');
            favorite.type = 'checkbox';
            favorite.checked = Boolean(movie.is_favorite);
            favorite.addEventListener('change', () => updateMovie(movie, { isFavorite: favorite.checked }));
            favoriteLabel.append(favorite, document.createTextNode(' Favorite'));

            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'btn-secondary remove-movie-button';
            remove.textContent = 'Remove';
            remove.addEventListener('click', async () => {
                remove.disabled = true;
                try {
                    const response = await fetch(`/api/library/${movie.api_movie_id}`, {
                        method: 'DELETE',
                        credentials: 'include'
                    });
                    if (response.status === 401) {
                        window.location.href = 'login.html';
                        return;
                    }
                    if (!response.ok) throw new Error('Unable to remove this movie.');
                    message.textContent = 'Movie removed from your library.';
                    await loadLibrary();
                } catch (error) {
                    message.textContent = error.message || 'Unable to remove this movie.';
                    remove.disabled = false;
                }
            });
            info.append(statusLabel, ratingLabel, favoriteLabel, remove);
            card.append(poster, info);
            libraryGrid.append(card);
        });
    }

    async function loadLibrary() {
        try {
            const response = await fetch('/api/library', { credentials: 'include' });
            const data = await response.json();
            if (response.status === 401) {
                window.location.href = 'login.html';
                return;
            }
            if (!response.ok) throw new Error(data.message || 'Unable to load your library.');
            library = Array.isArray(data.movies) ? data.movies : [];
            updateSummary();
            renderLibrary();
        } catch (error) {
            message.textContent = error.message || 'Unable to load your library.';
        }
    }

    async function loadProfile() {
        try {
            const response = await fetch('/api/profile', { credentials: 'include' });
            const data = await response.json();
            if (response.status === 401) {
                window.location.href = 'login.html';
                return;
            }
            if (!response.ok) throw new Error(data.message || 'Unable to load your profile.');
            userName.textContent = data.user.username;
            userEmail.textContent = data.user.email;
            await loadLibrary();
        } catch (error) {
            message.textContent = error.message || 'Unable to load your profile.';
        }
    }

    filter.addEventListener('change', renderLibrary);
    document.getElementById('logoutButton').addEventListener('click', async event => {
        const button = event.currentTarget;
        button.disabled = true;
        message.textContent = '';
        try {
            const response = await fetch('/api/logout', { method: 'POST', credentials: 'include' });
            const data = await response.json();
            if (!response.ok || !data.success) throw new Error(data.message || 'Unable to log out.');
            window.location.href = 'index.html';
        } catch (error) {
            message.textContent = error.message || 'Unable to log out.';
            button.disabled = false;
        }
    });

    loadProfile();
})();
