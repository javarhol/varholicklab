#!/bin/bash
# Double-click to open the website editor (http://127.0.0.1:8765).
# Close this Terminal window (or press Ctrl-C) to stop it.
cd "$(dirname "$0")" || exit 1
PORT=8765
URL="http://127.0.0.1:$PORT/"
if curl -s -o /dev/null "$URL"; then
    echo "Editor is already running."
    open "$URL"
    exit 0
fi
echo "Pulling the latest version from GitHub..."
git pull --ff-only || echo "(Couldn't pull — continuing with the local copy.)"
(sleep 1; open "$URL") &
python3 scripts/edit_server.py "$PORT"
