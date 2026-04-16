// ============================================
// DOM ELEMENTS
// ============================================
const searchInput = document.getElementById("header-search");
const searchResults = document.getElementById("search-results");
const audioPlayer = document.getElementById('audio-player');
const playBtn = document.getElementById('play-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const repeatBtn = document.getElementById('repeat-btn');
const progressSlider = document.getElementById('progress-slider');
const volumeSlider = document.getElementById('volume-slider');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');
const progressFill = document.getElementById('progress');
const playerTitle = document.getElementById('player-title');
const playerArtist = document.getElementById('player-artist');
const playerCover = document.getElementById('player-cover');
const playIcon = playBtn.querySelector('i');
const uploadArea = document.getElementById('upload-area');
const fileInput = document.getElementById('file-input');
const newPlaylistBtn = document.getElementById('new-playlist-btn');
const playlistsContainer = document.getElementById('playlists-container');
const navItems = document.querySelectorAll('.nav-item');
const modal = document.getElementById('modal');
const songList = document.getElementById("song-list");
const contextMenu = document.getElementById("context-menu");
const deleteOption = document.getElementById("delete-song");
const addToPlaylistOption = document.getElementById("add-to-playlist");
const playlistOptions = document.getElementById("playlist-options");

let selectedSongIndex = null;
const playlistContextMenu = document.getElementById("playlist-context-menu");
const deletePlaylistBtn = document.getElementById("delete-playlist");

let selectedPlaylistId = null;


// ============================================
// APPLICATION STATE
// ============================================

let appState = {
    songs: [],
    playlists: [],
    currentPlaylist: null,
    currentSongIndex: 0,
    repeat: 0,
    volume: 0.5,
};


// ============================================
// INIT
// ============================================

document.addEventListener('DOMContentLoaded', () => {

    initializeEventListeners();
    initializeSearch();
    loadSongsFromBackend(); 
    loadPlaylistsFromBackend();
    loadSpotifyTopSongs();

    deletePlaylistBtn.addEventListener("click", () => {

        console.log("Delete button clicked");
        console.log("Selected playlist:", selectedPlaylistId);

        if (selectedPlaylistId === null) return;

        const csrftoken = getCookie("csrftoken");

        fetch(`/api/playlists/${selectedPlaylistId}/`, {
            method: "DELETE",
            headers: {
                "X-CSRFToken": csrftoken
            }
        })
        .then(res => {

            console.log("DELETE status:", res.status);

            if (res.ok) {
                loadPlaylistsFromBackend();
            }

            playlistContextMenu.style.display = "none";
            selectedPlaylistId = null;

        });

    });

});

function loadSongsFromBackend() {
    fetch("/api/songs/")
        .then(res => res.json())
        .then(data => {
            appState.songs = data.map(song => ({
                id: song.id,
                title: song.title,
                artist: song.artist,
                file: song.file,   // This is important
                duration: song.duration,
                cover: song.cover,
                valid:true
            }));

            renderSongList();   // your existing function
        })
        .catch(error => {
            console.error("Error loading songs:", error);
        });
}

function loadPlaylistsFromBackend() {
    fetch("/api/playlists/")
        .then(res => res.json())
        .then(data => {

            appState.playlists = data.map(pl => ({
                id: pl.id,
                name: pl.name,
                description: pl.description,
                songs: pl.songs || []
            }));

            renderPlaylists();
            updateFooterAddButton();
        })
        .catch(error => {
            console.error("Error loading playlists:", error);
        });
}

function renderSongList() {
    const songList = document.getElementById("song-list");
    songList.innerHTML = "";

    appState.songs.forEach((song, index) => {

        const li = document.createElement("li");
        li.classList.add("songItem");

        // ✅ Highlight currently playing song
        if (index === appState.currentSongIndex) {
            li.classList.add("active-song");
        }

        li.innerHTML = `
            <span>${(index + 1).toString().padStart(2, "0")}</span>
            <img src="${song.cover || PLACEHOLDER_IMG}">
            <h5>
                ${song.title}
                <div class="subtitle">${song.artist}</div>
            </h5>

            <div class="song-actions">
                <i class="fa-solid ${
                    index === appState.currentSongIndex && !audioPlayer.paused
                        ? "fa-pause"
                        : "fa-play"
                } play-toggle"></i>

                <i class="fa-solid fa-ellipsis-vertical more-btn"></i>
            </div>
        `;

        // 🎵 Play / Pause Click
        li.querySelector(".play-toggle").addEventListener("click", (e) => {
            e.stopPropagation();

            if (index === appState.currentSongIndex) {
                togglePlay();
            } else {
                loadSong(index);
            }

            renderSongList();
        });

 li.querySelector(".more-btn").addEventListener("click", (e) => {
    e.stopPropagation();

    selectedSongIndex = index;

    const rect = e.target.getBoundingClientRect();

    contextMenu.style.top = rect.bottom + "px";
    contextMenu.style.left = rect.left + "px";
    contextMenu.style.display = "block";
});

// Desktop right click
li.addEventListener("contextmenu", (e) => {
    e.preventDefault();

    selectedSongIndex = index;

    contextMenu.style.top = e.clientY + "px";
    contextMenu.style.left = e.clientX + "px";
    contextMenu.style.display = "block";
});

        // Clicking whole row loads song
        li.addEventListener("click", () => {
            loadSong(index);
            renderSongList();
        });

        songList.appendChild(li);
    });
}

function deleteSong(index) {

    if (!confirm("Delete this song?")) return;

    const song = appState.songs[index];
    if (!song) return;

    const csrftoken = getCookie("csrftoken");

    fetch(`/api/songs/${song.id}/`, {
        method: "DELETE",
        headers: {
            "X-CSRFToken": csrftoken
        }
    })
    .then(res => {

        if (res.ok || res.status === 404) {

            console.log("Deleting ID:", song.id);

            // ✅ REMOVE USING ID (NOT INDEX)
            appState.songs = appState.songs.filter(s => s.id !== song.id);

            renderSongList();
        } 
        else {
            console.error("Delete failed");
        }
    })
    .catch(err => console.error(err));
}

function loadSong(index) {
    const song = appState.songs[index];
    if (!song) return;

    appState.currentSongIndex = index;

    audioPlayer.src = song.file;
    playerTitle.textContent = song.title;
    playerArtist.textContent = song.artist;
    playerCover.src = song.cover || PLACEHOLDER_IMG;

    audioPlayer.play();

    renderSongList();
    updateFooterAddButton(); // update green/white state
}

function updateFooterAddButton() {
    const btn = document.getElementById('footer-add-playlist-btn');
    if (!btn) return;

    const song = appState.songs[appState.currentSongIndex];
    if (!song) return;

    const isInAnyPlaylist = appState.playlists.some(pl => pl.songs.includes(song.id));

    const icon = btn.querySelector('i');
    if (isInAnyPlaylist) {
        icon.style.color = '#1db954'; // Spotify green
        btn.title = 'Added to playlist';
    } else {
        icon.style.color = '';
        btn.title = 'Add to Playlist';
    }
}
// ============================================
// EVENT LISTENERS
// ============================================

function initializeEventListeners() {

    const uploadBtn = document.querySelector(".upload-btn");
    if (uploadBtn) {
        uploadBtn.addEventListener("click", openUploadModal);
    }

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            showView(item.dataset.view);
        });
    });

    if (playBtn) playBtn.addEventListener('click', togglePlay);
    if (prevBtn) prevBtn.addEventListener('click', previousSong);
    if (nextBtn) nextBtn.addEventListener('click', nextSong);
    if (repeatBtn) repeatBtn.addEventListener('click', toggleRepeat);

    // Footer "Add to Playlist" button
    const footerAddBtn = document.getElementById('footer-add-playlist-btn');
    if (footerAddBtn) {
        footerAddBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const dropdown = document.getElementById('footer-playlist-dropdown');
            const isVisible = dropdown.style.display === 'block';
            dropdown.style.display = isVisible ? 'none' : 'block';

            if (!isVisible) {
                dropdown.innerHTML = '';
                const song = appState.songs[appState.currentSongIndex];

                if (appState.playlists.length === 0) {
                    dropdown.innerHTML = `<div class="footer-pl-item disabled">No playlists</div>`;
                } else {
                    appState.playlists.forEach(playlist => {
                        const alreadyIn = song && playlist.songs.includes(song.id);
                        const item = document.createElement('div');
                        item.className = 'footer-pl-item' + (alreadyIn ? ' in-playlist' : '');
                        item.innerHTML = `
                            <i class="fa-solid ${alreadyIn ? 'fa-check' : 'fa-plus'}" style="margin-right:8px; color:${alreadyIn ? '#1db954' : 'inherit'}"></i>
                            ${playlist.name}
                        `;
                        item.addEventListener('click', (e) => {
                            e.stopPropagation();
                            const songIndex = appState.currentSongIndex;
                            if (appState.songs[songIndex]) {
                                addSongToPlaylist(playlist.id, songIndex);
                                setTimeout(() => updateFooterAddButton(), 300);
                            } else {
                                alert('No song is currently playing');
                            }
                            dropdown.style.display = 'none';
                        });
                        dropdown.appendChild(item);
                    });
                }
            }
        });
    }

    // Close footer dropdown on outside click
    document.addEventListener('click', () => {
        const dropdown = document.getElementById('footer-playlist-dropdown');
        if (dropdown) dropdown.style.display = 'none';
    });

    if (progressSlider) progressSlider.addEventListener('input', seek);
    if (volumeSlider) volumeSlider.addEventListener('input', setVolume);

    if (audioPlayer) {
        audioPlayer.addEventListener('timeupdate', updateProgress);
        audioPlayer.addEventListener('loadedmetadata', updateDuration);
        audioPlayer.addEventListener('ended', handleSongEnd);
    }

    if (uploadArea && fileInput) {
        uploadArea.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', handleFileSelect);
    }

    document.addEventListener('keydown', handleKeyboardShortcuts);

    if (newPlaylistBtn) {
        newPlaylistBtn.addEventListener('click', openCreatePlaylistModal);
    }

    const backBtn = document.getElementById("back-to-playlists");
    if (backBtn) {
        backBtn.addEventListener("click", () => {
            showView("playlists");
        });
    }
}


// ============================================
// NAVIGATION
// ============================================

function showView(viewName) {

    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });

    navItems.forEach(item => {
        item.classList.remove('active');
    });

    const view = document.getElementById(`${viewName}-view`);
    if (view) {
        view.classList.add('active');
    }

    const nav = document.querySelector(`[data-view="${viewName}"]`);
    if (nav) {
        nav.classList.add('active');
    }
}

// ============================================
// PLAYLIST SYSTEM
// ============================================

function openCreatePlaylistModal() {

    modal.classList.add("active");

    document.getElementById("modal-title").textContent = "Create Playlist";

    const modalBody = document.getElementById("modal-body");

    modalBody.innerHTML = `
        <div class="form-group">
            <label>Playlist Name</label>
            <input type="text" id="playlist-name">
        </div>

        <div class="form-group">
            <label>Description</label>
            <input type="text" id="playlist-description">
        </div>

        <button class="btn btn-primary" id="save-playlist">
            Save Playlist
        </button>
    `;

document.getElementById("save-playlist").addEventListener("click", createPlaylist);
}

function createPlaylist() {

    const nameInput = document.getElementById("playlist-name");
    const descInput = document.getElementById("playlist-description");

    const name = nameInput.value.trim();
    const description = descInput.value.trim();

    if (!name) {
        alert("Please enter playlist name");
        return;
    }

    const csrftoken = getCookie("csrftoken");

    fetch("/api/playlists/", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrftoken
        },
        body: JSON.stringify({
            name: name,
            description: description
        })
    })
    .then(res => res.json())
    .then(newPlaylist => {

        console.log("Playlist created in backend:", newPlaylist);

        appState.playlists.push({
            id: newPlaylist.id,
            name: newPlaylist.name,
            description: newPlaylist.description,
            songs: newPlaylist.songs || []
        });

        renderPlaylists();
        modal.classList.remove("active");
    })
    .catch(error => {
        console.error("Playlist creation error:", error);
    });
}
function renderPlaylists() {

    playlistsContainer.innerHTML = "";

    appState.playlists.forEach(playlist => {

        const card = document.createElement("div");
        card.classList.add("playlist-card");

        card.innerHTML = `
            <div class="playlist-image-wrapper">
                <img src="${PLACEHOLDER_IMG}">
            </div>
            <h3>${playlist.name}</h3>
            <p>${playlist.description || ""}</p>
        `;

        // NORMAL CLICK → OPEN
        card.addEventListener("click", () => {
            openPlaylist(playlist.id);
        });

        // RIGHT CLICK (DESKTOP)
        card.addEventListener("contextmenu", (e) => {
            e.preventDefault();
            selectedPlaylistId = playlist.id;

            playlistContextMenu.style.top = e.clientY + "px";
            playlistContextMenu.style.left = e.clientX + "px";
            playlistContextMenu.style.display = "block";
        });

        // LONG PRESS (MOBILE)
        let pressTimer;

        card.addEventListener("touchstart", (e) => {

            pressTimer = setTimeout(() => {

                selectedPlaylistId = playlist.id;

                playlistContextMenu.style.top = e.touches[0].clientY + "px";
                playlistContextMenu.style.left = e.touches[0].clientX + "px";
                playlistContextMenu.style.display = "block";

            }, 700); // 700ms hold
        });

        card.addEventListener("touchend", () => {
            clearTimeout(pressTimer);
        });

        card.addEventListener("touchmove", () => {
            clearTimeout(pressTimer);
        });

        playlistsContainer.appendChild(card);
    });
}

function openPlaylist(playlistId) {

    const playlist = appState.playlists.find(p => p.id === playlistId);
    if (!playlist) return;

    appState.currentPlaylist = playlist;

    const titleEl = document.getElementById("playlist-title");
    if (titleEl) {
        titleEl.textContent = playlist.name;
    }

    renderPlaylistSongs();
    showView("playlist-detail");
}

   function renderPlaylistSongs() {

    const container = document.getElementById("playlist-songs-container");
    container.innerHTML = "";

    if (!appState.currentPlaylist) return;

    const playlist = appState.currentPlaylist;

    document.getElementById("playlist-title").textContent =
        "Playlist: " + playlist.name;

    playlist.songs.forEach((songId, index) => {

        const song = appState.songs.find(s => s.id === songId);
        if (!song) return;

        const globalIndex =
            appState.songs.findIndex(s => s.id === songId);

        const row = document.createElement("div");
        row.classList.add("playlist-song-row");

        if (globalIndex === appState.currentSongIndex) {
            row.classList.add("active-row");
        }

        row.innerHTML = `
            <span>
                ${index + 1}
                <i class="fa-solid fa-play play-hover"></i>
            </span>

            <span class="playlist-song-title-cell">
                <img src="${song.cover || PLACEHOLDER_IMG}" class="playlist-row-cover">
                <span class="playlist-song-info">
                    <span class="playlist-song-name">${song.title}</span>
                    <span class="playlist-song-artist">${song.artist}</span>
                </span>
            </span>
            <span class="artist-col">${song.artist}</span>
            <span>Just now</span>
            <span>${formatTime(song.duration)}</span>

            <span>
                <i class="fa-solid fa-trash remove-btn"></i>
            </span>
        `;

        // ▶ Play on row click
        row.addEventListener("click", () => {
            loadSong(globalIndex);
        });

        // 🗑 Remove from playlist
       row.querySelector(".remove-btn").addEventListener("click", (e) => {

    e.stopPropagation();

    const csrftoken = getCookie("csrftoken");

    const updatedSongs = playlist.songs.filter(id => id !== songId);

    fetch(`/api/playlists/${playlist.id}/`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrftoken
        },
        body: JSON.stringify({
            songs: updatedSongs
        })
    })
    .then(res => res.json())
    .then(updatedPlaylist => {

        playlist.songs = updatedPlaylist.songs;
        renderPlaylistSongs();

    })
    .catch(error => {
        console.error("Remove song error:", error);
    });

});

        container.appendChild(row);
    });
}
// ============================================
// PLAYER CONTROLS
// ============================================

audioPlayer.addEventListener('play', () => {
    playIcon.classList.replace('fa-play', 'fa-pause');
    renderSongList();
});


audioPlayer.addEventListener('pause', () => {
    playIcon.classList.replace('fa-pause', 'fa-play');
    renderSongList();
});

function togglePlay() {

    // If no song loaded yet, load first one
    if (!audioPlayer.src && appState.songs.length > 0) {
        loadSong(0);
        return;
    }

    if (!audioPlayer.src) return;

    audioPlayer.paused ? audioPlayer.play() : audioPlayer.pause();
}

function previousSong() {
    if (appState.songs.length === 0) return;

    appState.currentSongIndex =
        (appState.currentSongIndex - 1 + appState.songs.length) % appState.songs.length;

    loadSong(appState.currentSongIndex);
}

function nextSong() {
    if (appState.songs.length === 0) return;

    appState.currentSongIndex =
        (appState.currentSongIndex + 1) % appState.songs.length;

    loadSong(appState.currentSongIndex);
}

function toggleRepeat() {
    appState.repeat = (appState.repeat + 1) % 3;
    repeatBtn.classList.toggle('active', appState.repeat > 0);
}

function handleSongEnd() {
    if (appState.repeat === 2) {
        audioPlayer.currentTime = 0;
        audioPlayer.play();
    } else {
        nextSong();
    }
}

function seek(e) {
    if (audioPlayer.duration) {
        audioPlayer.currentTime =
            (e.target.value / 100) * audioPlayer.duration;
    }
}

function setVolume(e) {
    appState.volume = e.target.value / 100;
    audioPlayer.volume = appState.volume;
}

function updateProgress() {
    if (!audioPlayer.duration) return;

    const percent =
        (audioPlayer.currentTime / audioPlayer.duration) * 100;

    progressSlider.value = percent;
    progressFill.style.width = percent + '%';
    currentTimeEl.textContent = formatTime(audioPlayer.currentTime);
}

function updateDuration() {
    durationEl.textContent = formatTime(audioPlayer.duration);
}


// ============================================
// FILE UPLOAD
// ============================================

function handleFileSelect(e) {
    const files = Array.from(e.target.files);

    files.forEach(file => {

        const cleanTitle = file.name.replace(/\.[^/.]+$/, "");

        const formData = new FormData();
        formData.append("title", cleanTitle);
        formData.append("artist", "Unknown Artist");
        formData.append("file", file);

      const csrftoken = getCookie("csrftoken");

fetch("/api/songs/", {
    method: "POST",
    headers: {
        "X-CSRFToken": csrftoken
    },
    body: formData
})
        .then(res => res.json())
    .then(newSong => {

    // 🔥 Reload songs from backend (important)
    setTimeout(() => {
        loadSongsFromBackend();
    }, 1500);

})
        .catch(error => {
            console.error("Upload error:", error);
        });

    });

    fileInput.value = "";
}

// ============================================
// UTILITIES
// ============================================

function formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function handleKeyboardShortcuts(e) {
    if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
    }

    if (e.code === 'ArrowRight') nextSong();
    if (e.code === 'ArrowLeft') previousSong();
}


// ============================================
// MODAL CLOSE
// ============================================

modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('active');
});

function closeModal() {
    modal.classList.remove('active');
}

deleteOption.addEventListener("click", () => {
    if (selectedSongIndex !== null) {
        deleteSong(selectedSongIndex);
    }
    contextMenu.style.display = "none";
});

addToPlaylistOption.addEventListener("click", (e) => {

    e.stopPropagation();

    if (selectedSongIndex === null) return;

    playlistOptions.innerHTML = "";
    playlistOptions.style.display = "block";

    if (appState.playlists.length === 0) {
        playlistOptions.innerHTML =
            `<div class="context-item disabled">No playlists available</div>`;
        return;
    }

    appState.playlists.forEach(playlist => {

        const option = document.createElement("div");
        option.classList.add("context-item");
        option.textContent = playlist.name;

        option.addEventListener("click", (e) => {

            e.stopPropagation();

            addSongToPlaylist(playlist.id, selectedSongIndex);

            playlistOptions.style.display = "none";
            contextMenu.style.display = "none";

        });

        playlistOptions.appendChild(option);
    });

});
function addSongToPlaylist(playlistId, songIndex) {

    const playlist = appState.playlists.find(p => p.id === playlistId);
    if (!playlist) return;

    const songId = appState.songs[songIndex].id;

    if (playlist.songs.includes(songId)) {
        alert("Song already in playlist");
        return;
    }

    const csrftoken = getCookie("csrftoken");

    fetch(`/api/playlists/${playlistId}/`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrftoken
        },
        body: JSON.stringify({
            songs: [...playlist.songs, songId]
        })
    })
    .then(res => res.json())
    .then(updatedPlaylist => {

        playlist.songs = updatedPlaylist.songs;

        alert("Song added to " + playlist.name);
    })
    .catch(error => {
        console.error("Add song error:", error);
    });
}

function openUploadModal() {

    modal.classList.add("active");
    document.getElementById("modal-title").textContent = "Upload Music";

    const modalBody = document.getElementById("modal-body");

    modalBody.innerHTML = `
        <div class="modal-file-box" id="file-box">
            <i class="fa-solid fa-cloud-arrow-up"></i>
            <p id="file-box-text">Click to select music files</p>
            <input type="file" id="modal-file-input" accept="audio/*" multiple>
        </div>

        <div id="selected-files" class="selected-files"></div>

        <button class="btn btn-primary" id="modal-upload-btn">
            Upload Songs
        </button>
    `;

    const fileBox = document.getElementById("file-box");
    const fileInput = document.getElementById("modal-file-input");
    const fileText = document.getElementById("file-box-text");
    const selectedFilesDiv = document.getElementById("selected-files");

    fileBox.addEventListener("click", () => fileInput.click());

    // 🔥 Show selected files
    fileInput.addEventListener("change", () => {

        const files = Array.from(fileInput.files);

        if (files.length === 0) return;

        fileText.textContent = files.length + " file(s) selected";

        selectedFilesDiv.innerHTML = "";

        files.forEach(file => {
            const div = document.createElement("div");
            div.classList.add("selected-file-item");
            div.textContent = file.name;
            selectedFilesDiv.appendChild(div);
        });
    });

    document
        .getElementById("modal-upload-btn")
        .addEventListener("click", handleModalUpload);
}
function handleModalUpload() {

    const fileInput = document.getElementById("modal-file-input");
    const files = Array.from(fileInput.files);

    if (files.length === 0) {
        alert("Please select at least one file");
        return;
    }

    const csrftoken = getCookie("csrftoken");

    files.forEach(file => {

        const cleanTitle = file.name.replace(/\.[^/.]+$/, "");

        const formData = new FormData();
        formData.append("title", cleanTitle);
        formData.append("artist", "Unknown Artist");
        formData.append("file", file);

        fetch("/api/songs/", {
            method: "POST",
            headers: {
                "X-CSRFToken": csrftoken
            },
            body: formData
        })
        .then(res => res.json())
        .then(newSong => {

    // 🔥 Reload songs from backend
    setTimeout(() => {
        loadSongsFromBackend();
    }, 1500);

})
        .catch(error => {
            console.error("Upload error:", error);
        });
    });

    modal.classList.remove("active");
    showToast("Songs uploaded successfully 🎵");
}
function showToast(message) {

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("show");
    }, 100);

    setTimeout(() => {
        toast.remove();
    }, 3000);
}


document.addEventListener("click", (e) => {
    if (!playlistContextMenu.contains(e.target)) {
        playlistContextMenu.style.display = "none";
    }
});
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== "") {
        const cookies = document.cookie.split(";");
        for (let cookie of cookies) {
            cookie = cookie.trim();
            if (cookie.startsWith(name + "=")) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

document.addEventListener("click", (e) => {

    // Close song context menu
    if (!contextMenu.contains(e.target)) {
        contextMenu.style.display = "none";
        playlistOptions.style.display = "none";
    }

});



async function loadSpotifyTopSongs() {

    const container = document.getElementById("playlist-container");

    if (!container) return;

    try {

        const res = await fetch("/spotify-songs/");
        const data = await res.json();

        // ❗ If API returned error
        if (!data.tracks) {
            console.log("Spotify Error:", data);
            container.innerHTML = "<p>Spotify songs unavailable</p>";
            return;
        }

        const tracks = data.tracks.items;

        container.innerHTML = "";

           tracks.forEach(track => {

            const image = track.album.images[0]?.url;
            const title = track.name;
            const artist = track.artists.map(a => a.name).join(", ");
            const preview = track.preview_url;

            const card = document.createElement("div");
            card.className = "playlist-card";

            card.innerHTML = `
                <div class="playlist-image-wrapper">
                    <img src="${image}">
                    <div class="play-overlay">
                        <i class="fa-solid fa-play"></i>
                    </div>
                </div>
                <h3>${title}</h3>
                <p>${artist}</p>
            `;

            card.addEventListener("click", () => {

                if (!preview) {
                   alert("Spotify preview not available for this song");
                   return;
                }

               audioPlayer.pause();
               audioPlayer.src = preview;
               audioPlayer.load();
               audioPlayer.play();

                playerTitle.textContent = title;
                playerArtist.textContent = artist;
                playerCover.src = image;

            });

            container.appendChild(card);

        });

    } catch (err) {

        console.log("Spotify fetch error:", err);
        container.innerHTML = "<p>Failed to load Spotify songs</p>";

    }
}
function renderSpotifySongs(albums) {

    const container = document.getElementById("playlist-container");

    container.innerHTML = "";

    albums.forEach(album => {

        const image = album.images[0].url;
        const title = album.name;
        const artist = album.artists.map(a => a.name).join(", ");

        const card = document.createElement("div");
        card.classList.add("playlist-card");

        card.innerHTML = `
            <div class="playlist-image-wrapper">
                <img src="${image}" alt="${title}">
                <div class="play-overlay">
                    <i class="fa-solid fa-play"></i>
                </div>
            </div>

            <h3>${title}</h3>
            <p>${artist}</p>
        `;

        container.appendChild(card);
    });
}

function initializeSearch() {

    if (!searchInput) return;

    let searchTimer;

    searchInput.addEventListener("input", () => {

        clearTimeout(searchTimer);

        searchTimer = setTimeout(async () => {

            const query = searchInput.value.trim();

            if (query.length < 2) {
                searchResults.style.display = "none";
                return;
            }

            try {

                const res = await fetch(`/spotify-search/?q=${encodeURIComponent(query)}`);
                const data = await res.json();

                if (!data.tracks) {
                    searchResults.style.display = "none";
                    return;
                }

                const tracks = data.tracks.items;

                searchResults.innerHTML = "";
                if (!tracks || tracks.length === 0) {
                searchResults.innerHTML = "<p style='padding:10px;'>No songs found 😔</p>";
                searchResults.style.display = "block";
                return;
                 }

                tracks.forEach(track => {

                    const image = track.album.images[0]?.url || PLACEHOLDER_IMG;
                    const title = track.name;
                    const artist = track.artists.map(a => a.name).join(", ");
                    const preview = track.preview_url;

                    const card = document.createElement("div");
                    card.className = "card";

                    card.innerHTML = `
                        <img src="${image}">
                        <div class="content">
                            <div class="title">${title}</div>
                            <div class="subtitle">${artist}</div>
                        </div>
                    `;

                    card.addEventListener("click", () => {

                        if (!preview) {
                            alert("Preview not available");
                            return;
                        }

                        audioPlayer.src = preview;
                        audioPlayer.play();

                        playerTitle.textContent = title;
                        playerArtist.textContent = artist;
                        playerCover.src = image;

                        searchResults.style.display = "none";
                    });

                    searchResults.appendChild(card);

                });

                searchResults.style.display = "block";

            } catch (err) {

                console.log("Search error:", err);
                searchResults.style.display = "none";

            }

        }, 300); // debounce delay

    });

}
document.addEventListener("click", (e) => {
    if (!document.querySelector(".search-bar").contains(e.target)) {
        searchResults.style.display = "none";
    }
});