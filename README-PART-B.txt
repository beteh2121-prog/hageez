PART B - sync puts every item in the right place
BEFORE deploying (Fourthwall dashboard):
  1. Create a collection with handle "ebooks"  -> add Metshafe Seatat (and any other PDF/ePub books sold on Fourthwall).
  2. Create a collection with handle "downloads" -> add the 2017 2nd Quarter Construction Works item (and any Excel/Word/template files sold on Fourthwall).
  Anything not in these two collections stays Merch.
DEPLOY:
  3. github.dev: drag "src" and ".github" folders into the repo root, replace when asked, commit to main.
  4. GitHub -> Actions -> "Catalog sync" -> Run workflow. Wait for green.
  5. Check /shop, /ebooks, /downloads.
Gumroad tip: tag a Gumroad product "ebook" or "download" to force its page.
