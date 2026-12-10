(() => {
    const message = document.getElementById('movieDetailMessage');
    const detail = document.getElementById('movieDetail');
    const movieId = new URLSearchParams(window.location.search).get('id') || '';
    let movie;

    function showTrailer(key, title) {
        const frame = document.createElement('iframe');
        frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(key)}`;
        frame.title = `${title} trailer on YouTube`;
        frame.loading = 'lazy';
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        frame.allowFullscreen = true;
        const fallback = document.createElement('a');
        fallback.href = `https://www.youtube.com/watch?v=${encodeURIComponent(key)}`;
        fallback.target = '_blank';
        fallback.rel = 'noopener noreferrer';
        fallback.textContent = 'Open trailer on YouTube';
        document.getElementById('movieTrailer').replaceChildren(frame, fallback);
    }

    function addToLibrary() {
        const button = document.getElementById('addMovieButton');
        const feedback = document.getElementById('movieLibraryMessage');
        button.addEventListener('click', async () => {
            button.disabled = true;
            feedback.textContent = 'Saving…';
            try {
                const response = await fetch('/api/library', {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        apiMovieId: movie.id,
                        title: movie.title,
                        posterUrl: movie.poster_url,
                        trailerUrl: `https://www.youtube-nocookie.com/embed/${movie.trailer_key}`
                    })
                });
                const data = await response.json();
                if (response.status === 401) {
                    feedback.textContent = 'Log in to save this movie.';
                    const link = document.createElement('a');
                    link.href = 'login.html';
                    link.textContent = ' Login';
                    feedback.append(link);
                    button.disabled = false;
                    return;
                }
                if (!response.ok) throw new Error(data.message || 'Unable to save this movie.');
                feedback.textContent = data.message || 'Saved to your library.';
                button.textContent = 'In My Library';
            } catch (error) {
                feedback.textContent = error.message || 'Unable to save this movie.';
                button.disabled = false;
            }
        });
    }

    async function loadMovie() {
        if (!/^\d+$/.test(movieId)) {
            message.textContent = 'Choose a movie from the catalogue to see its details.';
            return;
        }
        try {
            const response = await fetch(`/api/movies/${encodeURIComponent(movieId)}`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || 'Unable to load this movie.');
            movie = data.movie;
            document.title = `${movie.title} | Movie Discovery`;
            document.getElementById('movieTitle').textContent = movie.title;
            document.getElementById('movieMetadata').textContent = `${(movie.release_date || '').slice(0, 4)} · ${movie.genres.join(', ')}`;
            document.getElementById('movieImage').src = movie.poster_url;
            document.getElementById('movieImage').alt = `${movie.title} image`;
            document.getElementById('movieOverview').textContent = movie.overview;
            const genreList = document.getElementById('movieGenres');
            movie.genres.forEach(genre => {
                const tag = document.createElement('span');
                tag.textContent = genre;
                genreList.append(tag);
            });
            showTrailer(movie.trailer_key, movie.title);
            addToLibrary();
            detail.hidden = false;
            message.textContent = '';
        } catch (error) {
            message.textContent = error.message || 'Unable to load this movie.';
        }
    }

    loadMovie();
})();
