document.addEventListener('DOMContentLoaded', () => {
    const authControls = document.getElementById('auth-controls');
    const userDisplay = document.getElementById('user-display');
    const notesSection = document.getElementById('notes-section');
    const notesList = document.getElementById('notes-list');
    const noteInput = document.getElementById('note-input');
    const addNoteButton = document.getElementById('add-note-button');

    let currentUser = null;

    const checkLoginStatus = async () => {
        try {
            const res = await fetch('/api/current_user');
            if (res.ok) {
                currentUser = await res.json();
                if (currentUser) {
                    renderUIForLoggedIn();
                    fetchNotes();
                } else {
                    renderUIForLoggedOut();
                }
            }
        } catch (error) {
            console.error('Error checking login status:', error);
            renderUIForLoggedOut();
        }
    };

    const renderUIForLoggedIn = () => {
        notesSection.classList.remove('hidden');
        userDisplay.textContent = `Welcome, ${currentUser.displayName}!`;
        authControls.innerHTML = `<a href="/auth/logout" class="button">Logout</a>`;
    };

    const renderUIForLoggedOut = () => {
        notesSection.classList.add('hidden');
        userDisplay.textContent = '';
        notesList.innerHTML = '';
        authControls.innerHTML = `<a href="/auth/google" class="button">Login with Google</a>`;
    };

    const fetchNotes = async () => {
        const res = await fetch('/api/notes');
        const notes = await res.json();
        notesList.innerHTML = '';
        notes.forEach(note => {
            const noteElement = document.createElement('div');
            noteElement.className = 'note';
            noteElement.textContent = note.text;
            notesList.appendChild(noteElement);
        });
    };

    const addNote = async () => {
        const text = noteInput.value.trim();
        if (!text) return;

        await fetch('/api/notes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        });
        noteInput.value = '';
        fetchNotes();
    };

    addNoteButton.addEventListener('click', addNote);

    
    checkLoginStatus();
});