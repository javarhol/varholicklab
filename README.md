# Lab website for the Varholick Lab at KSU

## Editing the site

Double-click **Edit Website.command** (or run `python3 scripts/edit_server.py`).
It opens the site in your browser with an editor toolbar in the bottom-right corner:

- **Edit page**: click any text and type. Select words to get **B** / *I* / 🔗 link buttons.
  Click any photo to replace it. Use ↑ / ↓ / Delete on publications and team members.
  Press **Save** (or ⌘S).
- **+ News**: add a news item. It goes to `news.json`, and the home and news pages update.
  On the News page, click Edit page to edit or delete existing items.
- **+ Publication** (Publications page) and **+ Team member** (Team page): fill in the form,
  attach a thumbnail, photo or PDF, and it's added and saved.
- **Publish…**: commits the changed site files and pushes to GitHub, so varholicklab.org updates.

Everything is saved in git, so any change can be undone.
