// In-page WYSIWYG editor, injected by scripts/edit_server.py (local preview only).
(function () {
    'use strict';
    if (window.__vlEditor) return;
    window.__vlEditor = true;

    var PAGE = (location.pathname.split('/').pop() || 'index.html');
    var EDITABLE = 'h1, h2, h3, h4, p, li, figcaption, blockquote, a.btn, .more, .chip, .brand b, .brand small, .what, .pub .links a';
    var LOCKED = '.news-item, .t-news, [data-vl-ui]';   // news text lives in news.json — use the news form
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
        'August', 'September', 'October', 'November', 'December'];

    // ---------------------------------------------------------------- styles
    var css = document.createElement('style');
    css.setAttribute('data-vl-ui', '');
    css.textContent = [
        '#vl-editor{position:fixed;right:16px;bottom:16px;z-index:9999;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:flex-end;',
        ' max-width:calc(100vw - 32px);background:#0B1315;color:#fff;padding:8px;border-radius:22px;box-shadow:0 12px 30px rgba(0,0,0,.35);',
        ' font:600 13px/1 Inter,system-ui,sans-serif}',
        '#vl-editor button,.vl-btn{font:600 13px/1 Inter,system-ui,sans-serif;border:0;border-radius:999px;padding:9px 14px;cursor:pointer;background:#243135;color:#fff}',
        '#vl-editor button:disabled{opacity:.4;cursor:default}',
        '#vl-editor .vl-gold,.vl-btn.vl-gold{background:#FDBB30;color:#0B1315}',
        '#vl-editor .vl-pub{background:#2f7d5b}',
        '#vl-editor .vl-sep{width:1px;height:22px;background:#3a4a4f;margin:0 2px}',
        '#vl-status{flex-basis:100%;text-align:right;font-weight:500;font-size:12px;line-height:1.35;color:#9fb0b5;padding:2px 6px 0}',
        '#vl-status:empty{display:none}',
        'html.vl-editing [contenteditable="true"]:hover{outline:1.5px dashed rgba(253,187,48,.85);outline-offset:2px}',
        'html.vl-editing [contenteditable="true"]:focus{outline:2px solid #FDBB30;outline-offset:2px}',
        'html.vl-editing main img{cursor:pointer}',
        'html.vl-editing main img:hover{outline:3px dashed #FDBB30;outline-offset:2px}',
        'html.vl-editing .t-news .list{opacity:.55}',
        // per-card controls
        '.vl-ctl{display:flex;gap:4px;justify-content:flex-end;margin:0 0 8px;grid-column:1/-1}',
        '.vl-ctl button{font:600 12px/1 Inter,system-ui,sans-serif;border:1px solid #c9d2d4;background:#fff;color:#0B1315;border-radius:999px;padding:6px 10px;cursor:pointer}',
        '.vl-ctl button:hover{background:#FDBB30;border-color:#FDBB30}',
        '.vl-ctl button.vl-del:hover{background:#c0392b;border-color:#c0392b;color:#fff}',
        // floating format bar
        '#vl-mini{position:absolute;z-index:10000;display:none;gap:2px;background:#0B1315;border-radius:8px;padding:4px;box-shadow:0 6px 18px rgba(0,0,0,.3)}',
        '#vl-mini button{font:700 13px/1 Georgia,serif;min-width:30px;border:0;border-radius:6px;padding:7px 8px;background:transparent;color:#fff;cursor:pointer}',
        '#vl-mini button:hover{background:#243135}',
        // modal
        '#vl-modal{position:fixed;inset:0;z-index:10001;background:rgba(11,19,21,.55);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:5vh 16px}',
        '#vl-modal .vl-card{background:#fff;color:#0B1315;width:min(620px,100%);border-radius:18px;padding:24px 24px 20px;box-shadow:0 24px 60px rgba(0,0,0,.35);font:400 14px/1.45 Inter,system-ui,sans-serif}',
        '#vl-modal h2{font:700 20px/1.2 Inter,system-ui,sans-serif;margin:0 0 4px}',
        '#vl-modal .vl-intro{color:#5b6b70;margin:0 0 16px;font-size:13px}',
        '#vl-modal label{display:block;font-weight:600;font-size:13px;margin:14px 0 5px}',
        '#vl-modal label small{font-weight:400;color:#6b7b80}',
        '#vl-modal input[type=text],#vl-modal select,#vl-modal .vl-rich{width:100%;box-sizing:border-box;font:400 14px/1.45 Inter,system-ui,sans-serif;border:1px solid #c9d2d4;border-radius:10px;padding:9px 11px;background:#fff;color:#0B1315}',
        '#vl-modal .vl-rich{min-height:40px;outline:none;white-space:pre-wrap}',
        '#vl-modal .vl-rich.vl-big{min-height:110px}',
        '#vl-modal .vl-rich:focus,#vl-modal input:focus,#vl-modal select:focus{border-color:#FDBB30;box-shadow:0 0 0 3px rgba(253,187,48,.3);outline:none}',
        '#vl-modal .vl-help{font-size:12px;color:#6b7b80;margin-top:4px}',
        '#vl-modal .vl-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:22px}',
        '#vl-modal .vl-err{color:#c0392b;font-size:13px;margin-top:12px;white-space:pre-wrap}',
        '#vl-modal ul.vl-files{margin:8px 0 0;padding-left:18px;font:12px/1.5 ui-monospace,Menlo,monospace;max-height:200px;overflow:auto}',
        '#vl-modal pre{white-space:pre-wrap;font:12px/1.45 ui-monospace,Menlo,monospace;background:#f3f5f5;border-radius:8px;padding:10px;max-height:240px;overflow:auto}',
    ].join('\n');
    document.head.appendChild(css);

    // ---------------------------------------------------------------- toolbar
    var bar = document.createElement('div');
    bar.id = 'vl-editor';
    bar.setAttribute('data-vl-ui', '');
    var addButtons = '<button id="vl-add-news" type="button">+ News</button>';
    if (PAGE === 'publications.html') addButtons += '<button id="vl-add-pub" type="button">+ Publication</button>';
    if (PAGE === 'team.html') addButtons += '<button id="vl-add-person" type="button">+ Team member</button>';
    bar.innerHTML =
        '<button id="vl-toggle" class="vl-gold" type="button">&#9998; Edit page</button>' +
        '<button id="vl-save" type="button" disabled>Save</button>' +
        '<button id="vl-discard" type="button" disabled>Discard</button>' +
        '<span class="vl-sep"></span>' + addButtons +
        '<span class="vl-sep"></span>' +
        '<button id="vl-publish" class="vl-pub" type="button">Publish&hellip;</button>' +
        '<div id="vl-status"></div>';
    document.body.appendChild(bar);

    var $ = function (sel, root) { return (root || document).querySelector(sel); };
    var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
    var btnToggle = $('#vl-toggle'), btnSave = $('#vl-save'), btnDiscard = $('#vl-discard');
    var status = $('#vl-status');
    var editing = false, dirty = false;

    function say(msg) { status.textContent = msg || ''; }
    function markDirty() { dirty = true; say('Unsaved changes — click Save (or ⌘S) to keep them.'); }

    // Elements that existed when the page loaded. Anything that shows up later
    // (browser-extension containers, our own UI) is stripped before saving,
    // unless it is inside editable text or was added on purpose via adopt().
    var known = new WeakSet();
    function adopt(el) {
        known.add(el);
        Array.prototype.forEach.call(el.querySelectorAll('*'), function (n) { known.add(n); });
    }
    adopt(document.documentElement);
    // our own UI was created before this line ran, so un-know it again
    $$('[data-vl-ui], [data-vl-ui] *').forEach(function (n) { known.delete(n); });

    // ---------------------------------------------------------------- edit mode
    function editableEls() {
        return $$(EDITABLE).filter(function (el) { return !el.closest(LOCKED); });
    }

    function setEditing(on) {
        editing = on;
        document.documentElement.classList.toggle('vl-editing', on);
        editableEls().forEach(function (el) {
            if (on) { el.setAttribute('contenteditable', 'true'); el.setAttribute('spellcheck', 'true'); }
            else { el.removeAttribute('contenteditable'); el.removeAttribute('spellcheck'); }
        });
        refreshControls();
        btnToggle.innerHTML = on ? 'Done editing' : '&#9998; Edit page';
        btnSave.disabled = !on;
        btnDiscard.disabled = !on;
        if (!on) hideMini();
        say(on
            ? 'Click any text and type. Select text for Bold / Italic / Link. Click a photo to replace it.'
            : (dirty ? 'Unsaved changes — click Edit page, then Save (or Discard).' : ''));
    }

    // Move / delete / edit buttons on each repeatable card.
    function refreshControls() {
        $$('.vl-ctl').forEach(function (n) { n.remove(); });
        if (!editing) return;
        $$('article.pub, section.person').forEach(function (card) {
            addCtl(card, [
                ['↑ Up', function () { move(card, -1); }],
                ['↓ Down', function () { move(card, 1); }],
                ['Delete', function () {
                    var name = (card.querySelector('h3, h4') || {}).textContent || 'this item';
                    if (confirm('Delete “' + name.trim().slice(0, 80) + '” from the page?')) {
                        removeWithWhitespace(card); markDirty();
                    }
                }, 'vl-del'],
            ]);
        });
        $$('.news-list article.news-item').forEach(function (card, i) {
            addCtl(card, [
                ['Edit', function () { editNews(i); }],
                ['Delete', function () { deleteNews(i); }, 'vl-del'],
            ]);
        });
    }

    function addCtl(card, buttons) {
        var box = document.createElement('div');
        box.className = 'vl-ctl';
        box.setAttribute('data-vl-ui', '');
        buttons.forEach(function (b) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.textContent = b[0];
            if (b[2]) btn.className = b[2];
            btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); b[1](); });
            box.appendChild(btn);
        });
        card.insertBefore(box, card.firstChild);
    }

    function sameKind(a, b) { return b && b.tagName === a.tagName && b.className === a.className; }
    function move(card, dir) {
        var sib = dir < 0 ? card.previousElementSibling : card.nextElementSibling;
        if (!sameKind(card, sib)) { say(dir < 0 ? 'Already at the top of this list.' : 'Already at the bottom of this list.'); return; }
        // swap in place so each card keeps its own line breaks / indentation
        var ph = document.createComment('');
        card.replaceWith(ph); sib.replaceWith(card); ph.replaceWith(sib);
        card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        markDirty();
    }
    function removeWithWhitespace(el) {
        var prev = el.previousSibling;
        if (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev.remove();
        el.remove();
    }

    // Don't navigate away when clicking links mid-edit.
    document.addEventListener('click', function (e) {
        if (!editing) return;
        var a = e.target.closest('a');
        if (a && !a.closest('[data-vl-ui]')) e.preventDefault();
    }, true);

    // Paste as plain text so no outside styling sneaks into the files.
    document.addEventListener('paste', function (e) {
        var t = e.target.closest && e.target.closest('[contenteditable="true"], .vl-rich');
        if (!t) return;
        e.preventDefault();
        document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
    });

    document.addEventListener('input', function (e) {
        if (!editing || !e.target.closest || e.target.closest('[data-vl-ui]')) return;
        markDirty();
    });

    window.addEventListener('beforeunload', function (e) {
        if (dirty) { e.preventDefault(); e.returnValue = ''; }
    });

    document.addEventListener('keydown', function (e) {
        if (editing && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
            e.preventDefault();
            save();
        }
        if (e.key === 'Escape' && $('#vl-modal')) closeModal();
    });

    // ---------------------------------------------------------------- B / I / link bar
    var mini = document.createElement('div');
    mini.id = 'vl-mini';
    mini.setAttribute('data-vl-ui', '');
    mini.innerHTML = '<button type="button" data-cmd="bold" title="Bold (⌘B)"><b>B</b></button>' +
        '<button type="button" data-cmd="italic" title="Italic (⌘I)"><i>I</i></button>' +
        '<button type="button" data-cmd="link" title="Add / change link">🔗</button>';
    document.body.appendChild(mini);
    mini.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the selection
    mini.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        var cmd = b.getAttribute('data-cmd');
        if (cmd === 'link') editLink(); else document.execCommand(cmd);
        markDirty();
    });
    function hideMini() { mini.style.display = 'none'; }
    document.addEventListener('selectionchange', function () {
        if (!editing) return hideMini();
        var sel = window.getSelection();
        if (!sel.rangeCount) return hideMini();
        var node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
        var host = node && node.closest('[contenteditable="true"]');
        if (!host) return hideMini();
        var inLink = node.closest('a');
        if (sel.isCollapsed && !inLink) return hideMini();
        var r = (sel.isCollapsed ? inLink : sel.getRangeAt(0)).getBoundingClientRect();
        mini.style.display = 'flex';
        mini.style.top = (window.scrollY + r.top - 44) + 'px';
        mini.style.left = (window.scrollX + Math.max(8, r.left)) + 'px';
    });

    function editLink() {
        var sel = window.getSelection();
        var node = sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
        var a = node && node.closest('a');
        var url = prompt(a ? 'Link address (leave empty to remove the link):' : 'Link address for the selected text:',
            a ? a.getAttribute('href') : 'https://');
        if (url === null) return;
        url = url.trim();
        if (a) {
            if (url) a.setAttribute('href', url);
            else a.replaceWith.apply(a, Array.prototype.slice.call(a.childNodes));
        } else if (url && url !== 'https://') {
            document.execCommand('createLink', false, url);
            var made = window.getSelection().anchorNode;
            made = made && (made.nodeType === 1 ? made : made.parentElement);
            made = made && made.closest('a');
            if (made && /^https?:/.test(url)) {
                made.setAttribute('target', '_blank');
                made.setAttribute('rel', 'noopener noreferrer');
                made.className = made.className || 'inline-link';
            }
        }
    }

    // ---------------------------------------------------------------- photos
    document.addEventListener('click', function (e) {
        if (!editing) return;
        var img = e.target.closest && e.target.closest('main img');
        if (!img || img.closest('[data-vl-ui]')) return;
        e.preventDefault();
        pickFile('image/*', function (file) {
            say('Uploading photo…');
            var dir = img.closest('.pub') ? 'pub_thumbnails' : 'images';
            upload(file, dir, file.name).then(function (path) {
                img.setAttribute('src', path);
                img.removeAttribute('srcset');
                markDirty();
            }).catch(function (err) { say('Upload failed: ' + err.message); });
        });
    });

    function pickFile(accept, cb) {
        var inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = accept;
        inp.onchange = function () { if (inp.files[0]) cb(inp.files[0]); };
        inp.click();
    }

    // Big phone photos are shrunk to 1400px JPEGs before upload.
    function prepareImage(file) {
        return new Promise(function (resolve) {
            if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 700 * 1024) return resolve({ blob: file, ext: null });
            var img = new Image();
            img.onload = function () {
                var max = 1400, s = Math.min(1, max / Math.max(img.width, img.height));
                var c = document.createElement('canvas');
                c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                c.toBlob(function (b) { resolve(b && b.size < file.size ? { blob: b, ext: '.jpg' } : { blob: file, ext: null }); }, 'image/jpeg', 0.85);
            };
            img.onerror = function () { resolve({ blob: file, ext: null }); };
            img.src = URL.createObjectURL(file);
        });
    }

    function upload(file, dir, name) {
        var step = /^image\//.test(file.type) ? prepareImage(file) : Promise.resolve({ blob: file, ext: null });
        return step.then(function (p) {
            if (p.ext) name = name.replace(/\.[^.]*$/, '') + p.ext;
            return new Promise(function (resolve, reject) {
                var fr = new FileReader();
                fr.onload = function () { resolve(String(fr.result).split(',')[1]); };
                fr.onerror = reject;
                fr.readAsDataURL(p.blob);
            });
        }).then(function (b64) {
            return post('/_upload', { dir: dir, name: name, data: b64 });
        }).then(function (res) { return res.path; });
    }

    function post(url, body) {
        return fetch(url, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        }).then(function (r) { return r.json(); }).then(function (res) {
            if (!res.ok) throw new Error(res.error || 'unknown error');
            return res;
        });
    }

    // ---------------------------------------------------------------- save
    function serialize() {
        var aliens = $$('*').filter(function (el) {
            if (known.has(el)) return false;
            if (el.closest('[data-vl-ui]')) return true;
            return !(el.parentElement && el.parentElement.closest('[contenteditable="true"]'));
        });
        aliens.forEach(function (el) { el.setAttribute('data-vl-alien', '1'); });
        var doc = document.documentElement.cloneNode(true);
        aliens.forEach(function (el) { el.removeAttribute('data-vl-alien'); });

        doc.classList.remove('vl-editing');
        if (!doc.className) doc.removeAttribute('class');
        doc.querySelectorAll('[data-vl-alien], [data-vl-ui], script[data-vl-editor]')
            .forEach(function (n) { n.remove(); });
        doc.querySelectorAll('[contenteditable]').forEach(function (n) {
            n.removeAttribute('contenteditable');
            n.removeAttribute('spellcheck');
        });
        doc.querySelectorAll('details[open]').forEach(function (n) { n.removeAttribute('open'); });
        // Attributes stamped onto existing elements by browser extensions
        // (Grammarly, LanguageTool, ...) must not end up in the files.
        Array.prototype.forEach.call(doc.querySelectorAll('*'), function (n) {
            Array.prototype.slice.call(n.attributes).forEach(function (a) {
                if (/^data-(gr-|new-gr-|gramm|lt-|wxt)/.test(a.name)) n.removeAttribute(a.name);
            });
        });
        if (doc.querySelector('body')) {
            ['data-new-gr-c-s-check-loaded', 'data-gr-ext-installed'].forEach(function (a) {
                doc.querySelector('body').removeAttribute(a);
            });
        }

        var html = '<!DOCTYPE html>\n' + doc.outerHTML + '\n';
        // Cosmetic fixes for whitespace the DOM round trip cannot represent.
        html = html.replace(/^(<!DOCTYPE html>\n<html[^>]*>)<head>/, '$1\n<head>');
        html = html.replace(/\s*<\/body><\/html>\s*$/, '\n</body>\n</html>\n');
        return html;
    }

    function save() {
        say('Saving…');
        return post('/_save', { path: location.pathname, html: serialize() }).then(function (res) {
            dirty = false;
            say('Saved on this computer ✓ — not on the website yet. Click Publish when you’re ready to put it online.');
        }).catch(function (err) {
            say('Save failed: ' + err.message);
            throw err;
        });
    }

    btnToggle.addEventListener('click', function () { setEditing(!editing); });
    btnSave.addEventListener('click', function () { save().catch(function () {}); });
    btnDiscard.addEventListener('click', function () {
        if (!dirty || confirm('Throw away unsaved edits on this page?')) { dirty = false; location.reload(); }
    });

    // Some actions rewrite files and reload: offer to save page edits first.
    function settleEdits() {
        if (!dirty) return Promise.resolve();
        if (confirm('You have unsaved edits on this page. Save them first?')) return save();
        return Promise.reject(new Error('cancelled'));
    }

    // ---------------------------------------------------------------- forms
    function esc(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // Keep only simple inline formatting from rich fields.
    function cleanHTML(html) {
        var box = document.createElement('div');
        box.innerHTML = html;
        (function walk(node) {
            Array.prototype.slice.call(node.childNodes).forEach(function (n) {
                if (n.nodeType !== 1) return;
                walk(n);
                var tag = n.tagName.toLowerCase();
                if (tag === 'b' || tag === 'strong' || tag === 'i' || tag === 'em') {
                    var keep = document.createElement(tag === 'strong' ? 'b' : tag === 'em' ? 'i' : tag);
                    while (n.firstChild) keep.appendChild(n.firstChild);
                    n.replaceWith(keep);
                } else if (tag === 'a' && n.getAttribute('href')) {
                    var a = document.createElement('a');
                    a.setAttribute('href', n.getAttribute('href'));
                    a.className = 'inline-link';
                    if (/^https?:/.test(a.getAttribute('href'))) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
                    while (n.firstChild) a.appendChild(n.firstChild);
                    n.replaceWith(a);
                } else if (tag === 'br') {
                    n.replaceWith(document.createTextNode(' '));
                } else if (tag === 'div' || tag === 'p') {
                    n.replaceWith.apply(n, [document.createTextNode(' ')].concat(Array.prototype.slice.call(n.childNodes)));
                } else {
                    n.replaceWith.apply(n, Array.prototype.slice.call(n.childNodes));
                }
            });
        })(box);
        return box.innerHTML.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function closeModal() { var m = $('#vl-modal'); if (m) m.remove(); }

    // fields: [{name, label, type: text|rich|select|file, ...}]
    function openForm(opts) {
        closeModal();
        var m = document.createElement('div');
        m.id = 'vl-modal';
        m.setAttribute('data-vl-ui', '');
        var html = '<form class="vl-card" novalidate><h2>' + esc(opts.title) + '</h2>' +
            (opts.intro ? '<div class="vl-intro">' + opts.intro + '</div>' : '');
        opts.fields.forEach(function (f) {
            var id = 'vl-f-' + f.name;
            html += '<label for="' + id + '">' + esc(f.label) + (f.optional ? ' <small>(optional)</small>' : '') + '</label>';
            if (f.type === 'rich') {
                html += '<div id="' + id + '" class="vl-rich' + (f.big ? ' vl-big' : '') + '" contenteditable="true" data-name="' + f.name + '">' + (f.value || '') + '</div>';
            } else if (f.type === 'select') {
                html += '<select id="' + id + '" name="' + f.name + '">' + f.options.map(function (o, i) {
                    return '<option value="' + i + '"' + (i === (f.value || 0) ? ' selected' : '') + '>' + esc(o) + '</option>';
                }).join('') + '</select>';
            } else if (f.type === 'file') {
                html += '<input id="' + id + '" type="file" name="' + f.name + '" accept="' + (f.accept || '') + '">';
            } else {
                html += '<input id="' + id + '" type="text" name="' + f.name + '" value="' + esc(f.value) + '" placeholder="' + esc(f.placeholder) + '"' +
                    (f.list ? ' list="' + id + '-list"' : '') + '>';
                if (f.list) html += '<datalist id="' + id + '-list">' + f.list.map(function (o) { return '<option value="' + esc(o) + '">'; }).join('') + '</datalist>';
            }
            if (f.help) html += '<div class="vl-help">' + f.help + '</div>';
        });
        html += '<div class="vl-err"></div><div class="vl-actions">' +
            '<button type="button" class="vl-btn vl-cancel">Cancel</button>' +
            '<button type="submit" class="vl-btn vl-gold">' + esc(opts.submit || 'Add') + '</button></div></form>';
        m.innerHTML = html;
        document.body.appendChild(m);
        var form = m.querySelector('form');
        var err = m.querySelector('.vl-err');
        m.querySelector('.vl-cancel').onclick = closeModal;
        m.addEventListener('mousedown', function (e) { if (e.target === m) closeModal(); });
        var first = m.querySelector('input[type=text], .vl-rich');
        if (first) first.focus();
        form.onsubmit = function (e) {
            e.preventDefault();
            var vals = {};
            opts.fields.forEach(function (f) {
                var el = m.querySelector('#vl-f-' + f.name);
                if (f.type === 'rich') vals[f.name] = cleanHTML(el.innerHTML);
                else if (f.type === 'file') vals[f.name] = el.files[0] || null;
                else if (f.type === 'select') vals[f.name] = parseInt(el.value, 10);
                else vals[f.name] = el.value.trim();
            });
            var missing = opts.fields.filter(function (f) {
                return !f.optional && f.type !== 'select' && !(f.type === 'rich' ? vals[f.name].replace(/<[^>]+>/g, '').trim() : vals[f.name]);
            });
            if (missing.length) { err.textContent = 'Please fill in: ' + missing.map(function (f) { return f.label; }).join(', '); return; }
            var btn = form.querySelector('[type=submit]');
            btn.disabled = true; btn.textContent = 'Working…'; err.textContent = '';
            Promise.resolve(opts.onSubmit(vals)).then(closeModal).catch(function (x) {
                btn.disabled = false; btn.textContent = opts.submit || 'Add';
                if (x && x.message !== 'cancelled') err.textContent = 'Something went wrong: ' + (x && x.message);
            });
        };
    }

    function slugify(s) {
        return String(s).replace(/<[^>]+>/g, '').normalize('NFKD').replace(/[̀-ͯ]/g, '')
            .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'item';
    }
    function extOf(file) { var m = /\.[A-Za-z0-9]+$/.exec(file.name); return m ? m[0].toLowerCase() : ''; }

    // Insert a block of HTML before element `ref` (or at the end of `parent`), matching the file's indentation.
    function insertCard(html, parent, ref, indent) {
        var tpl = document.createElement('template');
        tpl.innerHTML = html.trim();
        var el = tpl.content.firstElementChild;
        parent.insertBefore(el, ref);
        parent.insertBefore(document.createTextNode('\n' + indent), ref);
        adopt(el);
        return el;
    }

    function afterInsert(el) {
        if (!editing) setEditing(true); else refreshControls();
        if (editing) editableEls().forEach(function (n) {
            if (el.contains(n)) { n.setAttribute('contenteditable', 'true'); n.setAttribute('spellcheck', 'true'); }
        });
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.animate([{ boxShadow: '0 0 0 4px #FDBB30' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 1800 });
        markDirty();
        return save();
    }

    // ---------------------------------------------------------------- news
    function thisMonth() { var d = new Date(); return MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }

    function newsForm(item, onDone) {
        item = item || {};
        openForm({
            title: item.title ? 'Edit news item' : 'Add a news item',
            intro: 'News goes at the top of the News page, and the newest item also shows on the home page.',
            submit: item.title ? 'Save news item' : 'Add news item',
            fields: [
                { name: 'date', label: 'Date', type: 'text', value: item.date || thisMonth(), placeholder: 'December 2026' },
                { name: 'title', label: 'Headline', type: 'rich', value: item.title || '' },
                { name: 'body', label: 'Text', type: 'rich', big: true, value: item.body || '',
                    help: 'Select words and press ⌘I for <i>italics</i> (e.g. species names) or ⌘B for bold.' },
                { name: 'link', label: 'Link', type: 'text', optional: true, value: item.link || '', placeholder: 'https://doi.org/…' },
                { name: 'pdf', label: '…or attach a PDF instead of a link', type: 'file', optional: true, accept: 'application/pdf' },
                { name: 'link_text', label: 'Link button text', type: 'text', optional: true, value: item.link_text || '', placeholder: 'Learn More' },
            ],
            onSubmit: function (v) {
                var getLink = v.pdf ? upload(v.pdf, 'pdfs', v.pdf.name) : Promise.resolve(v.link);
                return getLink.then(function (link) {
                    return onDone({ date: v.date, title: v.title, body: v.body, link: link, link_text: v.link_text });
                });
            },
        });
    }

    function withNews(fn) {
        return settleEdits().then(function () {
            return fetch('/_news').then(function (r) { return r.json(); });
        }).then(function (res) {
            var items = res.items;
            fn(items);
            return post('/_news', { items: items });
        }).then(function () {
            dirty = false;
            sessionStorage.setItem('vl-flash', 'News saved on this computer ✓ — not on the website yet. Click Publish when you’re ready to put it online.');
            location.reload();
        });
    }

    function addNews() {
        newsForm(null, function (it) { return withNews(function (items) { items.unshift(it); }); });
    }
    function editNews(i) {
        fetch('/_news').then(function (r) { return r.json(); }).then(function (res) {
            newsForm(res.items[i], function (it) { return withNews(function (items) { items[i] = it; }); });
        });
    }
    function deleteNews(i) {
        var t = $$('.news-list article.news-item')[i].querySelector('h3').textContent.replace('Latest', '').trim();
        if (!confirm('Delete the news item “' + t + '”?')) return;
        withNews(function (items) { items.splice(i, 1); }).catch(function (err) {
            if (err.message !== 'cancelled') say('Failed: ' + err.message);
        });
    }

    // ---------------------------------------------------------------- publications
    function pubSections() {
        // Each heading / topic group is a place a new paper can go.
        var out = [], heading = '';
        $$('section.pubs > h2, section.pubs > p.group').forEach(function (el) {
            if (el.tagName === 'H2') heading = el.textContent.trim();
            var label = el.tagName === 'H2' ? heading : heading + ' — ' + el.textContent.trim();
            out.push({ el: el, label: label });
        });
        // An h2 directly followed by a group is not its own slot.
        return out.filter(function (s) {
            var nxt = s.el.nextElementSibling;
            return !(s.el.tagName === 'H2' && nxt && nxt.matches('p.group'));
        });
    }

    function addPub() {
        var secs = pubSections();
        openForm({
            title: 'Add a publication',
            intro: 'The paper is added at the top of the section you pick. Use the ↑ ↓ buttons afterwards to change its position.',
            submit: 'Add publication',
            fields: [
                { name: 'section', label: 'Section', type: 'select', options: secs.map(function (s) { return s.label; }) },
                { name: 'title', label: 'Paper title', type: 'rich', help: 'Italicize species names with ⌘I.' },
                { name: 'cite', label: 'Authors, year, journal', type: 'rich',
                    help: 'e.g. <span>*Cupo, J., Varholick, J.A. (2026). <i>Journal Name</i>, 10:28</span> — * marks student authors; italicize the journal.' },
                { name: 'blurb', label: 'One- or two-sentence summary', type: 'rich', big: true, optional: true },
                { name: 'doi', label: 'DOI or article link', type: 'text', optional: true, placeholder: 'https://doi.org/10.…' },
                { name: 'pdf', label: 'PDF', type: 'file', optional: true, accept: 'application/pdf' },
                { name: 'thumb', label: 'Thumbnail image', type: 'file', optional: true, accept: 'image/*',
                    help: 'A small figure or graphical abstract. If you skip it, the lab logo is used.' },
            ],
            onSubmit: function (v) {
                var slug = slugify(v.title);
                var year = (/\((\d{4})\)/.exec(v.cite) || [])[1] || new Date().getFullYear();
                var uploads = [
                    v.thumb ? upload(v.thumb, 'pub_thumbnails', slug.slice(0, 30) + extOf(v.thumb)) : Promise.resolve('images/repairlablogo.png'),
                    v.pdf ? upload(v.pdf, 'pdfs', v.pdf.name) : Promise.resolve(null),
                ];
                return Promise.all(uploads).then(function (r) {
                    var links = '';
                    if (r[1]) links += '\n                            <a href="' + esc(r[1]) + '" target="_blank" rel="noopener noreferrer">PDF</a>';
                    if (v.doi) links += '\n                            <a href="' + esc(v.doi) + '" target="_blank" rel="noopener noreferrer">' + (/doi\.org/.test(v.doi) ? 'DOI' : 'Link') + '</a>';
                    var title = v.title.replace(/<i>/g, '<em>').replace(/<\/i>/g, '</em>');
                    var cite = v.cite.replace(/<i>/g, '<em>').replace(/<\/i>/g, '</em>');
                    var html =
                        '<article class="pub" id="pub-' + slug.split('-').slice(0, 3).join('-') + '-' + year + '">\n' +
                        '                    <img src="' + esc(r[0]) + '" alt="' + esc(v.title.replace(/<[^>]+>/g, '')) + '" loading="lazy">\n' +
                        '                    <div>\n' +
                        '                        <h4>' + title + '</h4>\n' +
                        '                        <p class="cite">' + cite + '</p>\n' +
                        (v.blurb ? '                        <p class="blurb">' + v.blurb.replace(/<i>/g, '<em>').replace(/<\/i>/g, '</em>') + '</p>\n' : '') +
                        (links ? '                        <div class="links">' + links + '\n                        </div>\n' : '') +
                        '                    </div>\n' +
                        '                </article>';
                    var anchor = secs[v.section].el;
                    var ref = anchor.nextElementSibling;
                    while (ref && !ref.matches('article.pub, h2, p.group')) ref = ref.nextElementSibling;
                    var el = insertCard(html, anchor.parentNode, ref, '                ');
                    return afterInsert(el);
                });
            },
        });
    }

    // ---------------------------------------------------------------- team
    function addPerson() {
        var roles = [];
        $$('section.person .role').forEach(function (r) { if (roles.indexOf(r.textContent.trim()) < 0) roles.push(r.textContent.trim()); });
        ['Graduate Student', 'Postdoctoral Researcher', 'Lab Manager', 'High School Researcher'].forEach(function (r) {
            if (roles.indexOf(r) < 0) roles.push(r);
        });
        openForm({
            title: 'Add a team member',
            intro: 'They’re added after the current lab members. Use ↑ ↓ afterwards to change the order.',
            submit: 'Add team member',
            fields: [
                { name: 'name', label: 'Name', type: 'text', placeholder: 'Jane Doe' },
                { name: 'role', label: 'Role', type: 'text', list: roles, placeholder: 'Undergraduate Researcher', help: 'Pick from the list or type your own.' },
                { name: 'bio', label: 'Bio', type: 'rich', big: true },
                { name: 'photo', label: 'Photo', type: 'file', optional: true, accept: 'image/*',
                    help: 'A square-ish headshot works best (shown as a circle). Large phone photos are shrunk automatically.' },
            ],
            onSubmit: function (v) {
                var slug = slugify(v.name);
                var getPhoto = v.photo ? upload(v.photo, 'images', slug + '-profile' + extOf(v.photo)) : Promise.resolve('images/repairlablogo.png');
                return getPhoto.then(function (src) {
                    var html =
                        '<section id="' + slug + '" class="tile person c4">\n' +
                        '            <img src="' + esc(src) + '" alt="' + esc(v.name) + '">\n' +
                        '            <h3>' + esc(v.name) + '</h3>\n' +
                        '            <p class="role">' + esc(v.role) + '</p>\n' +
                        '            <p>' + v.bio + '</p>\n' +
                        '        </section>';
                    var people = $$('section.person');
                    var last = people[people.length - 1];
                    var parent = last ? last.parentNode : $('main');
                    var ref = last ? last.nextElementSibling : null;
                    var el = insertCard(html, parent, ref, '        ');
                    return afterInsert(el);
                });
            },
        });
    }

    // ---------------------------------------------------------------- publish
    function publish() {
        settleEdits().then(function () {
            return fetch('/_status').then(function (r) { return r.json(); });
        }).then(function (st) {
            var live = st.branch === 'main';
            if (!st.files.length && !st.unpushed) {
                say(live ? 'Nothing to publish — the website already has all your saved changes.'
                         : 'Nothing new to upload.');
                return;
            }
            var list = (st.files.length ? '<br><br>Saved changes to send:<ul class="vl-files">' + st.files.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '') +
                (st.unpushed ? '<br>Plus ' + st.unpushed + ' earlier change(s) that were saved but never published.' : '');
            openForm({
                title: live ? 'Publish to varholicklab.org' : 'Upload to GitHub (will NOT go live)',
                intro: live
                    ? 'This sends the changes you saved to GitHub, and varholicklab.org updates by itself within a minute or two.' + list
                    : '<span class="vl-err">You’re working in a test copy of the site (“' + esc(st.branch) + '”), not the live one.</span> ' +
                      'This uploads your changes to GitHub for safekeeping, but varholicklab.org will not change until this copy is merged into the live site (“main”).' + list,
                submit: live ? 'Publish' : 'Upload',
                fields: [{ name: 'message', label: 'Short description of what changed', type: 'text', value: 'Update website content' }],
                onSubmit: function (v) {
                    return post('/_publish', { message: v.message }).then(function (res) {
                        setTimeout(function () {
                            openForm({
                                title: live ? 'Published ✓' : 'Uploaded ✓',
                                intro: (live ? 'Done. varholicklab.org will show your changes in a minute or two (refresh the page if it doesn’t).'
                                             : 'Uploaded to the test copy on GitHub. The live site has not changed.') +
                                    '<details style="margin-top:12px"><summary>Technical details</summary><pre>' + esc(res.log) + '</pre></details>',
                                submit: 'Close', fields: [], onSubmit: function () {},
                            });
                            $('#vl-modal .vl-cancel').style.display = 'none';
                        });
                        say(live ? 'Published ✓ — live in a minute or two.' : 'Uploaded ✓ (test copy, not live).');
                    });
                },
            });
        }).catch(function (err) { if (err.message !== 'cancelled') say('Publish failed: ' + err.message); });
    }

    // ---------------------------------------------------------------- wire up
    $('#vl-add-news').addEventListener('click', addNews);
    if ($('#vl-add-pub')) $('#vl-add-pub').addEventListener('click', addPub);
    if ($('#vl-add-person')) $('#vl-add-person').addEventListener('click', addPerson);
    $('#vl-publish').addEventListener('click', publish);

    var flash = sessionStorage.getItem('vl-flash');
    if (flash) { sessionStorage.removeItem('vl-flash'); say(flash); }
    if (PAGE === 'news.html') say(status.textContent || 'Tip: click Edit page to get Edit / Delete buttons on each news item.');
})();
